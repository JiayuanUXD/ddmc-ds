import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { z } from './zod-zh.js'

/** 设计负责人本人做的决定；resolve 追认/推翻代为决定却没传 --by 时的默认值 */
export const DESIGN_LEAD = '设计负责人' as const

/** 「代为决定」时用的 decidedBy 取值——多处（resolveItems 的委托路径、checkPhase 的分类）都要判断这个，
 * 集中成一个常量，不各处重复写这个字符串字面量 */
export const DELEGATED = '主会话（代为决定）' as const

/** 接手阶段 4–5 时设计负责人 2026-09-30 明确授权「按推荐方案执行，无需拍板」、由 Claude Code 入账的决定（接手 T3）。
 * 与 DESIGN_LEAD 一样算已决定：checkPhase 不把它列为待追认，resolveItems 的委托路径也不会再命中它（重新打开的办法见
 * docs/handoff/2026-09-28-antigravity-handoff.md §5.7）。哪些 id 允许带这个值，由 test/authorized-decisions.test.ts 钉住。 */
export const AUTHORIZED = 'Claude Code（设计负责人授权）' as const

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
    /** 谁做的决定：设计负责人本人；设计负责人不在场时由主会话依据授权代为决定（交接 §1.3，D-3 起不再延续，
     * 这类决定一直算「待追认」）；或接手阶段 4–5 时设计负责人 2026-09-30 明确授权「按推荐方案执行，无需拍板」、
     * 由 Claude Code 按这份授权入账的决定——接手计划「待设计负责人决定」一节的推荐项，或主会话依据同一授权作出的裁定
     * （如 Q5 取 A′）；不算待追认，note 写明所取的选项 */
    decidedBy: z.enum([DESIGN_LEAD, DELEGATED, AUTHORIZED]).optional(),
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
 * 每个 id 只看文件里最后（最新）一条决定——用于合并、覆盖率例外收集、resolve 的委托路径、
 * checkPhase 的代为决定待追认分类等所有需要「这个 id 当前生效的决定是哪条」的地方，不各处
 * 各自重新扫一遍 decisions 数组（final-fix-C I6：coverage.ts、apps/docs 之前各自没做这一步，
 * 一条例外被后续决定推翻/修改后，旧的「accepted」还会被继续当作生效例外）。
 */
export function latestDecisionsById(decisions: Decision[]): Map<string, Decision> {
  const latest = new Map<string, Decision>()
  for (const d of decisions) latest.set(d.id, d)
  return latest
}

/**
 * 并入新生成的待确认项：
 * - 已经决定的 id：内容没变（两边都没有 digest，或 digest 相同）就跳过；digest 变了就重新放回待确认（reraised）；
 * - 其余同 id 的待确认项用新内容替换，不在两边的项原样保留；
 * - opts.replaceKinds 指定的 kind 里，这次不在 incoming 中的项会被删除；
 * - 结果按 id 排序。决策记录本身不在这里改动——历史决定永远不删除。
 */
