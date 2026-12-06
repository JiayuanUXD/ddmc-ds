import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { blockContracts, blockDef, defineBlockContract, templateContracts } from '@ddmc-ds/blocks/contracts'
import { iconNameSchema } from '@ddmc-ds/ui/contracts'
import { ICON_NAMES } from '@ddmc-ds/ui/icon-names'
import { z } from 'zod'
import { loadLiteTokenManifest } from '@ddmc-ds/tokens/manifest'
import { loadContent } from '../src/node.js'
import { validatePage } from '../src/core.js'
import { BLOCK_RULES_EXCERPT_LIMIT, loadAIContext, rulesExcerpt } from '../src/ai/context.js'
import { SYSTEM_PROMPT_MAX_CHARS, buildSystemPrompt, buildUserPrompt, dropDefaultedRequired } from '../src/ai/prompt.js'
import { OFFLINE_KEYWORDS, generatePage, generatePageByIntent, healPageConfig, parseModelJson, repairPageConfig, toCamelCase, toKebabCase } from '../src/ai/generator.js'
import { main as generateMain, parseArgs, writeGeneratedPage } from '../scripts/generate-page.js'
import { main as manifestMain } from '../scripts/manifest.js'
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'

const CONTENT_ROOT = fileURLToPath(new URL('../../../content', import.meta.url))

describe('AI 页面生成：Context 提取器 (context.ts)', () => {
  it('正确加载并提取所有骨架模板、业务楼层与可用动作', () => {
    const context = loadAIContext()

    expect(context.templates).toHaveProperty('primary')
    expect(context.templates).toHaveProperty('secondary')
    expect(context.templates).toHaveProperty('sheet')

    expect(Object.keys(context.blocks).length).toBeGreaterThanOrEqual(30)
    expect(context.blocks).toHaveProperty('HomeBanner')
    expect(context.blocks).toHaveProperty('ProductWaterfall')
    expect(context.blocks).toHaveProperty('CartItemGroup')
    expect(context.blocks).toHaveProperty('CheckoutPayBar')

    expect(context.actions.map((a) => a.action)).toContain('toast')
    expect(context.actions.map((a) => a.action)).toContain('navigate')
    expect(context.actions.map((a) => a.action)).toContain('set')
  })
})

describe('AI 页面生成：Prompt 组装器 (prompt.ts)', () => {
  it('包含规范指令、模板列表、楼层约束与动作清单', () => {
    const context = loadAIContext()
    const prompt = buildSystemPrompt(context)

    expect(prompt).toContain('PageConfig Schema')
    expect(prompt).toContain('kebab-case')
    expect(prompt).toContain('camelCase')
    expect(prompt).toContain('HomeBanner')
    expect(prompt).toContain('ProductWaterfall')
    expect(prompt).toContain('CheckoutPayBar')
    expect(prompt).toContain('footer')

    const userPrompt = buildUserPrompt('西瓜促销', { id: 'watermelon-sale', title: '西瓜大促' })
    expect(userPrompt).toContain('西瓜促销')
    expect(userPrompt).toContain('watermelon-sale')
    expect(userPrompt).toContain('西瓜大促')
  })

  it('每个楼层的上下文都带契约里的事件名与示例入参（评审 C1 第 2 条）', () => {
    const context = loadAIContext()
    const prompt = buildSystemPrompt(context)
    // 事件名一律从清单读：把契约里的事件名拿来逐个核对（不写死任何具体名字）
    for (const info of Object.values(context.blocks)) {
      for (const event of info.events) {
        expect(prompt, `${info.name} 的事件 ${event.name} 没有进提示词`).toContain(event.name)
      }
    }
  })

  it('修复轮把上一轮的错误逐条回传，并明确要求"不许删"（评审 C1 第 3、4 条）', () => {
    const prompt = buildUserPrompt('大促页', { id: 'x' }, ['- [E_BLOCK_UNKNOWN] /slots/content/0/type：楼层类型不存在'])
    expect(prompt).toContain('E_BLOCK_UNKNOWN')
    expect(prompt).toContain('/slots/content/0/type')
    expect(prompt).toContain('不要通过删除楼层')
  })
})

