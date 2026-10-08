import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { blockContracts, templateContracts } from '@ddmc-ds/blocks/contracts'
import { loadLiteTokenManifest } from '@ddmc-ds/tokens/manifest'
import type { ContractRegistry, Issue, PageConfig, BlockEntry } from '../core.js'
import { validatePage } from '../core.js'
import { loadContent } from '../node.js'
import { ASSET_CANDIDATE_LIMIT, findAssetCandidates, type AIAssetInfo } from './assets.js'
import { loadAIContext, type AIContext } from './context.js'
import { loadLlmEnv } from './env.js'
import { LLMConfigError, createDeepSeekCaller, resolveDeepSeekConfig, safeErrorMessage, type DeepSeekConfig, type LLMCaller } from './llm.js'
import { buildSystemPrompt, buildUserPrompt } from './prompt.js'

export type { LLMCaller }
export { LLMConfigError }

export interface GeneratePageOptions {
  id?: string
  title?: string
  templateType?: 'primary' | 'secondary'
  /** 最多几轮（含首轮）：第 1 轮生成，之后每轮携带上一轮的校验错误重试。默认 3。 */
  maxRounds?: number
  /** `maxRounds` 的旧名（阶段 5 的调用方在用），保留兼容。 */
  maxHealAttempts?: number
  manifestDir?: string
  contentDir?: string
  context?: AIContext
  /** 注入大模型调用器（测试用替身）；不传时按 DeepSeek 配置（`resolveDeepSeekConfig`）。 */
  llmCaller?: LLMCaller
  /** DeepSeek 配置来源；不传时用 `loadLlmEnv(仓库根目录)`（进程环境优先，其次仓库根目录 .env.local）。测试一律注入。 */
  env?: Record<string, string | undefined>
  /** 进度输出（命令行用来提示"第 N 轮/未使用大模型"等）；不传则静默。 */
  onProgress?: (message: string) => void
}

/** 一条"仍然没通过校验"的问题，命令行据此输出清单并以非 0 退出（C1 第 3 条）。 */
export interface GenerateFailure {
  code: string
  path: string
  message: string
}

export interface GenerateResult {
  page: PageConfig
  /** 实际用掉的轮数（离线兜底为 0——没有走大模型重试） */
  healingRounds: number
  issues: Issue[]
  /** 是否真的调用了大模型。`false` 表示走的是离线关键词兜底，命令行必须明确提示（C1 第 5 条）。 */
  fromLLM: boolean
  /** 实际使用的大模型标识（`deepseek:<模型名>`），离线兜底时是 `undefined`；**不含密钥**。 */
  model?: string
  /** 诊断：必须让人看见的事实（未使用大模型、未知楼层被保留、未知事件被保留……） */
  diagnostics: string[]
  /** 规则化修正的逐条记录（大小写归一、id 排重、吸底栏挪插槽……）；每一次都要作为警告列出 */
  corrections: string[]
  /** 3 轮之后仍然存在的问题清单；空数组表示通过 */
  failures: GenerateFailure[]
}

const REPO_ROOT = fileURLToPath(new URL('../../../../', import.meta.url))

export function toKebabCase(str: string): string {
  const res = str
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return res || 'generated-page'
}

export function toCamelCase(str: string): string {
  const cleaned = str.trim().replace(/[^a-zA-Z0-9_-]/g, '')
  if (!cleaned) return 'blockItem'
  const camel = cleaned
    .replace(/[-_]+(.)?/g, (_, c) => (c ? c.toUpperCase() : ''))
    .replace(/^[A-Z]/, (c) => c.toLowerCase())
  return /^[a-z][a-zA-Z0-9]*$/.test(camel) ? camel : `item${camel.replace(/^[^a-zA-Z0-9]+/, '')}`
}

/** 深拷贝（页面配置是纯 JSON 数据，不需要结构化克隆） */
function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value))
}

