#!/usr/bin/env node
// 装好共享 Git 钩子：把 core.hooksPath 指向仓库里的 .githooks/。
//
// 由 pnpm install 的 prepare 生命周期调用，每个人第一次装依赖就自动生效，不用手敲命令。
// 换机器、重装依赖都会重新跑一次；已经装好时是空操作。
//
// 顺带设置几项仓库级 git 配置，都是「让代码保持最新」用得上的：
//   rerere.enabled        同一个冲突只解一次，Git 记住解法并复用
//   fetch.prune           fetch 时清掉远端已删除的分支引用
//   merge.conflictstyle   zdiff3：冲突时能同时看到共同祖先和双方改动
//   push.autoSetupRemote  第一次推送新分支自动设好上游
//   rebase.autoStash      临时改动先 stash，不会丢
//
// 这些设置写在 .git/config 里（每人一份，不进版本库），不影响别人的仓库。
// 放在这里而不是让人手动敲，是为了「新人第一次装依赖就已经是对的」。
//
// 不是 git 仓库时（比如把仓库当依赖装）直接跳过，不该让安装失败。

import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../../', import.meta.url))
const HOOKS_DIR = join(ROOT, '.githooks')

function git(args, { allowFail = false } = {}) {
  const r = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8' })
  if (r.status !== 0 && !allowFail) {
    throw new Error(`git ${args.join(' ')} 失败：${(r.stderr || '').trim()}`)
  }
  return { status: r.status, stdout: (r.stdout || '').trim(), stderr: (r.stderr || '').trim() }
}

// 不是 git 仓库（或在 CI 的浅克隆里）就什么都不做
if (git(['rev-parse', '--git-dir'], { allowFail: true }).status !== 0) {
  process.exit(0)
}

if (!existsSync(HOOKS_DIR)) {
  console.log('  没有 .githooks/，跳过钩子安装')
  process.exit(0)
}

// core.hooksPath 用相对路径，跟着仓库走，换机器不用重新配
git(['config', 'core.hooksPath', '.githooks'])

for (const [key, value] of [
  ['rerere.enabled', 'true'],
  ['fetch.prune', 'true'],
  ['merge.conflictstyle', 'zdiff3'],
  ['push.autoSetupRemote', 'true'],
  ['rebase.autoStash', 'true'],
]) {
  git(['config', key, value])
}

console.log('  已启用共享 Git 钩子（.githooks/）与仓库级协作配置')
