// 外壳常驻部分不得静态引入重量级模块（方案 §9）：@ddmc-ds/ui 主入口（实测首屏 +120 KB）、@ddmc-ds/tokens 的运行时
// 值（`vars` 整份约 97 KB，旧外壳就是这样把首屏顶到预算边上的）、data/content.ts、data/content-source.ts（全部 mock、
// 页面配置、资源地址；main 把 mock 与资源表拆到了 content-source.ts，两个都不许进外壳），以及指南正文（docs/guides 下的
// .md/.mdx：外壳只带指南列表 virtual:ddmc-guides，正文经非 eager 的 glob 按需加载）。按需加载的组件页、预览
// iframe、指南页不在检查范围内。
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const SRC = fileURLToPath(new URL('../src/', import.meta.url))
// icons：DocsIcon 被顶部栏、抽屉、深浅色切换直接用，也是常驻文件（跟进计划 F2）
const SHELL_DIRS = ['layout', 'theme', 'icons']
// 外壳的 Sidebar 静态引入 data/status.ts、data/token-categories.ts、data/guides.ts（指南列表），它们也是常驻文件
const SHELL_FILES = [
  'App.tsx',
  'data/contracts.ts',
  'data/guides.ts',
  'data/pages.ts',
  'data/start-order.ts',
  'data/start.ts',
  'data/status.ts',
  'data/token-categories.ts',
  'search/useSearchLauncher.tsx',
]

function shellFiles(): string[] {
  const out = SHELL_FILES.map((f) => join(SRC, f)).filter((f) => existsSync(f))
  for (const dir of SHELL_DIRS) {
    const full = join(SRC, dir)
    if (!existsSync(full)) continue
    for (const entry of readdirSync(full)) if (/\.tsx?$/.test(entry)) out.push(join(full, entry))
  }
  return out
}

/** `import type { X }`、`import { type A, type B }` 只在编译期存在，不进产物 */
function isTypeOnlyClause(clause: string): boolean {
  const trimmed = clause.trim()
  if (/^type\s/.test(trimmed)) return true
  const named = /^\{([\s\S]*)\}$/.exec(trimmed)?.[1]
  return (
    named !== undefined &&
    named
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .every((s) => /^type\s/.test(s))
  )
}

/** 运行时引入 @ddmc-ds/tokens（含子路径）的语句：具名/默认/命名空间导入、副作用导入、export … from。
 * 子句里不许出现引号或分号，避免在没有分号的代码里从前一条 import 一路匹配到这一条。 */
