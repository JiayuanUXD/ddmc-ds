import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { run } from '../src/cli.js'
import { loadDecisions } from '../src/pending.js'

// final-fix E4：同 packages/page/test/content.test.ts 顶部注释的 D7 做法——每个 mkdtempSync 都要有
// 配对的清理，否则每次跑测试都会在系统临时目录下留一个不会自己消失的目录。
const createdRoots: string[] = []
function mkTmp(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  createdRoots.push(dir)
  return dir
}
afterEach(() => {
  // resolve 顺序测试会把 pending 文件 chmod 成只读（0o444）：rmSync 删除的是目录里的文件，
  // 删除文件本身需要的是父目录的写权限，不是文件自己的权限，force: true 之外不需要额外先恢复权限。
  for (const dir of createdRoots.splice(0)) rmSync(dir, { recursive: true, force: true })
})

function capture() {
  const logs: string[] = []
  return { logs, out: { log: (s: string) => logs.push(s), error: (s: string) => logs.push(`错误：${s}`) } }
}

describe('governance 命令行', () => {
  it('seed → check 不通过 → resolve 全部 → check 通过', () => {
    const root = mkTmp('gov-cli-')
    const { logs, out } = capture()
    const today = () => '2026-09-25'
    expect(run(['seed'], root, out, today)).toBe(0)
    expect(run(['check'], root, out, today)).toBe(1)
    expect(logs.join('\n')).toContain('rules.snap')
    expect(run(['resolve', 'rules.*', '--status', 'accepted'], root, out, today)).toBe(0)
    expect(run(['resolve', 'conventions.naming', '--status', 'modified', '--note', '色阶改为 1–10'], root, out, today)).toBe(0)
    expect(run(['check'], root, out, today)).toBe(0)
    expect(loadDecisions(root, 0).decisions.map((d) => [d.id, d.status, d.decidedAt])).toEqual([
      ['rules.lintExemptions', 'accepted', '2026-09-25'],
      ['rules.snap', 'accepted', '2026-09-25'],
      ['conventions.naming', 'modified', '2026-09-25'],
    ])
  })

  it('驳回不写说明、缺少 --status、未知命令时以非零状态退出；无参数时打印用法', () => {
    const root = mkTmp('gov-cli-')
    const { out } = capture()
    run(['seed'], root, out)
    expect(run(['resolve', 'rules.snap', '--status', 'rejected'], root, out)).toBe(1)
    expect(run(['resolve', 'rules.snap'], root, out)).toBe(1)
    expect(run(['oops'], root, out)).toBe(1)
    expect(run([], root, out)).toBe(0)
  })

  it('resolve 先写决策记录、后写待确认：待确认写入失败也不影响决策已经落盘', () => {
    const root = mkTmp('gov-cli-order-')
    const { out } = capture()
    const today = () => '2026-09-25'
    run(['seed'], root, out, today)

    // 把待确认文件设为只读：还能正常读出已有内容，但写入时会失败（EACCES），
    // 藉此验证决策记录是在待确认写入之前落盘的——不然待确认写入失败会让决策也没保存
    const pendingFile = join(root, 'governance', 'pending', 'phase-0.json')
    chmodSync(pendingFile, 0o444)

    const code = run(['resolve', 'rules.snap', '--status', 'accepted'], root, out, today)
    expect(code).toBe(1)
    expect(loadDecisions(root, 0).decisions.map((d) => d.id)).toEqual(['rules.snap'])
  })

  it('check：阶段固定待确认项还没写入（既不在待确认也不在决策里）时报中文错误', () => {
    const root = mkTmp('gov-cli-noseed-')
    const { logs, out } = capture()
    expect(run(['check'], root, out)).toBe(1)
    expect(logs.some((l) => l.includes('尚未写入阶段 0 的固定待确认项'))).toBe(true)
    expect(logs.some((l) => l.includes('pnpm governance seed --phase 0'))).toBe(true)
  })

  // 阶段 2 任务 8：主会话依据授权代为决定阶段 0/阶段 2 的部分待确认项时，决策记录要能标注
  // 「主会话（代为决定）」，与设计负责人本人做的决定区分开——之前 resolve 命令没有 --by 选项。
  it('resolve --by 把决定记录标注为指定的 decidedBy；不传 --by 时不带该字段', () => {
    const root = mkTmp('gov-cli-by-')
    const { out } = capture()
    const today = () => '2026-09-26'
    run(['seed'], root, out, today)
    expect(
      run(['resolve', 'rules.snap', '--status', 'accepted', '--by', '主会话（代为决定）', '--note', '依据代理普查'], root, out, today),
    ).toBe(0)
    expect(run(['resolve', 'conventions.naming', '--status', 'accepted'], root, out, today)).toBe(0)
    const decisions = loadDecisions(root, 0).decisions
    expect(decisions.find((d) => d.id === 'rules.snap')?.decidedBy).toBe('主会话（代为决定）')
    expect(decisions.find((d) => d.id === 'conventions.naming')?.decidedBy).toBeUndefined()
  })

  it('resolve --by 传入不合法的值时以非零状态退出并报中文错误', () => {
    const root = mkTmp('gov-cli-by-bad-')
    const { logs, out } = capture()
    run(['seed'], root, out)
    expect(run(['resolve', 'rules.snap', '--status', 'accepted', '--by', '别的什么人'], root, out)).toBe(1)
    expect(logs.some((l) => l.startsWith('错误：'))).toBe(true)
  })

  // final-fix-C（I6）：resolve 代为决定的项——即使已经被移出 pending，也能通过 CLI 追认/推翻。
  it('resolve 能追认一条已经不在待确认列表里、但最新决定是代为决定的项', () => {
    const root = mkTmp('gov-cli-delegated-')
    const { out } = capture()
    const today = () => '2026-09-26'
    run(['seed'], root, out, today)
    expect(run(['resolve', 'rules.snap', '--status', 'accepted', '--by', '主会话（代为决定）'], root, out, today)).toBe(0)
    // 此时 rules.snap 已经不在 pending 里；用 resolve 追认
    expect(run(['resolve', 'rules.snap', '--status', 'accepted'], root, out, today)).toBe(0)
    const decisions = loadDecisions(root, 0).decisions.filter((d) => d.id === 'rules.snap')
    expect(decisions).toHaveLength(2)
    expect(decisions[1]?.decidedBy).toBe('设计负责人')
  })

  // final-fix-C（I6）：check 除了「还有待确认项」，也要能看出「有代为决定、设计负责人还没追认」，
  // 两者都意味着设计负责人还有事要做，check 都要以非零状态退出，且分开打印。
  it('check：代为决定但设计负责人尚未追认时也不通过，且与真正待确认的项分开列出', () => {
    const root = mkTmp('gov-cli-delegated-check-')
    const { logs, out } = capture()
    const today = () => '2026-09-26'
    run(['seed'], root, out, today)
    run(['resolve', 'rules.*', 'conventions.naming', '--status', 'accepted', '--by', '主会话（代为决定）'], root, out, today)
    logs.length = 0
    expect(run(['check'], root, out, today)).toBe(1)
    expect(logs.some((l) => l.includes('代为决定') && l.includes('追认'))).toBe(true)
    expect(logs.some((l) => l.includes('rules.snap'))).toBe(true)
  })

  it('check：既没有待确认项也没有代为决定待追认时通过', () => {
    const root = mkTmp('gov-cli-delegated-ok-')
    const { out } = capture()
    const today = () => '2026-09-26'
    run(['seed'], root, out, today)
    run(['resolve', 'rules.*', 'conventions.naming', '--status', 'accepted', '--by', '设计负责人'], root, out, today)
    expect(run(['check'], root, out, today)).toBe(0)
  })
})

