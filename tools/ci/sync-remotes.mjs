#!/usr/bin/env node
// 把当前分支同步到两个远程（GitHub 家里的电脑、内部 GitLab 公司的电脑）。
//
// 为什么是半自动：两边都会改，但同一时间只在一台机器上改 main，所以不挂 CI 自动推，
// 由人在收工前手动跑一次。脚本只推不拉，落后或分叉时只提示、不替人合并，避免悄悄覆盖别人的改动。
//
// 用法：
//   pnpm sync                 同步当前分支到 github 与 origin
//   pnpm sync --dry-run       只看会做什么，不实际推送
//   pnpm sync --remote github 只同步一个远程
//
// 判定规则（对每个远程独立判断）：
//   目标已包含本地 HEAD       → 已是最新，跳过
//   本地落后或与目标分叉      → 不推，提示先 pull（脚本不替人合并）
//   本地领先                   → 推送
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)))
const argv = process.argv.slice(2)
const dryRun = argv.includes('--dry-run')
const onlyRemote = (() => {
  const i = argv.indexOf('--remote')
  return i >= 0 ? argv[i + 1] : null
})()

/** 默认同步的两个远程；用 --remote 可只跑一个 */
const DEFAULT_REMOTES = ['github', 'origin']

function run(cmd, args, { cwd = ROOT } = {}) {
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', maxBuffer: 1 << 30 })
  return { ok: r.status === 0, status: r.status, stdout: (r.stdout ?? '').trim(), stderr: (r.stderr ?? '').trim() }
}

function git(args) {
  return run('git', args)
}

function fail(msg) {
  console.error(`\n✗ ${msg}`)
  process.exit(1)
}

function main() {
  const branch = git(['branch', '--show-current']).stdout
  if (!branch) fail('当前不在任何分支上（游离 HEAD），请先切到分支再同步')

  const remotes = onlyRemote ? [onlyRemote] : DEFAULT_REMOTES
  const existing = git(['remote']).stdout.split('\n').filter(Boolean)
  const missing = remotes.filter((r) => !existing.includes(r))
  if (missing.length) fail(`仓库里没有这些远程：${missing.join('、')}`)

  // 未提交的改动不影响推送，但要提醒——推上去的只是已提交的内容
  const dirty = git(['status', '--porcelain']).stdout
  if (dirty) {
    console.log('提醒：工作区有未提交的改动，这次只同步已经提交的内容。\n')
  }

  console.log(`同步分支 ${branch} 到 ${remotes.length} 个远程${dryRun ? '（演练模式，不会真的推送）' : ''}\n`)

  const results = []
  for (const [i, remote] of remotes.entries()) {
    const url = git(['remote', 'get-url', remote]).stdout
    console.log(`[${i + 1}/${remotes.length}] ${remote}  ${url}`)

    const fetched = git(['fetch', remote, '--prune'])
    if (!fetched.ok) {
      console.log(`  ✗ 拉取失败（多半是网络问题）：${fetched.stderr.split('\n')[0]}`)
      results.push({ remote, state: 'fetch-failed' })
      console.log('')
      continue
    }
    console.log('  拉取完成')

    const targetRef = `${remote}/${branch}`
    const hasTarget = git(['rev-parse', '--verify', '--quiet', targetRef]).ok
    if (!hasTarget) {
      // 远程还没有这个分支：直接创建
      const pushed = dryRun ? { ok: true, stderr: '' } : git(['push', remote, `HEAD:refs/heads/${branch}`])
      if (!pushed.ok) {
        console.log(`  ✗ 推送失败：${pushed.stderr.split('\n').slice(-1)[0]}`)
        results.push({ remote, state: 'push-failed' })
      } else {
        console.log(`  ✓ 远程没有这个分支，已新建`)
        results.push({ remote, state: 'pushed' })
      }
      console.log('')
      continue
    }

    const ahead = Number(git(['rev-list', '--count', `${targetRef}..HEAD`]).stdout || 0)
    const behind = Number(git(['rev-list', '--count', `HEAD..${targetRef}`]).stdout || 0)

    if (ahead === 0 && behind === 0) {
      console.log('  已是最新，跳过')
      results.push({ remote, state: 'up-to-date' })
    } else if (behind > 0) {
      // 落后或分叉：脚本不替人合并
      const kind = ahead > 0 ? '与远程分叉' : '落后远程'
      console.log(`  ! ${kind}（本地领先 ${ahead}、落后 ${behind}）`)
      console.log('    先 pull 或合并，再跑一次；这次没有推送')
      results.push({ remote, state: 'behind' })
    } else {
      const pushed = dryRun ? { ok: true, stderr: '' } : git(['push', remote, `HEAD:refs/heads/${branch}`])
      if (!pushed.ok) {
        console.log(`  ✗ 推送失败：${pushed.stderr.split('\n').slice(-1)[0]}`)
        results.push({ remote, state: 'push-failed' })
      } else {
        console.log(`  ✓ 已推送（${ahead} 个提交）`)
        results.push({ remote, state: 'pushed' })
      }
    }
    console.log('')
  }

  // 汇总
  const label = {
    pushed: '已推送',
    'up-to-date': '本来最新',
    behind: '需要先 pull',
    'fetch-failed': '拉取失败',
    'push-failed': '推送失败',
  }
  console.log('汇总：')
  for (const r of results) console.log(`  ${r.remote.padEnd(8)} ${label[r.state]}`)

  const bad = results.filter((r) => ['fetch-failed', 'push-failed', 'behind'].includes(r.state))
  if (bad.length) {
    console.log(`\n有 ${bad.length} 个远程没同步成功，见上面的说明。`)
    process.exit(1)
  }
  console.log('\n✓ 全部同步完成')
}

main()
