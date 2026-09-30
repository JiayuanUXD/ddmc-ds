// 接手 T2（计划 Step 6.4 的辅助筛查）：参考机型 375 → 390 之后，逐张比较截图基准「右侧留白」的宽度变化，
// 找出不随屏宽变宽的内容（写死宽度的嫌疑），决定哪些图要优先用眼睛看。
//
// 右侧留白 = 从最右一列往左数，和最右一列逐像素完全相同的列数（这一段是纯背景）。
//   - 内容跟着屏宽变宽（整宽楼层、w-full 组件）：留白不变 → stretched
//   - 内容水平居中、自身宽度不变：留白多 7～8 → centered
//   - 内容靠左、自身宽度不变（写死宽度，或按内容收缩的行内元素）：留白正好多 15 → fixed
//   - 其它 → other（逐张看）
// 另外输出左侧留白（从最左一列往右数、与最左一列相同的列数）的变化，帮助区分「靠左」与「靠右」。
// 只做筛查，不下结论：fixed 本身可能是示例容器故意写的宽度（如卡片示例 357/182/115），要结合示例源码判断。
//
// 用法（sharp 装在 apps/export 里）：pnpm --filter @ddmc-ds/export exec node <本脚本的绝对路径>
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(join(process.cwd(), 'package.json'))
const sharp = require('sharp')
const scriptDir = dirname(fileURLToPath(import.meta.url))
const repoRoot = execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: scriptDir, encoding: 'utf8' }).trim()
const git = (args, opts = {}) => execFileSync('git', ['-c', 'core.quotePath=false', ...args], { cwd: repoRoot, maxBuffer: 256 * 1024 * 1024, ...opts })

async function decode(buf) {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  return { data, width: info.width, height: info.height }
}

function columnEquals(img, x1, x2) {
  const { data, width, height } = img
  for (let y = 0; y < height; y++) {
    const a = (y * width + x1) * 4
    const b = (y * width + x2) * 4
    if (data[a] !== data[b] || data[a + 1] !== data[b + 1] || data[a + 2] !== data[b + 2] || data[a + 3] !== data[b + 3]) return false
  }
  return true
}

function rightMargin(img) {
  let n = 0
  for (let x = img.width - 1; x >= 0 && columnEquals(img, x, img.width - 1); x--) n++
  return n
}

function leftMargin(img) {
  let n = 0
  for (let x = 0; x < img.width && columnEquals(img, x, 0); x++) n++
  return n
}

const head = git(['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim()
const changed = git(['diff', '--name-only', 'HEAD', '--', '*__screenshots__*'], { encoding: 'utf8' })
  .split('\n')
  .filter((p) => p.endsWith('.png'))
  .sort()

const rows = []
for (const path of changed) {
  const oldImg = await decode(git(['show', `HEAD:${path}`]))
  const newImg = await decode(readFileSync(join(repoRoot, path)))
  const [ro, rn, lo, ln] = [rightMargin(oldImg), rightMargin(newImg), leftMargin(oldImg), leftMargin(newImg)]
  const dr = rn - ro
  const kind = Math.abs(dr) <= 1 ? 'stretched' : dr >= 7 && dr <= 8 ? 'centered' : dr >= 14 && dr <= 16 ? 'fixed' : 'other'
  const name = path.split('/').at(-1).replace(/-chromium-darwin\.png$/, '')
  const pkg = path.split('/')[1]
  rows.push({ pkg, name, kind, text: `${kind.padEnd(9)} ${pkg}/${name}  ${oldImg.width}x${oldImg.height}→${newImg.width}x${newImg.height}  右留白 ${ro}→${rn}（${dr >= 0 ? '+' : ''}${dr}）  左留白 ${lo}→${ln}` })
}

console.log(`# 右侧留白筛查（相对 HEAD ${head} 的工作区改动；脚本 docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/scripts/t02-right-margin.mjs）`)
for (const kind of ['other', 'fixed', 'centered', 'stretched']) {
  const list = rows.filter((r) => r.kind === kind)
  console.log('')
  console.log(`## ${kind}：${list.length} 张`)
  for (const r of list) console.log(r.text)
}
console.log('')
console.log('# 按包 × 类别')
for (const pkg of ['ui', 'biz', 'blocks']) {
  const counts = ['stretched', 'centered', 'fixed', 'other'].map((k) => `${k} ${rows.filter((r) => r.pkg === pkg && r.kind === k).length}`)
  console.log(`${pkg}: ${counts.join('、')}`)
}
console.log(`# 合计 ${rows.length} 张`)
