// 验证 @ddmc-ds/ui 主入口（含 Sheet/Toast/DeviceProvider，间接依赖 antd-mobile）能在 node 环境
// 正常 import 并 SSR 渲染——antd-mobile 没有 package.json "exports" 字段，"main" 指向
// ./cjs/index.js（内部逐组件 require 自己的 .css），Vitest 默认把 node_modules 依赖当 SSR
// "external" 处理，外部化后 Node 直接 require() 这些文件、不经过 Vite 转换，遇到 require("*.css")
// 会报 SyntaxError。这个测试依赖 vitest.config.ts 的 "unit" project 展开
// `@ddmc-ds/ui/vitest-preset`（test.server.deps.inline 包含 antd-mobile）才能通过。
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Button } from '../src/index.js'

describe('主入口在 node 环境可用', () => {
  it('从 @ddmc-ds/ui 主入口导入组件，renderToStaticMarkup 渲染成功', () => {
    const html = renderToStaticMarkup(<Button>去结算</Button>)
    expect(html).toContain('去结算')
  })
})
