// 把弹窗类示例改前、改后的截图拼成左右对照图（左：改前，右：改后；中间与底部的品红是「这里没有内容」，改后矮 48 所以底部有一截品红）。用法（在仓库根目录）：
//   node docs/superpowers/reports/2026-10-14-overlay-demo-width-evidence/scripts/compose-overlay.mjs <改前survey目录> <改后survey目录> [输出目录]
// 输出：screenshots/before-after-<组件>-<示例>.png（Dialog/confirm、Sheet/auto、Toast/basic、Menu/default、ImageViewer/single 各一张）
//       和 screenshots/before-after-all-12.png（12 个弹窗类示例的总图，四列，每对上面一条标签：示例名与改前 -> 改后 iframe 高度）。
// 截图是 survey-demos.mjs 在「与 iframe 等价的视口」（宽 390，高 = 示例卡片给 iframe 的高度）里截的，1 倍像素；改前 390×892（四周是页面底色的白边），改后 390×844。
import { mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../../../../../', import.meta.url))
const [BEFORE, AFTER, OUT = fileURLToPath(new URL('../', import.meta.url))] = process.argv.slice(2)
if (!BEFORE || !AFTER) throw new Error('用法：compose-overlay.mjs <改前survey目录> <改后survey目录> [输出目录]')
const sharp = createRequire(join(ROOT, 'apps/docs/package.json'))('sharp')
const GAP = 20
const SHOTS = join(OUT, 'screenshots')
mkdirSync(SHOTS, { recursive: true })

const load = (dir) => JSON.parse(readFileSync(join(dir, 'survey.json'), 'utf8')).results
const after = new Map(load(AFTER).map((r) => [`${r.name}/${r.demo}`, r]))
// 弹窗类示例：非骨架、里面自带一层整屏容器（外层 + 里面共两个 [data-ddmc-device]）
const popups = load(BEFORE).filter((r) => !r.isTemplate && r.deviceCount === 2)

for (const key of ['Dialog/confirm', 'Sheet/auto', 'Toast/basic', 'Menu/default', 'ImageViewer/single']) {
  const b = popups.find((r) => `${r.name}/${r.demo}` === key)
  const a = after.get(key)
  const [fb, fa] = [join(BEFORE, 'shots', b.shot), join(AFTER, 'shots', a.shot)]
  const [mb, ma] = await Promise.all([sharp(fb).metadata(), sharp(fa).metadata()])
  const file = join(SHOTS, `before-after-${key.replace('/', '-')}.png`)
  await sharp({ create: { width: mb.width + GAP + ma.width, height: Math.max(mb.height, ma.height), channels: 3, background: '#ff00ff' } })
    .composite([
      { input: fb, left: 0, top: 0 },
      { input: fa, left: mb.width + GAP, top: 0 },
    ])
    .png()
    .toFile(file)
  console.log(file, `改前 ${mb.width}×${mb.height}，改后 ${ma.width}×${ma.height}`)
}

const LABEL = 30
const COLUMNS = 4
const COLUMN_GAP = 40
const ROW_GAP = 20
const PAIR_WIDTH = 390 * 2 + GAP
const columns = Array.from({ length: COLUMNS }, () => ({ height: 0 }))
const layers = []
for (const b of popups) {
  const a = after.get(`${b.name}/${b.demo}`)
  const [mb, ma] = await Promise.all([sharp(join(BEFORE, 'shots', b.shot)).metadata(), sharp(join(AFTER, 'shots', a.shot)).metadata()])
  const pairHeight = Math.max(mb.height, ma.height)
  const column = columns.reduce((best, c) => (c.height < best.height ? c : best))
  const left = columns.indexOf(column) * (PAIR_WIDTH + COLUMN_GAP)
  const top = column.height
  const text = `${b.name}/${b.demo}  iframe ${mb.height} -> ${ma.height}`
  const label = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${PAIR_WIDTH}" height="${LABEL}"><rect width="100%" height="100%" fill="#222"/><text x="8" y="21" font-family="Helvetica, Arial, sans-serif" font-size="16" fill="#fff">${text}</text></svg>`,
  )
  layers.push(
    { input: label, left, top },
    { input: await sharp({ create: { width: PAIR_WIDTH, height: pairHeight, channels: 3, background: '#ff00ff' } }).png().toBuffer(), left, top: top + LABEL },
    { input: join(BEFORE, 'shots', b.shot), left, top: top + LABEL },
    { input: join(AFTER, 'shots', a.shot), left: left + 390 + GAP, top: top + LABEL },
  )
  column.height += LABEL + pairHeight + ROW_GAP
}
const width = COLUMNS * PAIR_WIDTH + (COLUMNS - 1) * COLUMN_GAP
const height = Math.max(...columns.map((c) => c.height)) - ROW_GAP
const file = join(SHOTS, `before-after-all-${popups.length}.png`)
await sharp({ create: { width, height, channels: 3, background: '#d8d8d8' } }).composite(layers).png({ compressionLevel: 9 }).toFile(file)
console.log(file, `${popups.length} 个弹窗类示例，${width}×${height}`)
