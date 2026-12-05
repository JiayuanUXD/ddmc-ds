// SDK 楼层目录里的 `ready`：agent 能不能放心直接用这个楼层。
//
// 设计负责人 2026-12-03 确认的口径（优化清单 3.6）：同时满足三项**事实**条件就算 ready，不靠主观评分，也不改 `status`（草稿、稳定仍由设计负责人批准）：
//   1. 至少有 1 个基准页面（content/pages）在用它——有真实页面验证过它的参数组合；
//   2. 至少有 1 个示例（variants）——agent 能看到一份可照抄的取值；
//   3. rules.md 里有非空的「## 什么时候用」——知道该在什么场景选它。
// 不满足时 `missing` 列出缺哪几项，agent 或页面负责人一眼能看到该补什么。

export type ReadinessGap = 'page' | 'variant' | 'whenToUse'

export interface ReadinessInput {
  /** 有几个基准页面用到它 */
  pageCount: number
  /** 示例个数 */
  variantCount: number
  /** rules.md 全文 */
  rules?: string | null
}

export interface Readiness {
  ready: boolean
  /** 缺哪几项；ready 时为空数组 */
  missing: ReadinessGap[]
}

/** 「## 什么时候用」下面第一个非空行不是标题，才算写了内容 */
export function hasWhenToUse(rules: string | null | undefined): boolean {
  if (!rules) return false
  return /^##[ \t]*什么时候用[ \t]*\r?\n\s*(?!#)\S/m.test(rules)
}

export function blockReadiness(input: ReadinessInput): Readiness {
  const missing: ReadinessGap[] = []
  if (input.pageCount < 1) missing.push('page')
  if (input.variantCount < 1) missing.push('variant')
  if (!hasWhenToUse(input.rules)) missing.push('whenToUse')
  return { ready: missing.length === 0, missing }
}
