// 接手 T2（计划 Step 6.4 的查看辅助）：把截图基准的旧图（HEAD）与新图（工作区）左右拼成一张，方便逐张用眼睛对比。
// 左边旧图、右边新图，中间隔 12px 洋红竖条（一眼看出两张图各自的右边界）。输出到指定目录（不入库）。
//
// 用法（sharp 装在 apps/export 里）：
//   pnpm --filter @ddmc-ds/export exec node <本脚本的绝对路径> <输出目录> <基准图相对路径…>
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(join(process.cwd(), 'package.json'))
const sharp = require('sharp')
const scriptDir = dirname(fileURLToPath(import.meta.url))
const repoRoot = execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: scriptDir, encoding: 'utf8' }).trim()
const [outDir, ...paths] = process.argv.slice(2)
if (!outDir || paths.length === 0) {
  console.error('用法：node t02-side-by-side.mjs <输出目录> <基准图相对路径…>')
  process.exit(2)
}
mkdirSync(outDir, { recursive: true })
const GAP = 12
for (const path of paths) {
  const oldBuf = execFileSync('git', ['show', `HEAD:${path}`], { cwd: repoRoot, maxBuffer: 64 * 1024 * 1024 })
  const newBuf = readFileSync(join(repoRoot, path))
  const [o, n] = await Promise.all([sharp(oldBuf).metadata(), sharp(newBuf).metadata()])
  const width = o.width + GAP + n.width
  const height = Math.max(o.height, n.height)
  const name = path.split('/').at(-1).replace(/-chromium-darwin\.png$/, '')
  const out = join(outDir, `${path.split('/')[1]}--${name}.png`)
  await sharp({ create: { width, height, channels: 4, background: { r: 255, g: 45, b: 158, alpha: 1 } } })
    .composite([
      { input: oldBuf, left: 0, top: 0 },
      { input: newBuf, left: o.width + GAP, top: 0 },
    ])
    .png()
    .toFile(out)
  console.log(`${out}  旧 ${o.width}x${o.height} | 新 ${n.width}x${n.height}`)
}
