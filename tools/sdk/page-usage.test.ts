import { describe, expect, it } from 'vitest'
import { collectTypes, countPagesPerBlock, referenceName } from './page-usage.js'

describe('collectTypes', () => {
  it('收集插槽、浮层插槽和骨架里的 type，同一个 type 只记一次', () => {
    const page = {
      template: { type: 'primary', props: {} },
      slots: { content: [{ type: 'A' }, { type: 'A' }, { type: 'B', props: { type: 'not-a-block-ignored-only-if-nested-under-props' } }] },
      overlays: { sheet: { template: { type: 'sheet' }, slots: { content: [{ type: 'C' }] } } },
    }
    const types = collectTypes(page)
    expect([...types].sort()).toEqual(['A', 'B', 'C', 'not-a-block-ignored-only-if-nested-under-props', 'primary', 'sheet'].sort())
  })

  it('空值和原始值不报错', () => {
    expect(collectTypes(null).size).toBe(0)
    expect(collectTypes('x').size).toBe(0)
    expect(collectTypes(undefined).size).toBe(0)
  })
})

describe('referenceName', () => {
  it('楼层用契约名，骨架用 templates/ 下的目录名', () => {
    expect(referenceName({ name: 'CartHeader', source: 'packages/blocks/src/cart-header' })).toBe('CartHeader')
    expect(referenceName({ name: 'PrimaryTemplate', source: 'packages/blocks/src/templates/primary' })).toBe('primary')
    expect(referenceName({ name: 'X' })).toBe('X')
  })
})

describe('countPagesPerBlock', () => {
  const pages = {
    p1: { template: { type: 'primary' }, slots: { content: [{ type: 'A' }, { type: 'A' }, { type: 'B' }] } },
    p2: { template: { type: 'primary' }, slots: { content: [{ type: 'A' }] }, overlays: { s: { template: { type: 'sheet' }, slots: { content: [{ type: 'C' }] } } } },
    p3: { slots: { content: [] } },
  }
  const blocks = [
    { name: 'A' },
    { name: 'B' },
    { name: 'C' },
    { name: 'D' },
    { name: 'PrimaryTemplate', source: 'packages/blocks/src/templates/primary' },
    { name: 'SheetTemplate', source: 'packages/blocks/src/templates/sheet' },
    { name: 'DialogTemplate', source: 'packages/blocks/src/templates/dialog' },
  ]

  it('按页面数计，一个页面用多次只算一次，没人用的是 0，骨架按注册名对应', () => {
    expect(countPagesPerBlock(pages, blocks)).toEqual({ A: 2, B: 1, C: 1, D: 0, PrimaryTemplate: 2, SheetTemplate: 1, DialogTemplate: 0 })
  })

  it('不在名单里的 type 不进结果', () => {
    expect(Object.keys(countPagesPerBlock(pages, [{ name: 'A' }]))).toEqual(['A'])
  })
})
