// 把改前、改后都量过的示例里「渲染有变化」的几个，各拼成一张左右对照图（左：改前，右：改后；中间一条品红分隔，底部对齐不拉伸）。用法（在仓库根目录）：
//   node docs/superpowers/reports/2026-10-14-component-preview-height-evidence/scripts/compose-changed.mjs <改前survey目录> <改后survey目录> [输出目录]
// 截图是 survey-demos.mjs 在「与 iframe 等价的视口」（宽 390，高 = 示例卡片给 iframe 的高度）里截的，1 倍像素。
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../../../../../', import.meta.url))
const [BEFORE, AFTER, OUT = fileURLToPath(new URL('../', import.meta.url))] = process.argv.slice(2)
if (!BEFORE || !AFTER) throw new Error('用法：compose-changed.mjs <改前survey目录> <改后survey目录> [输出目录]')
const sharp = createRequire(join(ROOT, 'apps/docs/package.json'))('sharp')
const GAP = 20
// 楼层自带页边距的两个（改后 iframe 变高，底部不再被裁）、弹窗类三个（外层不再把里面整屏容器的最后 24px 裁掉）
const PICKS = ['PromoBar__default', 'HomeBanner__default', 'Dialog__confirm', 'Sheet__auto', 'ImageViewer__single']
for (const pick of PICKS) {
  const [before, after] = [join(BEFORE, 'shots', `${pick}.png`), join(AFTER, 'shots', `${pick}.png`)]
  const [mb, ma] = await Promise.all([sharp(before).metadata(), sharp(after).metadata()])
  const height = Math.max(mb.height, ma.height)
  const file = join(OUT, `changed-${pick.replace('__', '-')}.png`)
  await sharp({ create: { width: mb.width + GAP + ma.width, height, channels: 3, background: '#ff00ff' } })
    .composite([
      { input: before, left: 0, top: 0 },
      { input: after, left: mb.width + GAP, top: 0 },
    ])
    .png()
    .toFile(file)
  console.log(file, `改前 ${mb.width}×${mb.height}，改后 ${ma.width}×${ma.height}`)
}
