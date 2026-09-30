// 接手 T2（设计负责人 2026-09-30 决定 D-7：参考机型由 375×812 改为 390×844）：浏览器测试的视口一律取自设计变量
// layout.screen（`const DEVICE = { width: Number.parseFloat(values.layout.screen.width), … }`，再 `page.viewport(DEVICE.width, DEVICE.height)`），
// 不许写死数字——否则参考机型再变时，截图基准会悄悄停在旧机型上。
//
// 文档站（apps/docs）的浏览器测试会把视口设成桌面或窄屏窗口（1280×960、900×800、500×800 等）：那是文档站外壳自己的响应式断点，
// 不是参考机型，也不产生截图基准，而且这些文件归文档站分支（接手计划 G15 不许本计划改）。所以在 apps/docs 里只拦手机宽度的写死视口
// ——第一个参数小于 DOCS_SHELL_MIN_WIDTH（比任何手机都宽）；外壳在手机宽度下的排版检查（shell.test.tsx 的 PHONE 常量）不写数字字面量，
// 本来就不会被匹配到。其它位置（packages/*、apps/export 等）宽、高两个参数只要有一个写死数字就拦（接手 T2 修复轮 1，评审 M-6：
// 原来只看第一个参数，`page.viewport(DEVICE.width, 812)` 能混过去）。按整个 `.viewport(…)` 调用匹配，调用写成多行也认得出来。
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { globSync } from 'tinyglobby'
import { describe, expect, it } from 'vitest'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
const DOCS_TEST = /^apps\/docs\/test\//
const DOCS_SHELL_MIN_WIDTH = 500

/** `.viewport(宽, 高…)` 调用：捕获前两个参数（去掉首尾空白），参数之间、括号内可以换行 */
const VIEWPORT_CALL = /\.viewport\(\s*([^,()]*?)\s*,\s*([^,()]*?)\s*[,)]/g
const NUMBER_LITERAL = /^\d+(\.\d+)?$/

/** 这段源码里写死了不该写死的视口的每一处调用：行号（调用开始的那一行）与调用原文（规则见文件头） */
function hardCodedViewports(file: string, text: string): { line: number; call: string }[] {
  const found: { line: number; call: string }[] = []
  for (const match of text.matchAll(VIEWPORT_CALL)) {
    const [call, width, height] = match
    const numericWidth = NUMBER_LITERAL.test(width!)
    const numericHeight = NUMBER_LITERAL.test(height!)
    const bad = DOCS_TEST.test(file) ? numericWidth && Number(width) < DOCS_SHELL_MIN_WIDTH : numericWidth || numericHeight
    if (bad) found.push({ line: text.slice(0, match.index).split('\n').length, call: call.replace(/\s+/g, ' ') })
  }
  return found
}

/** 规则用例用：这段代码里有没有写死的视口 */
function isHardCodedViewport(file: string, text: string): boolean {
  return hardCodedViewports(file, text).length > 0
}

describe('测试视口一律取自 layout.screen（D-7：参考机型 390×844，不许写死数字）', () => {
  const files = globSync(['packages/*/test/**/*.{ts,tsx}', 'apps/*/test/**/*.{ts,tsx}'], { cwd: REPO_ROOT, ignore: ['**/node_modules/**'] })

  it('扫到了测试文件（防止 glob 写错让守卫空转）', () => {
    expect(files.length).toBeGreaterThan(50)
  })

  it('没有 page.viewport(<数字>, …) / page.viewport(…, <数字>) 这种写死的视口', () => {
    const offenders = files.flatMap((f) => hardCodedViewports(f, readFileSync(join(REPO_ROOT, f), 'utf8')).map(({ line, call }) => `${f}:${line}: ${call}`))
    expect(offenders).toEqual([])
  })

  it('规则本身：文档站只放行外壳的桌面/窄屏窗口，手机宽度照样拦；别的包任何数字视口都拦（防止放行范围悄悄变大）', () => {
    const docs = 'apps/docs/test/browser/x.test.tsx'
    const ui = 'packages/ui/test/browser/x.test.tsx'
    expect(isHardCodedViewport(docs, 'await page.viewport(1280, 960)')).toBe(false)
    expect(isHardCodedViewport(docs, 'await page.viewport(500, 800)')).toBe(false)
    expect(isHardCodedViewport(docs, 'await page.viewport(375, 812)')).toBe(true)
    expect(isHardCodedViewport(docs, 'await page.viewport(390, 844)')).toBe(true)
    expect(isHardCodedViewport(docs, 'await page.viewport(PHONE.width, PHONE.height)')).toBe(false)
    expect(isHardCodedViewport(ui, 'await page.viewport(375, 812)')).toBe(true)
    expect(isHardCodedViewport(ui, 'await page.viewport(1280, 960)')).toBe(true)
    expect(isHardCodedViewport(ui, 'await page.viewport(DEVICE.width, DEVICE.height)')).toBe(false)
    expect(isHardCodedViewport('apps/export/test/x.test.ts', 'await page.viewport( 390, 844)')).toBe(true)
    // 接手 T2 修复轮 1（评审 M-6）：apps/docs 以外，第二个参数写死数字也拦；调用写成多行也要认得出来
    expect(isHardCodedViewport(ui, 'await page.viewport(DEVICE.width, 812)')).toBe(true)
    expect(isHardCodedViewport('apps/export/test/x.test.ts', 'await page.viewport(DEVICE.width, 844)')).toBe(true)
    expect(isHardCodedViewport(ui, 'await page.viewport(\n  DEVICE.width,\n  812,\n)')).toBe(true)
    expect(isHardCodedViewport(ui, 'await page.viewport(\n  390,\n  DEVICE.height,\n)')).toBe(true)
    // apps/docs 外壳的窗口：第二个参数是数字照样放行（search.test.tsx 的 viewport(original.width, 600)）
    expect(isHardCodedViewport(docs, 'await page.viewport(original.width, 600)')).toBe(false)
  })
})
