// 代码语法高亮（跟进计划 F5：设计负责人 2026-09-30 决定 D6、代为决定 R2；补充说明 task-F5-notes.md 裁定 1–6）：
// - CodeBlock 里的 tsx、json 代码出现高亮分段（每段一个 <span class="docs-code-token-<类别>">），分段拼起来与原始代码逐字相同；
//   类别照 Shiki CSS 变量主题：关键字 keyword，带引号的字符串与小写的 JSX 标签 string-expression，组件名与数字、布尔值 constant，注释 comment；
// - 颜色来自 docs.color.code-* 设计变量，深色下跟着主题变；
// - 复制按钮复制的是原始代码（不含任何高亮标记）；
// - 认不出的语言退回纯文本，不报错；
// - 指南里的围栏代码、组件页使用规则里的围栏代码与 CodeBlock 用同一套高亮。
// 高亮库在按需 chunk 里，第一次渲染是纯文本，加载完才换成分段，所以都用 expect.poll 等。
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import manifest from '../../../../packages/tokens/dist/tokens.json'
import { App } from '../../src/App.js'
import { CodeBlock } from '../../src/pages/components/CodeBlock.js'
import { LAZY_WAIT } from './lazy-wait.js'

const TSX = `import { Button } from '@ddmc-ds/ui'

// 提交按钮
export function Demo() {
  return <Button type="primary" fullWidth>提交 1</Button>
}
`

const JSON_CODE = `{
  "id": "summary",
  "type": "ProductSummary",
  "props": { "count": 2, "visible": true }
}`

const tokens = (manifest as { tokens: { path: string; value: unknown; modes?: { light?: unknown; dark?: unknown } }[] }).tokens
const byPath = new Map(tokens.map((t) => [t.path, t]))

/** 登记的颜色（#RRGGBB）→ 计算样式里的 rgb(r, g, b) */
function rgb(hex: unknown): string {
  const h = String(hex).replace('#', '')
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
  return `rgb(${r}, ${g}, ${b})`
}

const segments = (root: Element, kind: string) => [...root.querySelectorAll(`span.docs-code-token-${kind}`)].map((s) => s.textContent)
const highlighted = (root: Element | null) => !!root && root.querySelector('span[class^="docs-code-token-"]') !== null

beforeEach(async () => {
  await page.viewport(1280, 960)
})

afterEach(async () => {
  vi.restoreAllMocks()
  delete document.documentElement.dataset.theme
  await page.viewport(1280, 960)
})

