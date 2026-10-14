// 对比改前、改后两次 survey-demos.mjs 的输出（设计负责人 2026-10-14「组件画布内去掉设备外壳，否则会产生滚动条」）。
// 用法（在仓库根目录）：
//   node docs/superpowers/reports/2026-10-14-component-preview-height-evidence/scripts/compare-surveys.mjs <改前目录> <改后目录> [差异截图输出目录]
// 逐个示例比：
//   1. 示例上报的内容高度（iframe 高度）是否一样；
//   2. 文档能不能滚（scrollHeight > clientHeight、scrollTop 设成 100 读回的值）；
//   3. 以最外层设备容器为定位基准的绝对定位元素；
//   4. 示例里每个元素的几何（相对设备容器左上角的 x、y、宽、高）是否逐个一样（摘要相同就是一样；不同就列出第一个对不上的元素）；
//   5. 视口大小的截图逐像素是否一样（sharp 解成原始像素再比；两张尺寸不同就算不同），并记下不同像素里最大的通道差——几何都一样时，
//      这些差别是栅格化（抗锯齿、渐变抖动）的，不是版面。
// 版面有差异的示例列出来，并把改前、改后的截图各拷一份到「差异截图输出目录」（不给就不拷）；只有栅格化像素差别的不拷。
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../../../../../', import.meta.url))
const sharp = createRequire(join(ROOT, 'apps/docs/package.json'))('sharp')
const [BEFORE, AFTER, DIFF_OUT] = process.argv.slice(2)
if (!BEFORE || !AFTER) throw new Error('用法：compare-surveys.mjs <改前目录> <改后目录> [差异截图输出目录]')

const load = (dir) => JSON.parse(readFileSync(join(dir, 'survey.json'), 'utf8'))
const before = load(BEFORE)
const after = load(AFTER)
const key = (r) => `${r.name}/${r.demo}`
const afterByKey = new Map(after.results.map((r) => [key(r), r]))

async function raw(file) {
  const { data, info } = await sharp(file).raw().toBuffer({ resolveWithObject: true })
  return { data, width: info.width, height: info.height, channels: info.channels }
}

const geometryBefore = JSON.parse(readFileSync(join(BEFORE, 'geometry.json'), 'utf8'))
const geometryAfter = JSON.parse(readFileSync(join(AFTER, 'geometry.json'), 'utf8'))
/** 截图有像素不同的示例：几何是否一样、不同像素有多少、最大的通道差（0–255） */
const rasterOnly = []
const rows = []
for (const b of before.results) {
  const a = afterByKey.get(key(b))
  if (!a) {
    rows.push({ key: key(b), problems: ['改后没有这个示例'] })
    continue
  }
  const problems = []
  if (b.failed || a.failed) problems.push(`测量失败：改前 ${b.failed ?? '-'}，改后 ${a.failed ?? '-'}`)
  else {
    if (b.frameHeight !== a.frameHeight) problems.push(`iframe 高度 ${b.frameHeight} → ${a.frameHeight}`)
    if (JSON.stringify(b.positionedToOuterDevice) !== JSON.stringify(a.positionedToOuterDevice)) problems.push('以外层设备容器为基准的绝对定位元素不同')
    if (b.geometryDigest !== a.geometryDigest) {
      const gb = geometryBefore[key(b)]
      const ga = geometryAfter[key(b)]
      const index = gb.findIndex((g, i) => JSON.stringify(g) !== JSON.stringify(ga[i]))
      problems.push(`元素几何不同（${gb.length} → ${ga.length} 个元素，第一个对不上：${JSON.stringify(gb[index])} → ${JSON.stringify(ga[index])}）`)
    }
    const imgB = await raw(join(BEFORE, 'shots', b.shot))
    const imgA = await raw(join(AFTER, 'shots', a.shot))
    if (imgB.width !== imgA.width || imgB.height !== imgA.height) problems.push(`截图尺寸 ${imgB.width}×${imgB.height} → ${imgA.width}×${imgA.height}`)
    else {
      let differing = 0
      let maxDelta = 0
      for (let i = 0; i < imgB.data.length; i += imgB.channels) {
        let delta = 0
        for (let c = 0; c < imgB.channels; c++) delta = Math.max(delta, Math.abs(imgB.data[i + c] - imgA.data[i + c]))
        if (delta > 0) differing++
        maxDelta = Math.max(maxDelta, delta)
      }
      if (differing > 0) rasterOnly.push({ key: key(b), differing, maxDelta, sameGeometry: b.geometryDigest === a.geometryDigest })
    }
  }
  rows.push({ key: key(b), before: b, after: a, problems })
}

const scroll = (r) => !r.failed && r.scrollHeight > r.clientHeight
const stat = (label, list) => console.log(`${label}：改前 ${list.filter((r) => scroll(r.before)).length} 个能滚，改后 ${list.filter((r) => scroll(r.after)).length} 个能滚；scrollTop 设 100 读回非 0：改前 ${list.filter((r) => r.before.scrollTopAfterSet !== 0).length}，改后 ${list.filter((r) => r.after.scrollTopAfterSet !== 0).length}`)
const measured = rows.filter((r) => r.before && r.after)
console.log(`示例共 ${rows.length} 个`)
stat('全部', measured)
stat('非骨架', measured.filter((r) => !r.before.isTemplate))
stat('骨架', measured.filter((r) => r.before.isTemplate))
const differ = rows.filter((r) => r.problems.length > 0)
console.log(`版面有差异（iframe 高度、定位元素、元素几何、截图尺寸任一不同）：${differ.length} 个`)
for (const r of differ) console.log(`  ${r.key}：${r.problems.join('；')}`)
const maxOverall = Math.max(0, ...rasterOnly.map((r) => r.maxDelta))
console.log(`截图有像素不同的示例：${rasterOnly.length} 个（其中几何逐个元素都一样的 ${rasterOnly.filter((r) => r.sameGeometry).length} 个）；不同像素里最大的通道差 ${maxOverall}（0–255）`)
const bigRaster = rasterOnly.filter((r) => r.maxDelta > 8)
console.log(`通道差超过 8 的示例 ${bigRaster.length} 个${bigRaster.map((r) => `\n  ${r.key}：${r.differing} 个像素不同，最大通道差 ${r.maxDelta}`).join('')}`)

// 外层设备容器：改前整屏，改后非骨架等于内容高度
const containerChanged = measured.filter((r) => !r.before.isTemplate && r.before.outerDevice[1] !== r.after.outerDevice[1]).length
const containerSame = measured.filter((r) => r.before.isTemplate && r.before.outerDevice[1] === r.after.outerDevice[1]).length
console.log(`外层设备容器高度变了的非骨架示例：${containerChanged} 个；高度没变的骨架示例：${containerSame} 个`)
const stillScrollable = measured.filter((r) => scroll(r.after))
console.log(`改后仍然能滚的示例：${stillScrollable.length} 个${stillScrollable.map((r) => `\n  ${r.key}（文档 ${r.after.scrollHeight}，iframe ${r.after.clientHeight}）`).join('')}`)

if (DIFF_OUT && differ.length > 0) {
  mkdirSync(DIFF_OUT, { recursive: true })
  for (const r of differ) {
    if (!r.before || !r.after) continue
    copyFileSync(join(BEFORE, 'shots', r.before.shot), join(DIFF_OUT, `before-${r.before.shot}`))
    copyFileSync(join(AFTER, 'shots', r.after.shot), join(DIFF_OUT, `after-${r.after.shot}`))
  }
}