describe('AI 页面生成：命名工具函数', () => {
  it('toKebabCase 规范转换', () => {
    expect(toKebabCase('Summer_Fresh_2026!')).toBe('summer-fresh-2026')
    expect(toKebabCase('product-detail')).toBe('product-detail')
    expect(toKebabCase('  --hello--world--  ')).toBe('hello-world')
  })

  it('toCamelCase 规范转换', () => {
    expect(toCamelCase('home-banner')).toBe('homeBanner')
    expect(toCamelCase('Product_waterfall_list')).toBe('productWaterfallList')
    expect(toCamelCase('123abc')).toBe('item123abc')
  })
})

describe('AI 页面生成：模型输出解析', () => {
  it('剥掉 ```json 围栏', () => {
    expect(parseModelJson('```json\n{"a":1}\n```')).toEqual({ a: 1 })
  })

  it('容忍前后有说明文字', () => {
    expect(parseModelJson('好的，这是配置：\n{"a":{"b":2}}\n希望有帮助')).toEqual({ a: { b: 2 } })
  })

  it('拿不到 JSON 时抛错（交给调用方回传重试，不静默兜底）', () => {
    expect(() => parseModelJson('抱歉，我无法完成')).toThrow(/找不到合法 JSON/)
  })
})

describe('AI 页面生成：结构规整（不删除任何内容）', () => {
  const registry = { blocks: blockContracts, templates: templateContracts }
  const content = loadContent(CONTENT_ROOT)
  const tokenManifest = loadLiteTokenManifest()
  const context = loadAIContext()

  const corruptedInput = {
    id: 'My_Summer_Sale!',
    title: '测试页面',
    template: { type: 'unknown_template', props: {} },
    slots: {
      content: [
        { id: 'banner_header_item', type: 'homebanner', props: null },
        {
          id: 'pay_bar',
          type: 'CheckoutPayBar',
          props: {},
          on: {
            invalidEvent: [{ action: 'toast', text: 'hi' }],
            payPress: [{ action: 'toast', text: 'ok' }],
          },
        },
        { id: 'fake_block', type: 'DoesNotExistBlock', props: {} },
      ],
    },
  }

  it('规则化修正照做（id 归一、未知骨架回退、吸底栏挪插槽），并逐条记录为警告', () => {
    const repaired = repairPageConfig(corruptedInput, context, registry)

    expect(repaired.page.id).toBe('my-summer-sale')
    expect(repaired.page.template.type).toBe('secondary')
    const contentTypes = repaired.page.slots.content?.map((b) => b.type)
    const footerTypes = repaired.page.slots.footer?.map((b) => b.type)
    expect(contentTypes).toContain('HomeBanner')
    expect(contentTypes).not.toContain('CheckoutPayBar')
    expect(footerTypes).toContain('CheckoutPayBar')
    expect(repaired.page.slots.content?.[0]?.id).toBe('bannerHeaderItem')

    expect(repaired.corrections.join('\n')).toContain('my-summer-sale')
    expect(repaired.corrections.join('\n')).toContain('footer')
  })

  it('未知楼层与未知事件被原样保留并登记诊断，绝不静默删除（评审 C1 第 4 条）', () => {
    const repaired = repairPageConfig(corruptedInput, context, registry)

    expect(repaired.page.slots.content?.map((b) => b.type)).toContain('DoesNotExistBlock')
    const payBar = repaired.page.slots.footer?.[0] as { on?: Record<string, unknown> } | undefined
    expect(Object.keys(payBar?.on ?? {})).toContain('invalidEvent')

    const notes = repaired.diagnostics.join('\n')
    expect(notes).toContain('DoesNotExistBlock')
    expect(notes).toContain('invalidEvent')
  })

  it('healPageConfig 兼容入口：只做规整 + 校验一次，不再"删到通过"', () => {
    const healed = healPageConfig(corruptedInput, context, registry, content, tokenManifest, 3)
    expect(healed.healingRounds).toBe(0)
    expect(healed.page.slots.content?.map((b) => b.type)).toContain('DoesNotExistBlock')
    // 未知楼层仍然会让校验报错——这是"交给人/大模型处理"，不是"自愈成功"
    expect(healed.issues.some((i) => i.level === 'error')).toBe(true)
  })
})