describe('CodeBlock 的语法高亮', () => {
  it('tsx：关键字、字符串、注释、组件名各成一段，分段拼起来与原始代码逐字相同', async () => {
    const screen = await render(<CodeBlock code={TSX} language="tsx" collapsible={false} />)
    const code = screen.container.querySelector('code')!
    await expect.poll(() => highlighted(code), LAZY_WAIT).toBe(true)
    expect(segments(code, 'keyword')).toEqual(expect.arrayContaining(['import', 'from', 'export', 'function', 'return']))
    expect(segments(code, 'string-expression').join('')).toContain("'@ddmc-ds/ui'")
    expect(segments(code, 'comment').join('')).toContain('// 提交按钮')
    expect(segments(code, 'constant'), 'JSX 里的组件名（与 HeroUI 一样归常量）').toContain('Button')
    expect(code.textContent).toBe(TSX)
  })

  it('json：键、字符串值、数字与布尔值分属不同类别', async () => {
    const screen = await render(<CodeBlock code={JSON_CODE} language="json" collapsible={false} />)
    const code = screen.container.querySelector('code')!
    await expect.poll(() => highlighted(code), LAZY_WAIT).toBe(true)
    expect(segments(code, 'keyword').join('')).toContain('id')
    expect(segments(code, 'string-expression').join('')).toContain('ProductSummary')
    expect(segments(code, 'constant')).toEqual(expect.arrayContaining(['2', 'true']))
    expect(code.textContent).toBe(JSON_CODE)
  })

  it('颜色来自 docs.color.code-*：浅色、深色各一套，深色下跟着主题变', async () => {
    const screen = await render(<CodeBlock code={TSX} language="tsx" collapsible={false} />)
    const code = screen.container.querySelector('code')!
    await expect.poll(() => highlighted(code), LAZY_WAIT).toBe(true)
    const first = (kind: string) => code.querySelector(`span.docs-code-token-${kind}`)!
    const kinds = ['keyword', 'string-expression', 'comment']
    for (const kind of kinds) {
      const token = byPath.get(`docs.color.code-${kind}`)
      expect(token, `docs.color.code-${kind} 已登记`).toBeDefined()
      expect(getComputedStyle(first(kind)).color, `浅色 ${kind}`).toBe(rgb(token!.modes?.light ?? token!.value))
    }
    document.documentElement.dataset.theme = 'dark'
    for (const kind of kinds) {
      const token = byPath.get(`docs.color.code-${kind}`)!
      expect(token.modes?.dark, `docs.color.code-${kind} 有深色取值`).toBeDefined()
      expect(getComputedStyle(first(kind)).color, `深色 ${kind}`).toBe(rgb(token.modes!.dark))
    }
    expect(getComputedStyle(first('keyword')).color, '深色与浅色不同').not.toBe(rgb(byPath.get('docs.color.code-keyword')!.modes?.light))
  })

  it('复制按钮复制的是原始代码：不含任何高亮标记', async () => {
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    const screen = await render(<CodeBlock code={TSX} language="tsx" collapsible={false} />)
    await expect.poll(() => highlighted(screen.container.querySelector('code')), LAZY_WAIT).toBe(true)
    await userEvent.click(screen.getByRole('button', { name: '复制代码' }).element())
    expect(writeText).toHaveBeenCalledWith(TSX)
  })

  it('认不出的语言：退回纯文本（没有高亮分段），不报错', async () => {
    const errors = vi.spyOn(console, 'error')
    const yaml = 'name: ddmc\nlist:\n  - a\n'
    const screen = await render(<CodeBlock code={yaml} language={'yaml' as 'tsx'} collapsible={false} />)
    const code = screen.container.querySelector('code')!
    // 给高亮库足够的时间：已知语言在这段时间里早就出现分段了（上面几条用例）
    await render(<CodeBlock code={TSX} language="tsx" collapsible={false} />)
    await expect.poll(() => document.querySelectorAll('code span[class^="docs-code-token-"]').length, LAZY_WAIT).toBeGreaterThan(0)
    expect(highlighted(code)).toBe(false)
    expect(code.textContent).toBe(yaml)
    expect(errors).not.toHaveBeenCalled()
  })
})

describe('指南、使用规则里的围栏代码与 CodeBlock 用同一套高亮（裁定 6）', () => {
  const renderAt = (path: string) =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>,
    )

  it('指南 page-config：json、bash 围栏代码有高亮分段，文字与原文相同', async () => {
    await renderAt('/guides/page-config')
    await expect.poll(() => document.querySelectorAll('[data-docs-article] pre code').length, LAZY_WAIT).toBe(2)
    const [json, bash] = [...document.querySelectorAll('[data-docs-article] pre code')]
    await expect.poll(() => highlighted(json!), LAZY_WAIT).toBe(true)
    expect(segments(json!, 'keyword').join('')).toContain('dsVersion')
    expect(segments(json!, 'string-expression').join('')).toContain('product-detail')
    expect(json!.textContent).toContain('"title": "商品详情"')
    await expect.poll(() => highlighted(bash!), LAZY_WAIT).toBe(true)
    expect(bash!.textContent?.trim()).toBe('pnpm check:pages')
  })

  it('指南 figma-writeback：没标语言的围栏代码保持纯文本；标了 json 的照样高亮', async () => {
    await renderAt('/guides/figma-writeback')
    await expect.poll(() => document.querySelectorAll('[data-docs-article] pre code').length, LAZY_WAIT).toBeGreaterThan(4)
    const blocks = [...document.querySelectorAll('[data-docs-article] pre code')]
    await expect.poll(() => highlighted(blocks[0]!), LAZY_WAIT).toBe(true)
    const plain = blocks.find((b) => b.textContent?.includes('pnpm tokens:compare-figma'))!
    expect(highlighted(plain)).toBe(false)
  })

  it('组件页使用规则（rules.md 经 marked 渲染）：tsx 围栏代码有高亮分段，文字与原文相同', async () => {
    await renderAt('/components/DividerTitle')
    await expect.poll(() => document.querySelector('#rules ~ .docs-prose pre code'), LAZY_WAIT).not.toBeNull()
    const code = [...document.querySelectorAll('#rules ~ .docs-prose pre code')].find((c) => c.textContent?.includes('<DividerTitle text="猜你喜欢" />'))!
    expect(code).toBeDefined()
    await expect.poll(() => highlighted(code), LAZY_WAIT).toBe(true)
    expect(segments(code, 'constant'), '组件名').toContain('DividerTitle')
    expect(code.textContent?.trim()).toBe('<DividerTitle text="猜你喜欢" />')
  })
})
