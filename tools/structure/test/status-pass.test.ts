// 状态核对回归测试（Task 14 裁决 5）：契约的 `status` 与它的 `rules.md` 是否写明理由，两者必须一致——
//   - status === 'draft' 时，rules.md 必须包含 DRAFT_MARKER 这行标题，说明「为什么还是 draft、
//     怎样才能变成 stable」（裁决 5 的收尾要求：「Every draft component gets a rules.md line
//     saying why, and what would make it stable」）；
//   - status !== 'draft'（即 'stable'/'deprecated'）时，rules.md 不应该残留这行标题——防止组件
//     升级为 stable 之后，rules.md 里说明「为什么是 draft」的旧内容忘记删除，造成状态自相矛盾。
// 这条测试只检查「标记是否存在」，不检查措辞本身是否有说服力（那部分由 Task 14 的人工审阅与报告
// 里的状态表负责）；便宜、快速，适合长期留在结构测试里防止以后的任务引入同样的疏漏。
// 接手 T3（复验收 §5 第 5 条、文档站跟进计划 F7-D11）：原来只查 ui，biz 与 blocks（含三个骨架）有 26 个 draft 契约的
// rules.md 没有这一段也没人发现；现在三个包用同一条规则。
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { contracts as bizContracts } from '@ddmc-ds/biz/contracts'
import { contracts as blockContracts } from '@ddmc-ds/blocks/contracts'
import { contracts as uiContracts } from '@ddmc-ds/ui/contracts'
import { describe, expect, it } from 'vitest'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

/** 每个 draft 组件的 rules.md 必须包含的标题；见各组件 rules.md 里紧跟其后的说明段落。 */
export const DRAFT_STATUS_MARKER = '## 组件状态：draft'

interface StatusContract {
  name: string
  status: string
  source: string
}

/** 一组契约逐个核对 status 与 rules.md 的 draft 标记 */
function statusCases(contracts: readonly StatusContract[]): void {
  for (const contract of contracts) {
    const rulesPath = join(REPO_ROOT, contract.source, 'rules.md')

    if (contract.status === 'draft') {
      it(`${contract.name}（draft）：rules.md 写明了 draft 原因`, () => {
        const content = readFileSync(rulesPath, 'utf8')
        expect(content, `${rulesPath} 缺少 "${DRAFT_STATUS_MARKER}" 说明`).toContain(DRAFT_STATUS_MARKER)
      })
    } else {
      it(`${contract.name}（${contract.status}）：rules.md 没有残留 draft 状态说明`, () => {
        const content = readFileSync(rulesPath, 'utf8')
        expect(content, `${rulesPath} 状态已是 "${contract.status}"，但仍包含 "${DRAFT_STATUS_MARKER}"`).not.toContain(DRAFT_STATUS_MARKER)
      })
    }
  }
}

describe('状态核对（task-14-rulings.md 裁决 5）：ui 契约的 status 与 rules.md 的说明一致', () => {
  it('sanity：确实发现了 ui 契约（防止 import 路径写错、把这组测试测成"永远通过"）', () => {
    // 已注册ProductImage、EmptyState、GuideBubble和FloatingAction四个基础组件；逐组件状态校验保持不变。
    expect(uiContracts).toHaveLength(34)
  })

  statusCases(uiContracts)
})

describe('状态核对（接手 T3）：biz 契约的 status 与 rules.md 的说明一致', () => {
  it('sanity：确实发现了 biz 契约', () => {
    expect(bizContracts.length).toBeGreaterThanOrEqual(14)
  })

  statusCases(bizContracts)
})

describe('状态核对（接手 T3）：blocks 契约（楼层与三个骨架）的 status 与 rules.md 的说明一致', () => {
  it('sanity：确实发现了楼层与骨架契约（含 PrimaryTemplate、SecondaryTemplate、SheetTemplate）', () => {
    expect(blockContracts.length).toBeGreaterThanOrEqual(37)
    expect(blockContracts.map((c) => c.name)).toEqual(expect.arrayContaining(['PrimaryTemplate', 'SecondaryTemplate', 'SheetTemplate']))
  })

  statusCases(blockContracts)
})