describe('AI 页面生成：离线关键词兜底（不是 AI）', () => {
  const registry = { blocks: blockContracts, templates: templateContracts }
  const content = loadContent(CONTENT_ROOT)
  const tokenManifest = loadLiteTokenManifest()

  const prompts = [
    '创建一个大促生鲜专场页面，包含顶部红色大促横幅、时令西瓜秒杀以及双列商品流',
    '生鲜商品分类大厅与二级类目',
    '购物车结算清单与失效商品管理',
    '确认订单与提单结算',
    '个人中心与会员权益',
  ]

  it('没有配置大模型时明确标注"未使用大模型"，并且不说"生成成功"（评审 C1 第 5 条）', async () => {
    const result = await generatePage(prompts[0]!, { env: {} })
    expect(result.fromLLM).toBe(false)
    expect(result.model).toBeUndefined()
    expect(result.diagnostics.join('\n')).toContain('未使用大模型')
  })

  it('离线兜底用的每一个事件名都真实存在于该楼层的契约里（评审 C1 第 6 条）', async () => {
    for (const prompt of prompts) {
      const result = await generatePage(prompt, { env: {} })
      const entries = [...(result.page.slots.content ?? []), ...(result.page.slots.footer ?? [])]
      expect(entries.length).toBeGreaterThan(0)
      for (const entry of entries) {
        const contract = blockContracts[entry.type as keyof typeof blockContracts]
        expect(contract, `${prompt}：楼层 ${entry.type} 不在契约里`).toBeTruthy()
        const declared = new Set((contract!.events ?? []).map((e) => e.name))
        for (const eventName of Object.keys(entry.on ?? {})) {
          expect(declared.has(eventName), `${prompt}：${entry.type} 用了契约里没有的事件 ${eventName}`).toBe(true)
        }
      }
    }
  })

  it('离线兜底生成的页面也能通过全量校验（含图标名与设计变量路径）', async () => {
    const result = await generatePage(prompts[0]!, { env: {} })
    const errors = validatePage(result.page, registry, content, tokenManifest).filter((i) => i.level === 'error')
    expect(errors).toHaveLength(0)
  })
})

describe('AI 页面生成：携带错误重试的自愈循环（评审 C1 第 3、6 条）', () => {
  const registry = { blocks: blockContracts, templates: templateContracts }
  const content = loadContent(CONTENT_ROOT)
  const tokenManifest = loadLiteTokenManifest()
  const context = loadAIContext()
  const bannerProps = context.blocks.HomeBanner!.sampleProps
  const bannerEvent = context.blocks.HomeBanner!.events[0]!.name

  const basePage = (on: Record<string, unknown>) => ({
    id: 'autumn-harvest',
    title: '金秋丰收节',
    template: { type: 'secondary', props: { header: 'standard', title: '金秋丰收节' } },
    slots: { content: [{ id: 'promoBanner', type: 'HomeBanner', props: bannerProps, on }] },
  })

  it('第一轮的事件名写错 → 错误被回传给模型 → 第二轮改对后通过', async () => {
    const prompts: string[] = []
    const caller = async (_system: string, user: string) => {
      prompts.push(user)
      if (prompts.length === 1) {
        return JSON.stringify(basePage({ 这个事件不存在: [{ action: 'toast', text: 'x' }] }))
      }
      // 接手整修 B：第二轮的正确写法要带真实动作（只弹 toast 现在报 E_TOAST_ONLY，P9）
      return JSON.stringify(basePage({ [bannerEvent]: [{ action: 'navigate', to: '大促会场' }, { action: 'toast', text: '查看大促会场' }] }))
    }

    const result = await generatePage('金秋丰收大促', { llmCaller: caller, id: 'autumn-harvest' })

    expect(result.fromLLM).toBe(true)
    expect(result.model).toBe('injected-caller')
    expect(result.healingRounds).toBe(2)
    expect(prompts).toHaveLength(2)
    // 第二轮的用户提示词里带着第一轮的具体错误，且明确要求不许删
    expect(prompts[1]).toContain('这个事件不存在')
    expect(prompts[1]).toContain('不要通过删除楼层')
    expect(result.failures).toHaveLength(0)
    expect(result.page.id).toBe('autumn-harvest')
    expect(validatePage(result.page, registry, content, tokenManifest).filter((i) => i.level === 'error')).toHaveLength(0)
  })

  it('模型输出不是 JSON 时也算一轮失败，并把失败原因回传', async () => {
    const prompts: string[] = []
    const caller = async (_system: string, user: string) => {
      prompts.push(user)
      if (prompts.length === 1) return '抱歉，我做不到'
      return JSON.stringify(basePage({ [bannerEvent]: [{ action: 'navigate', to: '大促会场' }] }))
    }
    const result = await generatePage('金秋丰收大促', { llmCaller: caller })
    expect(result.healingRounds).toBe(2)
    expect(prompts[1]).toContain('JSON')
    expect(result.diagnostics.join('\n')).toContain('无法解析为 JSON')
  })

  it('未知楼层被报告而不是被删除；3 轮之后仍有错误就带出完整清单（评审 C1 第 3、4 条）', async () => {
    const caller = async () =>
      JSON.stringify({
        id: 'bad-page',
        title: '坏页面',
        template: { type: 'secondary', props: { header: 'standard', title: '坏页面' } },
        slots: { content: [{ id: 'ghost', type: 'NotARealBlock', props: {} }] },
      })

    const result = await generatePage('随便什么页面', { llmCaller: caller, maxRounds: 3 })

    expect(result.healingRounds).toBe(3)
    expect(result.page.slots.content?.map((b) => b.type)).toContain('NotARealBlock')
    expect(result.diagnostics.join('\n')).toContain('NotARealBlock')
    expect(result.failures.length).toBeGreaterThan(0)
    expect(result.failures.some((f) => f.path.includes('/type') || f.message.includes('NotARealBlock'))).toBe(true)
  })

  it('调用大模型直接抛错时也结束为非 0（failures 里有 E_LLM_CALL）', async () => {
    const caller = async () => {
      throw new Error('网络不通')
    }
    const result = await generatePage('任意页面', { llmCaller: caller, maxRounds: 2 })
    expect(result.failures.some((f) => f.code === 'E_LLM_CALL')).toBe(true)
    expect(result.diagnostics.join('\n')).toContain('网络不通')
  })
})

