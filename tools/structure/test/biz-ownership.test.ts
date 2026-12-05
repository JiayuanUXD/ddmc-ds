// 业务组件的归属（优化清单 3.8）：packages/biz/README.md 的「业务组件的归属」表要和代码一致。
// 归属按「谁直接用它」算，三种：
//   共享     ：被 2 个或更多楼层直接用（含经 packages/blocks/src 根目录的公共代码，如 cart-session.tsx，用到的那些楼层）；
//   楼层专用 ：只被 1 个楼层直接用；
//   内部零件 ：没有楼层直接用，只被别的业务组件用。
// 谁用谁的变了、归属跟着变，这条测试会报出是哪一行要改；它不挡任何楼层的改动，只是让表别过期。
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { REPO_ROOT } from './current-files.js'

type Ownership = '共享' | '楼层专用' | '内部零件'

const BIZ_SRC = join(REPO_ROOT, 'packages/biz/src')
const BLOCKS_SRC = join(REPO_ROOT, 'packages/blocks/src')

/** 只算真正的源码：不含示例、契约、元数据、测试、构建产物、图层坐标、示例数据 */
function sourceFiles(root: string): string[] {
  const out: string[] = []
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name)
      if (statSync(full).isDirectory()) {
        if (['node_modules', 'test', 'dist', 'assets'].includes(name)) continue
        walk(full)
      } else if (/\.tsx?$/.test(name)) {
        if (/\.(demos|contract|meta)\.tsx?$/.test(name) || name.includes('source-examples')) continue
        if (['index.ts', 'contracts.ts', 'layers.ts'].includes(name)) continue
        out.push(full)
      }
    }
  }
  walk(root)
  return out
}

const read = (file: string) => readFileSync(file, 'utf8')

/** 业务组件目录 → 它导出的组件名 */
function bizExports(): Map<string, string> {
  const owner = new Map<string, string>()
  for (const dir of readdirSync(BIZ_SRC)) {
    const full = join(BIZ_SRC, dir)
    if (!statSync(full).isDirectory()) continue
    for (const file of readdirSync(full)) {
      if (!file.endsWith('.tsx') || file.endsWith('.demos.tsx')) continue
      for (const m of read(join(full, file)).matchAll(/export (?:function|const) ([A-Z]\w*)/g)) owner.set(m[1]!, dir)
    }
  }
  return owner
}

const BIZ_IMPORT = /import\s+(?:type\s+)?\{([^}]*)\}\s+from\s+'@ddmc-ds\/biz'/g

function bizUsedIn(text: string, owner: Map<string, string>): Set<string> {
  const dirs = new Set<string>()
  for (const m of text.matchAll(BIZ_IMPORT)) {
    for (const raw of m[1]!.split(',')) {
      const name = raw.replace(/\btype\b/, '').split(' as ')[0]!.trim()
      const dir = owner.get(name)
      if (dir) dirs.add(dir)
    }
  }
  return dirs
}

function computeOwnership(): Map<string, { category: Ownership; floors: string[]; bizUsers: string[] }> {
  const owner = bizExports()
  const dirs = [...new Set(owner.values())].sort()
  const floors = new Map<string, Set<string>>(dirs.map((d) => [d, new Set()]))
  const bizUsers = new Map<string, Set<string>>(dirs.map((d) => [d, new Set()]))

  // packages/blocks/src 根目录的公共代码（如 cart-session.tsx）用到的业务组件，算到引入它的那些楼层头上
  const blockFiles = sourceFiles(BLOCKS_SRC)
  const rootHelpers = new Map<string, Set<string>>()
  for (const file of blockFiles) {
    const rel = file.slice(BLOCKS_SRC.length + 1).split('/')
    if (rel.length !== 1) continue
    const used = bizUsedIn(read(file), owner)
    if (used.size > 0) rootHelpers.set(rel[0]!.replace(/\.tsx?$/, ''), used)
  }
  for (const file of blockFiles) {
    const rel = file.slice(BLOCKS_SRC.length + 1).split('/')
    if (rel.length < 2) continue
    const floor = rel[0] === 'templates' ? `templates/${rel[1]}` : rel[0]!
    const text = read(file)
    for (const d of bizUsedIn(text, owner)) floors.get(d)!.add(floor)
    for (const [helper, used] of rootHelpers) {
      if (new RegExp(`from\\s+'\\.\\./${helper}(?:\\.js)?'`).test(text)) for (const d of used) floors.get(d)!.add(floor)
    }
  }
  for (const file of sourceFiles(BIZ_SRC)) {
    const me = file.slice(BIZ_SRC.length + 1).split('/')[0]!
    for (const m of read(file).matchAll(/from\s+'\.\.\/([a-z0-9-]+)\//g)) {
      const other = m[1]!
      if (other !== me && bizUsers.has(other)) bizUsers.get(other)!.add(me)
    }
  }

  const result = new Map<string, { category: Ownership; floors: string[]; bizUsers: string[] }>()
  for (const d of dirs) {
    const fl = [...floors.get(d)!].sort()
    const bz = [...bizUsers.get(d)!].sort()
    const category: Ownership = fl.length >= 2 ? '共享' : fl.length === 1 ? '楼层专用' : '内部零件'
    result.set(d, { category, floors: fl, bizUsers: bz })
  }
  return result
}

/** README 的归属表：`| \`目录名\` | 归属 | ... |` */
function readmeTable(): Map<string, string> {
  const text = read(join(REPO_ROOT, 'packages/biz/README.md'))
  const rows = new Map<string, string>()
  for (const m of text.matchAll(/^\|\s*`([a-z0-9-]+)`\s*\|\s*(共享|楼层专用|内部零件)\s*\|/gm)) rows.set(m[1]!, m[2]!)
  return rows
}

describe('业务组件的归属表（packages/biz/README.md）与代码一致', () => {
  const computed = computeOwnership()
  const table = readmeTable()

  it('读到了业务组件，也读到了归属表', () => {
    expect(computed.size).toBeGreaterThan(0)
    expect(table.size).toBeGreaterThan(0)
  })

  it('每个业务组件在表里有一行，表里没有多余的行', () => {
    const missing = [...computed.keys()].filter((d) => !table.has(d))
    const extra = [...table.keys()].filter((d) => !computed.has(d))
    expect({ 表里缺少: missing, 表里多出: extra }).toEqual({ 表里缺少: [], 表里多出: [] })
  })

  it('每一行的归属和实际的使用情况一致', () => {
    const wrong: string[] = []
    for (const [dir, info] of computed) {
      const written = table.get(dir)
      if (written !== undefined && written !== info.category) {
        const who = info.floors.length > 0 ? `被楼层 ${info.floors.join('、')} 直接用` : `只被业务组件 ${info.bizUsers.join('、') || '（无）'} 用`
        wrong.push(`${dir}：表里写「${written}」，实际是「${info.category}」（${who}）`)
      }
    }
    expect(wrong, '请把 packages/biz/README.md「业务组件的归属」表里这几行的归属改成实际的').toEqual([])
  })

  it('没有业务组件处在「没人用」的状态', () => {
    const unused = [...computed].filter(([, info]) => info.floors.length === 0 && info.bizUsers.length === 0).map(([d]) => d)
    expect(unused, '这些业务组件既没有楼层用、也没有别的业务组件用：删掉，或接到用它的地方').toEqual([])
  })
})
