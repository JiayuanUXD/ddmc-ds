import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { z } from './zod-zh.js'

/** 例外登记引用的一条普查取值：group、key 与阶段方案 §3、共享接口 C 的 values[].group/key 对应 */
export const exceptionValueSchema = z.object({ group: z.string().min(1), key: z.string().min(1) })

export const itemSchema = z.object({
  /** 「类型.名称」，如 scale.spacing、component.3f2a9c1b7d4e、rules.snap */
  id: z.string().regex(/^[a-z][A-Za-z]*(\.[A-Za-z0-9-]+)+$/, 'id 需为「类型.名称」格式，如 scale.spacing'),
  phase: z.number().int().min(0),
  kind: z.enum(['scale', 'component', 'rule', 'convention', 'exception']),
  title: z.string().min(1),
  summary: z.string().min(1),
  /** 相关文件或报告锚点（相对仓库根目录） */
  ref: z.string().min(1),
  /** 内容摘要：sha1(detail) 取前 12 位十六进制。内容变化后与已有决定的 digest 不一致时会重新提请确认 */
  digest: z.string().regex(/^[0-9a-f]{12}$/).optional(),
  /** 完整候选内容（人类可读，不截断），用于生成 digest、也可在需要时展示全文 */
  detail: z.string().optional(),
  /** 只对 kind: 'exception' 有意义：这条例外具体登记的是哪些普查取值（覆盖率命令按 group+key 精确匹配） */
  values: z.array(exceptionValueSchema).optional(),
})

export const decisionSchema = itemSchema
  .extend({
    status: z.enum(['accepted', 'rejected', 'modified']),
    note: z.string(),
    decidedAt: z.string().min(1),
    /** 谁做的决定：设计负责人本人，或设计负责人不在场时由主会话依据授权代为决定 */
    decidedBy: z.enum(['设计负责人', '主会话（代为决定）']).optional(),
  })
  .refine((d) => d.status === 'accepted' || d.note.trim().length > 0, { message: '驳回或修改时必须写明说明（note）' })

export const pendingFileSchema = z.object({ version: z.literal(1), items: z.array(itemSchema) })
export const decisionFileSchema = z.object({ version: z.literal(1), decisions: z.array(decisionSchema) })

export type PendingItem = z.infer<typeof itemSchema>
export type Decision = z.infer<typeof decisionSchema>
export type DecisionStatus = Decision['status']
export type PendingFile = z.infer<typeof pendingFileSchema>
export type DecisionFile = z.infer<typeof decisionFileSchema>

export const pendingPath = (root: string, phase: number): string => join(root, 'governance', 'pending', `phase-${phase}.json`)
export const decisionsPath = (root: string, phase: number): string => join(root, 'governance', 'decisions', `phase-${phase}.json`)

function readJson<T>(file: string, schema: z.ZodType<T>, empty: T): T {
  if (!existsSync(file)) return empty
  const parsed = schema.safeParse(JSON.parse(readFileSync(file, 'utf8')))
  if (!parsed.success) throw new Error(`治理文件格式错误：${file}\n${z.prettifyError(parsed.error)}`)
  return parsed.data
}

