import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AddToCartBar } from '../src/add-to-cart-bar/AddToCartBar.js'
import { addToCartBarContract } from '../src/add-to-cart-bar/add-to-cart-bar.contract.js'
import { CouponCard } from '../src/coupon-card/CouponCard.js'
import { couponCardContract } from '../src/coupon-card/coupon-card.contract.js'
import { MindBelt } from '../src/mind-belt/MindBelt.js'
import { mindBeltContract } from '../src/mind-belt/mind-belt.contract.js'
import { Price, splitPrice } from '../src/price/Price.js'
import { priceContract } from '../src/price/price.contract.js'

function expectMarkers(html: string, contract: { name: string; version: string }): void {
  expect(html).toContain(`data-ddmc-component="${contract.name}"`)
  expect(html).toContain(`data-ddmc-version="${contract.version}"`)
}

describe('splitPrice（价格拆分规则，与 ddds 一致）', () => {
  it('按小数点拆分，小数部分保留前导的点，不做补零/截断', () => {
    expect(splitPrice('38.76')).toEqual(['38', '.76'])
    expect(splitPrice('9.9')).toEqual(['9', '.9'])
    expect(splitPrice('3.5')).toEqual(['3', '.5'])
  })
  it('没有小数点时，小数部分为空字符串', () => {
    expect(splitPrice('5')).toEqual(['5', ''])
  })
})

describe('Price', () => {
  it('渲染符号、整数、小数、单位与附加信息，带观测标记', () => {
    const html = renderToStaticMarkup(<Price value="38.76" unit="/份" extra="约¥33.5/500g" />)
    for (const t of ['¥', '38', '.76', '/份', '约¥33.5/500g']) expect(html).toContain(t)
    expectMarkers(html, priceContract)
  })

  it('不传单位与附加信息时不渲染对应文字', () => {
    const html = renderToStaticMarkup(<Price value="9.9" />)
    expect(html).not.toContain('/份')
    expect(html).not.toContain('约')
  })

  it('没有小数部分时不渲染小数 span（type-price-16 只出现一次，即 ¥ 符号）', () => {
    const html = renderToStaticMarkup(<Price value="5" />)
    expect(html.match(/type-price-16/g)).toHaveLength(1)
  })
})

describe('MindBelt', () => {
  it('渲染标签文字与观测标记', () => {
    const html = renderToStaticMarkup(<MindBelt label="有机汇" />)
    expect(html).toContain('有机汇')
    expect(html).toContain('品质之爱')
    expectMarkers(html, mindBeltContract)
  })

  it('P1-R11：没有 onPress 时右侧标签区不是可聚焦按钮（也不是手写的 role="button"）', () => {
    const html = renderToStaticMarkup(<MindBelt label="有机汇" />)
    expect(html).not.toContain('<button')
    expect(html).not.toContain('role="button"')
    expect(html).toContain('有机汇') // 视觉不变，文字与图标仍然渲染
  })

  it('P1-R11：提供 onPress 时渲染真正的按钮（原生可聚焦、Enter/Space 可激活）', () => {
    const html = renderToStaticMarkup(<MindBelt label="有机汇" onPress={() => {}} />)
    expect(html).toContain('<button')
  })
})