export function mergeItems(pending: PendingFile, decisions: DecisionFile, incoming: PendingItem[], opts: MergeOpts = {}): MergeResult {
  const latestDecisionById = latestDecisionsById(decisions.decisions)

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

/** 选择器：精确 id，或以 * 结尾的前缀（如 component.*）——不限定于 PendingItem，resolveItems 的
 * 委托路径要用同一套选择器语法去匹配 Decision（两者都有 id 字段） */
export function matchIds<T extends { id: string }>(items: T[], selectors: string[]): T[] {
  return items.filter((i) => selectors.some((s) => (s.endsWith('*') ? i.id.startsWith(s.slice(0, -1)) : i.id === s)))
}

/**
 * final-fix-C（I6）：resolve 此前只能命中还在待确认列表里的 id（pending.ts:143 的 matchIds(pending.items, …)）。
 * 「代为决定」的项被 resolveItems 移出 pending 后，设计负责人想追认或推翻就无法再用 resolve 命中——
 * 验收文档却告诉设计负责人用 `pnpm governance resolve <id> --status …` 这条路。
 * 现在 resolve 额外接受「最新一条决定的 decidedBy 是代为决定、且这个 id 已经不在 pending 里」的项：
 * 把该决定的描述性字段（id/phase/kind/title/summary/ref/digest/detail/values）原样带过去，
 * 换上新的 status/note/decidedAt/decidedBy，作为一条新决定追加——历史决定不改动，只追加。
 * 默认 decidedBy：走这条委托路径时如果调用方没传 --by，默认落地为「设计负责人」（这条能力本身就是
 * 给设计负责人追认/推翻代为决定用的；仍在 pending 里的正常路径不受影响，不传 --by 时该字段仍不落地，
 * 与阶段 0/1 已有调用方保持兼容）。
 */
export function resolveItems(
  pending: PendingFile,
  decisions: DecisionFile,
  selectors: string[],
  status: DecisionStatus,
  note: string,
  decidedAt: string,
  /** 谁做的决定（阶段 2 任务 8）：不传时决策记录不带这个字段，与阶段 0/1 已有的调用方保持兼容
   *（追认/推翻代为决定时例外：见上方函数说明的默认值规则） */
  decidedBy?: Decision['decidedBy'],
): { pending: PendingFile; decisions: DecisionFile; resolved: string[] } {
  const pendingHits = matchIds(pending.items, selectors)
  const pendingIds = new Set(pendingHits.map((i) => i.id))

  const latest = latestDecisionsById(decisions.decisions)
  const delegatedPool = [...latest.values()].filter((d) => d.decidedBy === DELEGATED && !pendingIds.has(d.id))
  const delegatedHits = matchIds(delegatedPool, selectors)

  if (pendingHits.length === 0 && delegatedHits.length === 0) throw new Error(`没有匹配的待确认项：${selectors.join('、')}`)
  if (status !== 'accepted' && note.trim() === '') throw new Error('驳回或修改时必须用 --note 写明说明')

  const fromPending = pendingHits.map((i) => decisionSchema.parse({ ...i, status, note, decidedAt, decidedBy }))
  const fromDelegated = delegatedHits.map((d) => decisionSchema.parse({ ...d, status, note, decidedAt, decidedBy: decidedBy ?? DESIGN_LEAD }))

  return {
    pending: { version: 1, items: pending.items.filter((i) => !pendingIds.has(i.id)) },
    decisions: { version: 1, decisions: [...decisions.decisions, ...fromPending, ...fromDelegated] },
    resolved: [...pendingHits.map((i) => i.id), ...delegatedHits.map((d) => d.id)],
  }
}

export interface CheckResult {
  ok: boolean
  open: PendingItem[]
  /** final-fix-C（I6）：最新一条决定是「主会话（代为决定）」的 id——不看它是否还在 pending 里，
   * 这些都是设计负责人还没来得及追认/推翻的决定，与真正待确认的 open 分开列出，但同样让 check 不通过 */
  delegatedAwaitingRatification: Decision[]
}

export function checkPhase(pending: PendingFile, decisions: DecisionFile): CheckResult {
  const latest = latestDecisionsById(decisions.decisions)
  const delegatedAwaitingRatification = [...latest.values()].filter((d) => d.decidedBy === DELEGATED)
  return {
    ok: pending.items.length === 0 && delegatedAwaitingRatification.length === 0,
    open: pending.items,
    delegatedAwaitingRatification,
  }
}

/**
 * final-fix-C（I6）：清理「内容其实没变、但仍然滞留在待确认列表里」的重复项——阶段 2 的 7 条例外
 * 被直接写进了 decisions/phase-2.json，同时又原样留在 pending/phase-2.json 里（当时绕开了
 * resolveItems，没有走「决定后从 pending 移除」这一步）。现在 resolve 已经能处理代为决定的追认/
 * 推翻（见上面的 resolveItems），设计负责人不再需要靠这些重复项才能在 CLI 里看到/操作它们，
 * 可以安全清掉；做成一个独立、显式的命令（`pnpm governance prune`）而不是在 list/check 里悄悄
 * 清除，让操作者始终有一个明确的 CLI 入口能看到「清理了什么」，符合「所有取舍都有记录」的原则。
 * 判定「内容没变」严格要求两边都有 digest 且完全相等——任一边没有 digest 时不清理（无法确认真的
 * 没变过，宁可保留由人工核实）。
 */
export function pruneDecidedDuplicates(pending: PendingFile, decisions: DecisionFile): { file: PendingFile; pruned: string[] } {
  const latest = latestDecisionsById(decisions.decisions)
  const pruned: string[] = []
  const items = pending.items.filter((item) => {
    const d = latest.get(item.id)
    const matches = d !== undefined && item.digest !== undefined && d.digest !== undefined && item.digest === d.digest
    if (matches) pruned.push(item.id)
    return !matches
  })
  return { file: { version: 1, items }, pruned }
}

export interface SeedDrift {
  id: string
  storedDigest: string
  freshDigest: string
}

/**
 * final-fix-C（I7）：check 重新构建该阶段的固定待确认项（SEEDS[phase]，阶段 1 会因此重新读一遍
 * packages/tokens/dist/tokens.json），把每一项新算出的摘要与「当前记录在案」的摘要（先看 pending
 * 里是否还有这个 id，没有就看最新一条决定）比较——不一致说明自上次 `pnpm governance seed` 以来
 * 底层数据变了但还没重新 seed，是「本该重新提请确认却还没发生」的漂移，需要一条中文提示让操作者
 * 去重新 seed，而不是让待确认列表悄悄显示过期内容。没有摘要的固定文案项（如
 * rules.figmaWriteback）、以及既不在 pending 也没被决定过的 id（还没 seed 过，是另一条检查的
 * 职责，见 cli.ts 的 missingSeeds）都不参与这项检测。
 */
export function detectSeedDrift(freshSeeds: PendingItem[], pending: PendingFile, decisions: DecisionFile): SeedDrift[] {
  const latest = latestDecisionsById(decisions.decisions)
  const pendingById = new Map(pending.items.map((i) => [i.id, i]))
  const drifted: SeedDrift[] = []
  for (const seed of freshSeeds) {
    if (!seed.digest) continue
    const stored = pendingById.get(seed.id)?.digest ?? latest.get(seed.id)?.digest
    if (stored !== undefined && stored !== seed.digest) drifted.push({ id: seed.id, storedDigest: stored, freshDigest: seed.digest })
  }
  return drifted
}