function runtimeTokensImports(text: string): string[] {
  const hits: string[] = []
  for (const m of text.matchAll(/^(?:import|export)\b([^;'"]*?)\bfrom\s*['"]@ddmc-ds\/tokens(?:\/[^'"]*)?['"]/gm)) {
    if (!isTypeOnlyClause(m[1]!)) hits.push(m[0])
  }
  for (const m of text.matchAll(/^import\s*['"]@ddmc-ds\/tokens(?:\/[^'"]*)?['"]/gm)) hits.push(m[0])
  return hits
}

/** 把指南正文静态带进外壳的写法：`import Body from '….mdx'` / `import '….md'` / `export … from '….mdx'`，
 * 或者 docs/guides 的 glob 带 `eager: true`。指南正文留在按需加载的 chunk 里，外壳只需要指南列表。 */
function guideBodyImports(text: string): string[] {
  const hits: string[] = []
  for (const m of text.matchAll(/^(?:import|export)\b([^;'"]*?)\bfrom\s*['"][^'"]*\.mdx?['"]/gm)) hits.push(m[0])
  for (const m of text.matchAll(/^import\s*['"][^'"]*\.mdx?['"]/gm)) hits.push(m[0])
  for (const m of text.matchAll(/import\.meta\.glob\(\s*['"][^'"]*docs\/guides[^'"]*['"][^)]*\beager\s*:\s*true/g)) hits.push(m[0])
  return hits
}

describe('外壳常驻部分的静态引入', () => {
  for (const file of shellFiles()) {
    it(relative(SRC, file), () => {
      const text = readFileSync(file, 'utf8')
      expect(text, '外壳不能静态引入 @ddmc-ds/ui 主入口，图标用 DocsIcon（lucide-react、@gravity-ui/icons）').not.toMatch(/^import [^;]*from '@ddmc-ds\/ui'/m)
      expect(text, '外壳不能引入 data/content.ts 或 data/content-source.ts，页面列表用 data/pages.ts').not.toMatch(
        /from '[./]*(?:data\/)?content(?:-source)?\.js'/,
      )
      expect(
        runtimeTokensImports(text),
        '外壳常驻文件不能在运行时引入 @ddmc-ds/tokens（`vars` 整份进首屏约 97 KB）：只用 CSS 变量与 docs-* 类；仅类型的 import type 可以',
      ).toEqual([])
      expect(guideBodyImports(text), '外壳常驻文件不能静态引入指南正文（.md/.mdx，或 eager 的 glob）：正文按需加载，外壳只带指南列表').toEqual([])
    })
  }
})

describe('guideBodyImports（守卫自检）', () => {
  it('静态引入指南正文、eager 的 glob 都拦得住', () => {
    expect(guideBodyImports("import Body from '../../../../docs/guides/tokens.mdx'")).toHaveLength(1)
    expect(guideBodyImports("import '../../../../docs/guides/figma-writeback.md'")).toHaveLength(1)
    expect(guideBodyImports("export { default } from '../../../../docs/guides/tokens.mdx'")).toHaveLength(1)
    expect(guideBodyImports("const all = import.meta.glob('../../../../docs/guides/*.{md,mdx}', { eager: true })")).toHaveLength(1)
  })

  it('外壳该有的写法放行：指南列表的虚拟模块、非 eager 的 glob（按需 import()）；别处的 eager glob 不归这条管', () => {
    expect(guideBodyImports("import { guides } from 'virtual:ddmc-guides'")).toEqual([])
    expect(guideBodyImports("const loaders = import.meta.glob('../../../../docs/guides/*.{md,mdx}')")).toEqual([])
    expect(guideBodyImports("const loaders = import.meta.glob('../../../../docs/guides/*.{md,mdx}', { import: 'default' })")).toEqual([])
    expect(guideBodyImports("const mocks = import.meta.glob('../../../../content/mocks/*.json', { eager: true })")).toEqual([])
    expect(guideBodyImports("// import Body from './tokens.mdx'")).toEqual([])
  })

  it('没有分号的代码里，前一条普通 import 不会连累后一条', () => {
    expect(guideBodyImports("import { a } from './a.js'\nimport { b } from './b.js'\n")).toEqual([])
    expect(guideBodyImports("import { a } from './a.js'\nimport Body from './tokens.mdx'\n")).toHaveLength(1)
  })
})

describe('runtimeTokensImports（守卫自检）', () => {
  it('运行时引入都拦得住', () => {
    expect(runtimeTokensImports("import { vars } from '@ddmc-ds/tokens'")).toHaveLength(1)
    expect(runtimeTokensImports("import { vars, type TokenPath } from '@ddmc-ds/tokens'")).toHaveLength(1)
    expect(runtimeTokensImports("import tokens from '@ddmc-ds/tokens/tokens.json'")).toHaveLength(1)
    expect(runtimeTokensImports("import * as t from '@ddmc-ds/tokens'")).toHaveLength(1)
    expect(runtimeTokensImports("import '@ddmc-ds/tokens/tokens.css'")).toHaveLength(1)
    expect(runtimeTokensImports("export { vars } from '@ddmc-ds/tokens'")).toHaveLength(1)
    expect(runtimeTokensImports("import {\n  vars,\n  type TokenPath,\n} from '@ddmc-ds/tokens'")).toHaveLength(1)
  })

  it('仅类型的 import 放行；别的包、注释里的字样不算', () => {
    expect(runtimeTokensImports("import type { TokenPath } from '@ddmc-ds/tokens'")).toEqual([])
    expect(runtimeTokensImports("import { type A, type B } from '@ddmc-ds/tokens'")).toEqual([])
    expect(runtimeTokensImports("import { useState } from 'react'")).toEqual([])
    expect(runtimeTokensImports("// import { vars } from '@ddmc-ds/tokens'")).toEqual([])
    expect(runtimeTokensImports(" * import { vars } from '@ddmc-ds/tokens'")).toEqual([])
  })

  it('没有分号的代码里，前一条普通 import 不会连累后一条 import type', () => {
    const text = "import { a } from './a.js'\nimport type { TokenPath } from '@ddmc-ds/tokens'\nimport { b } from './b.js'\n"
    expect(runtimeTokensImports(text)).toEqual([])
    const bad = "import { a } from './a.js'\nimport { vars } from '@ddmc-ds/tokens'\n"
    expect(runtimeTokensImports(bad)).toHaveLength(1)
  })
})
