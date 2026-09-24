import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { z } from './zod-zh.js'

export const itemSchema = z.object({
  /** 「类型.名称」，如 scale.spacing、component.3f2a9c1b7d4e、rules.snap */
  id: z.string().regex(/^[a-z][A-Za-z]*(\.[A-Za-z0-9-]+)+$/, 'id 需为「类型.名称」格式，如 scale.spacing'),
  phase: z.number().int().min(0),
  kind: z.enum(['scale', 'component', 'rule', 'convention']),
  title: z.string().min(1),
  summary: z.string().min(1),
  /** 相关文件或报告锚点（相对仓库根目录） */
  ref: z.string().min(1),
})

export const decisionSchema = itemSchema
  .extend({
    status: z.enum(['accepted', 'rejected', 'modified']),
    note: z.string(),
    decidedAt: z.string().min(1),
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

/** 并入新生成的待确认项：已有决定的 id 跳过；同 id 的待确认项用新内容替换；其余追加。按 id 排序。 */
export function mergeItems(pending: PendingFile, decisions: DecisionFile, incoming: PendingItem[]): PendingFile {
  const decided = new Set(decisions.decisions.map((d) => d.id))
  const byId = new Map(pending.items.map((i) => [i.id, i]))
  for (const item of incoming) {
    if (!decided.has(item.id)) byId.set(item.id, itemSchema.parse(item))
  }
  return { version: 1, items: [...byId.values()].sort((a, b) => a.id.localeCompare(b.id)) }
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
): { pending: PendingFile; decisions: DecisionFile; resolved: string[] } {
  const hits = matchIds(pending.items, selectors)
  if (hits.length === 0) throw new Error(`没有匹配的待确认项：${selectors.join('、')}`)
  if (status !== 'accepted' && note.trim() === '') throw new Error('驳回或修改时必须用 --note 写明说明')
  const ids = new Set(hits.map((i) => i.id))
  return {
    pending: { version: 1, items: pending.items.filter((i) => !ids.has(i.id)) },
    decisions: {
      version: 1,
      decisions: [...decisions.decisions, ...hits.map((i) => decisionSchema.parse({ ...i, status, note, decidedAt }))],
    },
    resolved: [...ids],
  }
}

export function checkPhase(pending: PendingFile): { ok: boolean; open: PendingItem[] } {
  return { ok: pending.items.length === 0, open: pending.items }
}
