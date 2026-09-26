import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { loadTokenManifest, pathToAccessor, type TokenManifest } from '@ddmc-ds/tokens/manifest'
import { RULE_IDS, type RuleId } from './checks.js'
import { z } from './zod-zh.js'

const ruleIdSchema = z.enum(RULE_IDS as [RuleId, ...RuleId[]])

export const lintConfigSchema = z.object({
  description: z.string().optional(),
  files: z.object({ include: z.array(z.string()).min(1), exclude: z.array(z.string()) }),
  allowedValues: z.array(z.string()),
  allowPercentages: z.boolean(),
  unitlessProperties: z.array(z.string()),
  /** 设计变量清单（阶段 1 起由 tokens 包生成）：{ tokens: [{ cssVar, tier }] } */
  tokensManifest: z.string(),
  /** 按规则 + 路径（相对仓库根目录的 glob）豁免；命中的文件跳过对应规则，其他规则照常检查 */
  ruleExemptions: z.array(z.object({ rule: ruleIdSchema, paths: z.array(z.string()).min(1), reason: z.string().min(1) })),
  /** TL_VALUES 专用的扫描范围（阶段 2 任务 4 需求 3）：比 files.include/exclude 更宽——
   * "从 @ddmc-ds/tokens 导入 values" 这条检查要覆盖 tools/**、apps/*\/scripts/** 这些脚本目录
   * （如 apps/export/scripts/export.ts），但这些目录不该套用 files.include 范围内的其它规则
   * （TL_COLOR/TL_LENGTH 等）——那些目录里的脚本代码从来没有被要求过"零写死数值"，贸然套用
   * 会冒出一大堆与本次任务无关的新违规。两套 include/exclude 分别配置，lint() 按各自范围
   * 独立扫描、独立判断每条规则是否适用（见 lint.ts）。 */
  valuesCheck: z.object({ include: z.array(z.string()).min(1), exclude: z.array(z.string()) }),
  /** TL_UNKNOWN 的"已知但不是 Tailwind 生成的类"名单（阶段 3 任务 3 裁决 2 第二条）：项目自己
   * CSS 里定义的类选择器已经按 packages/*\/src、apps/*\/src 的 .css 文件自动收集（见
   * known-classes.ts），不需要在这里重复登记；这里只登记"确实在源码里以字符串字面量形式用到、
   * 但没有对应 CSS 选择器"的第三方前缀（如 antd-mobile 内部命名），每条都要写明中文理由——
   * 不做其它任何形式的豁免（全局约束）。 */
  knownClassPrefixes: z.array(z.object({ prefix: z.string().min(1), reason: z.string().min(1) })),
})

export type LintConfig = z.infer<typeof lintConfigSchema>

export function loadLintConfig(path: string): LintConfig {
  const parsed = lintConfigSchema.safeParse(JSON.parse(readFileSync(path, 'utf8')))
  if (!parsed.success) throw new Error(`检查配置格式错误：${path}\n${z.prettifyError(parsed.error)}`)
  return parsed.data
}

/**
 * 找不到清单文件时的两种情形：tokens 包（<root>/packages/tokens/package.json）还不存在（阶段 0），
 * 清单缺失只是跳过对应检查；tokens 包已经存在但清单缺失，说明构建有问题，直接报错而不是静默放行。
 * 读取与格式校验统一交给 `@ddmc-ds/tokens/manifest` 的 `loadTokenManifest()`（阶段 2 任务 4 需求 4），
 * 不再自己维护一份 JSON.parse + zod schema——它抛出的「设计变量清单格式错误：…」与这里此前的
 * 本地校验错误文案一致，调用方（下面两个函数）不需要跟着改。
 */
function loadManifestOrNull(root: string, manifestRelPath: string): TokenManifest | null {
  const manifestPath = join(root, manifestRelPath)
  if (!existsSync(manifestPath)) {
    if (existsSync(join(root, 'packages', 'tokens', 'package.json')))
      throw new Error(`已存在 tokens 包，但找不到设计变量清单 ${manifestRelPath}，请先构建设计变量`)
    return null
  }
  return loadTokenManifest(manifestPath)
}

/** 设计变量清单里原始值的 CSS 变量名（供 TL_PRIMITIVE 使用）。 */
export function loadPrimitives(root: string, manifestRelPath: string): Set<string> | null {
  const manifest = loadManifestOrNull(root, manifestRelPath)
  if (!manifest) return null
  return new Set(manifest.tokens.filter((t) => t.tier === 'primitive').map((t) => t.cssVar))
}

/** app 级别设计变量的引用信息（供 TL_APP 使用，阶段 2 任务 4 需求 1）：
 * - `cssVars`：CSS 变量名集合，用来抓 `var(--docs-sidebar-width)` 这类文本引用（CSS 文件、内联样式字符串）；
 * - `segments`：路径顶层分段集合（如 `docs`、`viewer`），用来抓 `vars.docs.sidebarWidth` 这类属性访问链——
 *   app 级别变量不像原始值那样被排除在 `vars` 之外，仅凭 CSS 变量名的文本匹配抓不住这种写法。 */
export interface AppTierInfo {
  cssVars: Set<string>
  segments: Set<string>
}

export function loadAppTier(root: string, manifestRelPath: string): AppTierInfo | null {
  const manifest = loadManifestOrNull(root, manifestRelPath)
  if (!manifest) return null
  const appTokens = manifest.tokens.filter((t) => t.tier === 'app')
  return {
    cssVars: new Set(appTokens.map((t) => t.cssVar)),
    segments: new Set(appTokens.map((t) => t.path.split('.')[0]!)),
  }
}

/** 已弃用设计变量的替代信息（阶段 2 任务 4 需求 2，TL_DEPRECATED 用）：path 是被弃用的那个变量
 * 自己的路径，replacedBy/since 原样来自清单的 deprecated 字段。 */
export interface DeprecatedMatch {
  path: string
  replacedBy: string
  since: string
}

/** 三份按不同引用方式建的索引，分别供 scan-ts.ts/scan-css.ts 的三种检测路径查表：
 * - byCssVar：`var(--x)`/Tailwind 的 `(--x)` 写法（CSS 与 TS 都有）；
 * - byUtility：Tailwind 工具类名（className 字符串、CSS 的 @apply）；
 * - byAccessor：`vars.<path>` 属性访问链（只有 TS 会用到），键是 pathToAccessor() 算出的驼峰路径。 */
export interface DeprecatedInfo {
  byCssVar: Map<string, DeprecatedMatch>
  byUtility: Map<string, DeprecatedMatch>
  byAccessor: Map<string, DeprecatedMatch>
}

export function loadDeprecated(root: string, manifestRelPath: string): DeprecatedInfo | null {
  const manifest = loadManifestOrNull(root, manifestRelPath)
  if (!manifest) return null
  const byCssVar = new Map<string, DeprecatedMatch>()
  const byUtility = new Map<string, DeprecatedMatch>()
  const byAccessor = new Map<string, DeprecatedMatch>()
  for (const t of manifest.tokens) {
    if (!t.deprecated) continue
    const match: DeprecatedMatch = { path: t.path, replacedBy: t.deprecated.replacedBy, since: t.deprecated.since }
    byCssVar.set(t.cssVar, match)
    for (const u of t.utilities ?? []) byUtility.set(u, match)
    byAccessor.set(pathToAccessor(t.path), match)
  }
  return { byCssVar, byUtility, byAccessor }
}
