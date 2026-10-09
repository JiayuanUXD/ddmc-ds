// 实测：每个契约缩略图（第一个示例的截图基准图）里组件内容的包围盒，以及在 1440 宽总览（缩略区 259×196 内框、画布留白 16）里的显示缩放。
// 用法（工作树根）：pnpm --filter @ddmc-ds/docs exec tsx ../../docs/superpowers/reports/2026-10-09-preview-polish-evidence/scripts/content-boxes.mts
// 缩略区内框 259×196：1440 宽时正文 816、三列、列距 16，卡片 (816 - 2×16) / 3 = 261.33，减两侧 1px 边框；高 198 减上下边框
import { fileURLToPath } from 'node:url'
import { loadNodeContracts } from '../../../../../apps/docs/scripts/contracts-node.js'
import { resolveThumbnailBoxes, resolveThumbnailPaths } from '../../../../../apps/docs/scripts/thumbnails-plugin.js'

const REPO_ROOT = fileURLToPath(new URL('../../../../../', import.meta.url))
const INNER = { width: (816 - 2 * 16) / 3 - 2, height: 198 - 2 }
const PADDING = 16
const { all } = await loadNodeContracts()
const paths = await resolveThumbnailPaths(REPO_ROOT)
const boxes = await resolveThumbnailBoxes(REPO_ROOT, paths)
const layerName = { ui: '基础组件', biz: '业务组件', block: '楼层/骨架' } as Record<string, string>
console.log(['契约', '层', '原图', '内容包围盒 x,y 宽×高', '显示缩放', '基准图'].join('\t'))
for (const c of all) {
  const b = boxes[c.name]!
  const scale = Math.min(1, (INNER.width - 2 * PADDING) / b.width, (INNER.height - 2 * PADDING) / b.height)
  console.log([c.name, layerName[c.layer], `${b.imageWidth}×${b.imageHeight}`, `${b.x},${b.y} ${b.width}×${b.height}`, scale.toFixed(3), paths[c.name]!.split('/').slice(-1)[0]].join('\t'))
}
