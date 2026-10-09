// 对每条候选在已跟踪文件里搜引用；按区域分组：代码(src)、测试、设计变量源、普查/治理数据、文档
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
const list = readFileSync(process.argv[2], 'utf8').trim().split('\n').map((l) => l.split('|'))
const camel = (s) => s.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase())
const EXCLUDE = [':!packages/tokens/dist', ':!dist-manifest', ':!**/node_modules/**', ':!.superpowers']
function grep(pattern, extra = []) {
  try {
    return execFileSync('git', ['grep', '-n', ...extra, '-e', pattern, '--', '.', ...EXCLUDE], { encoding: 'utf8', maxBuffer: 1 << 26 }).trim().split('\n').filter(Boolean)
  } catch { return [] }
}
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
function area(file) {
  if (/^packages\/tokens\/src\//.test(file)) return 'token-src'
  if (/^(packages|apps|tools)\/[^/]+\/(test|tests)\//.test(file) || /\.test\.tsx?$/.test(file) || /__screenshots__/.test(file)) return 'test'
  if (/^(packages|apps)\/[^/]+\/src\//.test(file)) return 'src'
  if (/^(census|governance)\//.test(file)) return 'census/governance'
  if (/^docs\//.test(file) || /README\.md$/.test(file) || /rules\.md$/.test(file)) return 'docs'
  return 'other'
}
const summary = []
for (const [path, cssVar] of list) {
  const segs = path.split('.')
  const top = camel(segs[0])
  const leaf = camel(segs.at(-1))
  const patterns = [
    ['css', esc(cssVar) + '(?![a-z0-9-])', ['-P']],
    ['chain', `${esc(top)}(\\.|\\[['"])${esc(leaf)}\\b`, ['-P']],
    ['path', esc(path) + '(?![a-z0-9-])', ['-P']],
  ]
  if (segs.at(-1).includes('-')) patterns.push(['leaf', `\\b${esc(leaf)}\\b`, ['-P']])
  const hits = new Map()
  for (const [kind, p, extra] of patterns) for (const h of grep(p, extra)) { const prev = hits.get(h); hits.set(h, prev ? prev + ',' + kind : kind) }
  const byArea = {}
  for (const [h, kind] of hits) { const file = h.split(':')[0]; (byArea[area(file)] ??= []).push(`[${kind}] ${h.slice(0, 240)}`) }
  console.log(`== ${path}`)
  for (const [a, ls] of Object.entries(byArea)) { console.log(`  -- ${a} (${ls.length})`); for (const l of ls) console.log('     ' + l) }
  summary.push(`${path}\t` + ['src', 'test', 'token-src', 'census/governance', 'docs', 'other'].map((a) => `${a}=${byArea[a]?.length ?? 0}`).join(' '))
}
console.log('\n#### SUMMARY'); for (const s of summary) console.log(s)