/**
 * 从模型输出里取出页面 JSON（阶段 4–5 修复波 Track 6）。
 * 模型经常把 JSON 包在 ```json 代码块里、或在前后带一句说明，这里做容错提取：
 * 先剥代码块围栏，再退化成"第一个 `{` 到最后一个 `}`"。取不出合法 JSON 时抛错，
 * 由调用方作为"本轮失败"回传给模型重试，而不是静默改用离线兜底。
 */
export function parseModelJson(text: string): unknown {
  const trimmed = text.trim()
  const withoutFence = trimmed.startsWith('```') ? trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim() : trimmed
  const candidates = [withoutFence]
  const first = withoutFence.indexOf('{')
  const last = withoutFence.lastIndexOf('}')
  if (first >= 0 && last > first) candidates.push(withoutFence.slice(first, last + 1))

  let lastError: unknown
  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate)
    } catch (error) {
      lastError = error
    }
  }
  throw new Error(`模型输出里找不到合法 JSON：${lastError instanceof Error ? lastError.message : String(lastError)}`)
}

/** 规则化修正 + 结构补全的结果（`repairPageConfig`）。 */
export interface RepairResult {
  page: PageConfig
  corrections: string[]
  diagnostics: string[]
}

/**
 * 结构规整（阶段 4–5 修复波 Track 6，评审 C1 第 4 条）。
 *
 * 与旧版 `healPageConfig` 的关键区别：**这里什么都不删**。
 * - 未知楼层：原样保留（记进 diagnostics），让 `validatePage` 报错、让模型在下一轮把它改对；
 * - 契约里没有的事件：原样保留（记进 diagnostics），同上；
 * - props 只在"缺失/不是对象"时才用契约第一个变体的示例值补上（记进 corrections）。
 *
 * 旧实现把未知楼层 `continue` 掉、把未知事件过滤掉，于是"自愈成功"= 内容被删干净，
 * 报告 0 错误——这正是评审 C1 第 4 条禁止的行为。
 */
