// 接手 T3：阶段 5 的固定项。设计负责人 2026-09-30 的决定 D-1…D-7 用 CLI 入账（--by 设计负责人）；接手计划
// 「待设计负责人决定」一节由 T3 登记的 Q1、Q3、Q4、Q5 按 P7 写说明（现状、选项、建议、决定前的做法）。
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { computeItemDigest } from '../src/digest.js'
import { itemSchema } from '../src/pending.js'
import { PHASE_5, TOUCH_TARGET_EXCEPTIONS } from '../src/seeds-phase5.js'
import { SEEDS } from '../src/seeds.js'

const DECIDED = ['rules.llmProvider', 'rules.orderPagesDesignSource', 'rules.delegatedAuthority', 'rules.coverageAcceptance', 'rules.exportBudget', 'rules.pickerWrappersDeferred', 'rules.referenceDevice']
/** 接手计划「待设计负责人决定」由 T3 登记的 Q 项（Q1、Q3、Q4、Q5）。登记时按 P7 写成待确认项的样子；设计负责人授权按推荐执行后
 * 都已入账（Q5 取 A′，修复轮 1），所以不叫 PENDING。 */
const Q_ITEMS = ['rules.touchTargetExceptions', 'component.profileMemberStatesWithoutSource', 'rules.statusBarModel', 'rules.p3r9Residual']