function writeJson(file: string, data: unknown): void {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`)
}

export function loadPending(root: string, phase: number): PendingFile {
  return readJson(pendingPath(root, phase), pendingFileSchema, { version: 1, items: [] })
}

export function loadDecisions(root: string, phase: number): DecisionFile {
  return readJson(decisionsPath(root, phase), decisionFileSchema, { version: 1, decisions: [] })
}

export function savePending(root: string, phase: number, file: PendingFile): void {
  writeJson(pendingPath(root, phase), file)
}

export function saveDecisions(root: string, phase: number, file: DecisionFile): void {
  writeJson(decisionsPath(root, phase), file)
}

export interface MergeOpts {
  /**
   * 这些 kind 的待确认项，如果这次没有再生成（不在 incoming 里）就从待确认列表删除——
   * 比如页面结构变化后消失的候选组件、候选阶梯，不应该继续占着一条已经过期的待确认项。
   * 不传时不清理任何项（governance seed 命令用：固定项不会因为某次没传而被误删）。
   */
  replaceKinds?: PendingItem['kind'][]
}

export interface MergeResult {
  file: PendingFile
  /** 已经决定过、但这次内容摘要（digest）变了、因此被重新放回待确认列表的 id */
  reraised: string[]
}

/**
 * 并入新生成的待确认项：
 * - 已经决定的 id：内容没变（两边都没有 digest，或 digest 相同）就跳过；digest 变了就重新放回待确认（reraised）；
 * - 其余同 id 的待确认项用新内容替换，不在两边的项原样保留；
 * - opts.replaceKinds 指定的 kind 里，这次不在 incoming 中的项会被删除；
 * - 结果按 id 排序。决策记录本身不在这里改动——历史决定永远不删除。
 */
export function mergeItems(pending: PendingFile, decisions: DecisionFile, incoming: PendingItem[], opts: MergeOpts = {}): MergeResult {
  // 每个 id 只看文件里最后一条决定（即最新的决定）
  const latestDecisionById = new Map<string, Decision>()
  for (const d of decisions.decisions) latestDecisionById.set(d.id, d)

  const byId = new Map(pending.items.map((i) => [i.id, i]))
  const incomingIds = new Set(incoming.map((i) => i.id))
  const reraised: string[] = []

  for (const raw of incoming) {
    const item = itemSchema.parse(raw)
    const latest = latestDecisionById.get(item.id)
    if (latest) {
      const unchanged = !item.digest || !latest.digest || item.digest === latest.digest
      if (unchanged) continue
      reraised.push(item.id)
    }
    byId.set(item.id, item)
  }

  const replaceKinds = new Set(opts.replaceKinds ?? [])
  if (replaceKinds.size > 0) {
    for (const [id, item] of byId) {
      if (replaceKinds.has(item.kind) && !incomingIds.has(id)) byId.delete(id)
    }
  }

  const file: PendingFile = { version: 1, items: [...byId.values()].sort((a, b) => a.id.localeCompare(b.id)) }
  return { file, reraised }
}

/** 选择器：精确 id，或以 * 结尾的前缀（如 component.*） */
export function matchIds(items: PendingItem[], selectors: string[]): PendingItem[] {
  return items.filter((i) => selectors.some((s) => (s.endsWith('*') ? i.id.startsWith(s.slice(0, -1)) : i.id === s)))
}

export function resolveItems(
  pending: PendingFile,
  decisions: DecisionFile,
  selectors: string[],
  status: DecisionStatus,
  note: string,
  decidedAt: string,
  /** 谁做的决定（阶段 2 任务 8）：不传时决策记录不带这个字段，与阶段 0/1 已有的调用方保持兼容 */
  decidedBy?: Decision['decidedBy'],
): { pending: PendingFile; decisions: DecisionFile; resolved: string[] } {
  const hits = matchIds(pending.items, selectors)
  if (hits.length === 0) throw new Error(`没有匹配的待确认项：${selectors.join('、')}`)
  if (status !== 'accepted' && note.trim() === '') throw new Error('驳回或修改时必须用 --note 写明说明')
  const ids = new Set(hits.map((i) => i.id))
  return {
    pending: { version: 1, items: pending.items.filter((i) => !ids.has(i.id)) },
    decisions: {
      version: 1,
      decisions: [...decisions.decisions, ...hits.map((i) => decisionSchema.parse({ ...i, status, note, decidedAt, decidedBy }))],
    },
    resolved: [...ids],
  }
}

export function checkPhase(pending: PendingFile): { ok: boolean; open: PendingItem[] } {
  return { ok: pending.items.length === 0, open: pending.items }
}
