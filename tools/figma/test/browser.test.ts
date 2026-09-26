// 阶段 3 任务 4 需求 4：src/browser.ts（package.json 的 "./browser" 子路径）是文档站会导入的
// 浏览器安全模块——它自己以及它能到达的整个相对导入模块图，都不能出现 node:*、也不能出现裸的
// fs/path/os/child_process/crypto/url 等 node 内置模块说明符。用静态扫描（正则找 import/export
// ... from '...'，递归跟随相对导入）验证，不实际执行模块（执行时机是构建时，这里只关心"引用了
// 什么"，不关心"能不能在 node 里跑起来"——两者不是一回事，但对本仓库的编码习惯足够：所有 node
// 内置模块的使用都是显式 import 出来的，没有通过某个不透明的中间层偷偷引入）。
import { existsSync, readFileSync } from 'node:fs'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'

const SRC_DIR = fileURLToPath(new URL('../src/', import.meta.url))

const NODE_BUILTIN_BARE_NAMES = new Set(['fs', 'path', 'os', 'child_process', 'crypto', 'url', 'util', 'stream', 'events'])

function isNodeBuiltinSpecifier(specifier: string): boolean {
  return specifier.startsWith('node:') || NODE_BUILTIN_BARE_NAMES.has(specifier)
}

/** 源码文本里全部 `from '...'`/`import('...')` 说明符，按出现顺序去重——与
 * tools/structure/src/dependency.ts 的 extractDdmcImports 是同一种"正则找 import/export"的
 * 轻量做法（本仓库的 import 写法足够规整，不需要上完整 TS AST）。 */
function extractImportSpecifiers(source: string): string[] {
  const specifiers = new Set<string>()
  const patterns = [/\bfrom\s+['"]([^'"]+)['"]/g, /\bimport\(\s*['"]([^'"]+)['"]\s*\)/g]
  for (const re of patterns) {
    for (const m of source.matchAll(re)) specifiers.add(m[1]!)
  }
  return [...specifiers]
}

/** 把相对导入说明符（如 './color.js'）解析成磁盘上的源文件路径（.js → .ts，仓库约定相对导入写
 * .js 后缀，源文件本身是 .ts）；非相对说明符（第三方包/node 内置）原样返回，不解析。 */
function resolveRelative(fromFile: string, specifier: string): string {
  const resolved = join(dirname(fromFile), specifier)
  return resolved.endsWith('.js') ? resolved.replace(/\.js$/, '.ts') : resolved
}

/**
 * 从入口文件出发，递归跟随相对导入，收集整个模块图能到达的全部 node 内置模块说明符（去重，
 * 附带"从哪个文件引入"方便定位）；非相对导入（第三方包）不递归展开——这里只关心"我们自己的
 * 代码有没有直接写 node:* / fs 之类"，不下钻第三方包内部实现。
 */
function collectNodeBuiltinImports(entry: string, visited = new Set<string>(), found: { file: string; specifier: string }[] = []): { file: string; specifier: string }[] {
  const real = existsSync(entry) ? entry : `${entry}.ts`
  if (visited.has(real) || !existsSync(real)) return found
  visited.add(real)
  const source = readFileSync(real, 'utf8')
  for (const specifier of extractImportSpecifiers(source)) {
    if (isNodeBuiltinSpecifier(specifier)) {
      found.push({ file: real, specifier })
      continue
    }
    if (specifier.startsWith('.')) collectNodeBuiltinImports(resolveRelative(real, specifier), visited, found)
  }
  return found
}

describe('browser.ts：模块图不引入 node 内置模块（阶段 3 任务 4 需求 4）', () => {
  it('src/browser.ts 本身以及它能到达的整个相对导入模块图，没有任何 node:*/fs/path 等内置模块', () => {
    const hits = collectNodeBuiltinImports(join(SRC_DIR, 'browser.ts'))
    expect(hits).toEqual([])
  })

  // 反证：故意构造一个引入 node:fs 的夹具文件，证明上面的扫描不是摆设——真的会在命中时报出来，
  // 不是无论内容如何都返回空数组的"假阳性安全"检查。
  describe('反证：扫描确实能命中违规', () => {
    const createdDirs: string[] = []
    afterEach(() => {
      for (const dir of createdDirs.splice(0)) rmSync(dir, { recursive: true, force: true })
    })

    it('直接引入 node:fs 时被命中', () => {
      const dir = mkdtempSync(join(tmpdir(), 'ddmc-browser-safe-'))
      createdDirs.push(dir)
      const entry = join(dir, 'bad-entry.ts')
      writeFileSync(entry, "import { readFileSync } from 'node:fs'\nexport const x = readFileSync\n")
      expect(collectNodeBuiltinImports(entry)).toEqual([{ file: entry, specifier: 'node:fs' }])
    })

    it('通过相对导入间接引入 node 内置模块时也被命中（不只检查入口文件自己）', () => {
      const dir = mkdtempSync(join(tmpdir(), 'ddmc-browser-safe-'))
      createdDirs.push(dir)
      mkdirSync(join(dir, 'sub'), { recursive: true })
      writeFileSync(join(dir, 'entry.ts'), "export * from './sub/inner.js'\n")
      const innerFile = join(dir, 'sub', 'inner.ts')
      writeFileSync(innerFile, "import { join } from 'node:path'\nexport const y = join\n")
      const hits = collectNodeBuiltinImports(join(dir, 'entry.ts'))
      expect(hits).toEqual([{ file: innerFile, specifier: 'node:path' }])
    })

    it('裸的 "fs"/"path"（不带 node: 前缀的旧写法）同样被命中', () => {
      const dir = mkdtempSync(join(tmpdir(), 'ddmc-browser-safe-'))
      createdDirs.push(dir)
      const entry = join(dir, 'bare-entry.ts')
      writeFileSync(entry, "import { readFileSync } from 'fs'\nexport const x = readFileSync\n")
      expect(collectNodeBuiltinImports(entry)).toEqual([{ file: entry, specifier: 'fs' }])
    })

    it('只引入无关的第三方包/相对模块时不命中（干净的夹具应该通过）', () => {
      const dir = mkdtempSync(join(tmpdir(), 'ddmc-browser-safe-'))
      createdDirs.push(dir)
      writeFileSync(join(dir, 'clean-entry.ts'), "import { z } from 'zod'\nexport const ok = z.string()\n")
      expect(collectNodeBuiltinImports(join(dir, 'clean-entry.ts'))).toEqual([])
    })
  })
})
