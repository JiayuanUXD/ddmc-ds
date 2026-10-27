import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AI_CIRCLE_SRC, AI_TEXT_LAYER, TAB_ICON_ASSET_LAYERS } from '../src/tab-bar/assets/layers.js'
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

/** 找到 aria-label="ariaLabel" 所在的 <button ...> 开标签——`variant:'ai'` 的 tab 没有可见文案，
 * 无法用 tabOpenTag 按文案定位，改按 aria-label 属性定位（同一份属性字符串，不依赖书写顺序）。 */
function tabOpenTagByAriaLabel(html: string, ariaLabel: string): string {
  const idx = html.indexOf(`aria-label="${ariaLabel}"`)
  if (idx === -1) throw new Error(`未找到 aria-label="${ariaLabel}"；html: ${html}`)
  const openIdx = html.lastIndexOf('<button', idx)
  if (openIdx === -1) throw new Error(`aria-label="${ariaLabel}" 前面没有 <button；html: ${html}`)
  const closeIdx = html.indexOf('>', openIdx)
  return html.slice(openIdx, closeIdx + 1)
}

/** `.svg` 资产在 Vite 的 `assetsInlineLimit`（默认 4KB）以下会被内联成 `data:image/svg+xml,...`
 * URL——内容本身含 `'`/`&`（源 SVG 的 `id='...'`、数字字符引用等），`renderToStaticMarkup` 把它当
 * HTML 属性值序列化时会再转义一层（`'`→`&#x27;`、`&`→`&amp;`……）。直接从模块导入的原始 `src`
 * 字符串是没转义过的，不能直接拿去 `toContain` 已转义的 HTML；这里按 React 的转义规则同样转义一遍
 * 再比较，超过内联阈值、走 `/src/.../xxx.svg` 纯路径的资产没有特殊字符，转义是无操作，两种情况
 * 统一处理，不需要区分。 */
