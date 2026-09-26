// 弃用变量迁移脚本（阶段 2 任务 4 需求 2）：把 packages/*/src、apps/*/src 里对已弃用设计变量的
// 引用改写成替代变量，并打印/返回改动清单。改写范围严格对齐阶段方案 §4.2 的措辞——只处理
// Tailwind 工具类（如 `rounded-old` → `rounded-14`）与 `vars.<path>` 属性访问路径（如
// `vars.space.old` → `vars.space.9`），不改写裸的 `var(--x)` CSS 变量引用：那种写法本来就该
// 改成引用 vars/工具类而不是直接量 CSS 变量本身，是否要保留由人工判断，token-lint 的
// TL_DEPRECATED 仍会对它报警告提醒。
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { accessorRefPattern, loadTokenManifest, pathToAccessor, type TokenEntry, type TokenManifest } from '../src/manifest.js'

export interface MigrateChange {
  file: string
  /** 已弃用变量的路径 */
  path: string
  /** 替代变量的路径 */
  replacedBy: string
  /** 改写前的文本（工具类名，或 "vars.<旧路径>"） */
  before: string
  /** 改写后的文本 */
  after: string
}

export interface MigrateResult {
  changes: MigrateChange[]
  filesChanged: string[]
}

const SCAN_EXTENSIONS = ['.ts', '.tsx', '.css']
const SKIP_DIR_NAMES = new Set(['node_modules', 'dist'])

function walkFiles(dir: string): string[] {
  if (!existsSync(dir)) return []
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIR_NAMES.has(entry.name)) continue
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walkFiles(full))
    else if (SCAN_EXTENSIONS.some((ext) => entry.name.endsWith(ext))) out.push(full)
  }
  return out.sort()
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

interface Rewrite {
  path: string
  replacedBy: string
  /** [旧工具类, 新工具类] 配对：只在新旧变量的 utilities 数量相同时按位置配对——这覆盖阶梯改名
   * 唯一的真实场景（同类别改名/合并，utilities 形状不变）；数量不同时不猜配对关系，交给人工处理。 */
  utilityPairs: [string, string][]
  accessor: string
  newAccessor: string
}

/** 从清单里的 deprecated 字段推导出每一条要改写的规则；替代变量在清单里不存在时视为数据错误，
 * 直接抛出——迁移脚本不应该在半知半解的情况下改写文件。 */
function buildRewrites(manifest: TokenManifest): Rewrite[] {
  const byPath = new Map(manifest.tokens.map((t) => [t.path, t]))
  const rewrites: Rewrite[] = []
  for (const t of manifest.tokens) {
    if (!t.deprecated) continue
    const replacement = byPath.get(t.deprecated.replacedBy)
    if (!replacement) {
      throw new Error(`设计变量 ${t.path} 标记为已弃用（deprecated.replacedBy），但替代变量 ${t.deprecated.replacedBy} 在清单里不存在，无法迁移`)
    }
    const utilityPairs: [string, string][] =
      t.utilities && replacement.utilities && t.utilities.length === replacement.utilities.length
        ? t.utilities.map((u, i) => [u, replacement.utilities![i]!] as [string, string])
        : []
    rewrites.push({
      path: t.path,
      replacedBy: replacement.path,
      utilityPairs,
      accessor: pathToAccessor(t.path),
      newAccessor: pathToAccessor(replacement.path),
    })
  }
  return rewrites
}

/**
 * 对一份 TokenManifest 执行迁移：扫描 targetDirs（通常是各包/app 的 src 目录）下的 .ts/.tsx/.css
 * 文件，把已弃用变量的 Tailwind 工具类与 `vars.*` 路径改写成替代项，直接写回磁盘，返回改动清单。
 * 没有任何已弃用变量时直接返回空结果，不遍历文件系统（真实仓库今天就是这种情况）。
 */
export function migrate(manifest: TokenManifest, targetDirs: string[]): MigrateResult {
  const rewrites = buildRewrites(manifest)
  if (rewrites.length === 0) return { changes: [], filesChanged: [] }

  const files = targetDirs.flatMap((d) => walkFiles(d))
  const changes: MigrateChange[] = []
  const filesChanged: string[] = []

  for (const file of files) {
    let text = readFileSync(file, 'utf8')
    let changedThisFile = false

    for (const rw of rewrites) {
      for (const [oldUtil, newUtil] of rw.utilityPairs) {
        const next = text.replace(new RegExp(`\\b${escapeRegExp(oldUtil)}\\b`, 'g'), newUtil)
        if (next !== text) {
          text = next
          changedThisFile = true
          changes.push({ file, path: rw.path, replacedBy: rw.replacedBy, before: oldUtil, after: newUtil })
        }
      }
      if (/\.tsx?$/.test(file)) {
        const before = `vars.${rw.accessor}`
        const after = `vars.${rw.newAccessor}`
        const next = text.replace(accessorRefPattern(rw.accessor), after)
        if (next !== text) {
          text = next
          changedThisFile = true
          changes.push({ file, path: rw.path, replacedBy: rw.replacedBy, before, after })
        }
      }
    }

    if (changedThisFile) {
      writeFileSync(file, text)
      filesChanged.push(file)
    }
  }

  return { changes, filesChanged }
}

/** packages/、apps/ 下每个包各自的 src 目录（不存在就跳过），阶段方案 §4.2 明确的迁移范围——
 * 不含 content/pages 草稿、tools/**、apps/*\/scripts/**：弃用迁移只针对组件库自身的引用代码。 */
function findSrcDirs(repoRoot: string, group: 'packages' | 'apps'): string[] {
  const base = join(repoRoot, group)
  if (!existsSync(base)) return []
  return readdirSync(base, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => join(base, e.name, 'src'))
    .filter((d) => existsSync(d))
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href
if (isMain) {
  const repoRoot = fileURLToPath(new URL('../../../', import.meta.url))
  const manifest = loadTokenManifest()
  const dirs = [...findSrcDirs(repoRoot, 'packages'), ...findSrcDirs(repoRoot, 'apps')]
  const result = migrate(manifest, dirs)
  if (result.changes.length === 0) {
    console.log('没有发现对已弃用设计变量的引用，无需迁移。')
  } else {
    console.log(`共改写 ${result.changes.length} 处、涉及 ${result.filesChanged.length} 个文件：`)
    for (const c of result.changes) {
      console.log(`  ${c.file}：${c.before} → ${c.after}（${c.path} 已弃用，替代变量 ${c.replacedBy}）`)
    }
  }
}
