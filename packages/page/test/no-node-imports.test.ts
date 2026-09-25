// 静态遍历模块图（fix round 1 #1）：`src/index.ts`（主入口）与 `src/core.ts`（节点安全核心）
// 可达的每一个相对导入，都不应该出现任何 `node:` 前缀的说明符——这两个入口都会被浏览器端的
// Vite 构建（apps/export 的单文件导出、Task 11 文档站的开发服务器）打进模块图，`node:fs`/
// `node:path` 一旦混进去，轻则被 Rolldown 打「externalized for browser compatibility」的警告，
// 重则（不摇树的场景，如 `vite dev`）直接在浏览器里抛异常炸穿页面。真正需要碰文件系统的
// `loadContent` 只能从专属的 `@ddmc-ds/page/node` 入口拿（见 src/node.ts）。
//
// 只跟随相对导入（'./xxx'/'../xxx'）：外部包（'@ddmc-ds/ui' 等）不在本包自己的"有没有夹带
// node: 导入"这个问题的范围内，它们各自的浏览器安全性由各自的包负责。
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'

const SRC_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'src')

/** 一个文件里全部 import/export 的模块说明符（含 `export * from`/`export type * from` 等重导出） */
function moduleSpecifiersOf(filePath: string): string[] {
  const text = readFileSync(filePath, 'utf8')
  const sourceFile = ts.createSourceFile(filePath, text, ts.ScriptTarget.Latest, true, filePath.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const specifiers: string[] = []
  ts.forEachChild(sourceFile, (node) => {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      specifiers.push(node.moduleSpecifier.text)
    }
  })
  return specifiers
}

/** 相对导入说明符（本仓库约定带 .js 后缀，源码是 .ts/.tsx）→ 实际源文件的绝对路径；非相对导入返回 null */
function resolveRelative(fromFile: string, specifier: string): string | null {
  if (!specifier.startsWith('.')) return null
  const withoutExt = join(dirname(fromFile), specifier).replace(/\.js$/, '')
  const candidate = [`${withoutExt}.ts`, `${withoutExt}.tsx`].find((c) => existsSync(c))
  return candidate ?? null
}

/** 从 entryFile 出发，沿相对导入 BFS 遍历可达的全部文件，收集每个文件里出现的 `node:` 说明符 */
function walkForNodeImports(entryFile: string): Map<string, string[]> {
  const visited = new Set<string>()
  const nodeImportsByFile = new Map<string, string[]>()
  const queue = [entryFile]
  while (queue.length > 0) {
    const file = queue.shift()!
    if (visited.has(file)) continue
    visited.add(file)
    const specifiers = moduleSpecifiersOf(file)
    const nodeSpecs = specifiers.filter((s) => s.startsWith('node:'))
    if (nodeSpecs.length > 0) nodeImportsByFile.set(file, nodeSpecs)
    for (const specifier of specifiers) {
      const resolved = resolveRelative(file, specifier)
      if (resolved && !visited.has(resolved)) queue.push(resolved)
    }
  }
  return nodeImportsByFile
}

describe('浏览器安全入口的模块图里没有 node: 导入', () => {
  it('src/index.ts（主入口：PageView + 节点安全核心）', () => {
    const nodeImports = walkForNodeImports(join(SRC_DIR, 'index.ts'))
    expect([...nodeImports.entries()]).toEqual([])
  })

  it('src/core.ts（节点安全核心：schema/refs/state/validate/registry）', () => {
    const nodeImports = walkForNodeImports(join(SRC_DIR, 'core.ts'))
    expect([...nodeImports.entries()]).toEqual([])
  })

  it('src/node.ts（node 专属入口）确实含 node: 导入——证明上面两个用例不是因为遍历逻辑没生效而巧合通过', () => {
    const nodeImports = walkForNodeImports(join(SRC_DIR, 'node.ts'))
    expect(nodeImports.size).toBeGreaterThan(0)
  })
})