export function repairPageConfig(rawPage: unknown, context: AIContext, registry: ContractRegistry): RepairResult {
  const corrections: string[] = []
  const diagnostics: string[] = []
  const candidate: any = typeof rawPage === 'object' && rawPage !== null ? clone(rawPage) : {}

  if (!candidate.$schema) {
    candidate.$schema = '../../../packages/page/schema/page.schema.json'
    corrections.push('补上缺失的 $schema')
  }
  if (typeof candidate.dsVersion !== 'string' || !candidate.dsVersion) {
    candidate.dsVersion = '0.1.0'
    corrections.push('补上缺失的 dsVersion（0.1.0）')
  }
  if (typeof candidate.id !== 'string' || !candidate.id) {
    candidate.id = 'generated-page'
    corrections.push('补上缺失的页面 id（generated-page）')
  } else if (candidate.id !== toKebabCase(candidate.id)) {
    corrections.push(`页面 id 由「${candidate.id}」规范化为 kebab-case「${toKebabCase(candidate.id)}」`)
    candidate.id = toKebabCase(candidate.id)
  }
  if (typeof candidate.title !== 'string' || !candidate.title) {
    candidate.title = '新建页面'
    corrections.push('补上缺失的页面标题（新建页面）')
  }

  if (!candidate.template || typeof candidate.template !== 'object' || Array.isArray(candidate.template)) {
    candidate.template = {
      type: 'secondary',
      props: { header: 'standard', title: candidate.title, showCart: false, showShare: false },
    }
    corrections.push('补上缺失的骨架（secondary）')
  } else if (!registry.templates[candidate.template.type]) {
    corrections.push(`骨架类型「${candidate.template.type}」不存在，回落到 secondary`)
    candidate.template = {
      type: 'secondary',
      props: { header: 'standard', title: candidate.title, showCart: false, showShare: false },
    }
  }

  if (!candidate.slots || typeof candidate.slots !== 'object' || Array.isArray(candidate.slots)) {
    candidate.slots = { content: [] }
    corrections.push('补上缺失的 slots.content')
  }
  if (!Array.isArray(candidate.slots.content)) {
    candidate.slots.content = Array.isArray(candidate.slots.content) ? candidate.slots.content : []
    corrections.push('slots.content 不是数组，已重置为空数组')
  }

  const footerBlockTypes = new Set(['BottomActionBar', 'CartSettleBar', 'CheckoutPayBar'])
  const usedBlockIds = new Set<string>()
  const contentList: unknown[] = []
  const footerList: unknown[] = []

  const processEntries = (entries: unknown[], slotName: string) => {
    entries.forEach((entry, index) => {
      const where = `slots.${slotName}[${index}]`
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
        diagnostics.push(`${where} 不是一个对象，已原样保留等待修正（不删除）`)
        contentList.push(entry)
        return
      }

      const record = entry as Record<string, unknown>
      let blockType = String(record.type ?? '')
      if (!registry.blocks[blockType]) {
        const matched = Object.keys(registry.blocks).find((key) => key.toLowerCase() === blockType.toLowerCase())
        if (matched) {
          corrections.push(`${where}.type 由「${blockType}」按大小写归一为「${matched}」`)
          blockType = matched
        } else {
          // 关键：不删除。保留原样，由 validatePage 报 E_BLOCK_* 错误，再回传给模型改。
          diagnostics.push(
            `${where}.type「${String(record.type)}」不是已登记的楼层类型，已原样保留等待修正（不删除）。可用楼层见契约清单（blocks.json）`,
          )
          usedBlockIds.add(String(record.id ?? `${where}`))
          contentList.push(entry)
          return
        }
      }

      const contract = registry.blocks[blockType]!

      let blockId = typeof record.id === 'string' && record.id ? toCamelCase(record.id) : toCamelCase(blockType)
      if (typeof record.id === 'string' && record.id !== blockId) {
        corrections.push(`${where}.id 由「${record.id}」规范化为 camelCase「${blockId}」`)
      }
      if (usedBlockIds.has(blockId)) {
        let counter = 1
        let uniqueId = blockId
        while (usedBlockIds.has(uniqueId)) {
          counter++
          uniqueId = `${blockId}${counter}`
        }
        corrections.push(`${where}.id「${blockId}」与前面的楼层重复，重命名为「${uniqueId}」`)
        blockId = uniqueId
      }
      usedBlockIds.add(blockId)

      let props = record.props
      if (!props || typeof props !== 'object' || Array.isArray(props)) {
        props = clone(contract.variants?.[0]?.props ?? {})
        corrections.push(`${where}.props 缺失或不是对象，补上该楼层第一个变体的示例参数`)
      }

      let on = record.on
      if (on && typeof on === 'object' && !Array.isArray(on)) {
        const validEvents = new Set((contract.events ?? []).map((e) => e.name))
        for (const eventName of Object.keys(on as Record<string, unknown>)) {
          if (!validEvents.has(eventName)) {
            diagnostics.push(
              `${where}.on.${eventName} 不在「${contract.label}」的事件契约里（可用事件：${[...validEvents].join('、') || '无'}），已原样保留等待修正（不删除）`,
            )
          }
        }
      } else {
        on = undefined
      }

      const repaired: BlockEntry = {
        id: blockId,
        type: blockType,
        props: props as BlockEntry['props'],
        ...(on ? { on: on as BlockEntry['on'] } : {}),
      }

      if (footerBlockTypes.has(blockType)) {
        if (slotName !== 'footer') {
          corrections.push(`${where}「${blockType}」是吸底栏，已从 content 挪到 footer 插槽`)
        }
        footerList.push(repaired)
      } else {
        contentList.push(repaired)
      }
    })
  }

  for (const [slotKey, list] of Object.entries(candidate.slots)) {
    if (Array.isArray(list)) {
      processEntries(list, slotKey)
    } else if (slotKey !== 'footer') {
      diagnostics.push(`slots.${slotKey} 不是数组，已原样保留等待修正（不删除）`)
    }
  }

  candidate.slots = {
    content: contentList,
    ...(footerList.length > 0 ? { footer: footerList } : {}),
  }

  return { page: candidate as PageConfig, corrections, diagnostics }
}