describe('阶段 5 固定项（接手 T3）', () => {
  it('SEEDS[5] 就是 PHASE_5', () => expect(SEEDS[5]).toBe(PHASE_5))
  it('每一项都符合 itemSchema，phase 都是 5', () => {
    for (const item of PHASE_5) {
      expect(itemSchema.safeParse(item).success, item.id).toBe(true)
      expect(item.phase).toBe(5)
    }
  })
  it('包含设计负责人已决定的 7 项与 T3 登记的 4 项', () => {
    expect(PHASE_5.map((i) => i.id)).toEqual(expect.arrayContaining([...DECIDED, ...Q_ITEMS]))
  })
  // 接手 T11：Q6（三份订单楼层 rules.md 按 Figma 重做后是否确认）按 P7 登记为待确认项，由主会话在评审通过后按授权入账
  it('包含接手 T11 登记的 rules.orderBlocksRulesDraft（Q6），说明点名三个订单楼层的 rules.md', () => {
    const item = PHASE_5.find((i) => i.id === 'rules.orderBlocksRulesDraft')
    expect(item, '缺 rules.orderBlocksRulesDraft').toBeTruthy()
    for (const name of ['OrderActionBar', 'OrderItem', 'OrderItemCorridor']) expect(item!.summary).toContain(name)
  })
  // 接手 T12：Q7（提单页部分）、Q10 按 P7 登记，并按设计负责人授权直接入账（补充裁定 1）；Q7 由接手 T13 补全订单详情部分，所以带 detail
  it('包含接手 T12 登记的 rules.orderPagesStatesSource（Q7，提单页部分）与 rules.navBarHeightConflict（Q10）', () => {
    const states = PHASE_5.find((i) => i.id === 'rules.orderPagesStatesSource')
    expect(states, '缺 rules.orderPagesStatesSource').toBeTruthy()
    for (const word of ['25720:188895', 'no-address', '站点自提']) expect(states!.summary + (states!.detail ?? '')).toContain(word)
    expect(states!.digest, 'Q7 由 T13 补全，内容会变：digest 按 detail 计算').toBe(computeItemDigest({ detail: states!.detail! }))
    const navBar = PHASE_5.find((i) => i.id === 'rules.navBarHeightConflict')
    expect(navBar, '缺 rules.navBarHeightConflict').toBeTruthy()
    for (const word of ['25708:176038', '25720:188900', '42', '44']) expect(navBar!.summary).toContain(word)
  })
  // 接手 T13：Q7 补全订单详情部分（detail 逐条列出被删的状态，含「已送达」）；Q8、Q9 按 P7 登记，并按设计负责人授权直接入账（T13 补充裁定 1）
  it('rules.orderPagesStatesSource 的 detail 补全了订单详情部分（25708:175995、已送达、pendingPayment、更多）', () => {
    const states = PHASE_5.find((i) => i.id === 'rules.orderPagesStatesSource')!
    for (const word of ['25708:175995', '已送达', 'pendingPayment', '更多', '10204:23480']) expect(states.detail).toContain(word)
  })
  // 整体评审 I-2：T16 把订单详情「加购物车」改成 navigate cart、删掉了 cartCount，detail 不能还写旧绑定
  it('rules.orderPagesStatesSource 的 detail 与 T16 之后的页面一致：「加购物车」→ navigate cart，不再把 increment cartCount 写成现行绑定', () => {
    const states = PHASE_5.find((i) => i.id === 'rules.orderPagesStatesSource')!
    expect(states.detail).not.toContain('「加购物车」→ increment')
    expect(states.detail).toContain('「加购物车」→ navigate cart')
  })
  it('包含接手 T13 登记的 component.orderTimelineOrphan（Q8，已按 A 删除）与 rules.epidemicContent（Q9，取 B）', () => {
    const orphan = PHASE_5.find((i) => i.id === 'component.orderTimelineOrphan')
    expect(orphan, '缺 component.orderTimelineOrphan').toBeTruthy()
    expect(orphan!.kind).toBe('component')
    for (const word of ['OrderTimeline', '已按 Q8 A 删除']) expect(orphan!.summary + (orphan!.detail ?? '')).toContain(word)
    const epidemic = PHASE_5.find((i) => i.id === 'rules.epidemicContent')
    expect(epidemic, '缺 rules.epidemicContent').toBeTruthy()
    for (const word of ['I25708:176004;10204:53704', 'I25708:176004;10204:53736', 'visible=false', 'I25708:176003;10204:23446']) expect(epidemic!.summary + (epidemic!.detail ?? '')).toContain(word)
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
// 修复轮 1（评审 Minor 3）：原来用正则按字段顺序（match、axis?、allowMisses?、reason）取条目，字段顺序不同的新条目会被悄悄漏掉、
// 测试照样通过。现在用 TypeScript 编译器把 TOUCH_EXCEPTIONS 解析成语法树逐个取字段：字段顺序、换行、注释都不影响；
// 遇到解析不了的写法（值不是字面量、缺 match 或 reason、多出不认识的字段）直接抛错，让测试失败，不静默跳过。

interface ParsedException {
  block: string
  match: string
  axis?: string
  allowMisses?: number
  reason: string
}

const EXCEPTION_FIELDS = new Set(['match', 'axis', 'allowMisses', 'reason'])

function propertyName(name: ts.PropertyName, file: ts.SourceFile): string {
  if (ts.isIdentifier(name) || ts.isStringLiteral(name)) return name.text
  throw new Error(`无法解析的属性名：${name.getText(file)}`)
}

/** 取出 TOUCH_EXCEPTIONS 的全部楼层名与全部条目 */
function parseTouchExceptions(source: string): { blocks: string[]; entries: ParsedException[] } {
  const file = ts.createSourceFile('touch-targets.test.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  let initializer: ts.Expression | undefined
  const visit = (node: ts.Node): void => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === 'TOUCH_EXCEPTIONS') initializer = node.initializer
    else ts.forEachChild(node, visit)
  }
  visit(file)
  if (!initializer || !ts.isObjectLiteralExpression(initializer)) throw new Error('没有找到 TOUCH_EXCEPTIONS 对象字面量')

  const blocks: string[] = []
  const entries: ParsedException[] = []
  for (const prop of initializer.properties) {
    if (!ts.isPropertyAssignment(prop) || !ts.isArrayLiteralExpression(prop.initializer)) {
      throw new Error(`TOUCH_EXCEPTIONS 里有无法解析的楼层条目：${prop.getText(file)}`)
    }
    const block = propertyName(prop.name, file)
    blocks.push(block)
    for (const element of prop.initializer.elements) {
      if (!ts.isObjectLiteralExpression(element)) throw new Error(`${block} 里有不是对象字面量的例外：${element.getText(file)}`)
      const fields: Record<string, string | number> = {}
      for (const field of element.properties) {
        if (!ts.isPropertyAssignment(field)) throw new Error(`${block} 的例外里有无法解析的字段：${field.getText(file)}`)
        const key = propertyName(field.name, file)
        if (!EXCEPTION_FIELDS.has(key)) throw new Error(`${block} 的例外里有不认识的字段 ${key}`)
        const value = field.initializer
        if (ts.isStringLiteralLike(value)) fields[key] = value.text
        else if (ts.isNumericLiteral(value)) fields[key] = Number(value.text)
        else throw new Error(`${block} 的例外字段 ${key} 不是字面量：${value.getText(file)}`)
      }
      const { match, axis, allowMisses, reason } = fields
      if (typeof match !== 'string' || typeof reason !== 'string') throw new Error(`${block} 的例外缺 match 或 reason：${element.getText(file)}`)
      entries.push({
        block,
        match,
        axis: typeof axis === 'string' ? axis : undefined,
        allowMisses: typeof allowMisses === 'number' ? allowMisses : undefined,
        reason,
      })
    }
  }
  return { blocks, entries }
}

describe('rules.touchTargetExceptions 与 touch-targets.test.tsx 的 TOUCH_EXCEPTIONS 逐条一致', () => {
  const file = fileURLToPath(new URL('../../../packages/blocks/test/browser/touch-targets.test.tsx', import.meta.url))
  const { blocks, entries } = parseTouchExceptions(readFileSync(file, 'utf8'))

  it('读到了 TOUCH_EXCEPTIONS 的每个楼层与条目（防止解析失效、测成「永远通过」）', () => {
    expect(entries.length).toBeGreaterThan(0)
    // 每个楼层都至少解析出一条：没有哪个楼层被悄悄漏掉
    expect([...new Set(entries.map((e) => e.block))]).toEqual(blocks)
  })
  it('楼层与每条例外（命中文本、放宽的轴或允许的探针数、原因）逐条相同', () => {
    const seeded = TOUCH_TARGET_EXCEPTIONS.map(({ block, match, axis, allowMisses, reason }) => ({ block, match, axis, allowMisses, reason }))
    expect(seeded).toEqual(entries)
  })
  it('本项的 detail 逐条包含这些原因', () => {
    const item = PHASE_5.find((i) => i.id === 'rules.touchTargetExceptions')!
    for (const e of entries) expect(item.detail).toContain(e.reason)
  })
})
