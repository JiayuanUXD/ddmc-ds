import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { blockContracts, templateContracts } from '@ddmc-ds/blocks/contracts'
import { loadLiteTokenManifest } from '@ddmc-ds/tokens/manifest'
import type { ContractRegistry, Issue, PageConfig, BlockEntry } from '../core.js'
import { validatePage } from '../core.js'
import { loadContent } from '../node.js'
import { loadAIContext, type AIContext } from './context.js'
import { buildSystemPrompt, buildUserPrompt } from './prompt.js'

export interface GeneratePageOptions {
  id?: string
  title?: string
  templateType?: 'primary' | 'secondary'
  maxHealAttempts?: number
  manifestDir?: string
  contentDir?: string
  context?: AIContext
  llmCaller?: (systemPrompt: string, userPrompt: string) => Promise<string>
}

export interface GenerateResult {
  page: PageConfig
  healingRounds: number
  issues: Issue[]
  fromLLM: boolean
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

/**
 * 自愈修复循环：自动修正页面配置中常见的标识符、插槽位置、未知楼层、失效动作等问题，
 * 直到 validatePage 中不再含有 error 级别问题或达到最大尝试次数。
 */
export function healPageConfig(
  rawPage: unknown,
  context: AIContext,
  registry: ContractRegistry,
  content: ReturnType<typeof loadContent>,
  tokenManifest?: ReturnType<typeof loadLiteTokenManifest>,
  maxAttempts: number = 3,
): { page: PageConfig; healingRounds: number; issues: Issue[] } {
  let candidate: any = typeof rawPage === 'object' && rawPage !== null ? JSON.parse(JSON.stringify(rawPage)) : {}
  let rounds = 0

  for (let attempt = 0; attempt <= maxAttempts; attempt++) {
    rounds = attempt
    // 基础骨架与元数据自愈规范
    if (!candidate.$schema) {
      candidate.$schema = '../../../packages/page/schema/page.schema.json'
    }
    if (!candidate.dsVersion) {
      candidate.dsVersion = '0.1.0'
    }
    if (!candidate.id || typeof candidate.id !== 'string') {
      candidate.id = 'generated-page'
    } else {
      candidate.id = toKebabCase(candidate.id)
    }
    if (!candidate.title || typeof candidate.title !== 'string') {
      candidate.title = '新建页面'
    }

    // 模板自愈
    if (!candidate.template || typeof candidate.template !== 'object') {
      candidate.template = {
        type: 'secondary',
        props: { header: 'standard', title: candidate.title, showCart: false, showShare: false },
      }
    } else {
      const tType = candidate.template.type
      if (!registry.templates[tType]) {
        candidate.template.type = 'secondary'
        candidate.template.props = {
          header: 'standard',
          title: candidate.title,
          showCart: false,
          showShare: false,
        }
      }
    }

    // 插槽与楼层条目自愈
    if (!candidate.slots || typeof candidate.slots !== 'object') {
      candidate.slots = { content: [] }
    }
    if (!Array.isArray(candidate.slots.content)) {
      candidate.slots.content = []
    }

    const footerBlockTypes = new Set(['BottomActionBar', 'CartSettleBar', 'CheckoutPayBar'])
    const usedBlockIds = new Set<string>()

    // 收集所有插槽中的楼层条目
    const contentList: BlockEntry[] = []
    const footerList: BlockEntry[] = []

    const processEntries = (entries: any[]) => {
      for (const entry of entries) {
        if (!entry || typeof entry !== 'object') continue

        // 1. 楼层类型匹配
        let blockType = entry.type
        if (!registry.blocks[blockType]) {
          // 尝试大小写不敏感匹配
          const matched = Object.keys(registry.blocks).find((k) => k.toLowerCase() === String(blockType).toLowerCase())
          if (matched) {
            blockType = matched
          } else {
            // 未知楼层，忽略
            continue
          }
        }

        const contract = registry.blocks[blockType]

        // 2. 楼层 ID 归一化与排重
        let blockId = entry.id ? toCamelCase(String(entry.id)) : toCamelCase(blockType)
        let uniqueId = blockId
        let counter = 1
        while (usedBlockIds.has(uniqueId)) {
          counter++
          uniqueId = `${blockId}${counter}`
        }
        usedBlockIds.add(uniqueId)

        // 3. 入参 props 自愈
        let props = entry.props
        if (!props || typeof props !== 'object' || Array.isArray(props)) {
          props = JSON.parse(JSON.stringify(contract.variants?.[0]?.props ?? {}))
        }

        // 4. 事件与动作自愈
        let on = entry.on
        if (on && typeof on === 'object') {
          const validEvents = new Set((contract.events ?? []).map((e) => e.name))
          const healedOn: Record<string, any[]> = {}
          for (const [eventName, actions] of Object.entries(on)) {
            if (validEvents.has(eventName) && Array.isArray(actions)) {
              healedOn[eventName] = actions.map((act) => {
                if (act && typeof act === 'object' && act.action) {
                  return act
                }
                return { action: 'toast', text: '操作成功' }
              })
            }
          }
          on = Object.keys(healedOn).length > 0 ? healedOn : undefined
        }

        const healedEntry: BlockEntry = {
          id: uniqueId,
          type: blockType,
          props,
          ...(on ? { on } : {}),
        }

        if (footerBlockTypes.has(blockType)) {
          footerList.push(healedEntry)
        } else {
          contentList.push(healedEntry)
        }
      }
    }

    for (const [slotKey, list] of Object.entries(candidate.slots)) {
      if (Array.isArray(list)) {
        processEntries(list)
      }
    }

    candidate.slots = {
      content: contentList,
      ...(footerList.length > 0 ? { footer: footerList } : {}),
    }

    // 运行 validatePage 进行校验
    const issues = validatePage(candidate, registry, content, tokenManifest)
    const errorCount = issues.filter((i) => i.level === 'error').length

    if (errorCount === 0 || attempt === maxAttempts) {
      return {
        page: candidate as PageConfig,
        healingRounds: rounds,
        issues,
      }
    }
  }

  const finalIssues = validatePage(candidate, registry, content, tokenManifest)
  return {
    page: candidate as PageConfig,
    healingRounds: rounds,
    issues: finalIssues,
  }
}

/**
 * 意图驱动生成器（Rule-Based Intent Generator）。
 * 根据自然语言中的行业与场景关键词，自动选择最优骨架与楼层序列组合。
 */
export function generatePageByIntent(
  requirement: string,
  context: AIContext,
  options?: { id?: string; title?: string },
): PageConfig {
  const req = requirement.toLowerCase()
  let title = options?.title
  let pageId = options?.id

  // 1. 意图分类与推断
  if (req.includes('分类') || req.includes('类目')) {
    title = title ?? '分类导购'
    pageId = pageId ?? 'category-showcase'
    return {
      $schema: '../../../packages/page/schema/page.schema.json',
      id: toKebabCase(pageId),
      title,
      dsVersion: '0.1.0',
      template: {
        type: 'primary',
        props: { activeTab: 'category', header: 'standard', showTabBar: true },
      },
      slots: {
        content: [
          {
            id: 'categoryHeader',
            type: 'CategoryHeader',
            props: JSON.parse(JSON.stringify(context.blocks.CategoryHeader?.sampleProps ?? {})),
            on: {
              searchPress: [{ action: 'toast', text: '前往搜索' }],
            },
          },
          {
            id: 'categoryView',
            type: 'CategoryView',
            props: JSON.parse(JSON.stringify(context.blocks.CategoryView?.sampleProps ?? {})),
            on: {
              itemPress: [{ action: 'toast', text: '查看商品详情' }],
              addCart: [{ action: 'toast', text: '已加入购物车' }],
            },
          },
        ],
      },
    }
  }

  if (req.includes('购物车') || req.includes('结算清单')) {
    title = title ?? '购物车'
    pageId = pageId ?? 'cart-showcase'
    return {
      $schema: '../../../packages/page/schema/page.schema.json',
      id: toKebabCase(pageId),
      title,
      dsVersion: '0.1.0',
      template: {
        type: 'primary',
        props: { activeTab: 'cart', header: 'standard', showTabBar: true },
      },
      slots: {
        content: [
          {
            id: 'cartHeader',
            type: 'CartHeader',
            props: JSON.parse(JSON.stringify(context.blocks.CartHeader?.sampleProps ?? {})),
            on: {
              sitePress: [{ action: 'toast', text: '切换站点' }],
            },
          },
          {
            id: 'cartItemGroup',
            type: 'CartItemGroup',
            props: JSON.parse(JSON.stringify(context.blocks.CartItemGroup?.sampleProps ?? {})),
            on: {
              itemPress: [{ action: 'toast', text: '查看商品' }],
            },
          },
        ],
        footer: [
          {
            id: 'cartSettleBar',
            type: 'CartSettleBar',
            props: JSON.parse(JSON.stringify(context.blocks.CartSettleBar?.sampleProps ?? {})),
            on: {
              settle: [{ action: 'toast', text: '前往结算' }],
            },
          },
        ],
      },
    }
  }

  if (req.includes('我的') || req.includes('个人中心') || req.includes('会员')) {
    title = title ?? '个人中心'
    pageId = pageId ?? 'profile-showcase'
    return {
      $schema: '../../../packages/page/schema/page.schema.json',
      id: toKebabCase(pageId),
      title,
      dsVersion: '0.1.0',
      template: {
        type: 'primary',
        props: { activeTab: 'mine', header: 'none', showTabBar: true },
      },
      slots: {
        content: [
          {
            id: 'profileHeader',
            type: 'ProfileHeader',
            props: JSON.parse(JSON.stringify(context.blocks.ProfileHeader?.sampleProps ?? {})),
            on: {
              settingPress: [{ action: 'toast', text: '设置中心' }],
            },
          },
          {
            id: 'profileOrderBelt',
            type: 'ProfileOrderBelt',
            props: JSON.parse(JSON.stringify(context.blocks.ProfileOrderBelt?.sampleProps ?? {})),
            on: {
              orderTypePress: [{ action: 'toast', text: '查看订单' }],
            },
          },
          {
            id: 'profileServiceGrid',
            type: 'ProfileServiceGrid',
            props: JSON.parse(JSON.stringify(context.blocks.ProfileServiceGrid?.sampleProps ?? {})),
            on: {
              itemPress: [{ action: 'toast', text: '打开服务' }],
            },
          },
        ],
      },
    }
  }

  if (req.includes('提单') || req.includes('确认订单')) {
    title = title ?? '确认订单'
    pageId = pageId ?? 'checkout-showcase'
    return {
      $schema: '../../../packages/page/schema/page.schema.json',
      id: toKebabCase(pageId),
      title,
      dsVersion: '0.1.0',
      template: {
        type: 'secondary',
        props: { header: 'standard', title, showCart: false, showShare: false },
      },
      slots: {
        content: [
          {
            id: 'checkoutAddressDelivery',
            type: 'CheckoutAddressDelivery',
            props: JSON.parse(JSON.stringify(context.blocks.CheckoutAddressDelivery?.sampleProps ?? {})),
            on: {
              addressPress: [{ action: 'toast', text: '选择地址' }],
            },
          },
          {
            id: 'cartItemGroup',
            type: 'CartItemGroup',
            props: JSON.parse(JSON.stringify(context.blocks.CartItemGroup?.sampleProps ?? {})),
          },
          {
            id: 'priceEstimate',
            type: 'PriceEstimate',
            props: JSON.parse(JSON.stringify(context.blocks.PriceEstimate?.sampleProps ?? {})),
          },
        ],
        footer: [
          {
            id: 'checkoutPayBar',
            type: 'CheckoutPayBar',
            props: JSON.parse(JSON.stringify(context.blocks.CheckoutPayBar?.sampleProps ?? {})),
            on: {
              payPress: [{ action: 'toast', text: '发起支付' }],
            },
          },
        ],
      },
    }
  }

  // 默认：活动/大促/生鲜专场页面（二级页骨架 + 横幅 + 秒杀金刚区 + 双列商品瀑布流）
  title = title ?? (req.includes('西瓜') ? '时令西瓜大促专场' : req.includes('水果') ? '时令生鲜水果节' : '特惠大促专场')
  pageId = pageId ?? (req.includes('西瓜') ? 'watermelon-frenzy' : req.includes('水果') ? 'fruit-frenzy' : 'promo-sale')

  const contentEntries: BlockEntry[] = [
    {
      id: 'promoBanner',
      type: 'HomeBanner',
      props: JSON.parse(JSON.stringify(context.blocks.HomeBanner?.sampleProps ?? {})),
      on: {
        bannerPress: [{ action: 'toast', text: '查看大促会场' }],
      },
    },
  ]

  // 如果提及秒杀、疯抢、特惠，插入今日疯抢楼层
  if (req.includes('秒杀') || req.includes('抢购') || req.includes('大促') || req.includes('疯抢') || req.includes('特惠')) {
    contentEntries.push({
      id: 'todayFrenzy',
      type: 'HomeTodayFrenzy',
      props: JSON.parse(JSON.stringify(context.blocks.HomeTodayFrenzy?.sampleProps ?? {})),
      on: {
        itemPress: [{ action: 'toast', text: '查看抢购商品' }],
      },
    })
  }

  // 如果提及金刚区、图标、类目导航
  if (req.includes('金刚区') || req.includes('导航') || req.includes('入口')) {
    contentEntries.push({
      id: 'iconGrid',
      type: 'HomeIconGrid',
      props: JSON.parse(JSON.stringify(context.blocks.HomeIconGrid?.sampleProps ?? {})),
      on: {
        iconPress: [{ action: 'toast', text: '跳转分会场' }],
      },
    })
  }

  // 结尾统一加入高品质双列商品瀑布流
  contentEntries.push({
    id: 'productWaterfall',
    type: 'ProductWaterfall',
    props: JSON.parse(JSON.stringify(context.blocks.ProductWaterfall?.sampleProps ?? {})),
    on: {
      itemPress: [{ action: 'toast', text: '查看商品详情' }],
      addCart: [{ action: 'toast', text: '已加入购物车' }],
    },
  })

  return {
    $schema: '../../../packages/page/schema/page.schema.json',
    id: toKebabCase(pageId),
    title,
    dsVersion: '0.1.0',
    template: {
      type: 'secondary',
      props: { header: 'standard', title, showCart: true, showShare: true },
    },
    slots: {
      content: contentEntries,
    },
  }
}

/**
 * 完整页面生成管道：支持规则生成与 LLM 生成，集成上下文注入与轻量自愈循环。
 */
export async function generatePage(requirement: string, options: GeneratePageOptions = {}): Promise<GenerateResult> {
  const context = options.context ?? loadAIContext(options.manifestDir)
  const registry: ContractRegistry = { blocks: blockContracts, templates: templateContracts }
  const content = loadContent(options.contentDir ?? join(REPO_ROOT, 'content'))
  const tokenManifest = loadLiteTokenManifest()

  let rawPage: unknown = null
  let fromLLM = false

  if (options.llmCaller) {
    const sysPrompt = buildSystemPrompt(context)
    const usrPrompt = buildUserPrompt(requirement, { id: options.id, title: options.title })
    try {
      const response = await options.llmCaller(sysPrompt, usrPrompt)
      let cleaned = response.trim()
      if (cleaned.startsWith('```')) {
        cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim()
      }
      rawPage = JSON.parse(cleaned)
      fromLLM = true
    } catch {
      // 降级回退到意图生成器
      rawPage = generatePageByIntent(requirement, context, { id: options.id, title: options.title })
    }
  } else {
    rawPage = generatePageByIntent(requirement, context, { id: options.id, title: options.title })
  }

  // 执行自愈修复循环
  const { page, healingRounds, issues } = healPageConfig(
    rawPage,
    context,
    registry,
    content,
    tokenManifest,
    options.maxHealAttempts ?? 3,
  )

  return {
    page,
    healingRounds,
    issues,
    fromLLM,
  }
}
