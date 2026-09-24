import { existsSync, readFileSync } from 'node:fs'
import { z } from './zod-zh.js'

export const lintConfigSchema = z.object({
  description: z.string().optional(),
  files: z.object({ include: z.array(z.string()).min(1), exclude: z.array(z.string()) }),
  allowedValues: z.array(z.string()),
  allowPercentages: z.boolean(),
  unitlessProperties: z.array(z.string()),
  /** 设计变量清单（阶段 1 起由 tokens 包生成）：{ tokens: [{ cssVar, tier }] } */
  tokensManifest: z.string(),
})

export type LintConfig = z.infer<typeof lintConfigSchema>

export function loadLintConfig(path: string): LintConfig {
  const parsed = lintConfigSchema.safeParse(JSON.parse(readFileSync(path, 'utf8')))
  if (!parsed.success) throw new Error(`检查配置格式错误：${path}\n${z.prettifyError(parsed.error)}`)
  return parsed.data
}

const manifestSchema = z.object({
  tokens: z.array(z.object({ cssVar: z.string(), tier: z.enum(['primitive', 'semantic', 'component']) })),
})

/** 设计变量清单里原始值的 CSS 变量名；清单不存在时返回 null（跳过 TL_PRIMITIVE） */
export function loadPrimitives(path: string): Set<string> | null {
  if (!existsSync(path)) return null
  const parsed = manifestSchema.safeParse(JSON.parse(readFileSync(path, 'utf8')))
  if (!parsed.success) throw new Error(`设计变量清单格式错误：${path}\n${z.prettifyError(parsed.error)}`)
  return new Set(parsed.data.tokens.filter((t) => t.tier === 'primitive').map((t) => t.cssVar))
}
