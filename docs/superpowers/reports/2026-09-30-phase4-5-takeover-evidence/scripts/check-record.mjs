#!/usr/bin/env node
// 接手 T16 Step 6：最终验收记录的门禁表与 t16-final/gates/*.log 逐项比对（Review Focus 第 1 条：记录里的数字必须与当次命令输出一致）。
//
// 用法（在工作树根运行）：node docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/scripts/check-record.mjs [记录路径] [日志目录]
//   记录路径默认是 docs/superpowers/reports/ 下唯一一份 *-phase4-5-takeover-acceptance.md；日志目录默认 …/t16-final/gates。
// 比对范围（只读记录「## 2」一节里的表格行，其它章节不查）：
//   ① 每个日志一行退出码：表格第一格是 `gNN-…`（日志文件名去掉 .log），第二格是 exit；日志里没有行、行里没有日志都算不一致；
//   ② g3 各包：第一格是包路径（如 packages/ui），后五格依次是 测试文件通过、测试文件失败、用例通过、用例失败、用例跳过；另有「合计」行；
//   ③ g8 七页体积：第一格是 <页>.html，第二格是「N KB」；
//   ④ g10 各阶段：第一格是「阶段 N」，后四格依次是 exit、待确认条数、代为决定待追认条数、漂移或尚未写入的提示条数；
//   ⑤ g11：「## 2」里每一处「总体覆盖率 …次）」都与日志同一行原文相同（至少出现一次）；
//   ⑥ 被验证的提交：日志头里的提交号（与 commit.txt 相同）出现在记录里。
// 有任何不一致：逐条打印「记录 vs 日志」并以 1 退出；全部一致以 0 退出。
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const EVI = resolve(HERE, '..')
const WT = resolve(EVI, '../../../..')
const REPORTS = join(WT, 'docs/superpowers/reports')

let recordPath = process.argv[2]
if (!recordPath) {
  const found = readdirSync(REPORTS).filter((f) => /-phase4-5-takeover-acceptance\.md$/.test(f))
  if (found.length !== 1) {
    console.error(`找到 ${found.length} 份 *-phase4-5-takeover-acceptance.md，请用参数指定记录路径`)
    process.exit(2)
  }
  recordPath = join(REPORTS, found[0])
}
const LOG = resolve(process.argv[3] ?? join(EVI, 't16-final/gates'))
if (!existsSync(recordPath) || !existsSync(LOG)) {
  console.error(`缺少记录或日志目录：${recordPath}、${LOG}`)
  process.exit(2)
}

const strip = (s) => s.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '')
const readLog = (name) => strip(readFileSync(join(LOG, name), 'utf8'))
const logs = readdirSync(LOG).filter((f) => f.endsWith('.log')).sort()
const exitOf = (text) => [...text.matchAll(/^exit=(\d+)$/gm)].at(-1)?.[1]
const problems = []
const diff = (what, record, log) => {
  if (String(record) !== String(log)) problems.push(`${what}：记录「${record}」 vs 日志「${log}」`)
}

