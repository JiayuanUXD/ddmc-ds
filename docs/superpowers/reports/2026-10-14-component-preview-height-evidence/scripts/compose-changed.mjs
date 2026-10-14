// 把改前、改后都量过的示例里「渲染有变化」的，拼成左右对照图（左：改前，右：改后；中间一条品红分隔，底部对齐不拉伸，品红就是「改前没有这块」）。用法（在仓库根目录）：
//   node docs/superpowers/reports/2026-10-14-component-preview-height-evidence/scripts/compose-changed.mjs <改前survey目录> <改后survey目录> [输出目录] [--all]
// 不带 --all：挑 5 个各拼一张（changed-<组件>-<示例>.png，写在输出目录里）；带 --all：把全部「渲染有变化」的示例拼成一张总图（screenshots/changed-all-<个数>.png，
// 四列、每对上面一条标签：示例名与改前->改后 iframe 高度，弹窗类标 popup）。
// 「渲染有变化」：iframe 高度差超过 1px（上报值的比较，不到 1px 的是取整，不算），或弹窗类示例（非骨架、里面自带一层整屏容器）的截图有像素不同。
// 截图是 survey-demos.mjs 在「与 iframe 等价的视口」（宽 390，高 = 示例卡片给 iframe 的高度）里截的，1 倍像素。
import { mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../../../../../', import.meta.url))
const args = process.argv.slice(2)
const ALL = args.includes('--all')
const [BEFORE, AFTER, OUT = fileURLToPath(new URL('../', import.meta.url))] = args.filter((a) => a !== '--all')
if (!BEFORE || !AFTER) throw new Error('用法：compose-changed.mjs <改前survey目录> <改后survey目录> [输出目录] [--all]')
const sharp = createRequire(join(ROOT, 'apps/docs/package.json'))('sharp')
const GAP = 20

if (ALL) await composeAll()
else await composePicks()

async function pixelsDiffer(a, b) {
  const [ia, ib] = await Promise.all([sharp(a).raw().toBuffer({ resolveWithObject: true }), sharp(b).raw().toBuffer({ resolveWithObject: true })])
  return ia.info.width !== ib.info.width || ia.info.height !== ib.info.height || !ia.data.equals(ib.data)
}

async function composeAll() {
  const load = (dir) => JSON.parse(readFileSync(join(dir, 'survey.json'), 'utf8')).results
  const after = new Map(load(AFTER).map((r) => [`${r.name}/${r.demo}`, r]))
  const changed = []
  for (const b of load(BEFORE)) {
    const a = after.get(`${b.name}/${b.demo}`)
    const heightChanged = Math.abs(a.reported - b.reported) > 1
    const popup = !b.isTemplate && b.deviceCount === 2
    if (heightChanged || (popup && (await pixelsDiffer(join(BEFORE, 'shots', b.shot), join(AFTER, 'shots', a.shot))))) changed.push({ b, a, popup })
  }
  const LABEL = 30
  const COLUMNS = 4
  const COLUMN_GAP = 40
  const ROW_GAP = 20
  const PAIR_WIDTH = 390 * 2 + GAP
  const columns = Array.from({ length: COLUMNS }, () => ({ height: 0 }))
  const layers = []
  for (const { b, a, popup } of changed) {
    const [mb, ma] = await Promise.all([sharp(join(BEFORE, 'shots', b.shot)).metadata(), sharp(join(AFTER, 'shots', a.shot)).metadata()])
    const pairHeight = Math.max(mb.height, ma.height)
    const column = columns.reduce((best, c) => (c.height < best.height ? c : best))
    const left = columns.indexOf(column) * (PAIR_WIDTH + COLUMN_GAP)
    const top = column.height
    const text = popup ? `${b.name}/${b.demo}  popup, bottom 24px no longer clipped (iframe ${mb.height})` : `${b.name}/${b.demo}  iframe ${mb.height} -> ${ma.height}`
    const label = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${PAIR_WIDTH}" height="${LABEL}"><rect width="100%" height="100%" fill="#222"/><text x="8" y="21" font-family="Helvetica, Arial, sans-serif" font-size="16" fill="#fff">${text}</text></svg>`,
    )
    layers.push(
      { input: label, left, top },
      {
        input: await sharp({ create: { width: PAIR_WIDTH, height: pairHeight, channels: 3, background: '#ff00ff' } }).png().toBuffer(),
        left,
        top: top + LABEL,
      },
      { input: join(BEFORE, 'shots', b.shot), left, top: top + LABEL },
      { input: join(AFTER, 'shots', a.shot), left: left + 390 + GAP, top: top + LABEL },
    )
    column.height += LABEL + pairHeight + ROW_GAP
  }
  const width = COLUMNS * PAIR_WIDTH + (COLUMNS - 1) * COLUMN_GAP
  const height = Math.max(...columns.map((c) => c.height)) - ROW_GAP
  mkdirSync(join(OUT, 'screenshots'), { recursive: true })
  const file = join(OUT, 'screenshots', `changed-all-${changed.length}.png`)
  await sharp({ create: { width, height, channels: 3, background: '#d8d8d8' } }).composite(layers).png({ compressionLevel: 9 }).toFile(file)
  console.log(file, `${changed.length} 个示例（高度变了 ${changed.filter((c) => !c.popup).length}，弹窗类 ${changed.filter((c) => c.popup).length}），${width}×${height}`)
}

async function composePicks() {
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
}
