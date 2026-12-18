// 页面级设计检查（优化清单 3.3 第一批）：W_DESIGN_AMOUNT 金额合计、W_DESIGN_DUPLICATE 页头页脚操作栏不重复。
// 规则、取舍与没做的部分见 src/design-checks.ts 开头。
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { blockContracts, templateContracts } from '@ddmc-ds/blocks/contracts'
import { describe, expect, it } from 'vitest'
import { loadContent } from '../src/content-node.js'
import { amountFindings, isSingletonBlock, parseAmount } from '../src/design-checks.js'
import type { ContractRegistry } from '../src/registry.js'
import { validatePage, type Issue } from '../src/validate.js'

const CONTENT_DIR = fileURLToPath(new URL('../../../content', import.meta.url))
const registry = { blocks: blockContracts, templates: templateContracts } as unknown as ContractRegistry
const content = loadContent(CONTENT_DIR)

/** 最小可用的页面：二级页骨架，插槽里放给定的楼层 */
function pageWith(entries: { id: string; type: string; props?: Record<string, unknown> }[], overlays?: Record<string, unknown>) {
  return {
    $schema: '../../../packages/page/schema/page.schema.json',
    id: 'design-check-fixture',
    title: '设计检查夹具',
    dsVersion: '0.1.0',
    template: { type: 'secondary', props: {} },
    slots: { content: entries.map((e) => ({ ...e, props: e.props ?? {} })) },
    ...(overlays ? { overlays } : {}),
  }
}

const designCodes = (issues: Issue[]) => issues.filter((i) => i.code.startsWith('W_DESIGN_'))

describe('parseAmount：只认得出的才算金额', () => {
  it('认「¥」「￥」、负号、千分位、小数', () => {
    expect(parseAmount('¥102')).toBe(102)
    expect(parseAmount('-¥50')).toBe(-50)
    expect(parseAmount('￥1,234.5')).toBe(1234.5)
    expect(parseAmount('38')).toBe(38)
    expect(parseAmount(7)).toBe(7)
  })
  it('文案、空串、非字符串认不出，返回 undefined', () => {
    expect(parseAmount('共10件')).toBeUndefined()
    expect(parseAmount('')).toBeUndefined()
    expect(parseAmount(undefined)).toBeUndefined()
    expect(parseAmount({})).toBeUndefined()
  })
})

describe('amountFindings：购物车金额明细', () => {
  const base = { goodsAmount: '44', discountTotal: '6', promoDiscount: '1', couponDiscount: '3', subtotal: '38' }
  it('契约默认值本身对不上：优惠共减 6 ≠ 活动立减 1 + 优惠券 3', () => {
    const found = amountFindings('CartAmountDetail', base)
    expect(found).toHaveLength(1)
    expect(found[0]!.message).toContain('优惠共减 6')
    expect(found[0]!.message).toContain('= 4')
  })
  it('自洽的金额不报：44 − 0 = 44、0 = 0 + 0', () => {
    expect(amountFindings('CartAmountDetail', { ...base, discountTotal: '0', promoDiscount: '0', couponDiscount: '0', subtotal: '44' })).toEqual([])
    expect(amountFindings('CartAmountDetail', { ...base, discountTotal: '4', subtotal: '40' })).toEqual([])
  })
  it('商品合计对不上也报', () => {
    const found = amountFindings('CartAmountDetail', { ...base, discountTotal: '4', subtotal: '41' })
    expect(found).toHaveLength(1)
    expect(found[0]!.message).toContain('商品合计 41')
  })
  it('金额字段认不出（不是数字）时不猜、不报', () => {
    expect(amountFindings('CartAmountDetail', { ...base, discountTotal: '4', subtotal: '待定' })).toEqual([])
  })
})

describe('amountFindings：提单价格明细', () => {
  const rows = [{ value: '¥102' }, { value: '¥0' }, { value: '-¥50' }]
  it('没有余额行时各行相加要等于小计', () => {
    expect(amountFindings('CheckoutPriceDetail', { rows, subtotal: { amount: '52' } })).toEqual([])
    const found = amountFindings('CheckoutPriceDetail', { rows, subtotal: { amount: '17' } })
    expect(found).toHaveLength(1)
    expect(found[0]!.message).toContain('= 52')
  })
  it('有余额行时不检查（小计是抵扣之前还是之后没有约定）', () => {
    expect(amountFindings('CheckoutPriceDetail', { rows, balance: { label: '余额', text: '用通用余额抵扣¥20' }, subtotal: { amount: '17' } })).toEqual([])
  })
  it('明细行里有认不出的金额、或没有明细行，不检查', () => {
    expect(amountFindings('CheckoutPriceDetail', { rows: [{ value: '免费' }], subtotal: { amount: '17' } })).toEqual([])
    expect(amountFindings('CheckoutPriceDetail', { rows: [], subtotal: { amount: '17' } })).toEqual([])
  })
  it('没有规则的楼层返回空', () => {
    expect(amountFindings('Faq', { subtotal: '1' })).toEqual([])
  })
})

describe('isSingletonBlock：页头、页脚、操作栏按名称结尾判断', () => {
  it('这类楼层是单例', () => {
    for (const name of ['CartHeader', 'CouponCenterFooter', 'CartSettleBar', 'CheckoutPayBar', 'OrderActionBar', 'GreenCardTabBar', 'AiButlerInputBar']) {
      expect(isSingletonBlock(name), name).toBe(true)
    }
  })
  it('商品分组、优惠券列表这类可以重复', () => {
    for (const name of ['CartItemGroup', 'CouponList', 'PriceEstimate', 'ProductWaterfall']) {
      expect(isSingletonBlock(name), name).toBe(false)
    }
  })
})