// ---------- 记录：只取「## 2」一节的表格行 ----------
const record = readFileSync(recordPath, 'utf8')
const sec = record.match(/^## 2[.．、\s][^\n]*\n([\s\S]*?)(?=^## \d)/m)
if (!sec) {
  console.error('记录里找不到「## 2」一节')
  process.exit(2)
}
const rows = sec[1]
  .split('\n')
  .filter((l) => /^\|.*\|\s*$/.test(l) && !/^\|\s*-/.test(l))
  .map((l) =>
    l
      .replace(/^\|/, '')
      .replace(/\|\s*$/, '')
      .split('|')
      .map((c) => c.trim().replace(/^`|`$/g, '').replace(/\*\*/g, '')),
  )
const rowFor = (pred) => rows.filter(pred)

// ① 退出码
for (const f of logs) {
  const name = f.replace(/\.log$/, '')
  const r = rowFor((c) => c[0] === name)
  if (r.length !== 1) {
    problems.push(`退出码表里 ${name} 有 ${r.length} 行（应为 1 行）`)
    continue
  }
  diff(`${name} 的 exit`, r[0][1], exitOf(readLog(f)) ?? '（日志缺 exit 行）')
}
for (const r of rowFor((c) => /^g\d\d[a-z]?-/.test(c[0]))) {
  if (!logs.includes(`${r[0]}.log`)) problems.push(`记录里有 ${r[0]}，日志目录里没有这个日志`)
}

// ② g3 各包
const g3 = logs.find((f) => f.startsWith('g03'))
if (g3) {
  const counts = new Map()
  for (const line of readLog(g3).split('\n')) {
    const m = line.match(/^(\S+) test:\s+(Test Files|Tests)\s+(.*)$/)
    if (!m) continue
    const num = (re) => Number(m[3].match(re)?.[1] ?? 0)
    const c = counts.get(m[1]) ?? {}
    c[m[2]] = { passed: num(/(\d+) passed/), failed: num(/(\d+) failed/), skipped: num(/(\d+) skipped/) }
    counts.set(m[1], c)
  }
  const sum = [0, 0, 0, 0, 0]
  for (const [pkg, c] of counts) {
    const want = [c['Test Files']?.passed ?? 0, c['Test Files']?.failed ?? 0, c.Tests?.passed ?? 0, c.Tests?.failed ?? 0, c.Tests?.skipped ?? 0]
    want.forEach((v, i) => (sum[i] += v))
    const r = rowFor((x) => x[0] === pkg)
    if (r.length !== 1) {
      problems.push(`g3 表里 ${pkg} 有 ${r.length} 行（应为 1 行）`)
      continue
    }
    const got = r[0].slice(1, 6).map((x) => x.replace(/,/g, ''))
    diff(`g3 ${pkg}（文件通过/文件失败/用例通过/用例失败/跳过）`, got.join('/'), want.join('/'))
  }
  for (const r of rowFor((x) => /^(packages|tools|apps)\/[\w-]+$/.test(x[0]))) {
    if (!counts.has(r[0])) problems.push(`g3 表里有 ${r[0]}，日志里没有这个包`)
  }
  const total = rowFor((x) => /^合计/.test(x[0]))
  if (total.length !== 1) problems.push(`g3 合计行有 ${total.length} 行（应为 1 行）`)
  else diff('g3 合计（文件通过/文件失败/用例通过/用例失败/跳过）', total[0].slice(1, 6).map((x) => x.replace(/,/g, '')).join('/'), sum.join('/'))
}

// ③ g8 七页体积
const g8 = logs.find((f) => f.startsWith('g08'))
if (g8) {
  const sizes = [...readLog(g8).matchAll(/^\s*(?:✅|❌) (\S+\.html)\s+(\d+ KB) \//gm)]
  if (sizes.length !== 7) problems.push(`g8 日志里有 ${sizes.length} 页（应为 7 页）`)
  for (const [, page, size] of sizes) {
    const r = rowFor((x) => x[0] === page)
    if (r.length !== 1) problems.push(`g8 表里 ${page} 有 ${r.length} 行（应为 1 行）`)
    else diff(`g8 ${page} 体积`, r[0][1], size)
  }
}

// ④ g10 各阶段
for (const f of logs.filter((x) => x.startsWith('g10'))) {
  const t = readLog(f)
  const phase = f.match(/p(\d)\.log$/)?.[1]
  const open = Number(t.match(/阶段 \d+ 还有 (\d+) 条待确认/)?.[1] ?? 0)
  const delegated = Number(t.match(/有 (\d+) 条代为决定、待设计负责人追认/)?.[1] ?? 0)
  const drift = [...t.matchAll(/内容已经漂移|尚未写入阶段/g)].length
  const r = rowFor((x) => x[0] === `阶段 ${phase}`)
  if (r.length !== 1) {
    problems.push(`g10 表里「阶段 ${phase}」有 ${r.length} 行（应为 1 行）`)
    continue
  }
  diff(`g10 阶段 ${phase}（exit/待确认/代为决定待追认/漂移或尚未写入）`, r[0].slice(1, 5).join('/'), [exitOf(t), open, delegated, drift].join('/'))
}

// ⑤ g11
const g11 = logs.find((f) => f.startsWith('g11-'))
if (g11) {
  const line = readLog(g11).match(/总体覆盖率 [^\n]*/)?.[0]?.trim()
  if (!line) problems.push('g11 日志里没有「总体覆盖率」一行')
  else {
    // 「## 2」里出现的每一处「总体覆盖率 …次）」都必须与日志原文相同（反证时发现：只查「出现过」会放过另一处写错的数字）
    const mentions = [...sec[1].matchAll(/总体覆盖率 [^\n|]*?次）/g)].map((m) => m[0])
    if (mentions.length === 0) problems.push(`g11：记录「## 2」里没有日志原文「${line}」`)
    for (const m of mentions) diff('g11 覆盖率', m, line)
  }
}

// ⑥ 提交号
const commit = readLog(logs[0]).match(/^# 检出：.*（提交 ([0-9a-f]+)）$/m)?.[1]
const commitTxt = existsSync(join(LOG, '..', 'commit.txt')) ? readFileSync(join(LOG, '..', 'commit.txt'), 'utf8').trim() : undefined
if (!commit) problems.push('日志头里读不出提交号')
else {
  if (commitTxt !== undefined) diff('commit.txt 与日志头的提交号', commitTxt, commit)
  if (!sec[1].includes(commit)) problems.push(`记录「## 2」里没有被验证的提交号 ${commit}`)
}

console.log(`记录：${recordPath.replace(WT + '/', '')}`)
console.log(`日志：${LOG.replace(WT + '/', '')}（${logs.length} 个，提交 ${commit ?? '?'}）`)
console.log(`比对的表格行：${rows.length}`)
if (problems.length) {
  console.log(`不一致 ${problems.length} 处：`)
  for (const p of problems) console.log(`  - ${p}`)
  process.exit(1)
}
console.log('全部一致')