/**
 * 保留的兼容入口（阶段 5 的调用方与测试在用）：规整 + 校验一次。
 *
 * 注意语义已经变化：这里**不再**跑"删掉不合法内容直到校验通过"的循环（评审 C1 第 4 条）。
 * 未知楼层/事件会被保留并进入 `issues`，`healingRounds` 恒为 0；真正的重试发生在 `generatePage`
 * 里（把错误逐条回传给模型）。
 */
export function healPageConfig(
  rawPage: unknown,
  context: AIContext,
  registry: ContractRegistry,
  content: ReturnType<typeof loadContent>,
  tokenManifest?: ReturnType<typeof loadLiteTokenManifest>,
  _maxAttempts: number = 3,
): { page: PageConfig; healingRounds: number; issues: Issue[]; corrections: string[]; diagnostics: string[] } {
  const { page, corrections, diagnostics } = repairPageConfig(rawPage, context, registry)
  const issues = validatePage(page, registry, content, tokenManifest)
  return { page, healingRounds: 0, issues, corrections, diagnostics }
}

/** 按楼层契约声明的事件生成默认动作：事件名一律从清单读，不写死（评审 C1 第 2 条）。 */
function defaultActionsFor(context: AIContext, blockType: string): Record<string, { action: string; text: string }[]> | undefined {
  const info = context.blocks[blockType]
  if (!info || info.events.length === 0) return undefined
  const on: Record<string, { action: string; text: string }[]> = {}
  for (const event of info.events) {
    on[event.name] = [{ action: 'toast', text: event.label }]
  }
  return on
}

/** 用契约第一个变体的示例参数 + 契约声明的事件构造一个楼层条目（离线兜底用）。 */
function sampleEntry(context: AIContext, blockType: string, id: string): BlockEntry {
  const on = defaultActionsFor(context, blockType)
  return {
    id,
    type: blockType,
    props: clone(context.blocks[blockType]?.sampleProps ?? {}),
    ...(on ? { on } : {}),
  } as BlockEntry
}

/**
 * 离线兜底用到的全部关键词（接手 T6）：`generatePageByIntent` 只通过这里的分组判断，不再在函数里各写一份字面量；
 * `OFFLINE_KEYWORDS` 是它们的并集，T15 据此挑「不在关键词表里」的描述。
 */
const OFFLINE_KEYWORD_GROUPS = {
  category: ['分类', '类目'],
  cart: ['购物车', '结算清单'],
  profile: ['我的', '个人中心', '会员'],
  checkout: ['提单', '确认订单'],
  watermelon: ['西瓜'],
  fruit: ['水果'],
  frenzy: ['秒杀', '抢购', '大促', '疯抢', '特惠'],
  iconGrid: ['金刚区', '导航', '入口'],
} as const satisfies Record<string, readonly string[]>

export const OFFLINE_KEYWORDS: readonly string[] = Object.values(OFFLINE_KEYWORD_GROUPS).flat()

/**
 * 离线兜底：意图驱动的关键词生成器（**不是 AI**）。
 *
 * 评审 C1 第 5 条要求它只能作为"明确标注的离线兜底或测试替身"。因此：
 * - 事件绑定全部从契约动态推导（旧版写死了 16 个事件，其中 8 个与契约对不上）；
 * - 调用方（`generatePage`）必须在 `diagnostics` 里写明"未使用大模型"，命令行还要再打印一次。
 */
