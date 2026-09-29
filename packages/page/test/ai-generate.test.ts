import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { blockContracts, templateContracts } from '@ddmc-ds/blocks/contracts'
import { loadLiteTokenManifest } from '@ddmc-ds/tokens/manifest'
import { loadContent } from '../src/node.js'
import { validatePage } from '../src/core.js'
import { loadAIContext } from '../src/ai/context.js'
import { buildSystemPrompt, buildUserPrompt } from '../src/ai/prompt.js'
import { generatePage, healPageConfig, toCamelCase, toKebabCase } from '../src/ai/generator.js'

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

describe('AI 页面生成：意图生成与校验门禁', () => {
  const registry = { blocks: blockContracts, templates: templateContracts }
  const content = loadContent(CONTENT_ROOT)
  const tokenManifest = loadLiteTokenManifest()

  it('生成大促生鲜专场页面并通过全量 validatePage 校验', async () => {
    const result = await generatePage('创建一个大促生鲜专场页面，包含顶部红色大促横幅、时令西瓜秒杀以及双列商品流', {
      id: 'summer-frenzy',
    })

    expect(result.page.id).toBe('summer-frenzy')
    expect(result.page.template.type).toBe('secondary')
    expect(result.page.slots.content?.length).toBeGreaterThanOrEqual(3)

    const issues = validatePage(result.page, registry, content, tokenManifest)
    const errors = issues.filter((i) => i.level === 'error')
    expect(errors).toHaveLength(0)
  })

  it('生成分类导购页面并通过校验', async () => {
    const result = await generatePage('生鲜商品分类大厅与二级类目')
    expect(result.page.template.type).toBe('primary')
    expect(result.page.slots.content?.map((b) => b.type)).toContain('CategoryView')

    const errors = validatePage(result.page, registry, content, tokenManifest).filter((i) => i.level === 'error')
    expect(errors).toHaveLength(0)
  })

  it('生成购物车页面并通过校验（吸底栏在 footer 插槽）', async () => {
    const result = await generatePage('购物车结算清单与失效商品管理')
    expect(result.page.template.type).toBe('primary')
    expect(result.page.slots.footer?.map((b) => b.type)).toContain('CartSettleBar')

    const errors = validatePage(result.page, registry, content, tokenManifest).filter((i) => i.level === 'error')
    expect(errors).toHaveLength(0)
  })

  it('生成结算提单页面并通过校验', async () => {
    const result = await generatePage('确认订单与提单结算')
    expect(result.page.template.type).toBe('secondary')
    expect(result.page.slots.footer?.map((b) => b.type)).toContain('CheckoutPayBar')

    const errors = validatePage(result.page, registry, content, tokenManifest).filter((i) => i.level === 'error')
    expect(errors).toHaveLength(0)
  })
})

describe('AI 页面生成：轻量自愈循环 (Self-Healing Loop)', () => {
  const registry = { blocks: blockContracts, templates: templateContracts }
  const content = loadContent(CONTENT_ROOT)
  const tokenManifest = loadLiteTokenManifest()
  const context = loadAIContext()

  it('自动修正非标准 ID、非法插槽位置、未知楼层与失效动作', () => {
    const corruptedInput = {
      id: 'My_Summer_Sale!', // 非 kebab-case
      title: '测试页面',
      template: { type: 'unknown_template', props: {} }, // 未知模板
      slots: {
        content: [
          {
            id: 'banner_header_item', // 非 camelCase
            type: 'homebanner', // 大小写不匹配
            props: null, // 空参数
          },
          {
            id: 'pay_bar',
            type: 'CheckoutPayBar', // 吸底栏被错放在 content 插槽
            props: {},
            on: {
              invalidEvent: [{ action: 'toast', text: 'hi' }], // 未声明的事件
              payPress: [{ action: 'toast', text: 'ok' }],
            },
          },
          {
            id: 'fake_block',
            type: 'DoesNotExistBlock', // 彻底未知的楼层
            props: {},
          },
        ],
      },
    }

    const healed = healPageConfig(corruptedInput, context, registry, content, tokenManifest, 3)

    expect(healed.page.id).toBe('my-summer-sale')
    expect(healed.page.template.type).toBe('secondary')

    // CheckoutPayBar 应该被自动转移到 footer 插槽
    const contentTypes = healed.page.slots.content?.map((b) => b.type)
    const footerTypes = healed.page.slots.footer?.map((b) => b.type)
    expect(contentTypes).toContain('HomeBanner')
    expect(contentTypes).not.toContain('CheckoutPayBar')
    expect(contentTypes).not.toContain('DoesNotExistBlock')
    expect(footerTypes).toContain('CheckoutPayBar')

    // 楼层 id 应已被格式化为 camelCase
    expect(healed.page.slots.content?.[0]?.id).toBe('bannerHeaderItem')

    // 经过自愈后，必须 0 错误通过 validatePage
    const errors = validatePage(healed.page, registry, content, tokenManifest).filter((i) => i.level === 'error')
    expect(errors).toHaveLength(0)
  })

  it('支持模拟外部 LLM 返回并通过自愈循环保障 100% 结构合法', async () => {
    const mockLlm = async () => `
\`\`\`json
{
  "id": "autumn-harvest",
  "title": "金秋丰收节",
  "template": { "type": "secondary", "props": { "header": "standard", "title": "金秋丰收节" } },
  "slots": {
    "content": [
      {
        "id": "promoBanner",
        "type": "HomeBanner",
        "props": { "image": "https://images.unsplash.com/photo-1542838132-92c53300491e?w=800", "alt": "丰收" }
      }
    ]
  }
}
\`\`\`
`

    const result = await generatePage('金秋丰收大促', { llmCaller: mockLlm })
    expect(result.fromLLM).toBe(true)
    expect(result.page.id).toBe('autumn-harvest')

    const errors = validatePage(result.page, registry, content, tokenManifest).filter((i) => i.level === 'error')
    expect(errors).toHaveLength(0)
  })
})
