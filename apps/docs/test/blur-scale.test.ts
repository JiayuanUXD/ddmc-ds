// 模糊类别页（BlurScale）的毛玻璃演示：内联 style 不经过 Vite 的 CSS 管线（Lightning CSS），没有任何
// 环节会按构建目标补 -webkit- 前缀；Safari/iOS 18 之前只认 -webkit-backdrop-filter，而 Vite 默认构建
// 目标包含 Safari/iOS 16.4，所以组件必须自己同值双写标准属性与前缀属性。
// 用 SSR（renderToStaticMarkup）而不是浏览器测试：Chromium 不认 -webkit-backdrop-filter，React 客户端
// 渲染经 CSSOM 赋值 style.WebkitBackdropFilter 时会被静默丢弃，浏览器模式里观测不到这条前缀声明。
// "unit" project 只收 `test/**/*.test.ts`（test/ 顶层的 .tsx 是 icon-safety-net 系列的浏览器测试），
// 所以这里用 createElement 而不是 JSX。
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { BlurScale } from '../src/pages/tokens/BlurScale.js'

describe('BlurScale：毛玻璃演示的模糊样式（SSR 渲染）', () => {
  it('同时写标准属性与 -webkit- 前缀属性（Safari/iOS 18 之前只认前缀版），取值都来自 blur.glass 设计变量', () => {
    const html = renderToStaticMarkup(createElement(BlurScale))
    // 标准属性前面必须是 `;` 或 `"`（style 属性开头）：`-webkit-backdrop-filter:…` 本身就包含 `backdrop-filter:…` 这个子串
    expect(html).toMatch(/[;"]backdrop-filter:blur\(var\(--blur-glass\)\)/)
    expect(html).toContain('-webkit-backdrop-filter:blur(var(--blur-glass))')
  })
})