// 接手 T9：原来借 ProfileServiceGrid 的 items[].icon（IconName）做探针；重做后「我的」页的订单、服务入口改用素材图（image），
// 楼层里已经没有 IconName 字段。校验器本身（validate.ts 的 E_ICON_NAME，按契约里 iconNameSchema 的标记查）不变，
// 这里改用测试里现场定义的探针楼层 IconProbe（items[].icon 用 iconNameSchema），两条断言原样保留。
const iconProbeContract = defineBlockContract(
  blockDef({
    name: 'IconProbe',
    label: '图标名校验探针（仅测试）',
    version: '1.0.0',
    status: 'draft',
    summary: '只在本测试里注册，用来检查 E_ICON_NAME',
    source: 'packages/page/test/ai-generate.test.ts',
    props: z.object({
      items: z
        .array(
          z.object({
            id: z.string().meta({ label: 'ID' }),
            label: z.string().meta({ label: '文案' }),
            icon: iconNameSchema().meta({ label: '图标名称' }),
          }),
        )
        .meta({ label: '条目' }),
    }),
    slots: ['content'],
  }),
)

describe('页面生成：图标名在 node 端做存在性校验（评审 I6 第 3 条）', () => {
  const registry = { blocks: { ...blockContracts, IconProbe: iconProbeContract }, templates: templateContracts }
  const content = loadContent(CONTENT_ROOT)
  const tokenManifest = loadLiteTokenManifest()

  const pageWithIcons = (icon: string) =>
    ({
      id: 'icon-check',
      title: '图标校验',
      dsVersion: '0.1.0',
      template: { type: 'secondary', props: { header: 'standard', title: '图标校验' } },
      slots: {
        content: [
          {
            id: 'services',
            type: 'IconProbe',
            props: {
              items: [{ id: 'coupon', label: '优惠券', icon }],
            },
          },
        ],
      },
    }) as never

  it('真实存在的图标名通过校验', () => {
    const realIcon = ICON_NAMES[0]!
    const issues = validatePage(pageWithIcons(realIcon), registry, content, tokenManifest)
    expect(issues.filter((i) => i.code === 'E_ICON_NAME')).toHaveLength(0)
  })

  it('不存在的图标名报 E_ICON_NAME，并指出具体位置', () => {
    const issues = validatePage(pageWithIcons('NotARealIcon'), registry, content, tokenManifest)
    const iconIssues = issues.filter((i) => i.code === 'E_ICON_NAME')
    expect(iconIssues).toHaveLength(1)
    expect(iconIssues[0]!.path).toBe('/slots/content/0/props/items/0/icon')
    expect(iconIssues[0]!.message).toContain('NotARealIcon')
  })
})