export function generatePageByIntent(
  requirement: string,
  context: AIContext,
  options?: { id?: string; title?: string },
): PageConfig {
  const req = requirement.toLowerCase()
  const hits = (group: keyof typeof OFFLINE_KEYWORD_GROUPS) => OFFLINE_KEYWORD_GROUPS[group].some((word) => req.includes(word))
  let title = options?.title
  let pageId = options?.id

  if (hits('category')) {
    title = title ?? '分类导购'
    pageId = pageId ?? 'category-showcase'
    return {
      $schema: '../../../packages/page/schema/page.schema.json',
      id: toKebabCase(pageId),
      title,
      dsVersion: '0.1.0',
      template: { type: 'primary', props: { activeTab: 'category', header: 'standard', showTabBar: true } },
      slots: {
        content: [sampleEntry(context, 'CategoryHeader', 'categoryHeader'), sampleEntry(context, 'CategoryView', 'categoryView')],
      },
    }
  }

  if (hits('cart')) {
    title = title ?? '购物车'
    pageId = pageId ?? 'cart-showcase'
    return {
      $schema: '../../../packages/page/schema/page.schema.json',
      id: toKebabCase(pageId),
      title,
      dsVersion: '0.1.0',
      template: { type: 'primary', props: { activeTab: 'cart', header: 'standard', showTabBar: true } },
      slots: {
        content: [sampleEntry(context, 'CartHeader', 'cartHeader'), sampleEntry(context, 'CartItemGroup', 'cartItemGroup')],
        footer: [sampleEntry(context, 'CartSettleBar', 'cartSettleBar')],
      },
    }
  }

  if (hits('profile')) {
    title = title ?? '个人中心'
    pageId = pageId ?? 'profile-showcase'
    return {
      $schema: '../../../packages/page/schema/page.schema.json',
      id: toKebabCase(pageId),
      title,
      dsVersion: '0.1.0',
      template: { type: 'primary', props: { activeTab: 'mine', header: 'none', showTabBar: true } },
      slots: {
        content: [
          // 接手 T9：与真实「我的」页同样的楼层顺序（ddds 我的.tsx 的容器顺序：头部 → 权益栏 → 订单栏 → 广告位 → 服务栏）
          sampleEntry(context, 'ProfileHeader', 'profileHeader'),
          sampleEntry(context, 'ProfileBenefitBar', 'profileBenefitBar'),
          sampleEntry(context, 'ProfileOrderBelt', 'profileOrderBelt'),
          sampleEntry(context, 'ProfileAdRow', 'profileAdRow'),
          sampleEntry(context, 'ProfileServiceGrid', 'profileServiceGrid'),
        ],
      },
    }
  }

  if (hits('checkout')) {
    title = title ?? '确认订单'
    pageId = pageId ?? 'checkout-showcase'
    return {
      $schema: '../../../packages/page/schema/page.schema.json',
      id: toKebabCase(pageId),
      title,
      dsVersion: '0.1.0',
      template: { type: 'secondary', props: { header: 'standard', title, showCart: false, showShare: false } },
      slots: {
        content: [
          sampleEntry(context, 'CheckoutAddressDelivery', 'checkoutAddressDelivery'),
          sampleEntry(context, 'CartItemGroup', 'cartItemGroup'),
          sampleEntry(context, 'PriceEstimate', 'priceEstimate'),
        ],
        footer: [sampleEntry(context, 'CheckoutPayBar', 'checkoutPayBar')],
      },
    }
  }

  // 默认：活动/大促/生鲜专场页面（二级页骨架 + 横幅 + 可选疯抢/金刚区 + 双列商品瀑布流）
  title = title ?? (hits('watermelon') ? '时令西瓜大促专场' : hits('fruit') ? '时令生鲜水果节' : '特惠大促专场')
  pageId = pageId ?? (hits('watermelon') ? 'watermelon-frenzy' : hits('fruit') ? 'fruit-frenzy' : 'promo-sale')

  const contentEntries: BlockEntry[] = [sampleEntry(context, 'HomeBanner', 'promoBanner')]
  if (hits('frenzy')) {
    contentEntries.push(sampleEntry(context, 'HomeTodayFrenzy', 'todayFrenzy'))
  }
  if (hits('iconGrid')) {
    contentEntries.push(sampleEntry(context, 'HomeIconGrid', 'iconGrid'))
  }
  contentEntries.push(sampleEntry(context, 'ProductWaterfall', 'productWaterfall'))

  return {
    $schema: '../../../packages/page/schema/page.schema.json',
    id: toKebabCase(pageId),
    title,
    dsVersion: '0.1.0',
    template: { type: 'secondary', props: { header: 'standard', title, showCart: true, showShare: true } },
    slots: { content: contentEntries },
  }
}

