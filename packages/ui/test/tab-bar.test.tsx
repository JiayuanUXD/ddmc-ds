import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { TabBar, wrapIndex } from '../src/tab-bar/TabBar.js'
import { tabBarContract } from '../src/tab-bar/tab-bar.contract.js'

const ITEMS = [
  { key: 'home', label: '首页', icon: 'Home' as const },
  { key: 'category', label: '分类', icon: 'Category' as const },
  { key: 'cart', label: '购物车', icon: 'Cart' as const },
  { key: 'mine', label: '我的', icon: 'User' as const },
]

/** 找到最靠近 labelText 出现位置之前的 <button ...> 开标签，返回它的属性字符串——不依赖属性
 * 书写顺序，用于断言 role/aria-selected/tabindex（与 select-button.test.tsx 的 radioOpenTag 同一手法）。 */
function tabOpenTag(html: string, labelText: string): string {
  const idx = html.indexOf(`>${labelText}<`)
  if (idx === -1) throw new Error(`未找到文案 "${labelText}"；html: ${html}`)
  const openIdx = html.lastIndexOf('<button', idx)
  if (openIdx === -1) throw new Error(`"${labelText}" 前面没有 <button；html: ${html}`)
  const closeIdx = html.indexOf('>', openIdx)
  return html.slice(openIdx, closeIdx + 1)
}

describe('wrapIndex（纯函数：方向键移动、越界回绕）', () => {
  it('向后移动一步', () => {
    expect(wrapIndex(4, 0, 1)).toBe(1)
  })
  it('向前移动一步', () => {
    expect(wrapIndex(4, 1, -1)).toBe(0)
  })
  it('越界时向后回绕到第一个', () => {
    expect(wrapIndex(4, 3, 1)).toBe(0)
  })
  it('越界时向前回绕到最后一个', () => {
    expect(wrapIndex(4, 0, -1)).toBe(3)
  })
  it('长度为 0 时返回 -1', () => {
    expect(wrapIndex(0, 0, 1)).toBe(-1)
  })
})

