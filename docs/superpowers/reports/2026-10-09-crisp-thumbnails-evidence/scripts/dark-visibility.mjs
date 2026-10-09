// 深色下看不清的缩略图：逐张量「浅色下看得见、深色下看不见」的像素占多少（辅助人工判断，名单以截图为准）。
// 用法：node dark-visibility.mjs <输出 TSV 路径>
//
// 做法：把透明缩略图分别铺在浅色、深色两个舞台色（docs.color.preview-stage 的 light、dark 取值，从 tokens.json 读）上，
// 每个像素算它与周围一个 CSS 像素（密度 docs.overview-thumbnail-density 个图像像素）以内的像素之间最大的亮度对比度（WCAG 相对亮度公式）。
// 组件自己不透明的部分（白底上的黑字）两个舞台上一模一样，对比度不变；只有组件直接画在透明处的东西（没有底色的黑字、深色图标、灰色文字）会在深色舞台上丢掉对比度。
// 「看得见」取 WCAG 非文字对比度的 3:1。每张图统计：浅色下看得见的内容像素数、其中深色下变成看不见的像素数与比例。
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO_ROOT = fileURLToPath(new URL('../../../../../', import.meta.url))
const require = createRequire(join(REPO_ROOT, 'apps/docs/package.json'))
const sharp = require('sharp')
const [out] = process.argv.slice(2)
const DIR = join(REPO_ROOT, 'apps/docs/src/thumbnails')
const VISIBLE = 3

const tokens = JSON.parse(readFileSync(join(REPO_ROOT, 'packages/tokens/dist/tokens.json'), 'utf8')).tokens
const stage = tokens.find((t) => t.path === 'docs.color.preview-stage')
const density = tokens.find((t) => t.path === 'docs.overview-thumbnail-density').value
const hex = (value) => value.match(/[0-9a-f]{2}/gi).map((h) => parseInt(h, 16))
const stages = { light: hex(stage.modes.light), dark: hex(stage.modes.dark) }

const channel = (v) => {
  const c = v / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}
const luminance = (r, g, b) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)

/** 铺在舞台色上之后每个像素的相对亮度 */
function composite(data, n, [sr, sg, sb]) {
  const lum = new Float64Array(n)
  for (let i = 0; i < n; i++) {
    const a = data[i * 4 + 3] / 255
    lum[i] = luminance(data[i * 4] * a + sr * (1 - a), data[i * 4 + 1] * a + sg * (1 - a), data[i * 4 + 2] * a + sb * (1 - a))
  }
  return lum
}

/** 每个像素周围 r 以内的最小、最大亮度（先按行、再按列，可分离的最小、最大值滤波） */
function windowMinMax(lum, width, height, r) {
  const rowMin = new Float64Array(lum.length)
  const rowMax = new Float64Array(lum.length)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let lo = Infinity
      let hi = -Infinity
      for (let k = Math.max(0, x - r); k <= Math.min(width - 1, x + r); k++) {
        const v = lum[y * width + k]
        if (v < lo) lo = v
        if (v > hi) hi = v
      }
      rowMin[y * width + x] = lo
      rowMax[y * width + x] = hi
    }
  }
  const min = new Float64Array(lum.length)
  const max = new Float64Array(lum.length)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let lo = Infinity
      let hi = -Infinity
      for (let k = Math.max(0, y - r); k <= Math.min(height - 1, y + r); k++) {
        if (rowMin[k * width + x] < lo) lo = rowMin[k * width + x]
        if (rowMax[k * width + x] > hi) hi = rowMax[k * width + x]
      }
      min[y * width + x] = lo
      max[y * width + x] = hi
    }
  }
  return { min, max }
}

/** 每个像素与周围像素之间最大的对比度 */
function localContrast(lum, width, height) {
  const { min, max } = windowMinMax(lum, width, height, density)
  const contrast = new Float64Array(lum.length)
  for (let i = 0; i < lum.length; i++) contrast[i] = Math.max((max[i] + 0.05) / (lum[i] + 0.05), (lum[i] + 0.05) / (min[i] + 0.05))
  return contrast
}

const rows = []
for (const file of readdirSync(DIR).filter((f) => f.endsWith('.webp')).sort()) {
  const { data, info } = await sharp(join(DIR, file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const n = info.width * info.height
  const light = localContrast(composite(data, n, stages.light), info.width, info.height)
  const dark = localContrast(composite(data, n, stages.dark), info.width, info.height)
  let visibleLight = 0
  let lost = 0
  for (let i = 0; i < n; i++) {
    if (data[i * 4 + 3] === 0 || light[i] < VISIBLE) continue
    visibleLight++
    if (dark[i] < VISIBLE) lost++
  }
  rows.push({ name: file.slice(0, -'.webp'.length), visibleLight, lost, ratio: visibleLight ? lost / visibleLight : 0 })
}
rows.sort((a, b) => b.ratio - a.ratio)
const tsv = ['契约\t浅色下看得见的内容像素\t其中深色下看不见\t比例', ...rows.map((r) => `${r.name}\t${r.visibleLight}\t${r.lost}\t${(r.ratio * 100).toFixed(1)}%`)].join('\n') + '\n'
writeFileSync(out, tsv)
console.log(tsv)
