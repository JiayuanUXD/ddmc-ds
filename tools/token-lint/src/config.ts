import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { loadTokenManifest, type TokenManifest } from '@ddmc-ds/tokens/manifest'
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