function htmlAttrEscape(raw: string): string {
  return raw.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** 从某个 <button ...> 开标签开始，切到它对应的 </button>（tab 不会嵌套 button，直接找下一个
 * </button> 就是它自己的收尾）——内联 SVG data URI 可能很长，不能像 tabOpenTag 那样假设"文案/
 * aria-label 出现位置附近"就切得完整个标签内容。 */
function sliceButtonFrom(html: string, openTag: string): string {
  const start = html.indexOf(openTag)
  const end = html.indexOf('</button>', start)
  return html.slice(start, end + '</button>'.length)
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

describe('TabBar：iconAsset 原始分层图形（fix round 1，P3-R19/P3-R20；2026-10-27 起五个一级页默认）', () => {
  const ITEMS_WITH_ASSET = [
    { key: 'home', label: '首页', icon: 'Home' as const, iconAsset: 'home' as const },
    { key: 'category', label: '分类', icon: 'Category' as const, iconAsset: 'category' as const },
    { key: 'cart', label: '购物车', icon: 'Cart' as const },
    { key: 'mine', label: '我的', icon: 'User' as const },
  ]

  it('iconAsset 缺席的 tab 仍走 <Icon> 通用兜底路径（不受影响）', () => {
    const html = renderToStaticMarkup(<TabBar items={ITEMS_WITH_ASSET} defaultValue="home" onChange={() => {}} />)
    const cartButtonHtml = html.slice(html.indexOf(tabOpenTag(html, '购物车')), html.indexOf('购物车<'))
    expect(cartButtonHtml).toContain('data-ddmc-component="Icon"')
  })

  it('iconAsset 存在：选中/未选中两套图层始终同时挂载（供切换动画交叉淡入淡出），data-state 决定哪一套可见', () => {
    const html = renderToStaticMarkup(<TabBar items={ITEMS_WITH_ASSET} defaultValue="cart" onChange={() => {}} />)
    const homeTag = tabOpenTag(html, '首页')
    const homeButtonHtml = html.slice(html.indexOf(homeTag), html.indexOf('首页<'))
    // 未选中 -> data-state="default"；两套资产都已经渲染（选中态那套靠 CSS 透明度 0 隐藏，不卸载，切换时才有过渡）
    expect(homeButtonHtml).toContain('data-state="default"')
    expect(homeButtonHtml).toContain('data-layer="default"')
    expect(homeButtonHtml).toContain('data-layer="selected"')
    expect(homeButtonHtml).toContain(htmlAttrEscape(TAB_ICON_ASSET_LAYERS.home.default[0]!.src))
    expect(homeButtonHtml).toContain(htmlAttrEscape(TAB_ICON_ASSET_LAYERS.home.selected[0]!.src))
    expect(homeButtonHtml).not.toContain('data-ddmc-component="Icon"')
  })

  it('iconAsset 存在且选中：data-state="selected"，selected 的每一层按登记层序渲染（背景渐变在前、轮廓在后）', () => {
    const html = renderToStaticMarkup(<TabBar items={ITEMS_WITH_ASSET} defaultValue="home" onChange={() => {}} />)
    const homeTag = tabOpenTag(html, '首页')
    const homeButtonHtml = html.slice(html.indexOf(homeTag), html.indexOf('首页<'))
    expect(homeButtonHtml).toContain('data-state="selected"')
    // 两套图层都渲染后，不能再用「src 在整个按钮 HTML 里的位置」比较层序：SVG 内联成 data URI 后两个
    // 图标的字符串开头有一段共同前缀（svg 包装属性），选中图标的 src 可能先在未选中层里被 indexOf 命中。
    // 只比较「selected 图层内部」的层序——取 data-layer="selected" 之后的片段，按 inset 定位
    // （背景层与轮廓层的 inset 不同，字符串唯一）。
    const selectedLayerHtml = homeButtonHtml.slice(homeButtonHtml.indexOf('data-layer="selected"'))
    expect(selectedLayerHtml).toContain(htmlAttrEscape(TAB_ICON_ASSET_LAYERS.home.selected[0]!.src))
    expect(selectedLayerHtml).toContain(htmlAttrEscape(TAB_ICON_ASSET_LAYERS.home.selected[1]!.src))
    const bgInset = TAB_ICON_ASSET_LAYERS.home.selected[0]!.inset
    const iconInset = TAB_ICON_ASSET_LAYERS.home.selected[1]!.inset
    expect(bgInset).not.toBe(iconInset)
    expect(selectedLayerHtml.indexOf(bgInset)).toBeLessThan(selectedLayerHtml.indexOf(iconInset))
  })

  it('切换选中值后 data-state 跟着变（受控/非受控都走同一个 selected 计算）', () => {
    const selectedHtml = renderToStaticMarkup(<TabBar items={ITEMS_WITH_ASSET} value="home" onChange={() => {}} />)
    const selectedHome = selectedHtml.slice(selectedHtml.indexOf(tabOpenTag(selectedHtml, '首页')), selectedHtml.indexOf('首页<'))
    expect(selectedHome).toContain('data-state="selected"')

    const unselectedHtml = renderToStaticMarkup(<TabBar items={ITEMS_WITH_ASSET} value="cart" onChange={() => {}} />)
    const unselectedHome = unselectedHtml.slice(unselectedHtml.indexOf(tabOpenTag(unselectedHtml, '首页')), unselectedHtml.indexOf('首页<'))
    expect(unselectedHome).toContain('data-state="default"')
  })

  it('文案带 tab-bar-label（与图标同节奏的颜色过渡类）', () => {
    const html = renderToStaticMarkup(<TabBar items={ITEMS_WITH_ASSET} defaultValue="home" onChange={() => {}} />)
    const homeButtonHtml = html.slice(html.indexOf(tabOpenTag(html, '首页')), html.indexOf('首页<'))
    expect(homeButtonHtml).toContain('tab-bar-label')
  })

  it('「吃什么」的资产容器不裁切（不设 overflow:hidden），其余 tab 的容器裁切', () => {
    const items = [{ key: 'eat', label: '吃什么', icon: 'Burger' as const, iconAsset: 'eat' as const }, ...ITEMS_WITH_ASSET.slice(1)]
    const html = renderToStaticMarkup(<TabBar items={items} defaultValue="cart" onChange={() => {}} />)
    const eatTag = tabOpenTag(html, '吃什么')
    const eatButtonHtml = html.slice(html.indexOf(eatTag), html.indexOf('吃什么<'))
    expect(eatButtonHtml).not.toContain('overflow:hidden')

    const categoryTag = tabOpenTag(html, '分类')
    const categoryButtonHtml = html.slice(html.indexOf(categoryTag), html.indexOf('分类<'))
    expect(categoryButtonHtml).toContain('overflow:hidden')
  })

  it('榜单（rank）按换算后的百分比 inset 渲染同一份绝对定位、default/selected 只换图（无通用 icon 兜底——图标库没有对应图形，只能靠 iconAsset）', () => {
    const items = [{ key: 'rank', label: '榜单', iconAsset: 'rank' as const }]
    const unselected = renderToStaticMarkup(<TabBar items={items} onChange={() => {}} />)
    expect(unselected).toContain(htmlAttrEscape(TAB_ICON_ASSET_LAYERS.rank.default[0]!.src))
    expect(unselected).toContain(TAB_ICON_ASSET_LAYERS.rank.default[0]!.inset)
    expect(unselected).toContain('data-state="default"')

    const selected = renderToStaticMarkup(<TabBar items={items} defaultValue="rank" onChange={() => {}} />)
    expect(selected).toContain(htmlAttrEscape(TAB_ICON_ASSET_LAYERS.rank.selected[0]!.src))
    expect(selected).toContain('data-state="selected"')
  })
})

describe('TabBar：variant "ai" 广告位（fix round 1，P3-R19）', () => {
  const ITEMS_WITH_AI = [
    { key: 'home', label: '首页', icon: 'Home' as const },
    { key: 'ai', label: 'AI', variant: 'ai' as const },
    { key: 'mine', label: '我的', icon: 'User' as const },
  ]

  it('渲染 ai-circle + ai-text 两层资产，不渲染 <Icon>', () => {
    const html = renderToStaticMarkup(<TabBar items={ITEMS_WITH_AI} defaultValue="home" onChange={() => {}} />)
    const aiTag = tabOpenTagByAriaLabel(html, 'AI')
    const aiButtonHtml = sliceButtonFrom(html, aiTag)
    expect(aiButtonHtml).toContain(htmlAttrEscape(AI_CIRCLE_SRC))
    expect(aiButtonHtml).toContain(htmlAttrEscape(AI_TEXT_LAYER.src))
    expect(aiButtonHtml).toContain(AI_TEXT_LAYER.inset)
    expect(aiButtonHtml).not.toContain('data-ddmc-component="Icon"')
  })

  it('没有可见文案：label 只出现在 aria-label 里，不渲染成文字节点', () => {
    const html = renderToStaticMarkup(<TabBar items={ITEMS_WITH_AI} defaultValue="home" onChange={() => {}} />)
    expect(html).toContain('aria-label="AI"')
    expect(html).not.toContain('>AI<')
  })

  it('无 badge、无 label span：不参与 Badge/文案渲染', () => {
    const html = renderToStaticMarkup(<TabBar items={ITEMS_WITH_AI} defaultValue="home" onChange={() => {}} />)
    const aiTag = tabOpenTagByAriaLabel(html, 'AI')
    const aiButtonHtml = sliceButtonFrom(html, aiTag)
    expect(aiButtonHtml).not.toContain('type-standard-11')
  })

  it('参与正常的 tablist 语义：aria-selected、roving tabindex 与其它 tab 一致', () => {
    const html = renderToStaticMarkup(<TabBar items={ITEMS_WITH_AI} defaultValue="ai" onChange={() => {}} />)
    const aiTag = tabOpenTagByAriaLabel(html, 'AI')
    expect(aiTag).toContain('role="tab"')
    expect(aiTag).toContain('aria-selected="true"')
    expect(aiTag).toContain('tabindex="0"')
    expect(tabOpenTag(html, '首页')).toContain('aria-selected="false"')
  })
})
