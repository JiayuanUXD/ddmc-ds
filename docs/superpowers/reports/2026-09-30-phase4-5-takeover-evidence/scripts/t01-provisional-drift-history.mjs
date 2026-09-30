// 接手 T1 修复轮 1（评审 M-3）：逐个提交核对阶段 1 `tokens.provisional` 有没有摘要漂移。
// 只读 git 对象：对每个改过 packages/tokens/dist/tokens.json 或 governance/pending/phase-1.json 的提交，
// 按 tools/governance/src/seeds-phase1.ts 的算法（provisional、非 app 级、未弃用的路径排序后按行拼接，
// sha1 取前 12 位，见 digest.ts）从该提交的 dist/tokens.json 重算摘要，与同一提交里 pending/phase-1.json
// 记录的 tokens.provisional 摘要比较。
//
// 用法：node t01-provisional-drift-history.mjs <起点提交> <终点提交>（在仓库根目录运行）
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'

const [from, to] = process.argv.slice(2)
if (!from || !to) {
  console.error('用法：node t01-provisional-drift-history.mjs <起点提交> <终点提交>')
  process.exit(2)
}
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })
const show = (commit, path) => {
  try {
    return git('show', `${commit}:${path}`)
  } catch {
    return undefined
  }
}

const commits = git('rev-list', '--reverse', '--ancestry-path', `${from}^..${to}`, '--', 'packages/tokens/dist/tokens.json', 'governance/pending/phase-1.json')
  .split('\n')
  .filter(Boolean)

console.log('提交       时间         暂定变量  最新构建摘要  记录在案摘要  漂移  提交说明')
for (const c of commits) {
  const manifest = JSON.parse(show(c, 'packages/tokens/dist/tokens.json'))
  const paths = manifest.tokens.filter((t) => t.provisional && t.tier !== 'app' && !t.deprecated).map((t) => t.path).sort()
  const fresh = createHash('sha1').update(paths.join('\n')).digest('hex').slice(0, 12)
  const pending = JSON.parse(show(c, 'governance/pending/phase-1.json') ?? '{"items":[]}')
  const stored = pending.items.find((i) => i.id === 'tokens.provisional')?.digest ?? '（无）'
  const [short, date, subject] = git('show', '-s', '--format=%h%x09%ad%x09%s', '--date=format:%m-%d %H:%M', c).trim().split('\t')
  console.log(`${short}  ${date}  ${String(paths.length).padStart(8)}  ${fresh}  ${stored.padEnd(12)}  ${fresh === stored ? '否' : '是'}    ${subject.slice(0, 60)}`)
}
