// 接手 T3 修复轮 1（评审 Minor 4）：decidedBy「Claude Code（设计负责人授权）」没有技术栅栏——谁都能在 resolve 时写上它，
// 而 check 把它和设计负责人本人的决定一样看作已决定，不会提醒。这里把仓库里带这个值的决定钉成一份名单：
// - 新增一条这样的决定，必须同时把「阶段:id」加进 AUTHORIZED_IDS 并写明依据（有意识的改动，评审时看得见）；
// - 决策记录只追加不删除，所以名单按历史算：某个 id 以后被设计负责人本人重新决定，这里的条目也不用删。
// 这类决定用 resolve 重新打开不了（pending.ts 的委托路径只认「主会话（代为决定）」），重新打开的办法见交接 §5.7。
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { AUTHORIZED, DESIGN_LEAD, loadDecisions, type Decision } from '../src/pending.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

/** 允许带 AUTHORIZED 的决定：「阶段:id」→ 依据 */
const AUTHORIZED_IDS: Record<string, string> = {
  '5:rules.statusBarModel': 'Q1 取 A（接手 T3）',
  '5:rules.touchTargetExceptions': 'Q3：12 个非订单楼层取 A，两个订单楼层由接手 T11 重评（接手 T3）',
  '5:component.profileMemberStatesWithoutSource': 'Q4 取 A（接手 T3）',
  '5:rules.p3r9Residual': 'Q5：主会话依据授权裁定取 A′（接手 T3 修复轮 1）',
  '5:rules.orderBlocksRulesDraft': 'Q6 确认：三份订单楼层 rules.md 按 Figma 重做后改写，接手 T11 评审通过后由主会话入账',
  '5:rules.orderPagesStatesSource': 'Q7 取 C（帧里推不出的状态删除）：设计负责人授权按推荐执行（2026-09-30），接手 T12 按 T12 补充裁定 1 入账提单页部分，接手 T13 补全订单详情部分后按 T13 补充裁定 1 重新入账',
  '5:rules.navBarHeightConflict': 'Q10：2026-09-30 授权按推荐执行取 A（NavBar 保持 42，提单页写明 2px 偏差）；2026-10-28 设计负责人复评改为取 C（统一 44，提单页对齐、订单详情页留 2px 偏差，另追加一条「设计负责人」的决定）',
  '5:component.orderTimelineOrphan': 'Q8 取 A（删除自创且无页面使用的 OrderTimeline 楼层）：设计负责人授权按推荐执行（2026-09-30），接手 T13 按 T13 补充裁定 1 入账',
  '5:rules.epidemicContent': 'Q9 取 B（防疫相关结构保留为可选参数，页面 mock 不传或换中性文案）：设计负责人授权按推荐执行（2026-09-30），接手 T13 按 T13 补充裁定 1 入账',
  '2:exception.insufficient-attribution-evidence': 'Q5 A′ 的执行：整条例外仍为 accepted，只改决定人标注（接手 T3 修复轮 1）',
}

/** 仓库（或任一根目录）里带 AUTHORIZED 的决定，按「阶段:id」去重排序 */
function authorizedDecisionKeys(root: string): string[] {
  const phases = readdirSync(join(root, 'governance', 'decisions'))
    .map((f) => /^phase-(\d+)\.json$/.exec(f)?.[1])
    .filter((x): x is string => x !== undefined)
    .map(Number)
  const keys = new Set<string>()
  for (const phase of phases) {
    for (const d of loadDecisions(root, phase).decisions) if (d.decidedBy === AUTHORIZED) keys.add(`${phase}:${d.id}`)
  }
  return [...keys].sort()
}

describe(`带「${AUTHORIZED}」的决定只限名单里的 id`, () => {
  it('仓库里带这个 decidedBy 的决定，恰好是 AUTHORIZED_IDS 列出的那些（新增要同时改名单）', () => {
    expect(authorizedDecisionKeys(REPO_ROOT)).toEqual(Object.keys(AUTHORIZED_IDS).sort())
  })

  it('反证：名单外的 id 带这个值，会被找出来', () => {
    const root = mkdtempSync(join(tmpdir(), 'gov-authorized-'))
    try {
      const base = { phase: 5, kind: 'rule' as const, title: '夹具', summary: '夹具', ref: 'x', status: 'accepted' as const, note: '', decidedAt: '2026-10-01' }
      const decisions: Decision[] = [
        { ...base, id: 'rules.fixtureAuthorized', decidedBy: AUTHORIZED },
        { ...base, id: 'rules.fixtureDesignLead', decidedBy: DESIGN_LEAD },
      ]
      mkdirSync(join(root, 'governance', 'decisions'), { recursive: true })
      writeFileSync(join(root, 'governance', 'decisions', 'phase-5.json'), JSON.stringify({ version: 1, decisions }))
      expect(authorizedDecisionKeys(root)).toEqual(['5:rules.fixtureAuthorized'])
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
})
