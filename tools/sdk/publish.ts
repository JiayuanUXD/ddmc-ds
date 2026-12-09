import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { SDK_PACKAGE_NAME, SDK_REGISTRY } from './package-manifest.js'

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)))
const OUT = path.join(ROOT, 'dist-sdk')

const argv = process.argv.slice(2)
const dryRun = argv.includes('--dry-run')
const skipBuild = argv.includes('--skip-build')
const tagIndex = argv.indexOf('--tag')
const tag = tagIndex >= 0 ? argv[tagIndex + 1] : undefined

function run(cmd: string, args: string[], cwd: string) {
  console.log(`\n$ (${path.basename(cwd)}) ${cmd} ${args.join(' ')}`)
  const result = spawnSync(cmd, args, { cwd, stdio: 'inherit' })
  if (result.status !== 0) {
    process.exit(result.status ?? 1)
  }
}

if (!skipBuild) {
  run('pnpm', ['manifest'], ROOT)
  run('pnpm', ['build:sdk'], ROOT)
}

if (!fs.existsSync(path.join(OUT, 'package.json'))) {
  console.error(`[publish:sdk] 找不到构建产物 ${path.join(OUT, 'package.json')}，请先运行 pnpm build:sdk`)
  process.exit(1)
}

if (!dryRun) {
  const whoami = spawnSync('npm', ['whoami', '--registry', SDK_REGISTRY], {
    cwd: OUT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  if (whoami.status !== 0) {
    console.error(`[publish:sdk] 当前终端尚未登录内部 npm 仓库（${SDK_REGISTRY}）。`)
    console.error(`请先在终端运行：\n  npm login --registry ${SDK_REGISTRY}\n登录完成后再重新运行 pnpm publish:sdk。`)
    process.exit(1)
  }
  console.log(`[publish:sdk] 已验证内部源账号：${whoami.stdout.trim()}`)
}

const publishArgs = ['publish', '--registry', SDK_REGISTRY]
if (tag) publishArgs.push('--tag', tag)
if (dryRun) publishArgs.push('--dry-run')

run('npm', publishArgs, OUT)

if (dryRun) {
  console.log(`\n[publish:sdk] --dry-run 演练通过（未实际上传 ${SDK_PACKAGE_NAME}）`)
} else {
  console.log(`\n[publish:sdk] ${SDK_PACKAGE_NAME} 已发布至 ${SDK_REGISTRY}`)
}
