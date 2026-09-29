import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { blockContracts, templateContracts } from '@ddmc-ds/blocks/contracts'
import { loadLiteTokenManifest } from '@ddmc-ds/tokens/manifest'
import { loadContent } from '../src/node.js'
import { validatePage } from '../src/core.js'
import { loadAIContext } from '../src/ai/context.js'
import { buildSystemPrompt, buildUserPrompt } from '../src/ai/prompt.js'
import { generatePage, healPageConfig, parseModelJson, repairPageConfig, toCamelCase, toKebabCase } from '../src/ai/generator.js'
import { parseArgs, writeGeneratedPage } from '../scripts/generate-page.js'
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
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
      return JSON.stringify(basePage({ [bannerEvent]: [{ action: 'toast', text: '查看大促会场' }] }))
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
      return JSON.stringify(basePage({ [bannerEvent]: [{ action: 'toast', text: 'ok' }] }))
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

describe('页面生成：图标名在 node 端做存在性校验（评审 I6 第 3 条）', () => {
  const registry = { blocks: blockContracts, templates: templateContracts }
  const content = loadContent(CONTENT_ROOT)
  const tokenManifest = loadLiteTokenManifest()
  const context = loadAIContext()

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
            type: 'ProfileServiceGrid',
            props: {
              title: '常用工具',
              items: [{ id: 'coupon', label: '优惠券', icon }],
            },
          },
        ],
      },
    }) as never

  it('真实存在的图标名通过校验', () => {
    const realIcon = (context.blocks.ProfileServiceGrid!.sampleProps as { items: { icon: string }[] }).items[0]!.icon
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
