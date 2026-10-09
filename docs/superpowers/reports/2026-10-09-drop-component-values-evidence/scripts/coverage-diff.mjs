// 比较两份 coverage.json：逐条取值的状态/命中变量变化
import { readFileSync } from 'node:fs'
const [a, b] = process.argv.slice(2).map((f) => JSON.parse(readFileSync(f, 'utf8')))
const key = (v) => `${v.group}|${v.key}`
const B = new Map(b.values.map((v) => [key(v), v]))
console.log(`前：${a.total.covered}/${a.total.occurrences}  后：${b.total.covered}/${b.total.occurrences}`)
console.log(`byTier 前：${JSON.stringify(a.byTier)}  后：${JSON.stringify(b.byTier)}`)
for (const v of a.values) {
  const w = B.get(key(v))
  if (!w) { console.log(`消失：${key(v)}`); continue }
  const t1 = (v.tokens ?? []).join(','), t2 = (w.tokens ?? []).join(',')
  if (v.status !== w.status || t1 !== t2) console.log(`${v.status === w.status ? '命中变化' : '状态变化'} ${key(v)} ×${v.count}: ${v.status}[${t1}] → ${w.status}[${t2}]${w.distance ? ' 差距 ' + w.distance : ''}`)
}