describe('页面生成命令行：覆盖守卫（评审 I6）', () => {
  it('--output 不再顺带开启写入', () => {
    const args = parseArgs(['生成一个购物车页', '--output', 'cart'])
    expect(args.outputId).toBe('cart')
    expect(args.write).toBe(false)
  })

  it('目标页面已存在时拒绝写入，除非显式 --force', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ddmc-generate-'))
    mkdirSync(join(dir, 'pages', 'cart'), { recursive: true })
    const file = join(dir, 'pages', 'cart', 'page.json')
    writeFileSync(file, '{"id":"cart","title":"原有购物车"}', 'utf8')

    const page = { id: 'cart', title: '新的购物车' } as never
    const refused = writeGeneratedPage(dir, page, false)
    expect(refused.ok).toBe(false)
    expect(refused.reason).toContain('--force')
    expect(readFileSync(file, 'utf8')).toContain('原有购物车')

    const forced = writeGeneratedPage(dir, page, true)
    expect(forced.ok).toBe(true)
    expect(readFileSync(file, 'utf8')).toContain('新的购物车')
  })
})

// ── 接手 T6（D-1、复验收次要-4、评审 C1 第 2 条）──────────────────────────────
// 全部离线：env 一律显式注入（{} 或假密钥），不读仓库 .env.local，不发任何网络请求。
const FAKE_KEY = 'sk-test-not-a-real-key'
const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

function captureOut() {
  const lines: string[] = []
  return {
    lines,
    out: { log: (...a: unknown[]) => lines.push(a.map(String).join(' ')), error: (...a: unknown[]) => lines.push(a.map(String).join(' ')) } as unknown as Console,
  }
}

describe('页面生成命令行：不冒称 AI 生成（复验收次要-4）', () => {
  it('离线时第一行以「[页面生成]」开头，全部输出不含「AI 生成」「[生成成功]」，含「未使用大模型」', async () => {
    const { lines, out } = captureOut()
    const code = await generateMain(['生成一个订单详情页，展示配送状态、骑手信息和订单商品清单'], out, {})
    expect(code).toBe(0)
    expect(lines[0]!.startsWith('[页面生成]')).toBe(true)
    const all = lines.join('\n')
    expect(all).not.toContain('AI 生成')
    expect(all).not.toContain('[生成成功]')
    expect(all).toContain('未使用大模型')
  }, 30000)

  it('有 DEEPSEEK_API_KEY、没有 DEEPSEEK_MODEL → 返回 1，输出「[配置错误]」且不含密钥', async () => {
    const { lines, out } = captureOut()
    const code = await generateMain(['任意页面'], out, { DEEPSEEK_API_KEY: FAKE_KEY })
    expect(code).toBe(1)
    const all = lines.join('\n')
    expect(all).toContain('[配置错误]')
    expect(all).toContain('DEEPSEEK_MODEL')
    expect(all).not.toContain(FAKE_KEY)
  }, 30000)
})

describe('离线兜底关键词只有一份（T15 据此选描述）', () => {
  const EXPECTED = ['分类', '类目', '购物车', '结算清单', '我的', '个人中心', '会员', '提单', '确认订单', '西瓜', '水果', '秒杀', '抢购', '大促', '疯抢', '特惠', '金刚区', '导航', '入口']

  it('OFFLINE_KEYWORDS 按集合等于离线兜底用到的 19 个词', () => {
    expect(new Set(OFFLINE_KEYWORDS)).toEqual(new Set(EXPECTED))
    expect(OFFLINE_KEYWORDS).toHaveLength(EXPECTED.length)
  })

  it('generator.ts 源码里不再有 req.includes(\'…\') 字面量（关键词只从常量走）', () => {
    const src = readFileSync(fileURLToPath(new URL('../src/ai/generator.ts', import.meta.url)), 'utf8')
    expect(src).not.toContain("req.includes('")
  })

  it('T15 的 3 条描述不含任何离线关键词', () => {
    const t15 = [
      '生成一个订单详情页，展示配送状态、骑手信息和订单商品清单',
      '生成一个搜索结果页：顶部是搜索框，下面按销量排列的双列商品流',
      '生成一个积分商城页：顶部显示积分余额和签到按钮，下面是可兑换的商品列表',
    ]
    for (const d of t15) for (const k of OFFLINE_KEYWORDS) expect(d.includes(k), `「${d}」含关键词「${k}」`).toBe(false)
  })
})

