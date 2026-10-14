// 把 shot.mjs 截的四张图叠成一张（上两张是改前的初始、滚轮之后，下两张是改后的初始、滚轮之后；之间留一条灰色分隔）。用法（在仓库根目录）：
//   node docs/superpowers/reports/2026-10-14-component-preview-height-evidence/scripts/compose.mjs [证据目录]
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../../../../../', import.meta.url))
const DIR = process.argv[2] ?? fileURLToPath(new URL('../', import.meta.url))
const sharp = createRequire(join(ROOT, 'apps/docs/package.json'))('sharp')
const GAP = 24
const names = ['before-button-usage-initial', 'before-button-usage-wheel', 'after-button-usage-initial', 'after-button-usage-wheel']
const images = await Promise.all(names.map(async (n) => ({ file: join(DIR, `${n}.png`), meta: await sharp(join(DIR, `${n}.png`)).metadata() })))
const width = Math.max(...images.map((i) => i.meta.width))
let top = 0
const layers = images.map((image, index) => {
  const layer = { input: image.file, left: 0, top }
  top += image.meta.height + (index === 1 ? GAP * 3 : GAP)
  return layer
})
await sharp({ create: { width, height: top - GAP, channels: 3, background: '#9a9a9a' } }).composite(layers).png().toFile(join(DIR, 'before-after-button-usage.png'))
console.log('before-after-button-usage.png', width, top - GAP)
