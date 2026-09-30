// 接手 T3：阶段 5 的固定项。设计负责人 2026-09-30 的决定 D-1…D-7 用 CLI 入账（--by 设计负责人）；接手计划
// 「待设计负责人决定」一节由 T3 登记的 Q1、Q3、Q4、Q5 按 P7 写说明（现状、选项、建议、决定前的做法）。
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { computeItemDigest } from '../src/digest.js'
import { itemSchema } from '../src/pending.js'
import { PHASE_5, TOUCH_TARGET_EXCEPTIONS } from '../src/seeds-phase5.js'
import { SEEDS } from '../src/seeds.js'

const DECIDED = ['rules.llmProvider', 'rules.orderPagesDesignSource', 'rules.delegatedAuthority', 'rules.coverageAcceptance', 'rules.exportBudget', 'rules.pickerWrappersDeferred', 'rules.referenceDevice']
const PENDING = ['rules.touchTargetExceptions', 'component.profileMemberStatesWithoutSource', 'rules.statusBarModel', 'rules.p3r9Residual']

describe('阶段 5 固定项（接手 T3）', () => {
  it('SEEDS[5] 就是 PHASE_5', () => expect(SEEDS[5]).toBe(PHASE_5))
  it('每一项都符合 itemSchema，phase 都是 5', () => {
    for (const item of PHASE_5) {
      expect(itemSchema.safeParse(item).success, item.id).toBe(true)
      expect(item.phase).toBe(5)
    }
  })
  it('包含设计负责人已决定的 7 项与 T3 登记的 4 项', () => {
    expect(PHASE_5.map((i) => i.id)).toEqual(expect.arrayContaining([...DECIDED, ...PENDING]))
  })
  it('已决定项的说明引用了决定原文出处', () => {
    for (const id of DECIDED) expect(PHASE_5.find((i) => i.id === id)!.summary).toMatch(/2026-09-30/)
  })
  it('D-1…D-7 以外的项（Q 项）的说明写了现状、选项、建议与决定前的做法（P7）', () => {
    for (const item of PHASE_5.filter((i) => !DECIDED.includes(i.id))) {
      for (const word of ['现状', '选项', '建议', '决定前']) expect(item.summary, `${item.id} 缺「${word}」`).toContain(word)
    }
  })
  // 已经决定的项，重新 seed 时只看 digest（mergeItems）：内容会被后续任务改动的项（T4/T11 改触控例外、T9 补全
  // 无来源会员态）必须带 digest，改了 detail 才会重新提请确认，而不是悄悄停在决定时的旧内容上。
  it('内容会被后续任务改动的项带 detail，digest 按 detail 计算', () => {
    for (const id of ['rules.touchTargetExceptions', 'component.profileMemberStatesWithoutSource']) {
      const item = PHASE_5.find((i) => i.id === id)!
      expect(item.detail, `${id} 缺 detail`).toBeTruthy()
      expect(item.digest, `${id} 的 digest 不是按 detail 算的`).toBe(computeItemDigest({ detail: item.detail }))
    }
  })
})

// rules.touchTargetExceptions 的现状要逐条照抄测试里的 TOUCH_EXCEPTIONS（接手计划 T3 Step 3）。这里直接读测试文件原文比对：
// 测试里增删改了例外而没有同步本项，这条测试就失败——改完本项再 seed，digest 变化会让它重新提请确认。
describe('rules.touchTargetExceptions 与 touch-targets.test.tsx 的 TOUCH_EXCEPTIONS 逐条一致', () => {
  const file = fileURLToPath(new URL('../../../packages/blocks/test/browser/touch-targets.test.tsx', import.meta.url))
  const source = readFileSync(file, 'utf8')
  const start = source.indexOf('const TOUCH_EXCEPTIONS')
  const end = source.indexOf('\n}\n', start)
  const body = source.slice(start, end)

  /** 按「楼层: [」这一行切块，再在每块里按字段顺序（match、axis?、allowMisses?、reason）取出每条例外 */
  const parsed: { block: string; match: string; axis?: string; allowMisses?: number; reason: string }[] = []
  const blockRe = /^ {2}([A-Z][A-Za-z]+): \[/gm
  const heads = [...body.matchAll(blockRe)]
  heads.forEach((head, i) => {
    const text = body.slice(head.index, heads[i + 1]?.index ?? body.length)
    const entryRe = /match: '([^']*)',\s*(?:axis: '(\w+)',\s*)?(?:allowMisses: (\d+),\s*)?reason: '([^']*)'/g
    for (const m of text.matchAll(entryRe)) {
      parsed.push({ block: head[1]!, match: m[1]!, axis: m[2], allowMisses: m[3] === undefined ? undefined : Number(m[3]), reason: m[4]! })
    }
  })

  it('读到了 TOUCH_EXCEPTIONS（防止解析失效、测成「永远通过」）', () => {
    expect(start).toBeGreaterThan(-1)
    expect(new Set(parsed.map((p) => p.block)).size).toBe(14)
  })
  it('楼层与每条例外（命中文本、放宽的轴或允许的探针数、原因）逐条相同', () => {
    const seeded = TOUCH_TARGET_EXCEPTIONS.map(({ block, match, axis, allowMisses, reason }) => ({ block, match, axis, allowMisses, reason }))
    expect(seeded).toEqual(parsed)
  })
  it('本项的 detail 逐条包含这些原因', () => {
    const item = PHASE_5.find((i) => i.id === 'rules.touchTargetExceptions')!
    for (const p of parsed) expect(item.detail).toContain(p.reason)
  })
})
