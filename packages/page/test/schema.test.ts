import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { buildPageSchema } from '../scripts/gen-schema.js'
import { actionSchema, pageConfigSchema } from '../src/schema.js'
import { z } from '../src/zod-zh.js'

const PKG_ROOT = fileURLToPath(new URL('..', import.meta.url))
const SCHEMA_FILE = join(PKG_ROOT, 'schema', 'page.schema.json')

const minimalPage = {
  id: 'product-detail',
  title: '商品详情',
  dsVersion: '1.0.0',
  template: { type: 'secondary' },
  slots: { content: [] },
}

describe('pageConfigSchema：结构校验', () => {
  it('接受最小合法配置', () => {
    expect(pageConfigSchema.safeParse(minimalPage).success).toBe(true)
  })

  it('接受完整配置（vars/overlays/states/$schema 都给出）', () => {
    const full = {
      $schema: './schema/page.schema.json',
      ...minimalPage,
      vars: { count: 0 },
      slots: {
        content: [{ id: 'gallery', type: 'ProductGallery', props: { images: ['a.jpg'] }, on: { press: [{ action: 'toast', text: '你好' }] } }],
      },
      overlays: {
        detail: { template: { type: 'sheet' }, slots: { content: [{ id: 'detailContent', type: 'Cell' }] } },
      },
      states: {
        empty: { label: '空态', vars: { count: 0 }, patch: { gallery: { images: [] } }, overlay: 'detail' },
      },
    }
    const result = pageConfigSchema.safeParse(full)
    expect(result.success, result.success ? '' : JSON.stringify(result.error.issues)).toBe(true)
  })

  it('拒绝非 kebab-case 的 id', () => {
    const result = pageConfigSchema.safeParse({ ...minimalPage, id: 'ProductDetail' })
    expect(result.success).toBe(false)
  })

  it('拒绝 kebab-case 的楼层实例 id（final-fix D6：楼层 id 必须是 camelCase，见 docs/conventions/naming.md）', () => {
    const result = pageConfigSchema.safeParse({
      ...minimalPage,
      slots: { content: [{ id: 'estimate-single', type: 'PriceEstimate' }] },
    })
    expect(result.success).toBe(false)
  })

  it('接受 camelCase 的楼层实例 id', () => {
    const result = pageConfigSchema.safeParse({
      ...minimalPage,
      slots: { content: [{ id: 'estimateSingle', type: 'PriceEstimate' }] },
    })
    expect(result.success).toBe(true)
  })

  it('拒绝大写字母开头的楼层 id（camelCase 首字母必须小写）', () => {
    const result = pageConfigSchema.safeParse({
      ...minimalPage,
      slots: { content: [{ id: 'EstimateSingle', type: 'PriceEstimate' }] },
    })
    expect(result.success).toBe(false)
  })

  it('拒绝缺少必填字段（title）', () => {
    const { title: _title, ...rest } = minimalPage
    expect(pageConfigSchema.safeParse(rest).success).toBe(false)
  })

  it('拒绝未声明的字段（strictObject）', () => {
    const result = pageConfigSchema.safeParse({ ...minimalPage, unknownField: 1 })
    expect(result.success).toBe(false)
  })

  // 接手 T5（评审 D-2、复验收重要-4）：页面配置可以写顶层 source，标注可复核的设计来源（ddds 文件路径或 Figma 文件 key 与节点 id）
  it('接受带 source（设计来源）的页面配置', () => {
    const result = pageConfigSchema.safeParse({ ...minimalPage, source: 'Figma DDMC APP UI Kits（AJikPirZmrpaP59L6Gqhnn）节点 25720:188895' })
    expect(result.success, result.success ? '' : JSON.stringify(result.error.issues)).toBe(true)
  })

  it('source 不是字符串时报错', () => {
    expect(pageConfigSchema.safeParse({ ...minimalPage, source: 42 }).success).toBe(false)
    expect(pageConfigSchema.safeParse({ ...minimalPage, source: { file: 'x' } }).success).toBe(false)
  })

  it('source 是空字符串时报错（必须能复核，不许留空）', () => {
    expect(pageConfigSchema.safeParse({ ...minimalPage, source: '' }).success).toBe(false)
  })

  it('$mock/$asset/$var/$event 引用作为 props 值合法（结构上只是普通 JSON 对象）', () => {
    const page = {
      ...minimalPage,
      slots: {
        content: [
          {
            id: 'gallery',
            type: 'ProductGallery',
            props: { images: { $mock: 'product.gallery.images' }, cover: { $asset: 'a.png' }, count: { $var: 'n' } },
          },
        ],
      },
    }
    expect(pageConfigSchema.safeParse(page).success).toBe(true)
  })
})

