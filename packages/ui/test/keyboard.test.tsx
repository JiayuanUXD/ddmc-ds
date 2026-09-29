import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Keyboard } from '../src/keyboard/Keyboard.js'
import { keyboardContract } from '../src/keyboard/keyboard.contract.js'

describe('Keyboard（SSR 渲染：仅用于原型示意、image-like、不可聚焦、契约标记）', () => {
  it('契约 summary 明确写明仅用于原型示意，不是可输入的键盘', () => {
    expect(keyboardContract.summary).toMatch(/原型示意|mockup|不是可输入/)
  })

  it('渲染出 role="img" 与 aria-label="键盘（示意）"', () => {
    const html = renderToStaticMarkup(<Keyboard />)
    expect(html).toContain('role="img"')
    expect(html).toContain('aria-label="键盘（示意）"')
  })

  it('内部结构标了 aria-hidden（图片语义之外，内部对无障碍树不可见）', () => {
    const html = renderToStaticMarkup(<Keyboard />)
    expect(html).toContain('aria-hidden="true"')
  })

  it('不含任何 <button>、不含任何 tabindex（不可聚焦，不是可交互键盘）', () => {
    const html = renderToStaticMarkup(<Keyboard />)
    expect(html).not.toMatch(/<button/)
    expect(html).not.toMatch(/tabindex/i)
  })

  it('mode="upper"（默认）渲染大写字母键', () => {
    const html = renderToStaticMarkup(<Keyboard />)
    expect(html).toContain('>Q<')
    expect(html).not.toContain('>q<')
  })

  it('mode="lower" 渲染小写字母键', () => {
    const html = renderToStaticMarkup(<Keyboard mode="lower" />)
    expect(html).toContain('>q<')
  })

  it('mode="symbol" 渲染数字/符号键', () => {
    const html = renderToStaticMarkup(<Keyboard mode="symbol" />)
    expect(html).toContain('>1<')
    expect(html).toContain('>ABC<')
  })

  // 内联 style 不经过 Vite 的 CSS 管线，没有任何环节按构建目标补 -webkit- 前缀；Safari/iOS 18 之前
  // 只认 -webkit-backdrop-filter，所以 WebkitBackdropFilter 那一行不是冗余，不能删。
  it('背景模糊同时写标准属性与 -webkit- 前缀属性（Safari/iOS 18 之前只认前缀版）', () => {
    const html = renderToStaticMarkup(<Keyboard />)
    // 标准属性前面必须是 `;` 或 `"`（style 属性开头）：`-webkit-backdrop-filter:…` 本身就包含 `backdrop-filter:…` 这个子串
    expect(html).toMatch(/[;"]backdrop-filter:blur\(var\(--keyboard-backdrop-blur\)\)/)
    expect(html).toContain('-webkit-backdrop-filter:blur(var(--keyboard-backdrop-blur))')
  })

  it('三种模式都有对应的契约状态', () => {
    const names = (keyboardContract.states ?? []).map((s) => s.name)
    expect(names).toEqual(expect.arrayContaining(['upper', 'lower', 'symbol']))
  })

  it('渲染携带契约观测标记', () => {
    const html = renderToStaticMarkup(<Keyboard />)
    expect(html).toContain(`data-ddmc-component="${keyboardContract.name}"`)
    expect(html).toContain(`data-ddmc-version="${keyboardContract.version}"`)
  })
})
