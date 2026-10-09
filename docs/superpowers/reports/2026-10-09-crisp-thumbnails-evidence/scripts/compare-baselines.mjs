// 新缩略图与截图基准图对照（核对取景页的渲染与各包截图基准一致，不是另一个样子）：
// 把每张缩略图铺在白底上、缩回 CSS 尺寸（1 倍像素），与它那张截图基准图（白底、1 倍像素）按内容对齐后逐像素比。
// 内容范围在两张图上用同一个判断量：与白色任一通道差超过 TOLERANCE 的像素（缩小后的边缘会有接近白的像素，所以带一点容差）。
// 每张图记：两边内容范围的尺寸、对齐后平均每通道差、差值超过 64 的像素占比。3 倍渲染再缩小与 1 倍直接渲染的抗锯齿、字形微调不同，差值不会是 0。
// 用法：node compare-baselines.mjs <输出 TSV 路径>
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO_ROOT = fileURLToPath(new URL('../../../../../', import.meta.url))
const require = createRequire(join(REPO_ROOT, 'apps/docs/package.json'))
const sharp = require('sharp')
const [out] = process.argv.slice(2)
const DIR = join(REPO_ROOT, 'apps/docs/src/thumbnails')
const TOLERANCE = 8
const WHITE = { r: 255, g: 255, b: 255 }

const manifest = JSON.parse(readFileSync(join(DIR, 'manifest.json'), 'utf8'))
const { thumbnails } = JSON.parse(readFileSync(join(DIR, 'sources.json'), 'utf8'))

async function rgb(input, resize) {
  let image = sharp(input).flatten({ background: WHITE })
  if (resize) image = image.resize(resize)
  const { data, info } = await image.removeAlpha().raw().toBuffer({ resolveWithObject: true })
  return { data, width: info.width, height: info.height, channels: info.channels }
}

function box({ data, width, height, channels }) {
  let [x0, y0, x1, y1] = [width, height, -1, -1]
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * channels
      if (255 - data[i] <= TOLERANCE && 255 - data[i + 1] <= TOLERANCE && 255 - data[i + 2] <= TOLERANCE) continue
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
    }
  }
  return x1 < 0 ? null : { x: x0, y: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 }
}

const rows = []
for (const [name, entry] of Object.entries(manifest)) {
  const base = await rgb(join(REPO_ROOT, thumbnails[name].baseline))
  const thumb = await rgb(join(DIR, `${name}.webp`), { width: entry.width, height: entry.height, fit: 'fill' })
  const b = box(base)
  const t = box(thumb)
  if (!b || !t) {
    rows.push({ name, note: '有一边是空白', mean: NaN, far: NaN, sizes: '' })
    continue
  }
  // 按内容范围的左上角对齐，比两边内容范围重叠的部分
  const width = Math.min(b.width, t.width)
  const height = Math.min(b.height, t.height)
  let sum = 0
  let far = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = ((b.y + y) * base.width + (b.x + x)) * base.channels
      const j = ((t.y + y) * thumb.width + (t.x + x)) * thumb.channels
      let worst = 0
      for (let c = 0; c < 3; c++) {
        const d = Math.abs(base.data[i + c] - thumb.data[j + c])
        sum += d
        if (d > worst) worst = d
      }
      if (worst > 64) far++
    }
  }
  rows.push({
    name,
    sizes: `${b.width}×${b.height} / ${t.width}×${t.height}`,
    mean: sum / (width * height * 3),
    far: far / (width * height),
    note: entry.fillsScreen ? '整屏（缩略图按高度上限出图，放大回原尺寸再比）' : '',
  })
}
rows.sort((a, b) => b.mean - a.mean)
const tsv =
  ['契约\t内容范围（基准图 / 缩略图，CSS 像素）\t平均每通道差\t差值超过 64 的像素占比\t说明', ...rows.map((r) => `${r.name}\t${r.sizes}\t${r.mean.toFixed(2)}\t${(r.far * 100).toFixed(2)}%\t${r.note}`)].join('\n') + '\n'
writeFileSync(out, tsv)
console.log(tsv)