describe('validatePage：designChecks 默认关，开了才给 W_DESIGN_*', () => {
  const amountPage = pageWith([{ id: 'amount', type: 'CartAmountDetail', props: { thumbs: [] } }])

  it('不传 designChecks：没有任何 W_DESIGN_* 警告', () => {
    expect(designCodes(validatePage(amountPage, registry, content))).toEqual([])
  })

  it('传 designChecks：金额默认值对不上，给 W_DESIGN_AMOUNT（警告，位置指到楼层 props）', () => {
    const found = designCodes(validatePage(amountPage, registry, content, { designChecks: true }))
    expect(found).toHaveLength(1)
    expect(found[0]).toMatchObject({ code: 'W_DESIGN_AMOUNT', level: 'warning', path: '/slots/content/0/props' })
    expect(found[0]!.hint).toContain('一起传齐')
  })

  it('金额自洽的页面不报', () => {
    const page = pageWith([
      {
        id: 'amount',
        type: 'CartAmountDetail',
        props: { thumbs: [], goodsAmount: '44', discountTotal: '4', promoDiscount: '1', couponDiscount: '3', subtotal: '40' },
      },
    ])
    expect(designCodes(validatePage(page, registry, content, { designChecks: true }))).toEqual([])
  })

  it('同一页放两个页头：第二个给 W_DESIGN_DUPLICATE，位置指到它，并说出第一个是谁', () => {
    const page = pageWith([
      { id: 'h1', type: 'CartHeader' },
      { id: 'list', type: 'CartItemGroup' },
      { id: 'h2', type: 'CartHeader' },
    ])
    const found = designCodes(validatePage(page, registry, content, { designChecks: true }))
    expect(found).toHaveLength(1)
    expect(found[0]).toMatchObject({ code: 'W_DESIGN_DUPLICATE', level: 'warning', path: '/slots/content/2' })
    expect(found[0]!.message).toContain('CartHeader')
    expect(found[0]!.message).toContain('h1')
  })

  it('购物车商品分组这类本来就可以重复的楼层，放多个不报', () => {
    const page = pageWith([
      { id: 'g1', type: 'CartItemGroup' },
      { id: 'g2', type: 'CartItemGroup' },
      { id: 'g3', type: 'CartItemGroup' },
    ])
    expect(designCodes(validatePage(page, registry, content, { designChecks: true }))).toEqual([])
  })

  it('页面和浮层各算一块面板：同一个页头分别放在页面和浮层里不报；放在同一个浮层里两次才报', () => {
    const overlay = (ids: string[]) => ({
      template: { type: 'sheet', props: {} },
      slots: { content: ids.map((id) => ({ id, type: 'CartHeader', props: {} })) },
    })
    const separate = pageWith([{ id: 'main', type: 'CartHeader' }], { panel: overlay(['inner']) })
    expect(designCodes(validatePage(separate, registry, content, { designChecks: true }))).toEqual([])

    const twice = pageWith([{ id: 'main', type: 'CartHeader' }], { panel: overlay(['a', 'b']) })
    const found = designCodes(validatePage(twice, registry, content, { designChecks: true }))
    expect(found).toHaveLength(1)
    expect(found[0]).toMatchObject({ code: 'W_DESIGN_DUPLICATE', path: '/overlays/panel/slots/content/1' })
    expect(found[0]!.message).toContain('浮层「panel」')
  })
})

describe('现有页面配置：开了 designChecks 也不应该满屏报警', () => {
  const pagesDir = join(CONTENT_DIR, 'pages')
  const pages = readdirSync(pagesDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => ({ id: entry.name, config: JSON.parse(readFileSync(join(pagesDir, entry.name, 'page.json'), 'utf8')) as unknown }))

  it('至少读到了页面', () => {
    expect(pages.length).toBeGreaterThan(0)
  })

  it('不开 designChecks：没有任何页面出现 W_DESIGN_*', () => {
    for (const { id, config } of pages) {
      expect(designCodes(validatePage(config, registry, content)), id).toEqual([])
    }
  })

  it('开 designChecks：没有页头页脚重复；金额只在购物车的金额明细浮层报一条（设计稿示例数据本身对不上，见 design-checks.ts 开头）', () => {
    const found: string[] = []
    for (const { id, config } of pages) {
      for (const issue of designCodes(validatePage(config, registry, content, { designChecks: true }))) {
        found.push(`${id} ${issue.code} ${issue.path}`)
      }
    }
    expect(found).toEqual(['cart W_DESIGN_AMOUNT /overlays/amountDetail/slots/content/0/props'])
  })
})

it('会场仅商品区域不算重复页头，整块和固定导航仍检查重复', () => {
 expect(isSingletonBlock('FrenzyHeroHeader', { region: 'floors' })).toBe(false)
 expect(isSingletonBlock('FrenzyHeroHeader', { region: 'navigation' })).toBe(true)
 expect(isSingletonBlock('FrenzyHeroHeader', { region: 'all' })).toBe(true)
 const duplicate = pageWith([{ id: 'nav1', type: 'FrenzyHeroHeader', props: { region: 'navigation', flashItems: [] } }, { id: 'nav2', type: 'FrenzyHeroHeader', props: { region: 'navigation', flashItems: [] } }])
 expect(designCodes(validatePage(duplicate, registry, content, { designChecks: true })).filter(i => i.code === 'W_DESIGN_DUPLICATE')).toHaveLength(1)
})
