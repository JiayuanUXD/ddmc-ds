import { chmodSync, mkdtempSync, rmSync } from 'node:fs'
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
})