/** 从 E_ASSET_MISSING 的消息里取出模型写的资源名（消息由 validate.ts 生成：「找不到资源：<路径>」） */
const ASSET_MISSING_MESSAGE = /找不到资源：(.+)$/

/**
 * 把校验错误整理成"回传给模型的修复清单"（C1 第 3 条：错误逐条回传）。
 * 接手 T15 修复：传入可用图片清单时，E_ASSET_MISSING 这一条后面附上同目录（或按关键词最接近的）最多
 * `ASSET_CANDIDATE_LIMIT` 个可用路径——T15 首次执行里只回传「找不到资源：xxx」，模型 3 轮都改不对。
 */
export function formatIssuesForModel(issues: Issue[], assets: readonly AIAssetInfo[] = []): string[] {
  return issues
    .filter((issue) => issue.level === 'error')
    .map((issue) => {
      const line = `- [${issue.code}] ${issue.path || '/'}：${issue.message}${issue.hint ? `（${issue.hint}）` : ''}`
      if (issue.code !== 'E_ASSET_MISSING' || assets.length === 0) return line
      const missing = ASSET_MISSING_MESSAGE.exec(issue.message)?.[1]?.trim()
      if (!missing) return line
      const candidates = findAssetCandidates(missing, assets, ASSET_CANDIDATE_LIMIT)
      if (candidates.length === 0) return line
      return `${line}\n  可用候选（只能从这里或「可用图片」清单里选，写成 {"$asset": "<路径>"}；都不合适且字段可选就不传）：${candidates.join('、')}`
    })
}

/**
 * 完整生成管道（阶段 4–5 修复波 Track 6，评审 C1）。
 *
 * 流程：
 * 1. `llmCaller` 或 DeepSeek 配置（D-1），二者都没有 → 明确标注的离线兜底（`fromLLM: false`；
 *    评审 C1 第 5 条：不得宣称生成成功）；有密钥没模型名 → 抛 `LLMConfigError`（不写死默认模型）；
 * 2. 每轮：把"上一轮的错误清单"逐条拼进用户提示词 → 调模型 → 解析 JSON → 结构规整 → 校验；
 * 3. 校验通过即返回；3 轮后仍有错误 → `failures` 里带上完整清单，命令行据此非 0 退出。
 */
