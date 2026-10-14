// 把 shot.mjs 截的改前、改后图拼成对照图（左改前、右改后；宽图上下排）。用法（在仓库根目录）：
//   node docs/superpowers/reports/2026-10-14-docs-polish-evidence/scripts/compose.mjs <截图目录> <输出目录> [--review]
// 截图目录里是 before-*.png、after-*.png（shot.mjs 的输出）；带 --review 时读 review-before-*.png、review-after-*.png，只拼评审修复影响到的几张，
// 文件名是 compare-review-*.png（窄视口页面详情、页面总览浅深、动效页那一行浅深、搜索 #515151 与 515151）。页面详情、页面总览只取正文区域（去掉左侧目录与顶部栏，控制体积），其余整张用。
// 每张对照图顶上一条标签（改前 / 改后与这张图是什么），两张之间隔一条品红竖线（上下排时是横线）。1 倍像素。
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../../../../../', import.meta.url))
const sharp = createRequire(join(ROOT, 'apps/docs/package.json'))('sharp')
const REVIEW = process.argv.includes('--review')
const [IN, OUT] = process.argv.slice(2).filter((a) => a !== '--review')
if (!IN || !OUT) throw new Error('用法：compose.mjs <截图目录> <输出目录> [--review]')
const BEFORE = REVIEW ? 'review-before' : 'before'
const AFTER = REVIEW ? 'review-after' : 'after'
const BEFORE_TEXT = REVIEW ? '评审修复前' : '改前'
const AFTER_TEXT = REVIEW ? '评审修复后' : '改后'
const OUT_PREFIX = REVIEW ? 'compare-review-' : 'compare-'
mkdirSync(OUT, { recursive: true })

const LABEL = 28
const GAP = 4
const SEPARATOR = { r: 255, g: 0, b: 255, alpha: 1 }

const label = (text, width) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${LABEL}"><rect width="100%" height="100%" fill="#ffffff"/><text x="8" y="19" font-family="PingFang SC, sans-serif" font-size="14" fill="#1a1a1a">${text}</text></svg>`,
  )

async function load(file, crop) {
  let image = sharp(join(IN, file))
  if (crop) {
    const meta = await image.metadata()
    const box = { left: crop.left, top: crop.top, width: Math.min(crop.width, meta.width - crop.left), height: Math.min(crop.height ?? meta.height, meta.height - crop.top) }
    image = sharp(await image.extract(box).toBuffer())
  }
  const buffer = await image.png().toBuffer()
  const meta = await sharp(buffer).metadata()
  return { buffer, width: meta.width, height: meta.height }
}

/** 一对改前、改后：direction 'row' 左右排，'column' 上下排 */
async function pair(name, title, { crop, direction = 'row' } = {}) {
  const before = await load(`${BEFORE}-${name}.png`, crop)
  const after = await load(`${AFTER}-${name}.png`, crop)
  const parts = [
    { image: before, text: `${BEFORE_TEXT} · ${title}` },
    { image: after, text: `${AFTER_TEXT} · ${title}` },
  ]
  const row = direction === 'row'
  const width = row ? before.width + GAP + after.width : Math.max(before.width, after.width)
  const height = row ? LABEL + Math.max(before.height, after.height) : 2 * LABEL + before.height + GAP + after.height
  const layers = []
  let x = 0
  let y = 0
  for (const [index, part] of parts.entries()) {
    layers.push({ input: label(part.text, part.image.width), left: x, top: y })
    layers.push({ input: part.image.buffer, left: x, top: y + LABEL })
    if (index === 0) {
      if (row) {
        layers.push({ input: { create: { width: GAP, height, channels: 4, background: SEPARATOR } }, left: part.image.width, top: 0 })
        x = part.image.width + GAP
      } else {
        layers.push({ input: { create: { width, height: GAP, channels: 4, background: SEPARATOR } }, left: 0, top: LABEL + part.image.height })
        y = LABEL + part.image.height + GAP
      }
    }
  }
  const file = join(OUT, `${OUT_PREFIX}${name}.png`)
  await sharp({ create: { width, height, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 1 } } })
    .composite(layers)
    .png({ compressionLevel: 9 })
    .toFile(file)
  console.log(file.replace(ROOT, ''), `${width}×${height}`)
}

