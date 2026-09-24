import { readJsonFile } from './json-file.js'
import { z } from './zod-zh.js'

const exact = z.object({ mode: z.literal('exact') })
const numericRule = z.discriminatedUnion('mode', [z.object({ mode: z.literal('abs'), max: z.number().nonnegative() }), exact])

export const snapRulesSchema = z.object({
  /** 出现次数达到该值的取值才进入候选阶梯 */
  candidateMinCount: z.number().int().min(1),
  rules: z.object({
    color: z.object({ mode: z.literal('deltaE'), max: z.number().positive(), alphaTolerance: z.number().min(0) }),
    spacing: numericRule,
    size: numericRule,
    /** 描边宽度单独成组，不与宽高共用 size 的规则 */
    strokeWeight: numericRule,
    radius: numericRule,
    lineHeight: numericRule,
    /** 方案 §4.4：字号、字重不自动归并 */
    fontSize: exact,
    fontWeight: exact,
    /** 方案 §4.4：渐变、阴影不自动归并 */
    gradient: exact,
    shadow: exact,
    smoothing: numericRule,
    opacity: numericRule,
    blur: numericRule,
  }),
})

export type SnapRules = z.infer<typeof snapRulesSchema>
export type NumericRule = z.infer<typeof numericRule>

export function parseSnapRules(data: unknown, source = '取舍规则'): SnapRules {
  const parsed = snapRulesSchema.safeParse(data)
  if (!parsed.success) throw new Error(`取舍规则文件格式错误：${source}\n${z.prettifyError(parsed.error)}`)
  return parsed.data
}

export function loadSnapRules(path: string): SnapRules {
  return parseSnapRules(readJsonFile(path, '取舍规则'), path)
}
