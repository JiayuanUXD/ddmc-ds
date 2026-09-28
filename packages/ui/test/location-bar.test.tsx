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

// Track C（fix-wave.md）：address/site 从"组件自带 ddds 示例默认值"改为必填 prop——不传时以前会
// 静默展示一个看起来真实的地址/站点，掩盖"调用方忘记传数据"这个问题。本文件大多数用例并不关心
// address/site 具体是什么（测的是消息图标/福利图形/观测标记等其它东西），改用这个共享常量显式传参，
// 而不是让每条用例各自重复写一遍同一对字面量。
const DEFAULT_ADDRESS = '张建创业工坊'
const DEFAULT_SITE = '唐镇站'

describe('LocationBar（SSR 渲染：地址/站点必填、可选交互、非交互装饰）', () => {
  it('渲染传入的 address/site', () => {
    const html = renderToStaticMarkup(<LocationBar address="上海市浦东新区世纪大道1号" site="陆家嘴站" />)
    expect(html).toContain('上海市浦东新区世纪大道1号')
    expect(html).toContain('陆家嘴站')
  })

  it('文案单行截断：地址文字带省略号相关的结构类名', () => {
    const html = renderToStaticMarkup(<LocationBar address="很长很长很长很长很长很长很长很长很长的收货地址文案" site={DEFAULT_SITE} />)
    expect(html).toContain('text-ellipsis')
    expect(html).toContain('whitespace-nowrap')
  })

  describe('地址区域：onAddressPress 缺席时非交互（OptionalPressable）', () => {
    it('没有 onAddressPress：没有 <button>（地址仍展示，只是不可交互）', () => {
      const html = renderToStaticMarkup(<LocationBar address={DEFAULT_ADDRESS} site={DEFAULT_SITE} />)
      const beforeAddress = html.slice(0, html.indexOf(DEFAULT_ADDRESS))
      expect(beforeAddress).not.toContain('<button')
    })

    it('传了 onAddressPress：交互，渲染出按钮；无障碍名称来自可见内容（含地址），不再有覆盖它的静态 aria-label（fix round 1，P3-R19：WCAG 2.5.3 label-in-name）', () => {
      const html = renderToStaticMarkup(<LocationBar address={DEFAULT_ADDRESS} site={DEFAULT_SITE} onAddressPress={() => {}} />)
      const beforeAddress = html.slice(0, html.indexOf(DEFAULT_ADDRESS))
      expect(beforeAddress).toContain('<button')
      const buttonOpenTag = beforeAddress.slice(beforeAddress.lastIndexOf('<button'))
      expect(buttonOpenTag).not.toContain('aria-label')
      expect(html).toContain('sr-only')
      expect(html.indexOf('收货地址：')).toBeGreaterThanOrEqual(0)
      expect(html.indexOf('收货地址：')).toBeLessThan(html.indexOf(DEFAULT_ADDRESS))
    })
  })

  describe('消息图标：onMessagePress 缺席时非交互（OptionalPressable）', () => {
    it('没有 onMessagePress：没有带「消息」无障碍名称的 button', () => {
      const html = renderToStaticMarkup(<LocationBar address={DEFAULT_ADDRESS} site={DEFAULT_SITE} />)
      expect(html).not.toContain('aria-label="消息"')
    })

    it('传了 onMessagePress：交互，渲染出带无障碍名称「消息」的按钮', () => {
      const html = renderToStaticMarkup(<LocationBar address={DEFAULT_ADDRESS} site={DEFAULT_SITE} onMessagePress={() => {}} />)
      expect(html).toContain('aria-label="消息"')
    })
  })

  it('站点角标：展示在地址后方，底色引用 station-badge-bg 组件值', () => {
    const html = renderToStaticMarkup(<LocationBar address={DEFAULT_ADDRESS} site={DEFAULT_SITE} />)
    expect(html).toContain('background-color:var(--location-bar-station-badge-bg)')
  })

  it('福利中心装饰图形：aria-hidden，不是交互元素（没有对应的 onXxx 回调）', () => {
    const html = renderToStaticMarkup(<LocationBar address={DEFAULT_ADDRESS} site={DEFAULT_SITE} onAddressPress={() => {}} onMessagePress={() => {}} />)
    expect(html).toContain('aria-hidden')
    expect(html).toContain('免费菜')
    // 两个真正交互的按钮之外，不应该再有第三个 <button>
    expect(html.split('<button').length - 1).toBe(2)
  })

  it('福利中心装饰图形：按 outer1→outer2→inner 顺序渲染 ddds 原始三层资产，不再是 Icon(Gift) 占位（fix round 1，P3-R19）', () => {
    const html = renderToStaticMarkup(<LocationBar address={DEFAULT_ADDRESS} site={DEFAULT_SITE} />)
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
    const html = renderToStaticMarkup(<LocationBar address={DEFAULT_ADDRESS} site={DEFAULT_SITE} />)
    expect(html).toContain('var(--location-bar-welfare-stamp-text-letter-spacing)')
  })

  it('携带契约观测标记', () => {
    const html = renderToStaticMarkup(<LocationBar address={DEFAULT_ADDRESS} site={DEFAULT_SITE} />)
    expect(html).toContain(`data-ddmc-component="${locationBarContract.name}"`)
    expect(html).toContain(`data-ddmc-version="${locationBarContract.version}"`)
  })
})
