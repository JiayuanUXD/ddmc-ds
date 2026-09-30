// 接手计划 P1 的日志汇总（T1 建立）：读 p1-gates.sh 写出的日志目录，按日志原文摘出
// 各门禁的退出码、g3 各包「测试文件 / 用例 / 失败」、g10 各阶段摘要、g4–g9、g11 的关键数字，输出 Markdown。
// 只做摘录，不做判断以外的加工：每个数字都能在对应日志里用同一行原文找到。
//
// 用法：node p1-summary.mjs <日志目录>
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const dir = process.argv[2]
if (!dir) {
  console.error('用法：node p1-summary.mjs <日志目录>')
  process.exit(2)
}
const strip = (s) => s.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '')
const read = (name) => strip(readFileSync(join(dir, name), 'utf8'))
const logs = readdirSync(dir).filter((f) => f.endsWith('.log')).sort()
const exitOf = (text) => [...text.matchAll(/^exit=(\d+)$/gm)].at(-1)?.[1] ?? '（缺 exit 行）'
const commitOf = (text) => text.match(/^# 检出：.*（提交 ([0-9a-f]+)）$/m)?.[1] ?? '?'

const out = []
const firstLog = logs.length > 0 ? read(logs[0]) : ''
out.push(`被验证的提交：\`${commitOf(firstLog)}\``, '')

out.push('| 日志 | exit | 摘录 |', '|---|---|---|')
for (const f of logs) {
  const t = read(f)
  let note = ''
  if (f.startsWith('g04')) note = t.match(/检查了 \d+ 个文件[^\n]*/)?.[0] ?? ''
  else if (f.startsWith('g05')) note = t.match(/检查了 \d+ 个页面[^\n]*/)?.[0] ?? ''
  else if (f.startsWith('g06') || f.startsWith('g02b')) note = (t.match(/tokens\.json（[^\n]*/)?.[0] ?? '').trim()
  else if (f.startsWith('g07') || f.startsWith('g08'))
    note = [...t.matchAll(/^\s*(?:✅|❌) (\S+\.html)\s+(\d+ KB) \/ (\d+ KB)/gm)].map((m) => `${m[1]} ${m[2]}`).join('、') +
      (t.match(/\/ (\d+ KB)（/) ? `（预算 ${t.match(/\/ (\d+ KB)（/)[1]}）` : '')
  else if (f.startsWith('g09')) note = t.match(/✓ built in [^\n]*/)?.[0] ?? ''
  else if (f.startsWith('g10')) {
    const bits = []
    const open = t.match(/阶段 \d+ 还有 (\d+) 条待确认/)
    const delegated = t.match(/有 (\d+) 条代为决定、待设计负责人追认/)
    if (/阶段 \d+ 没有待确认项。/.test(t)) bits.push('没有待确认项')
    if (open) bits.push(`${open[1]} 条待确认`)
    if (delegated) bits.push(`${delegated[1]} 条代为决定待追认`)
    const drift = [...t.matchAll(/待确认项 (\S+) 的内容已经漂移（当前摘要 ([0-9a-f]+) ≠ 最新构建的摘要 ([0-9a-f]+)）/g)]
    for (const m of drift) bits.push(`**漂移** ${m[1]}（${m[2]} ≠ ${m[3]}）`)
    if (/尚未写入阶段/.test(t)) bits.push('**尚未写入阶段的固定待确认项**')
    note = bits.join('；')
  } else if (f.startsWith('g11-')) note = t.match(/总体覆盖率 [^\n]*/)?.[0]?.trim() ?? ''
  else if (f.startsWith('g01b') || f.startsWith('g11b')) note = [...t.matchAll(/^(只有时间戳变化|时间戳以外还有变化|不在允许范围内的变化|不是普通修改)[^\n]*/gm)].map((m) => m[0]).join('；')
  else if (f.startsWith('g12-')) note = t.includes('# git status --short 输出为空') ? 'git status --short 为空' : '**不为空**（见日志）'
  else if (f.startsWith('g12b')) note = t.includes('# 没有失败截图') ? '没有失败截图' : '**有失败截图**（见日志）'
  out.push(`| ${f} | ${exitOf(t)} | ${note.replaceAll('|', '\\|')} |`)
}

const testLog = logs.find((f) => f.startsWith('g03'))
if (testLog) {
  const t = read(testLog)
  const rows = new Map()
  for (const line of t.split('\n')) {
    const m = line.match(/^(\S+) test:\s+(Test Files|Tests)\s+(.*)$/)
    if (!m) continue
    const [, pkg, kind, rest] = m
    const num = (re) => Number(rest.match(re)?.[1] ?? 0)
    const row = rows.get(pkg) ?? {}
    row[kind] = { total: num(/\((\d+)\)\s*$/), failed: num(/(\d+) failed/), passed: num(/(\d+) passed/), skipped: num(/(\d+) skipped/) }
    rows.set(pkg, row)
  }
  out.push('', `各包测试数（${testLog}，\`pnpm -r --no-bail run test\`）：`, '')
  out.push('| 包 | 测试文件（通过 / 失败 / 合计） | 用例（通过 / 失败 / 跳过 / 合计） |', '|---|---|---|')
  const sum = { f: [0, 0, 0], t: [0, 0, 0, 0] }
  for (const [pkg, r] of rows) {
    const f = r['Test Files'] ?? { total: 0, failed: 0, passed: 0 }
    const c = r.Tests ?? { total: 0, failed: 0, passed: 0, skipped: 0 }
    sum.f = [sum.f[0] + f.passed, sum.f[1] + f.failed, sum.f[2] + f.total]
    sum.t = [sum.t[0] + c.passed, sum.t[1] + c.failed, sum.t[2] + c.skipped, sum.t[3] + c.total]
    out.push(`| ${pkg} | ${f.passed} / ${f.failed} / ${f.total} | ${c.passed} / ${c.failed} / ${c.skipped} / ${c.total} |`)
  }
  out.push(`| **合计（${rows.size} 个包）** | **${sum.f.join(' / ')}** | **${sum.t.join(' / ')}** |`)
}
console.log(out.join('\n'))