// final-fix-C（I7）：check 重建动态 seed，摘要漂移时给出中文提示并让 check 不通过。
// 阶段 1 的 SEEDS[1]（tokens.provisional）固定读真实仓库的 packages/tokens/dist/tokens.json
// （buildTokensProvisionalItem 不接受 root 参数，见 seeds-phase1.ts），不会跟着 run() 的临时
// root 走；这里只需要验证「存的摘要与新鲜构建的摘要不一致就报漂移」这个机制本身，用真实
// tokens.json 跑一次 seed 后，直接把存下来的摘要改成假的（模拟"tokens.json 已变但没重新 seed"），
// 不依赖临时 tokens.json。
describe('governance check：动态 seed 摘要漂移', () => {
  it('阶段 1 的 tokens.provisional 摘要漂移时报中文提示，check 不通过', () => {
    const root = mkTmp('gov-cli-drift-')
    const { logs, out } = capture()
    const today = () => '2026-09-26'
    run(['seed', '--phase', '1'], root, out, today)

    const pendingFile = join(root, 'governance', 'pending', 'phase-1.json')
    const pending = JSON.parse(readFileSync(pendingFile, 'utf8')) as { items: { id: string; digest?: string }[] }
    const provisional = pending.items.find((i) => i.id === 'tokens.provisional')!
    provisional.digest = '000000000000'
    writeFileSync(pendingFile, JSON.stringify(pending))

    logs.length = 0
    expect(run(['check', '--phase', '1'], root, out, today)).toBe(1)
    expect(logs.some((l) => l.includes('tokens.provisional') && l.includes('漂移'))).toBe(true)
    expect(logs.some((l) => l.includes('pnpm governance seed --phase 1'))).toBe(true)
  })
})

