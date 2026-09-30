// 接手 T3：为 26 个补「组件状态」段的 draft 契约列出可以从契约直接读出的事实——变体、状态、回调（带载荷字段）、
// 事件（带载荷字段）、参数里的枚举取值（查中文键，D8）、名为 badge/cartBadge 的参数类型（CONVENTIONS §7）、
// 名为 disabled 的参数（§6）。示例名另用 grep 核对（见任务报告），测试位置用 grep 核对。
//
// 用法（在仓库根目录）：pnpm --filter @ddmc-ds/structure exec tsx <本脚本的绝对路径> <仓库根目录的绝对路径>
import { join } from 'node:path'

const ROOT = process.argv[2]
if (!ROOT) {
  console.error('用法：tsx t03-contract-facts.mts <仓库根目录的绝对路径>')
  process.exit(2)
}
const biz = (await import(join(ROOT, 'packages/biz/src/contracts.ts'))).contracts
const blocks = (await import(join(ROOT, 'packages/blocks/src/contracts.ts'))).contracts
const readFileSync = (await import('node:fs')).readFileSync

const DRAFT_MARKER = '## 组件状态：draft'
const WRAPPERS = ['optional', 'nullable', 'default', 'prefault', 'readonly', 'catch', 'nonoptional']

/** 把 zod 形状展开成「路径:类型」列表 */
function walk(schema: any, path: string[], out: string[]): void {
  const def = schema?._zod?.def
  if (!def) return
  const t = def.type
  if (WRAPPERS.includes(t)) return walk(def.innerType, path, out)
  if (t === 'object') {
    for (const [k, v] of Object.entries(def.shape)) walk(v, [...path, k], out)
    return
  }
  if (t === 'array') return walk(def.element, [...path, '[]'], out)
  if (t === 'enum') {
    out.push(`${path.join('.')}:enum(${Object.values(def.entries).join('|')})`)
    return
  }
  if (t === 'union') {
    out.push(`${path.join('.')}:union(${def.options.map((o: any) => o._zod.def.type).join('|')})`)
    return
  }
  out.push(`${path.join('.')}:${t}`)
}

const shapeKeys = (s: any) => (s ? `{ ${Object.keys(s.shape).join(', ')} }` : '无载荷')

for (const c of [...biz, ...blocks]) {
  if (c.status !== 'draft') continue
  const rules = readFileSync(join(ROOT, c.source, 'rules.md'), 'utf8') as string
  // 只列 T3 补段的 26 个：跳过补段前就已经有标记的（阶段 4 的 22 个与三个订单楼层）——以 git 里的 2abaee8 版本为准
  const before = (await import('node:child_process')).execFileSync('git', ['-C', ROOT, 'show', `2abaee8:${c.source}/rules.md`], { encoding: 'utf8' }) as string
  if (before.includes(DRAFT_MARKER)) continue
  const props: string[] = []
  walk(c.props, [], props)
  const enums = props.filter((p) => p.includes(':enum('))
  const cnEnums = enums.filter((p) => /[^\x00-\x7F]/.test(p.slice(p.indexOf(':enum('))))
  const badgeLike = props.filter((p) => /(^|\.)(badge|cartBadge)(\.|:)/.test(p))
  const disabled = props.filter((p) => /(^|\.)disabled:/.test(p))
  console.log(`## ${c.name}（${c.source}）`)
  console.log(`  现在 rules.md 有「${DRAFT_MARKER}」：${rules.includes(DRAFT_MARKER) ? '是' : '否'}`)
  console.log(`  变体：${(c.variants ?? []).map((v: any) => v.name).join('、') || '（无）'}`)
  console.log(`  状态：${(c.states ?? []).map((s: any) => s.name).join('、') || '（无）'}`)
  console.log(`  回调：${(c.callbacks ?? []).map((x: any) => `${x.name} ${shapeKeys(x.payload)}`).join('；') || '（无）'}`)
  console.log(`  事件：${(c.events ?? []).map((x: any) => `${x.name} ${shapeKeys(x.payload)}`).join('；') || '（无）'}`)
  console.log(`  枚举参数：${enums.join('；') || '（无）'}；其中含中文取值：${cnEnums.join('；') || '无'}`)
  console.log(`  badge 类参数：${badgeLike.join('；') || '（无）'}；disabled 参数：${disabled.join('；') || '（无）'}`)
}