export async function generatePage(requirement: string, options: GeneratePageOptions = {}): Promise<GenerateResult> {
  const contentDir = options.contentDir ?? join(REPO_ROOT, 'content')
  // 可用图片清单与资源校验读同一个内容目录（接手 T15 修复）
  const context = options.context ?? loadAIContext(options.manifestDir, contentDir)
  const registry: ContractRegistry = { blocks: blockContracts, templates: templateContracts }
  const content = loadContent(contentDir)
  const tokenManifest = loadLiteTokenManifest()
  const maxRounds = Math.max(1, options.maxRounds ?? options.maxHealAttempts ?? 3)
  const diagnostics: string[] = []
  const corrections: string[] = []
  const report = options.onProgress ?? (() => {})

  let envConfig: DeepSeekConfig | undefined
  if (!options.llmCaller) {
    const resolved = resolveDeepSeekConfig(options.env ?? loadLlmEnv(REPO_ROOT))
    if (resolved.kind === 'invalid') throw new LLMConfigError(resolved.message)
    if (resolved.kind === 'ready') envConfig = resolved.config
  }
  const caller: LLMCaller | undefined = options.llmCaller ?? (envConfig ? createDeepSeekCaller(envConfig) : undefined)

  // —— 离线兜底（没有大模型可用）——
  if (!caller) {
    diagnostics.push(
      '未使用大模型：没有找到 DEEPSEEK_API_KEY（环境变量或仓库根目录 .env.local）。' +
        '本次生成走的是离线的关键词规则兜底，只保证结构合法，动作全部是提示性 toast，不代表真实交互——不要把它当作大模型生成结果。',
    )
    report('[离线兜底] 没有 DeepSeek 配置，改用关键词规则生成（未使用大模型）')
    const repaired = repairPageConfig(
      generatePageByIntent(requirement, context, { id: options.id, title: options.title }),
      context,
      registry,
    )
    const issues = validatePage(repaired.page, registry, content, tokenManifest)
    return {
      page: repaired.page,
      healingRounds: 0,
      issues,
      fromLLM: false,
      diagnostics: [...diagnostics, ...repaired.diagnostics],
      corrections: [...corrections, ...repaired.corrections],
      failures: issues.filter((i) => i.level === 'error').map((i) => ({ code: i.code, path: i.path, message: i.message })),
    }
  }

  if (context.missingManifests && context.missingManifests.length > 0) {
    diagnostics.push(
      `没有读到清单 ${context.missingManifests.join('、')}：提示词里缺参数定义、使用规则或组件清单（先运行 pnpm manifest）`,
    )
  }
  const systemPrompt = buildSystemPrompt(context)
  let lastErrors: Issue[] = []
  let page: PageConfig | undefined
  let issues: Issue[] = []
  let rounds = 0

  for (let round = 1; round <= maxRounds; round++) {
    rounds = round
    const errorList = round === 1 ? [] : formatIssuesForModel(lastErrors, context.assets)
    const userPrompt = buildUserPrompt(requirement, { id: options.id, title: options.title, templateType: options.templateType }, errorList)
    report(`[大模型] 第 ${round}/${maxRounds} 轮：${envConfig ? envConfig.label : '注入的调用器'}${round > 1 ? `（携带 ${errorList.length} 条校验错误）` : ''}`)

    let response: string
    try {
      response = await caller(systemPrompt, userPrompt)
    } catch (error) {
      const message = safeErrorMessage(error, envConfig?.apiKey)
      diagnostics.push(`第 ${round} 轮调用大模型失败：${message}`)
      lastErrors = [{ code: 'E_LLM_CALL', level: 'error', path: '', message: `调用大模型失败：${message}` }]
      continue
    }

    let raw: unknown
    try {
      raw = parseModelJson(response)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      diagnostics.push(`第 ${round} 轮模型输出无法解析为 JSON：${message}`)
      lastErrors = [{ code: 'E_LLM_JSON', level: 'error', path: '', message: `模型输出不是合法 JSON：${message}` }]
      continue
    }

    const repaired = repairPageConfig(raw, context, registry)
    page = repaired.page
    corrections.push(...repaired.corrections)
    diagnostics.push(...repaired.diagnostics)
    issues = validatePage(page, registry, content, tokenManifest)
    lastErrors = issues.filter((i) => i.level === 'error')
    if (lastErrors.length === 0) break
  }

  // 一轮都没拿到页面（调用/解析全部失败）时，返回一个空壳页面 + 明确的错误清单
  if (!page) {
    page = { $schema: '../../../packages/page/schema/page.schema.json', id: toKebabCase(options.id ?? 'generated-page'), title: options.title ?? '新建页面', dsVersion: '0.1.0', template: { type: 'secondary', props: {} }, slots: { content: [] } } as PageConfig
    issues = lastErrors
  }

  return {
    page,
    healingRounds: rounds,
    issues,
    fromLLM: true,
    model: envConfig?.label ?? 'injected-caller',
    diagnostics,
    corrections,
    failures: issues.filter((i) => i.level === 'error').map((i) => ({ code: i.code, path: i.path, message: i.message })),
  }
}