/** 下拉框特写：一个主题的三处（状态、时长、缓动），平时与键盘焦点，改前一列、改后一列 */
async function selects(theme) {
  const rows = [
    ['select-page-state-' + theme, '页面详情「状态」'],
    [`select-page-state-${theme}-focus`, '页面详情「状态」键盘焦点'],
    [`select-motion-${theme}`, '动效页「时长」「缓动」'],
    [`select-motion-${theme}-focus-duration`, '动效页「时长」键盘焦点'],
    [`select-motion-${theme}-focus-easing`, '动效页「缓动」键盘焦点'],
  ]
  const loaded = []
  for (const [name, title] of rows) loaded.push({ title, before: await load(`before-${name}.png`), after: await load(`after-${name}.png`) })
  const column = Math.max(...loaded.flatMap((r) => [r.before.width, r.after.width]))
  const width = column * 2 + GAP
  const layers = []
  let y = 0
  for (const row of loaded) {
    const h = Math.max(row.before.height, row.after.height)
    layers.push({ input: label(`改前 · ${row.title}`, column), left: 0, top: y })
    layers.push({ input: label(`改后 · ${row.title}`, column), left: column + GAP, top: y })
    layers.push({ input: row.before.buffer, left: 0, top: y + LABEL })
    layers.push({ input: row.after.buffer, left: column + GAP, top: y + LABEL })
    y += LABEL + h
  }
  layers.push({ input: { create: { width: GAP, height: y, channels: 4, background: SEPARATOR } }, left: column, top: 0 })
  const file = join(OUT, `compare-selects-${theme}.png`)
  await sharp({ create: { width, height: y, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 1 } } })
    .composite(layers)
    .png({ compressionLevel: 9 })
    .toFile(file)
  console.log(file.replace(ROOT, ''), `${width}×${y}`)
}

// 正文区域：1280 宽的视口里正文列从 x≈264 开始（左侧目录 220 + 外边距），到 1128 左右结束；顶部栏 100 高
const ARTICLE = { left: 264, top: 100, width: 864 }
if (REVIEW) {
  await pair('page-detail-narrow', '页面详情 /pages/cart（390 宽，浅色）')
  await pair('pages-overview-light', '页面总览 /pages（浅色）', { crop: { ...ARTICLE, height: 760 } })
  await pair('pages-overview-dark', '页面总览 /pages（深色）', { crop: { ...ARTICLE, height: 760 } })
  await pair('select-motion-light', '动效页「时长」「缓动」「播放」（浅色）', { direction: 'column' })
  await pair('select-motion-dark', '动效页「时长」「缓动」「播放」（深色）', { direction: 'column' })
  await pair('search-hex', '全站搜索 #515151（浅色）')
  await pair('search-hex-bare', '全站搜索 515151（浅色）')
  process.exit(0)
}
await pair('tokens-color-top', '设计变量 · 颜色页顶部（浅色）', { direction: 'column' })
await pair('page-detail-light', '页面详情 /pages/cart（浅色）', { crop: ARTICLE })
await pair('page-detail-dark', '页面详情 /pages/cart（深色）', { crop: ARTICLE })
await pair('pages-overview-light', '页面总览 /pages（浅色）', { crop: { ...ARTICLE, height: 760 } })
await pair('pages-overview-dark', '页面总览 /pages（深色）', { crop: { ...ARTICLE, height: 760 } })
await pair('page-detail-narrow', '页面详情 /pages/cart（390 宽，浅色）')
await selects('light')
await selects('dark')
