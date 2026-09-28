import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { WELFARE_LAYERS } from '../src/location-bar/assets/layers.js'
import { LocationBar } from '../src/location-bar/LocationBar.js'
import { locationBarContract } from '../src/location-bar/location-bar.contract.js'

/** 小于 Vite `assetsInlineLimit`（默认 4KB）的 `.svg` 会被内联成 `data:image/svg+xml,...`，内容里的
 * `'`/`&` 经 `renderToStaticMarkup` 序列化成 HTML 属性值时会被转义——比较前对原始导入值同样转义一遍
 * （与 tab-bar.test.tsx 的 htmlAttrEscape 同一份逻辑，说明见那边）。 */
function htmlAttrEscape(raw: string): string {
  return raw.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

describe('LocationBar（SSR 渲染：地址/站点默认值、可选交互、非交互装饰）', () => {
  it('不传 address/site 时使用 ddds 示例默认值', () => {
    const html = renderToStaticMarkup(<LocationBar />)
    expect(html).toContain('张建创业工坊')
    expect(html).toContain('唐镇站')
  })

  it('传入 address/site 时覆盖默认值', () => {
    const html = renderToStaticMarkup(<LocationBar address="上海市浦东新区世纪大道1号" site="陆家嘴站" />)
    expect(html).toContain('上海市浦东新区世纪大道1号')
    expect(html).toContain('陆家嘴站')
    expect(html).not.toContain('张建创业工坊')
  })

  it('文案单行截断：地址文字带省略号相关的结构类名', () => {
    const html = renderToStaticMarkup(<LocationBar address="很长很长很长很长很长很长很长很长很长的收货地址文案" />)
    expect(html).toContain('text-ellipsis')
    expect(html).toContain('whitespace-nowrap')
  })

  describe('地址区域：onAddressPress 缺席时非交互（OptionalPressable）', () => {
    it('没有 onAddressPress：没有 <button>（地址仍展示，只是不可交互）', () => {
      const html = renderToStaticMarkup(<LocationBar />)
      // 消息图标那部分也可能出现 button，这里单独取地址文案之前最近的可交互标签判断
      const beforeAddress = html.slice(0, html.indexOf('张建创业工坊'))
      expect(beforeAddress).not.toContain('<button')
    })

    it('传了 onAddressPress：交互，渲染出按钮；无障碍名称来自可见内容（含地址），不再有覆盖它的静态 aria-label（fix round 1，P3-R19：WCAG 2.5.3 label-in-name）', () => {
      const html = renderToStaticMarkup(<LocationBar onAddressPress={() => {}} />)
      const beforeAddress = html.slice(0, html.indexOf('张建创业工坊'))
      expect(beforeAddress).toContain('<button')
      // 按钮开标签本身不再带 aria-label——名称必须来自可见内容，不能被一个固定字符串覆盖
      const buttonOpenTag = beforeAddress.slice(beforeAddress.lastIndexOf('<button'))
      expect(buttonOpenTag).not.toContain('aria-label')
      // 视觉隐藏的「收货地址：」前缀 + 可见地址文案共同构成 name-from-content，顺序在地址文案之前
      expect(html).toContain('sr-only')
      expect(html.indexOf('收货地址：')).toBeGreaterThanOrEqual(0)
      expect(html.indexOf('收货地址：')).toBeLessThan(html.indexOf('张建创业工坊'))
    })
  })

  describe('消息图标：onMessagePress 缺席时非交互（OptionalPressable）', () => {
    it('没有 onMessagePress：没有带「消息」无障碍名称的 button', () => {
      const html = renderToStaticMarkup(<LocationBar />)
      expect(html).not.toContain('aria-label="消息"')
    })

    it('传了 onMessagePress：交互，渲染出带无障碍名称「消息」的按钮', () => {
      const html = renderToStaticMarkup(<LocationBar onMessagePress={() => {}} />)
      expect(html).toContain('aria-label="消息"')
    })
  })

  it('站点角标：展示在地址后方，底色引用 station-badge-bg 组件值', () => {
    const html = renderToStaticMarkup(<LocationBar />)
    expect(html).toContain('background-color:var(--location-bar-station-badge-bg)')
  })

  it('福利中心装饰图形：aria-hidden，不是交互元素（没有对应的 onXxx 回调）', () => {
    const html = renderToStaticMarkup(<LocationBar onAddressPress={() => {}} onMessagePress={() => {}} />)
    expect(html).toContain('aria-hidden')
    expect(html).toContain('免费菜')
    // 两个真正交互的按钮之外，不应该再有第三个 <button>
    expect(html.split('<button').length - 1).toBe(2)
  })

  it('福利中心装饰图形：按 outer1→outer2→inner 顺序渲染 ddds 原始三层资产，不再是 Icon(Gift) 占位（fix round 1，P3-R19）', () => {
    const html = renderToStaticMarkup(<LocationBar />)
    const [outer1, outer2, inner] = WELFARE_LAYERS
    const outer1Src = htmlAttrEscape(outer1!.src)
    const outer2Src = htmlAttrEscape(outer2!.src)
    const innerSrc = htmlAttrEscape(inner!.src)
    expect(html).toContain(outer1Src)
    expect(html).toContain(outer2Src)
    expect(html).toContain(innerSrc)
    // lastIndexOf，不是 indexOf：超过 Vite assetsInlineLimit 的资产（welfare-inner.svg，走
    // /src/.../xxx.svg 纯路径而不是内联 data URI）在 SSR 渲染时会在文档最前面额外插入一条
    // <link rel="preload">，同一个 src 字符串出现两次——只有"最后一次出现"才是真正分层渲染的
    // <img> 标签，用它比较层序才准确。
    expect(html.lastIndexOf(outer1Src)).toBeLessThan(html.lastIndexOf(outer2Src))
    expect(html.lastIndexOf(outer2Src)).toBeLessThan(html.lastIndexOf(innerSrc))
    expect(html).not.toContain('icon-brand')
  })

  it('「免费菜」印章文字：读取新增的字间距变量（letterSpacing，fix round 1，P3-R19）', () => {
    const html = renderToStaticMarkup(<LocationBar />)
    expect(html).toContain('var(--location-bar-welfare-stamp-text-letter-spacing)')
  })

  it('携带契约观测标记', () => {
    const html = renderToStaticMarkup(<LocationBar />)
    expect(html).toContain(`data-ddmc-component="${locationBarContract.name}"`)
    expect(html).toContain(`data-ddmc-version="${locationBarContract.version}"`)
  })
})
