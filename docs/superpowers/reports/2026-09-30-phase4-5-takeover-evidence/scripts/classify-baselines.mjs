// 接手 T2（计划 Step 6.3）：给截图基准的改动分类。对工作区里相对 HEAD 有改动的每一张基准图
// （`git diff --name-only -- '*__screenshots__*'`），用 `git show HEAD:<路径>` 取旧图、读工作区里的新图，
// 用 sharp 读两边的宽高，`Buffer.equals` 判断是否逐字节相同，每张输出一行：
//   identical|resized|repainted <路径> 旧 WxH → 新 WxH
// identical = 逐字节相同；resized = 宽或高变了；repainted = 宽高不变、像素变了。
// 另外按包汇总三类的数量、按「旧尺寸 → 新尺寸」的变化方式汇总张数，最后一行是合计。
// 新增（HEAD 里没有）与删除（工作区里没有）的图单独列为 added / deleted，理论上本任务一张都不该有。
//
// 用法（sharp 装在 apps/export 里，按计划从那个包运行；sharp 按当前目录——即 apps/export——解析）：
//   pnpm --filter @ddmc-ds/export exec node <本脚本的绝对路径>
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(join(process.cwd(), 'package.json'))
const sharp = require('sharp')

const scriptDir = dirname(fileURLToPath(import.meta.url))
const repoRoot = execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: scriptDir, encoding: 'utf8' }).trim()
const git = (args, opts = {}) => execFileSync('git', ['-c', 'core.quotePath=false', ...args], { cwd: repoRoot, maxBuffer: 256 * 1024 * 1024, ...opts })

const head = git(['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim()
const changed = git(['diff', '--name-only', 'HEAD', '--', '*__screenshots__*'], { encoding: 'utf8' })
  .split('\n')
  .filter((p) => p.endsWith('.png'))
  .sort()

const sizeOf = async (buf) => {
  const { width, height } = await sharp(buf).metadata()
  return `${width}x${height}`
}

const lines = []
const byPackage = new Map()
const byChange = new Map()
const bump = (map, key) => map.set(key, (map.get(key) ?? 0) + 1)

for (const path of changed) {
  const pkg = path.split('/').slice(0, 2).join('/')
  const abs = join(repoRoot, path)
  let oldBuf
  try {
    oldBuf = git(['show', `HEAD:${path}`])
  } catch {
    oldBuf = undefined
  }
  const newBuf = existsSync(abs) ? readFileSync(abs) : undefined
  let kind
  let oldSize = '—'
  let newSize = '—'
  if (!oldBuf) {
    kind = 'added'
    newSize = await sizeOf(newBuf)
  } else if (!newBuf) {
    kind = 'deleted'
    oldSize = await sizeOf(oldBuf)
  } else {
    oldSize = await sizeOf(oldBuf)
    newSize = await sizeOf(newBuf)
    kind = oldBuf.equals(newBuf) ? 'identical' : oldSize !== newSize ? 'resized' : 'repainted'
  }
  lines.push(`${kind} ${path} ${oldSize} → ${newSize}`)
  bump(byPackage, `${pkg} ${kind}`)
  bump(byChange, `${kind} ${oldSize} → ${newSize}`)
}

console.log(`# 截图基准分类（相对 HEAD ${head} 的工作区改动；脚本 docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/scripts/classify-baselines.mjs）`)
for (const line of lines) console.log(line)
console.log('')
console.log('# 按包汇总')
for (const [key, n] of [...byPackage].sort()) console.log(`${key} ${n}`)
console.log('')
console.log('# 按尺寸变化汇总')
for (const [key, n] of [...byChange].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))) console.log(`${n} ${key}`)
console.log('')
console.log(`# 合计 ${lines.length} 张`)
