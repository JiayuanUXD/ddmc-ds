// E1(b)：依赖方向单向（架构方案 §3.2）：tokens ← ui ← biz ← blocks ← page ← apps。
// 一个包只能依赖排在它左边（层级更低）的包；apps 不受限（可以依赖任何层）；tools 不在这张表里，
// 本检查完全不涉及 tools（它们只读，不被任何 packages/apps 依赖）。
import { readFileSync } from 'node:fs'
import type { Violation } from './file-set.js'

/** 层级：数字越小越"底层"。不在表里的包（如 apps，或 tools 系列包）没有上限。 */
export const LAYER_RANK: Record<string, number> = { tokens: 0, ui: 1, biz: 2, blocks: 3, page: 4 }

/** `@ddmc-ds/<name>` 里的 `<name>`（如 `@ddmc-ds/ui` → `ui`，`@ddmc-ds/blocks/contracts` 子路径 → `blocks`） */
function ddmcPackageName(specifier: string): string | null {
  const m = /^@ddmc-ds\/([a-z0-9-]+)/.exec(specifier)
  return m ? m[1]! : null
}

/** 源码文本里出现的全部 `@ddmc-ds/*` 引用说明符（`import ... from '...'`、`export ... from '...'`、
 * 动态 `import('...')`），按出现顺序去重返回。用正则而不是完整 TS AST——足够覆盖本仓库统一的
 * import/export 写法，且不需要为 .ts/.tsx 分别处理 JSX。 */
export function extractDdmcImports(source: string): string[] {
  const specifiers = new Set<string>()
  const patterns = [/\bfrom\s+['"](@ddmc-ds\/[^'"]+)['"]/g, /\bimport\(\s*['"](@ddmc-ds\/[^'"]+)['"]\s*\)/g]
  for (const re of patterns) {
    for (const m of source.matchAll(re)) specifiers.add(m[1]!)
  }
  return [...specifiers]
}

/**
 * 检查某个包（`fromPackage`，如 'ui'、'biz'）的源文件里出现的 `@ddmc-ds/*` 引用是否都指向层级
 * 更低的包。`fromPackage` 不在 LAYER_RANK 里（apps）时不做限制，返回空数组。
 */
export function checkImportDirection(filePath: string, source: string, fromPackage: string): Violation[] {
  const fromRank = LAYER_RANK[fromPackage]
  if (fromRank === undefined) return []
  const violations: Violation[] = []
  for (const specifier of extractDdmcImports(source)) {
    const target = ddmcPackageName(specifier)
    if (!target || target === fromPackage) continue
    const targetRank = LAYER_RANK[target]
    if (targetRank === undefined || targetRank >= fromRank) {
      violations.push({
        dir: filePath,
        message: `依赖方向错误：@ddmc-ds/${fromPackage} 不能 import "${specifier}"（tokens ← ui ← biz ← blocks ← page ← apps，只能依赖层级更低的包）`,
      })
    }
  }
  return violations
}

/** 同 checkImportDirection，但检查 package.json 的 dependencies 字段（不含 devDependencies） */
export function checkPackageJsonDirection(packageJsonPath: string, packageJsonContent: string, fromPackage: string): Violation[] {
  const fromRank = LAYER_RANK[fromPackage]
  if (fromRank === undefined) return []
  const pkg = JSON.parse(packageJsonContent) as { dependencies?: Record<string, string> }
  const violations: Violation[] = []
  for (const dep of Object.keys(pkg.dependencies ?? {})) {
    const target = ddmcPackageName(dep)
    if (!target || target === fromPackage) continue
    const targetRank = LAYER_RANK[target]
    if (targetRank === undefined || targetRank >= fromRank) {
      violations.push({
        dir: packageJsonPath,
        message: `依赖方向错误：@ddmc-ds/${fromPackage} 的 package.json dependencies 不能包含 "${dep}"`,
      })
    }
  }
  return violations
}

/** antd-mobile 只能出现在 packages/ui 源码里（架构方案 §3.2、§5.3）。`fromPackage` 为 'ui' 时永远
 * 放行；其余任何包/app 的源文件里出现 antd-mobile 的静态或动态 import 都算违规。 */
export function checkAntdMobileOnlyInUi(filePath: string, source: string, fromPackage: string): Violation[] {
  if (fromPackage === 'ui') return []
  const hit = /\bfrom\s+['"]antd-mobile(\/[^'"]*)?['"]|\bimport\(\s*['"]antd-mobile(\/[^'"]*)?['"]\s*\)|\brequire\(\s*['"]antd-mobile(\/[^'"]*)?['"]\s*\)/.test(
    source,
  )
  return hit ? [{ dir: filePath, message: 'antd-mobile 只能在 packages/ui 里出现' }] : []
}

/** 供测试与真实扫描共用：从 package.json 内容读 "name" 字段的 @ddmc-ds/<x> 短名 */
export function packageShortName(packageJsonPath: string): string {
  const pkg = JSON.parse(readFileSync(packageJsonPath, 'utf8')) as { name: string }
  const name = ddmcPackageName(pkg.name)
  if (!name) throw new Error(`package.json 的 name 不是 @ddmc-ds/* 形式：${packageJsonPath}`)
  return name
}
