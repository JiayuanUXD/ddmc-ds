#!/usr/bin/env node
// 门禁全套：本地 `pnpm gates` 与 CI（.gitlab-ci.yml）跑的是同一份，提合并请求前先在本地跑通。
//
// 依次运行，任何一步失败就停下（测试那一步自己带 --no-bail，会把全部包跑完再报失败）。
// 两类生成文件——设计变量产物（packages/tokens/dist/）与覆盖率报告（governance/census/<最新>/coverage.*）——
// 重新生成后只允许时间戳变化：只变了时间戳就还原成运行前的样子；变了别的，说明提交的产物与源文件不一致，
// 这一步算失败，重新生成的文件留在工作区里，检查后一起提交即可。
// 最后核对工作区：门禁本身不应改出任何东西（运行前已有的未提交改动不算）。
//
// 必须在 Apple 芯片 Mac 的原生 arm64 终端里跑：截图基准是 macOS 上的 Chromium 截出来的（*-chromium-darwin.png）。
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../../', import.meta.url))
const TOKENS_DIST = 'packages/tokens/dist'
const CENSUS_DIR = 'governance/census'
const PENDING_DIR = 'governance/pending'

function git(args) {
  const r = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 30 })
  if (r.status !== 0) throw new Error(`git ${args.join(' ')} 失败：${r.stderr}`)
  return r.stdout
}

/** 运行命令，输出原样打到终端；capture 为 true 时同时返回输出文字 */
function run(cmd, args, { capture = false } = {}) {
  console.log(`\n$ ${cmd} ${args.join(' ')}`)
  const r = spawnSync(cmd, args, {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: capture ? ['inherit', 'pipe', 'pipe'] : 'inherit',
    maxBuffer: 1 << 30,
  })
  if (capture) {
    process.stdout.write(r.stdout ?? '')
    process.stderr.write(r.stderr ?? '')
  }
  return { status: r.status ?? 1, output: `${r.stdout ?? ''}${r.stderr ?? ''}` }
}