describe('使用规则摘要的兜底跳过 Markdown 表格（T6 复审 Minor-1，接手 T7 先做）', () => {
  it('一级标题后先是表格（及其前面的空行）时，取表格之后第一段正文', () => {
    const md = [
      '# 某楼层',
      '',
      '## 组件状态：draft',
      '',
      '治理状态记录 P3-R25',
      '',
      '## 视觉与实现对照',
      '',
      '| 属性 | 出处 |',
      '|---|---|',
      '| 背景 | x.tsx:1 |',
      '',
      '## 事件交互',
      '',
      '- `press`: 点击整行',
    ].join('\n')
    expect(rulesExcerpt(md, 'packages/blocks/src/x', BLOCK_RULES_EXCERPT_LIMIT)).toBe('- `press`: 点击整行')
  })

  it('同一节里表格后面跟着正文时取正文', () => {
    const md = '# 标题\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n正文第一段\n'
    expect(rulesExcerpt(md, 'x', BLOCK_RULES_EXCERPT_LIMIT)).toBe('正文第一段')
  })

  it('真实清单：没有任何楼层或组件的摘要是表格（首页 6 个楼层原来取到的是对照表表头）', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ddmc-ai-excerpt-'))
    let context: ReturnType<typeof loadAIContext>
    try {
      expect(manifestMain(['--out', dir], { log: () => {}, error: () => {} })).toBe(0)
      context = loadAIContext(dir)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
    for (const name of ['HomeHeader', 'HomeBanner', 'HomeIconGrid', 'HomeTodayFrenzy', 'HomeFeatures', 'ProductWaterfall']) {
      const excerpt = context.blocks[name]!.rulesExcerpt
      expect(excerpt.length, `${name} 摘要为空`).toBeGreaterThan(0)
      expect(excerpt.trimStart().startsWith('|'), `${name} 摘要仍是表格：${excerpt.slice(0, 40)}`).toBe(false)
    }
    for (const [name, info] of Object.entries(context.blocks)) {
      for (const line of info.rulesExcerpt.split('\n')) expect(/^\s*\|/.test(line), `${name} 摘要含表格行`).toBe(false)
    }
    for (const c of context.components) {
      for (const line of c.rulesExcerpt.split('\n')) expect(/^\s*\|/.test(line), `${c.name} 摘要含表格行`).toBe(false)
    }
  }, 60000)
})