describe('actionSchema：共享接口 D 的 8 种动作', () => {
  const valid: unknown[] = [
    { action: 'set', var: 'count', value: 1 },
    { action: 'set', var: 'count', value: { $event: 'delta' } },
    { action: 'increment', var: 'count' },
    { action: 'increment', var: 'count', by: 2 },
    { action: 'toggle', var: 'flag' },
    { action: 'openOverlay', overlay: 'detail' },
    { action: 'closeOverlay' },
    { action: 'toast', text: '已加入购物车' },
    { action: 'setState', state: 'empty' },
    { action: 'navigate', to: 'home' },
  ]

  it.each(valid)('接受合法动作 %j', (action) => {
    const result = actionSchema.safeParse(action)
    expect(result.success, result.success ? '' : JSON.stringify((result as { error: { issues: unknown } }).error.issues)).toBe(true)
  })

  it('拒绝未知的 action 值', () => {
    expect(actionSchema.safeParse({ action: 'dialog', title: '提示' }).success).toBe(false)
  })

  it('拒绝缺少必填字段（openOverlay 缺 overlay）', () => {
    expect(actionSchema.safeParse({ action: 'openOverlay' }).success).toBe(false)
  })

  it('拒绝多余字段（closeOverlay 不接受 overlay，需求裁决：单个"当前打开的浮层"而非栈）', () => {
    expect(actionSchema.safeParse({ action: 'closeOverlay', overlay: 'detail' }).success).toBe(false)
  })
})

describe('生成的 JSON Schema：字段带中文说明（fix round 1 #4，供编辑器悬浮提示与 AI 生成页面参考）', () => {
  const schema = buildPageSchema() as {
    properties: Record<string, { description?: string }>
    oneOf?: undefined
  }

  it('页面顶层字段都有非空中文说明', () => {
    for (const key of ['id', 'title', 'dsVersion', 'template', 'vars', 'slots', 'overlays', 'states']) {
      const description = schema.properties[key]?.description
      expect(description, `properties.${key} 缺少 description`).toBeTruthy()
      expect(description!.length).toBeGreaterThan(0)
    }
  })

  it('楼层条目（block entry）字段都有非空中文说明', () => {
    // slots 是 { [插槽名]: BlockEntry[] }，BlockEntry 的形状在 additionalProperties.items 里
    const blockEntrySchema = (
      schema.properties.slots as unknown as { additionalProperties: { items: { properties: Record<string, { description?: string }> } } }
    ).additionalProperties.items
    for (const key of ['id', 'type', 'props', 'visible', 'on']) {
      const description = blockEntrySchema.properties[key]?.description
      expect(description, `BlockEntry.${key} 缺少 description`).toBeTruthy()
    }
  })

  it('8 种动作各自都有非空中文说明', () => {
    const actionJsonSchema = z.toJSONSchema(actionSchema) as { oneOf: { description?: string }[] }
    expect(actionJsonSchema.oneOf).toHaveLength(8)
    for (const [i, variant] of actionJsonSchema.oneOf.entries()) {
      expect(variant.description, `第 ${i} 个动作变体缺少 description`).toBeTruthy()
    }
  })
})

describe('schema/page.schema.json：新鲜度', () => {
  it('已提交的 schema 文件与 buildPageSchema() 的输出一致', () => {
    expect(existsSync(SCHEMA_FILE), '缺少 packages/page/schema/page.schema.json，请先运行 pnpm gen:schema').toBe(true)
    const committed = JSON.parse(readFileSync(SCHEMA_FILE, 'utf8'))
    expect(committed).toEqual(buildPageSchema())
  })

  it('committed 文件以换行符结尾（与生成脚本的写入格式一致）', () => {
    const raw = readFileSync(SCHEMA_FILE, 'utf8')
    expect(raw.endsWith('\n')).toBe(true)
  })
})
