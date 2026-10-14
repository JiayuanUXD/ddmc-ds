// 把 shot.mjs 截的改前（-before）、改后（-after）两张左右拼成一张对照图（左改前、右改后，中间留一条灰色分隔），文件名是 compare-<名>.png。
// 只拼外壳顶部的局部（看刘海与灵动岛的变化）；整张的改前改后各自单独存着，不再拼（拼出来每张 3 MB 左右，内容与两张原图重复）。
// 用法（在仓库根目录）：node docs/superpowers/reports/2026-10-14-iphone16pro-shell-evidence/scripts/compose.mjs [截图目录]
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../../../../../', import.meta.url))
const DIR = process.argv[2] ?? fileURLToPath(new URL('../screenshots/', import.meta.url))
const sharp = createRequire(join(ROOT, 'apps/docs/package.json'))('sharp')
const GAP = 48
const names = ['docs-page-detail-top']
for (const name of names) {
  const files = ['before', 'after'].map((tag) => join(DIR, `${name}-${tag}.png`))
  const metas = await Promise.all(files.map((file) => sharp(file).metadata()))
  const width = metas[0].width + GAP + metas[1].width
  const height = Math.max(metas[0].height, metas[1].height)
  await sharp({ create: { width, height, channels: 3, background: '#9a9a9a' } })
    .composite([
      { input: files[0], left: 0, top: 0 },
      { input: files[1], left: metas[0].width + GAP, top: 0 },
    ])
    .png()
    .toFile(join(DIR, `compare-${name}.png`))
  console.log(`compare-${name}.png`, width, height)
}