describe('生成上下文：使用规则与组件清单进系统提示词（评审 C1 第 2 条）', () => {
  const created: string[] = []
  const mk = (prefix: string) => {
    const d = mkdtempSync(join(tmpdir(), prefix))
    created.push(d)
    return d
  }
  afterEach(() => {
    for (const d of created.splice(0)) rmSync(d, { recursive: true, force: true })
  })

  it('临时清单里楼层 rules 与组件中文名的哨兵进了系统提示词；组件 summary 与规则不进（压缩第 ③ 步，接手 T8 启用）', () => {
    const dir = mk('ddmc-ai-ctx-')
    const blockName = Object.values(blockContracts)[0]!.name
    writeFileSync(
      join(dir, 'blocks.json'),
      JSON.stringify([{ name: blockName, source: 'packages/blocks/src/x', rules: '# 标题\n\n## 什么时候用\n用于 SENTINEL_BLOCK_RULE\n' }]),
    )
    writeFileSync(
      join(dir, 'components.json'),
      JSON.stringify([{ name: 'Button', label: 'SENTINEL_LABEL', layer: 'ui', summary: 'SENTINEL_COMPONENT', source: 'packages/ui/src/button', rules: '# 按钮\n\n## 什么时候用\nSENTINEL_COMPONENT_RULE\n' }]),
    )
    const prompt = buildSystemPrompt(loadAIContext(dir))
    expect(prompt).toContain('SENTINEL_BLOCK_RULE')
    expect(prompt).toContain('- **Button**（SENTINEL_LABEL）')
    expect(prompt).not.toContain('SENTINEL_COMPONENT')
  })

  it('真实清单：系统提示词不超过 SYSTEM_PROMPT_MAX_CHARS，楼层使用规则与组件清单都在里面', () => {
    const dir = mk('ddmc-ai-manifest-')
    expect(manifestMain(['--out', dir], { log: () => {}, error: () => {} })).toBe(0)
    const context = loadAIContext(dir)
    const prompt = buildSystemPrompt(context)
    expect(prompt.length).toBeLessThanOrEqual(SYSTEM_PROMPT_MAX_CHARS)

    // 有「## 什么时候用」一节的楼层：该节第一句进了提示词
    const firstSentenceOf = (md: string): string | undefined => {
      const m = /^## 什么时候用\s*\n([\s\S]*?)(?=\n## |$)/m.exec(md)
      const line = m?.[1]?.split('\n').map((l) => l.trim()).find((l) => l.length > 0)
      if (!line) return undefined
      const end = line.indexOf('。')
      return end >= 0 ? line.slice(0, end + 1) : line
    }
    let checked = 0
    for (const info of Object.values(blockContracts)) {
      const md = readFileSync(join(REPO_ROOT, info.source, 'rules.md'), 'utf8')
      const sentence = firstSentenceOf(md)
      if (!sentence) continue
      expect(prompt, `${info.name}「什么时候用」第一句没进提示词`).toContain(sentence)
      checked++
    }
    expect(checked).toBeGreaterThan(0)

    // CartItemGroup（计划点名）：原来没有「什么时候用」，摘要只能按兜底取一级标题后第一段；现在补了这一节，
    // 摘要以它开头，不含「组件状态」段（那是治理状态记录，不是使用规则）。兜底路径由上面的合成数据测试覆盖，
    // 真实清单里每个楼层现在都有这一节，没有真实楼层可以再拿来验证兜底。
    const cartMd = readFileSync(join(REPO_ROOT, blockContracts.CartItemGroup!.source, 'rules.md'), 'utf8')
    const cartSentence = firstSentenceOf(cartMd)
    expect(cartSentence).toBeDefined()
    const cartExcerpt = context.blocks.CartItemGroup!.rulesExcerpt
    expect(cartExcerpt.startsWith('什么时候用：')).toBe(true)
    expect(cartExcerpt).toContain(cartSentence!)
    expect(cartExcerpt).not.toContain('P3-R25')
    expect(prompt).toContain(cartSentence!)

    // 组件清单：components.json 里每个组件的名字都在「可用组件」一节
    const components = JSON.parse(readFileSync(join(dir, 'components.json'), 'utf8')) as { name: string }[]
    expect(context.components.map((c) => c.name)).toEqual(components.map((c) => c.name))
    const section = prompt.slice(prompt.indexOf('### 可用组件'))
    expect(section.length).toBeGreaterThan(0)
    for (const c of components) expect(section, `组件 ${c.name} 不在可用组件一节`).toContain(c.name)
  }, 60000)
})