/** 最新一份普查目录（按目录名排序取最后一个，与 pnpm tokens:coverage 的默认取法一致） */
function latestCensus() {
  const dirs = readdirSync(join(ROOT, CENSUS_DIR), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort()
  return join(CENSUS_DIR, dirs.at(-1))
}

/** 某个目录下当前的全部文件（已跟踪的 + 未跟踪且未被忽略的） */
function filesUnder(dir) {
  return git(['ls-files', '--cached', '--others', '--exclude-standard', '--', dir]).split('\n').filter(Boolean)
}

function snapshot(dir) {
  return new Map(filesUnder(dir).map((f) => [f, readFileSync(join(ROOT, f), 'utf8')]))
}

/** 去掉时间戳后比较：JSON 去掉所有 generatedAt 字段，其它文本去掉 ISO 时间与日期 */
function sameExceptTimestamps(file, before, after) {
  if (file.endsWith('.json')) {
    const strip = (v) => {
      if (Array.isArray(v)) return v.map(strip)
      if (v && typeof v === 'object') {
        return Object.fromEntries(Object.entries(v).filter(([k]) => k !== 'generatedAt').map(([k, x]) => [k, strip(x)]))
      }
      return v
    }
    try {
      return JSON.stringify(strip(JSON.parse(before))) === JSON.stringify(strip(JSON.parse(after)))
    } catch {
      return false
    }
  }
  const strip = (s) => s.replace(/\d{4}-\d{2}-\d{2}(T[\d:.]+Z)?/g, '')
  return strip(before) === strip(after)
}

/** 生成步骤之后调用：只有时间戳变化的文件还原，返回真正有变化的文件 */
function settleGenerated(dir, before) {
  const changed = []
  for (const file of filesUnder(dir)) {
    const after = readFileSync(join(ROOT, file), 'utf8')
    const old = before.get(file)
    if (old === after) continue
    if (old !== undefined && sameExceptTimestamps(file, old, after)) writeFileSync(join(ROOT, file), old)
    else changed.push(file)
  }
  for (const file of before.keys()) if (!existsSync(join(ROOT, file))) changed.push(`${file}（被删除）`)
  return changed
}

function generatedStep(cmdArgs, dir, hint) {
  return () => {
    const before = snapshot(dir)
    const { status } = run('pnpm', cmdArgs)
    if (status !== 0) return false
    const changed = settleGenerated(dir, before)
    if (changed.length === 0) return true
    console.error(`\n✗ 重新生成后这些文件除了时间戳还有别的变化（${hint}）：\n  ${changed.join('\n  ')}`)
    return false
  }
}

const steps = [
  ['安装依赖', () => run('pnpm', ['install', '--frozen-lockfile']).status === 0],
  [
    '生成设计变量，核对提交的产物',
    generatedStep(['tokens:build'], TOKENS_DIST, '改了 packages/tokens/src 却没重新生成；新文件已留在工作区，检查后提交 packages/tokens/dist'),
  ],
  ['类型检查', () => run('pnpm', ['-r', 'run', 'typecheck']).status === 0],
  // 文档站有一条测试读 git 忽略的 dist-manifest/，测试前先生成
  ['生成清单', () => run('pnpm', ['manifest']).status === 0],
  ['全部测试（含截图）', () => run('pnpm', ['-r', '--no-bail', 'run', 'test']).status === 0],
  ['写死数值检查', () => run('pnpm', ['lint:tokens']).status === 0],
  ['页面配置校验', () => run('pnpm', ['check:pages']).status === 0],
  ['导出 7 个页面（单页体积预算）', () => run('pnpm', ['export']).status === 0],
  ['构建文档站', () => run('pnpm', ['docs:build']).status === 0],
  [
    '治理文件没有漂移',
    () => {
      // 有待确认项时 check 以非 0 退出是正常的（等设计负责人决定），这里只看两种真正的问题
      const phases = readdirSync(join(ROOT, PENDING_DIR))
        .map((f) => /^phase-(\d+)\.json$/.exec(f)?.[1])
        .filter(Boolean)
        .sort((a, b) => a - b)
      const problems = []
      for (const p of phases) {
        const { output } = run('pnpm', ['governance', 'check', '--phase', p], { capture: true })
        if (output.includes('内容已经漂移') || output.includes('尚未写入阶段')) problems.push(p)
      }
      if (problems.length === 0) return true
      console.error(`\n✗ 阶段 ${problems.join('、')} 的治理文件与种子不一致：运行 pnpm governance seed --phase <阶段> 后提交 governance/pending/`)
      return false
    },
  ],
  [
    '覆盖率报告与设计变量一致',
    () => generatedStep(['tokens:coverage'], latestCensus(), '设计变量变了，覆盖率跟着变；新报告已留在工作区，检查后提交')(),
  ],
]

const statusBefore = git(['status', '--porcelain=v1', '--untracked-files=all'])
const started = Date.now()

for (const [i, [name, step]] of steps.entries()) {
  console.log(`\n━━ ${i + 1}/${steps.length + 1} ${name}`)
  if (!step()) {
    console.error(`\n✗ 门禁失败：${name}`)
    process.exit(1)
  }
}

console.log(`\n━━ ${steps.length + 1}/${steps.length + 1} 工作区没有被门禁改动`)
const statusAfter = git(['status', '--porcelain=v1', '--untracked-files=all'])
if (statusAfter !== statusBefore) {
  console.error(`\n✗ 门禁跑完后工作区有新的变化（运行前已有的不算）：\n运行前：\n${statusBefore || '（干净）\n'}运行后：\n${statusAfter}`)
  process.exit(1)
}

console.log(`\n✓ 门禁全部通过（${Math.round((Date.now() - started) / 1000)} 秒）`)
