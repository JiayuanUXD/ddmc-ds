import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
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

const manifestSchema = z.object({
  tokens: z.array(z.object({ cssVar: z.string().regex(/^--[\w-]+$/), tier: z.enum(['primitive', 'semantic', 'component']) })),
})

/**
 * 设计变量清单里原始值的 CSS 变量名。
 * tokens 包（<root>/packages/tokens/package.json）还不存在时（阶段 0），清单缺失只是跳过 TL_PRIMITIVE 检查；
 * tokens 包已经存在但清单缺失，说明构建有问题，直接报错而不是静默放行。
 */
export function loadPrimitives(root: string, manifestRelPath: string): Set<string> | null {
  const manifestPath = join(root, manifestRelPath)
  if (!existsSync(manifestPath)) {
    if (existsSync(join(root, 'packages', 'tokens', 'package.json')))
      throw new Error(`已存在 tokens 包，但找不到设计变量清单 ${manifestRelPath}，请先构建设计变量`)
    return null
  }
  const parsed = manifestSchema.safeParse(JSON.parse(readFileSync(manifestPath, 'utf8')))
  if (!parsed.success) throw new Error(`设计变量清单格式错误：${manifestPath}\n${z.prettifyError(parsed.error)}`)
  return new Set(parsed.data.tokens.filter((t) => t.tier === 'primitive').map((t) => t.cssVar))
}
