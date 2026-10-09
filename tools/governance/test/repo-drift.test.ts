// 接手 T1（复验收重要-6）：改了 packages/tokens/src 却没重跑 pnpm governance seed，设计负责人复核暂定变量时
// 就看不到新变量。这里对仓库里提交的治理文件做与 `pnpm governance check` 相同的两项检查，让漂移变成测试失败。
// T1 修复轮 1（评审 I-2）：`detectSeedDrift` 只比 digest，而固定项里只有 tokens.provisional 带 digest——改了种子文案
// 却没重跑 seed、或者手改了 governance/ 下的待确认 JSON，前两项检查都看不出来。所以对还在待确认列表里的固定项，再逐字段
// 比较「仓库里存的」与「现在重新 seed 会写入的」（mergeItems 写入的就是 itemSchema.parse(种子)）。已经决定的项不比文字：
// 决定时的文字按原样冻结在 decisions 里，重新 seed 也不会改它（mergeItems 对已决定项只看 digest），仍只比 digest。
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  detectSeedDrift,
  itemSchema,
  loadDecisions,
  loadPending,
  saveDecisions,
  savePending,
  type PendingFile,
  type PendingItem,
} from '../src/pending.js'
import { SEEDS } from '../src/seeds.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

/** 重新 seed 时写进待确认文件的字段（itemSchema 除 id 以外的全部字段） */
const SEEDED_FIELDS = ['phase', 'kind', 'title', 'summary', 'ref', 'detail', 'digest', 'values'] as const

/** 还在待确认列表里的固定项：逐字段比较仓库里存的内容与重新 seed 会写入的内容，返回不一致的 { id, field } */
function pendingTextDrift(seeds: PendingItem[], pending: PendingFile): { id: string; field: string }[] {
  const stored = new Map(pending.items.map((i) => [i.id, i]))
  const drift: { id: string; field: string }[] = []
  for (const seed of seeds) {
    const item = stored.get(seed.id)
    if (!item) continue
    const fresh = itemSchema.parse(seed)
    for (const field of SEEDED_FIELDS) {
      if (JSON.stringify(item[field]) !== JSON.stringify(fresh[field])) drift.push({ id: seed.id, field })
    }
  }
  return drift
}

/** 某个阶段的治理记录与最新种子之间的全部出入 */
function driftOf(root: string, phase: number) {
  const pending = loadPending(root, phase)
  const decisions = loadDecisions(root, phase)
  const seeds = SEEDS[phase] ?? []
  const known = new Set([...pending.items.map((i) => i.id), ...decisions.decisions.map((d) => d.id)])
  return {
    unseeded: seeds.filter((s) => !known.has(s.id)).map((s) => s.id),
    digestDrift: detectSeedDrift(seeds, pending, decisions),
    textDrift: pendingTextDrift(seeds, pending),
  }
}

describe('仓库里的治理记录与最新种子一致（改了设计变量或种子文案一定要重跑 pnpm governance seed）', () => {
  // 阶段 6：组件暗黑模式 D1 新增（tokens.darkPalette、tokens.darkDerived，见 seeds-phase6.ts）
  for (const phase of [0, 1, 2, 3, 4, 5, 6]) {
    it(`阶段 ${phase}：固定待确认项都已写入，摘要没有漂移，待确认项的文字与最新种子一致`, () => {
      const { unseeded, digestDrift, textDrift } = driftOf(REPO_ROOT, phase)
      expect(unseeded, '有固定项还没 seed').toEqual([])
      expect(digestDrift, '摘要漂移：请运行 pnpm governance seed --phase ' + phase).toEqual([])
      expect(
        textDrift,
        `待确认项的文字与最新种子不一致（改了种子文案没重跑 seed，或手改了 governance/ 下的 JSON）：请运行 pnpm governance seed --phase ${phase}`,
      ).toEqual([])
    })
  }

  it('反证：复制一份阶段 1 的待确认文件，手改其中一条不带 digest 的固定项的 summary——只比 digest 的检查看不出来，逐字段比较能报出来', () => {
    const phase = 1
    const target = (SEEDS[phase] ?? []).find((s) => !s.digest)
    expect(target, '前提：阶段 1 有不带 digest 的固定项').toBeDefined()
    const root = mkdtempSync(join(tmpdir(), 'ddmc-repo-drift-'))
    try {
      // 不依赖它此刻是否还在待确认列表里：先换成重新 seed 会写入的内容，再手改 summary
      const handEdited = { ...itemSchema.parse(target), summary: `${target!.summary}（手改）` }
      const copy = loadPending(REPO_ROOT, phase)
      savePending(root, phase, { version: 1, items: [...copy.items.filter((i) => i.id !== target!.id), handEdited] })
      saveDecisions(root, phase, loadDecisions(REPO_ROOT, phase))
      const { unseeded, digestDrift, textDrift } = driftOf(root, phase)
      expect(unseeded).toEqual([])
      expect(digestDrift, '只比 digest 的检查看不出手改的 summary（这正是修复轮 1 补上的漏洞）').toEqual([])
      expect(textDrift).toEqual([{ id: target!.id, field: 'summary' }])
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
})