describe('TabBar（SSR 渲染：tablist 语义、roving tabindex、Badge 复用）', () => {
  it('根节点是 role="tablist" 且带 aria-label，每个 tab 是 role="tab"', () => {
    const html = renderToStaticMarkup(<TabBar items={ITEMS} defaultValue="home" onChange={() => {}} />)
    expect(html).toContain('role="tablist"')
    expect(html).toContain('aria-label="主导航"')
    expect(tabOpenTag(html, '首页')).toContain('role="tab"')
  })

  it('没有 tab panel：不应该出现 aria-controls', () => {
    const html = renderToStaticMarkup(<TabBar items={ITEMS} defaultValue="home" onChange={() => {}} />)
    expect(html).not.toContain('aria-controls')
  })

  it('defaultValue 决定初始选中项：aria-selected 与 tabindex 都落在它上面', () => {
    const html = renderToStaticMarkup(<TabBar items={ITEMS} defaultValue="cart" onChange={() => {}} />)
    expect(tabOpenTag(html, '购物车')).toContain('aria-selected="true"')
    expect(tabOpenTag(html, '购物车')).toContain('tabindex="0"')
    expect(tabOpenTag(html, '首页')).toContain('aria-selected="false"')
    expect(tabOpenTag(html, '首页')).toContain('tabindex="-1"')
  })

  it('不传 value/defaultValue 时没有任何 tab 被选中，roving tabindex 落在第一项', () => {
    const html = renderToStaticMarkup(<TabBar items={ITEMS} onChange={() => {}} />)
    for (const label of ['首页', '分类', '购物车', '我的']) {
      expect(tabOpenTag(html, label)).toContain('aria-selected="false"')
    }
    expect(tabOpenTag(html, '首页')).toContain('tabindex="0"')
    expect(tabOpenTag(html, '分类')).toContain('tabindex="-1"')
  })

  it('受控：传入 value 时以它为准', () => {
    const html = renderToStaticMarkup(<TabBar items={ITEMS} value="mine" onChange={() => {}} />)
    expect(tabOpenTag(html, '我的')).toContain('aria-selected="true"')
    expect(tabOpenTag(html, '购物车')).toContain('aria-selected="false"')
  })

  it('badge：传入 count 类型角标时，通过 Badge 组件渲染（携带 Badge 契约观测标记）', () => {
    const items = ITEMS.map((item) => (item.key === 'cart' ? { ...item, badge: { count: 3 } } : item))
    const html = renderToStaticMarkup(<TabBar items={items} defaultValue="home" onChange={() => {}} />)
    expect(html).toContain('data-ddmc-component="Badge"')
    expect(html).toContain('>3<')
  })

  it('badge：不传时不渲染 Badge 观测标记', () => {
    const html = renderToStaticMarkup(<TabBar items={ITEMS} defaultValue="home" onChange={() => {}} />)
    expect(html).not.toContain('data-ddmc-component="Badge"')
  })

  it('badge：dot 类型也能通过 Badge 渲染（与 Badge 的数据形状一致，不是只支持数字）', () => {
    const items = ITEMS.map((item) => (item.key === 'mine' ? { ...item, badge: { type: 'dot' as const } } : item))
    const html = renderToStaticMarkup(<TabBar items={items} defaultValue="home" onChange={() => {}} />)
    expect(html).toContain('data-ddmc-component="Badge"')
    expect(html).toContain('bg-status-error')
  })

  it('showHomeIndicator 默认 true：渲染 HomeIndicator 契约观测标记', () => {
    const html = renderToStaticMarkup(<TabBar items={ITEMS} defaultValue="home" onChange={() => {}} />)
    expect(html).toContain('data-ddmc-component="HomeIndicator"')
  })

  it('showHomeIndicator=false：不渲染 HomeIndicator', () => {
    const html = renderToStaticMarkup(<TabBar items={ITEMS} defaultValue="home" onChange={() => {}} showHomeIndicator={false} />)
    expect(html).not.toContain('data-ddmc-component="HomeIndicator"')
  })

  it('选中态图标：selectedIcon 传入时选中态用它（Category 用 <rect>，Home 用 <path>，两者 SVG 结构不同，据此判断渲染的是哪一个），未选中时仍用 icon', () => {
    const items = [
      { key: 'home', label: '首页', icon: 'Home' as const, selectedIcon: 'Category' as const },
      ...ITEMS.slice(1),
    ]
    const selectedHtml = renderToStaticMarkup(<TabBar items={items} defaultValue="home" onChange={() => {}} />)
    const homeTag = tabOpenTag(selectedHtml, '首页')
    const homeButtonHtml = selectedHtml.slice(selectedHtml.indexOf(homeTag), selectedHtml.indexOf('首页<'))
    expect(homeButtonHtml).toContain('<rect') // selected：用 selectedIcon="Category"（方块图标，含 <rect>）

    const unselectedHtml = renderToStaticMarkup(<TabBar items={items} defaultValue="cart" onChange={() => {}} />)
    const homeTag2 = tabOpenTag(unselectedHtml, '首页')
    const homeButtonHtml2 = unselectedHtml.slice(unselectedHtml.indexOf(homeTag2), unselectedHtml.indexOf('首页<'))
    expect(homeButtonHtml2).not.toContain('<rect') // 未选中：仍用 icon="Home"（房子轮廓，只有 <path>）
  })

  it('携带契约观测标记', () => {
    const html = renderToStaticMarkup(<TabBar items={ITEMS} defaultValue="home" onChange={() => {}} />)
    expect(html).toContain(`data-ddmc-component="${tabBarContract.name}"`)
    expect(html).toContain(`data-ddmc-version="${tabBarContract.version}"`)
  })
})