// final-fix-C（I6）：prune 命令——清理内容与最新决定完全一致、但仍滞留在待确认列表里的重复项。
describe('governance prune', () => {
  it('清理摘要与最新决定一致的重复待确认项，打印清理了哪些 id', () => {
    const root = mkTmp('gov-cli-prune-')
    const { logs, out } = capture()
    // 模拟阶段 2 那 7 条例外的遗留状态：决定已经写进 decisions，同一条内容原样留在 pending 里
    // （当时绕开了 resolveItems，没有走「决定后从 pending 移除」这一步）
    const dupItem = {
      id: 'exception.dup', phase: 2, kind: 'exception', title: '重复例外', summary: '摘要', ref: 'r', digest: 'aaaaaaaaaaaa',
    }
    mkdirSync(join(root, 'governance', 'pending'), { recursive: true })
    mkdirSync(join(root, 'governance', 'decisions'), { recursive: true })
    writeFileSync(join(root, 'governance', 'pending', 'phase-2.json'), JSON.stringify({ version: 1, items: [dupItem] }))
    writeFileSync(
      join(root, 'governance', 'decisions', 'phase-2.json'),
      JSON.stringify({ version: 1, decisions: [{ ...dupItem, status: 'accepted', note: '', decidedAt: '2026-09-26' }] }),
    )

    expect(run(['prune', '--phase', '2'], root, out)).toBe(0)
    expect(logs.some((l) => l.includes('exception.dup'))).toBe(true)
    const pendingFile = join(root, 'governance', 'pending', 'phase-2.json')
    const after = JSON.parse(readFileSync(pendingFile, 'utf8')) as { items: { id: string }[] }
    expect(after.items.some((i) => i.id === 'exception.dup')).toBe(false)
  })

  it('没有重复项时打印提示，仍以状态 0 退出', () => {
    const root = mkTmp('gov-cli-prune-none-')
    const { logs, out } = capture()
    run(['seed'], root, out)
    logs.length = 0
    expect(run(['prune'], root, out)).toBe(0)
    expect(logs.some((l) => l.includes('没有'))).toBe(true)
  })
})
