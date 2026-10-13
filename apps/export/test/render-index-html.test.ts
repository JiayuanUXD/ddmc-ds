// C3（final-fix-C）：导出目录页（dist-html/index.html，由 renderIndexHtml 生成）曾经手写一份
// <style>，颜色（#F5F5F5/#1A1A1A/#fff/#808080）、圆角（12px）、间距、字号全部是裸值，没有走设计
// 变量——CLAUDE.md 的全局规则「颜色必须引用 token」的精神在这里没有落实。虽然 apps/export/scripts
// 不在 pnpm lint:tokens 扫描的 apps/*/src 范围内（这份目录页是构建脚本产出的静态 HTML，不经过
// Tailwind/PostCSS 管线，没法用 Tailwind 工具类），硬编码本身仍然是问题：设计变量改了这里不会跟着
// 变。改成从 @ddmc-ds/tokens 的 `values`（解析后的字面量，适合直接拼进不依赖 tokens.css 的静态
// 字符串）取值。
import { describe, expect, it } from 'vitest'
import { values } from '@ddmc-ds/tokens'
import { renderIndexHtml } from '../scripts/export.js'
import type { PageBuildResult } from '../scripts/export.js'

function fakeResult(id: string, title: string): PageBuildResult {
  return {
    id,
    title,
    file: `/tmp/${id}.html`,
    noticesFile: `/tmp/${id}.third-party-notices.txt`, // 接手整修 B：PageBuildResult 新增字段，夹具补上（不影响本文件断言）
    breakdown: { totalBytes: 0, jsBytes: 0, cssBytes: 0, imageBytes: 0, imageCount: 0, otherBytes: 0 },
    iconCount: 0,
    buildLogs: [],
    cssVariables: { declaredBefore: [], danglingBefore: [], tokenPathVariables: [], removed: [], removedBytes: 0 }, // 组件暗黑模式 D5：PageBuildResult 新增字段，夹具补上（不影响本文件断言）
  }
}

describe('renderIndexHtml：目录页样式取自设计变量，不写死颜色/px（C3）', () => {
  const html = renderIndexHtml([fakeResult('product-detail', '商品详情')])

  it('页面背景色 / 正文色 / 卡片背景色 / 次要文字色都来自 values.color，不是裸的十六进制', () => {
    expect(html).toContain(values.color.bg.page)
    expect(html).toContain(values.color.text.primary)
    expect(html).toContain(values.color.bg.card)
    expect(html).toContain(values.color.text.tertiary)
  })

  it('卡片圆角取自 values.radius.card，不是裸写的 12px', () => {
    expect(html).toContain(values.radius.card)
  })

  it('间距、字号、字重、字体族都来自 values.space / values.font，不是裸像素/裸数字/裸字体名', () => {
    expect(html).toContain(values.space['32'])
    expect(html).toContain(values.space['16'])
    expect(html).toContain(values.space['24'])
    expect(html).toContain(values.space['12'])
    expect(html).toContain(values.space['4'])
    expect(html).toContain(values.font.size['20'])
    expect(html).toContain(values.font.size['16'])
    expect(html).toContain(values.font.size['12'])
    expect(html).toContain(String(values.font.weight.semibold))
    // 旧版写死的是 `'PingFang SC',-apple-system,sans-serif`（缺 BlinkMacSystemFont/Helvetica Neue
    // 兜底字体，单引号包裹风格也和 values.font.family.base 不一样）——直接比对完整字体族字符串，
    // 而不是只查"PingFang SC"这个子串，才能真正验证这里改成了引用同一份设计变量、而不是凑巧相似。
    expect(html).toContain(values.font.family.base)
  })

  it('仍然是中文目录页（保持既有行为，只是样式来源变了）', () => {
    expect(html).toContain('叮咚设计系统 · 页面导出')
    expect(html).toContain('商品详情')
    expect(html).toContain('product-detail')
  })
})

// 整修 B 评审 Minor-3：导出目录页原来没提每页旁边的 <id>.third-party-notices.txt
describe('renderIndexHtml：列出每页的第三方许可声明文件', () => {
  it('每个页面一条指向 ./<id>.third-party-notices.txt 的链接，文字说明是第三方许可声明', () => {
    const html = renderIndexHtml([fakeResult('product-detail', '商品详情'), fakeResult('home', '首页')])
    expect(html).toContain('第三方许可声明')
    expect(html).toContain('href="./product-detail.third-party-notices.txt"')
    expect(html).toContain('href="./home.third-party-notices.txt"')
  })
})
