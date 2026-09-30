// 接手 T1（复验收重要-6）：改了 packages/tokens/src 却没重跑 pnpm governance seed，设计负责人复核暂定变量时
// 就看不到新变量。这里对仓库里提交的治理文件做与 `pnpm governance check` 相同的两项检查，让漂移变成测试失败。
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { detectSeedDrift, loadDecisions, loadPending } from '../src/pending.js'
import { SEEDS } from '../src/seeds.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

describe('仓库里的治理记录与最新种子一致（改了设计变量一定要重跑 pnpm governance seed）', () => {
  for (const phase of [0, 1, 2, 3, 4, 5]) {
    it(`阶段 ${phase}：固定待确认项都已写入，摘要没有漂移`, () => {
      const pending = loadPending(REPO_ROOT, phase)
      const decisions = loadDecisions(REPO_ROOT, phase)
      const seeds = SEEDS[phase] ?? []
      const known = new Set([...pending.items.map((i) => i.id), ...decisions.decisions.map((d) => d.id)])
      expect(seeds.filter((s) => !known.has(s.id)).map((s) => s.id), '有固定项还没 seed').toEqual([])
      expect(detectSeedDrift(seeds, pending, decisions), '摘要漂移：请运行 pnpm governance seed --phase ' + phase).toEqual([])
    })
  }
})