// 接手 T9 修复轮 1（T9 评审 Important 1，主会话裁定 1）：压缩第 ④ 步——系统提示词序列化示例入参时，把 data: URI（内嵌 SVG 占位图）
// 换成短标记，并在提示词里写明「页面配置里图片一律写 {"$asset": "…"}」。只作用于提示词，不改契约数据、清单与文档站。
// 订单、广告、服务三个契约变体的图片因此改回 placeholderImage（T9 主体曾改成裸素材路径来压字数，离线生成的「我的」页图片会坏）。
describe('压缩第 ④ 步：示例入参里的图片（接手 T9 修复轮 1）', () => {
  const context = loadAIContext()
  const prompt = buildSystemPrompt(context)

  it('系统提示词里没有 data: URI', () => {
    expect(prompt.match(/data:[a-z]+\/[^"\s]*/g) ?? []).toEqual([])
  })

  it('系统提示词里没有裸的 profile/… 素材路径（图片要写 $asset，不能是相对路径字符串）', () => {
    expect(prompt.match(/"profile\/[^"]+\.(?:svg|png|jpe?g|webp)"/g) ?? []).toEqual([])
  })

  it('系统提示词不超过 SYSTEM_PROMPT_MAX_CHARS，并写明图片一律用 {"$asset": "…"}', () => {
    expect(prompt.length).toBeLessThanOrEqual(SYSTEM_PROMPT_MAX_CHARS)
    expect(prompt).toContain('{"$asset": "…"}')
  })

  it('离线生成的「我的」页：所有图片都能解析（$asset 且文件存在，或是内嵌占位图），没有裸相对路径', () => {
    const page = generatePageByIntent('我的个人中心', context)
    const content = loadContent(CONTENT_ROOT)
    const bad: string[] = []
    let images = 0
    const walk = (node: unknown, path: string, key: string) => {
      if (Array.isArray(node)) return node.forEach((x, i) => walk(x, `${path}[${i}]`, key))
      if (node && typeof node === 'object') {
        const rec = node as Record<string, unknown>
        if (typeof rec.$asset === 'string') {
          images++
          if (!content.assetUrl(rec.$asset)) bad.push(`${path}：$asset ${rec.$asset} 不存在`)
          return
        }
        for (const [k, v] of Object.entries(rec)) walk(v, `${path}.${k}`, k)
        return
      }
      if (typeof node !== 'string') return
      const looksImage = /^(image|avatar|cover|icon|thumb)/i.test(key) || /\.(?:svg|png|jpe?g|webp)$/i.test(node)
      if (!looksImage) return
      images++
      if (!node.startsWith('data:image/')) bad.push(`${path}：${node.slice(0, 40)} 既不是 $asset 也不是内嵌占位图`)
    }
    walk(page.slots, 'slots', '')
    expect(page.slots.content?.map((e) => e.type)).toEqual(['ProfileHeader', 'ProfileBenefitBar', 'ProfileOrderBelt', 'ProfileAdRow', 'ProfileServiceGrid'])
    expect(images, '至少扫到头像、订单、广告、服务的图片').toBeGreaterThanOrEqual(21)
    expect(bad).toEqual([])
  })
})

describe('dropDefaultedRequired：带默认值的参数不算必填', () => {
  it('从 required 里拿掉带 default 的字段，其余原样；required 变空就去掉这个键；不改动传入对象', () => {
    const schema = {
      type: 'object',
      properties: { a: { type: 'string' }, b: { type: 'string', default: 'x' }, c: { type: 'number', default: 0 } },
      required: ['a', 'b', 'c'],
    }
    const frozen = JSON.stringify(schema)
    expect(dropDefaultedRequired(schema)).toEqual({
      type: 'object',
      properties: { a: { type: 'string' }, b: { type: 'string', default: 'x' }, c: { type: 'number', default: 0 } },
      required: ['a'],
    })
    expect(JSON.stringify(schema)).toBe(frozen)
    expect(dropDefaultedRequired({ type: 'object', properties: { b: { default: 1 } }, required: ['b'] })).toEqual({ type: 'object', properties: { b: { default: 1 } } })
  })

  it('递归处理数组元素、嵌套对象和 anyOf；名叫 required 的属性不受影响', () => {
    const schema = {
      type: 'object',
      properties: {
        items: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, on: { type: 'boolean', default: false } }, required: ['id', 'on'] } },
        required: { type: 'string', default: 'keep' },
        either: { anyOf: [{ type: 'object', properties: { k: { default: 1 }, m: {} }, required: ['k', 'm'] }] },
      },
      required: ['items', 'required'],
    } as const
    const out = dropDefaultedRequired(schema) as typeof schema
    expect(out.properties.items.items.required).toEqual(['id'])
    expect((out.properties.either.anyOf[0] as unknown as { required: string[] }).required).toEqual(['m'])
    expect(out.required).toEqual(['items'])
    expect(out.properties.required).toEqual({ type: 'string', default: 'keep' })
  })

  it('真实楼层：CartAmountDetail 的必填只剩没有默认值的 thumbs；每个楼层拿掉后，required 里没有任何带默认值的字段', () => {
    const manifest = JSON.parse(readFileSync(join(CONTENT_ROOT, '../dist-manifest/blocks.json'), 'utf8')) as Array<{ name: string; propsSchema?: unknown }>
    const cart = manifest.find((b) => b.name === 'CartAmountDetail')!
    expect((dropDefaultedRequired(cart.propsSchema) as { required: string[] }).required).toEqual(['thumbs'])
    let before = 0
    let after = 0
    for (const b of manifest) {
      const schema = b.propsSchema as { required?: string[]; properties?: Record<string, { default?: unknown }> } | undefined
      if (!schema) continue
      before += schema.required?.length ?? 0
      const cleaned = dropDefaultedRequired(schema) as { required?: string[]; properties?: Record<string, { default?: unknown }> }
      after += cleaned.required?.length ?? 0
      for (const key of cleaned.required ?? []) expect(cleaned.properties?.[key], `${b.name}.${key}`).not.toHaveProperty('default')
    }
    expect(after).toBeLessThan(before)
  })
})