describe('CouponCard', () => {
  const base = { amount: '8', threshold: '满 55 元使用', title: '正大品牌会员券', expiry: '有效期至 2026-08-31 23:59' }

  it('渲染面额、门槛、标题、有效期，默认按钮"去使用"，带观测标记', () => {
    const html = renderToStaticMarkup(<CouponCard {...base} />)
    for (const t of ['¥', '8', '满 55 元使用', '正大品牌会员券', '有效期至 2026-08-31 23:59', '去使用']) expect(html).toContain(t)
    expectMarkers(html, couponCardContract)
  })

  it('会员券：绿卡角标、金色说明、已膨胀印章', () => {
    const html = renderToStaticMarkup(<CouponCard {...base} type="member" memberBadge note="已膨胀" expanded />)
    expect(html).toContain('alt="绿卡"')
    expect(html).toContain('已膨胀')
  })

  it('剩余提示、使用范围、按钮变体', () => {
    const html = renderToStaticMarkup(<CouponCard {...base} remainingHint="剩 3 天" scope="限指定商品可用" button="claim" />)
    expect(html).toContain('剩 3 天')
    expect(html).toContain('限指定商品可用')
    expect(html).toContain('立即领取')
    expect(renderToStaticMarkup(<CouponCard {...base} button="none" />)).not.toContain('去使用')
  })

  it('P1-R11：有 scope 但没有 onScopePress 时，该行不是可聚焦按钮（文字仍然显示）', () => {
    const html = renderToStaticMarkup(<CouponCard {...base} scope="限指定商品可用" />)
    expect(html).not.toContain('<button')
    expect(html).toContain('限指定商品可用')
  })

  it('P1-R11：有 scope 且提供 onScopePress 时，该行是可聚焦按钮', () => {
    const html = renderToStaticMarkup(<CouponCard {...base} scope="限指定商品可用" onScopePress={() => {}} />)
    expect(html).toContain('<button')
  })

  it('P1-R11：有按钮变体但没有 onButtonPress 时，按钮区不是可聚焦按钮（文案仍然显示）', () => {
    const html = renderToStaticMarkup(<CouponCard {...base} button="claim" />)
    expect(html).not.toContain('<button')
    expect(html).toContain('立即领取')
  })

  it('P1-R11：提供 onButtonPress 时按钮区是可聚焦按钮', () => {
    const html = renderToStaticMarkup(<CouponCard {...base} button="claim" onButtonPress={() => {}} />)
    expect(html).toContain('<button')
  })

  it('颜色全部来自设计变量：渲染结果不出现十六进制颜色字面量', () => {
    const cases = [
      <CouponCard key="regular" {...base} />,
      <CouponCard key="member" {...base} type="member" memberBadge expanded note="已膨胀" />,
      <CouponCard key="expand" {...base} button="expand" />,
    ]
    for (const el of cases) {
      const html = renderToStaticMarkup(el)
      expect(html).not.toMatch(/#[0-9A-Fa-f]{3,8}/)
    }
  })

  it('expanded 时印章带旋转角度（引用 coupon-card.stamp-rotation 组件值，不写死角度）', () => {
    const html = renderToStaticMarkup(<CouponCard {...base} type="member" expanded note="已膨胀" />)
    expect(html).toContain('rotate(calc(var(--coupon-card-stamp-rotation) * 1deg))')
  })

  it('button="expand" 时渲染箭头贴图与固定高度（引用组件值）', () => {
    const html = renderToStaticMarkup(<CouponCard {...base} button="expand" />)
    expect(html).toContain('expand-arrow')
    expect(html).toContain('var(--coupon-card-expand-height)')
    expect(html).toContain('var(--coupon-card-expand-arrow-width)')
    expect(html).toContain('var(--coupon-card-expand-arrow-height)')
    expect(html).toContain('var(--coupon-card-expand-arrow-left)')
  })

  it('面额区与信息区引用统一的最小高度组件值，保证不同内容的卡片高度一致', () => {
    const bare = renderToStaticMarkup(<CouponCard {...base} />)
    const withExtra = renderToStaticMarkup(<CouponCard {...base} note="已膨胀" scope="限指定商品可用" remainingHint="剩 3 天" />)
    for (const html of [bare, withExtra]) {
      expect(html).toContain('var(--coupon-card-panel-min-height)')
      expect(html).toContain('var(--coupon-card-content-min-height)')
    }
  })
})

describe('AddToCartBar', () => {
  it('「收藏」用 aria-pressed 报收藏状态（整体评审 I-3）：接了 onFavoritePress 时 favorited=false → "false"、true → "true"；没接时是不可交互的 span，不带 aria-pressed', () => {
    const pressedOf = (html: string) => /<button[^>]*aria-label="收藏"[^>]*>/.exec(html)?.[0].match(/aria-pressed="(\w+)"/)?.[1]
    expect(pressedOf(renderToStaticMarkup(<AddToCartBar onFavoritePress={() => {}} />))).toBe('false')
    expect(pressedOf(renderToStaticMarkup(<AddToCartBar favorited onFavoritePress={() => {}} />))).toBe('true')
    expect(renderToStaticMarkup(<AddToCartBar favorited />)).not.toContain('aria-pressed')
  })

  it('渲染默认按钮文案与三个图标入口，带观测标记', () => {
    const html = renderToStaticMarkup(<AddToCartBar onCartPress={() => {}} onFavoritePress={() => {}} onAssistantPress={() => {}} />)
    expect(html).toContain('加入购物车')
    for (const label of ['购物车', '收藏', 'AI助手']) expect(html).toContain(`aria-label="${label}"`)
    expectMarkers(html, addToCartBarContract)
  })

  it('badge 传入时显示购物车数量徽标，不传时不显示', () => {
    expect(renderToStaticMarkup(<AddToCartBar badge={{ count: 3 }} />)).toContain('>3<')
    expect(renderToStaticMarkup(<AddToCartBar />)).not.toContain('>0<')
  })

  it('outOfStock 时按钮置灰（disabled）且文案变化', () => {
    const html = renderToStaticMarkup(<AddToCartBar outOfStock />)
    expect(html).toMatch(/<button[^>]*\sdisabled(=""|\s|>)/)
    expect(html).toContain('到货提醒')
  })

  it('favorited 时收藏图标切换为价格红色', () => {
    expect(renderToStaticMarkup(<AddToCartBar favorited />)).toContain('text-price')
    expect(renderToStaticMarkup(<AddToCartBar />)).not.toContain('text-price')
  })

  it('AI 提示条使用非对称圆角组件值（右上/左上/右下 7px，左下沿用已有的 2px 阶梯值）', () => {
    const html = renderToStaticMarkup(<AddToCartBar />)
    expect(html).toContain('var(--add-to-cart-bar-ai-badge-radius)')
    expect(html).toContain('var(--radius-2)')
  })

  it('购物车/收藏/AI 助手三个图标入口 + 加入购物车主按钮，回调都提供时都是原生 button（Pressable/Button），不是手写 role="button" 的 span', () => {
    const html = renderToStaticMarkup(
      <AddToCartBar onPress={() => {}} onCartPress={() => {}} onFavoritePress={() => {}} onAssistantPress={() => {}} />,
    )
    expect(html).not.toContain('role="button"')
    expect(html.match(/<button/g)?.length).toBeGreaterThanOrEqual(4) // 3 个图标 + 加入购物车主按钮
  })

  it('P1-R11：所有回调（含主操作 onPress）都缺席时没有任何可聚焦按钮——加入购物车主按钮是普通的 Button，同样遵守"没有 onPress 就不是假按钮"（Track B 修复后，这条规则不再只对三个图标入口生效）', () => {
    const html = renderToStaticMarkup(<AddToCartBar />)
    expect(html).not.toContain('<button')
    // 视觉不变：图标与主按钮文案仍然渲染，只是外壳从 button 换成了不可交互的 span
    expect(html).toContain('icon-primary')
    expect(html).toContain('加入购物车')
  })

  it('P1-R11：单独提供某一个图标回调时，只有它对应的图标变成按钮（onPress 单独提供，加入购物车主按钮固定是按钮，隔离本用例只关注图标粒度）', () => {
    const html = renderToStaticMarkup(<AddToCartBar onPress={() => {}} onCartPress={() => {}} />)
    expect(html.match(/<button/g)?.length).toBe(2) // 购物车图标 + 加入购物车主按钮
    expect(html).toContain('aria-label="购物车"')
    expect(html).not.toContain('aria-label="收藏"')
    expect(html).not.toContain('aria-label="AI助手"')
  })
})
