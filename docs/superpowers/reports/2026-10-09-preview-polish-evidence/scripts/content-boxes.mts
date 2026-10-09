// 实测：每个契约缩略图（第一个示例的截图基准图）里组件内容的包围盒、是否整屏，以及在 1440 宽总览里的显示缩放。
// 用法（工作树根）：pnpm --filter @ddmc-ds/docs exec tsx ../../docs/superpowers/reports/2026-10-09-preview-polish-evidence/scripts/content-boxes.mts
// 缩略区内框 259×196：1440 宽时正文 816、三列、列距 16，卡片 (816 - 2×16) / 3 = 261.33，减两侧 1px 边框；高 198 减上下边框。
// 显示缩放 = min(1, (内框宽 − 2×(空隙 + 留白)) / 内容宽, (内框高 − 2×(空隙 + 留白)) / 内容高)，空隙 8（--space-8），留白 16（--space-16），整屏的留白是 0
// （评审 Minor 5 之后的样式，见 apps/docs/src/styles/overview.css）
import { fileURLToPath } from 'node:url'
import { loadNodeContracts } from '../../../../../apps/docs/scripts/contracts-node.js'
import { resolveThumbnailBoxes, resolveThumbnailPaths } from '../../../../../apps/docs/scripts/thumbnails-plugin.js'

const REPO_ROOT = fileURLToPath(new URL('../../../../../', import.meta.url))
const INNER = { width: (816 - 2 * 16) / 3 - 2, height: 198 - 2 }
const GAP = 8
const PADDING = 16
const { all } = await loadNodeContracts()
const paths = await resolveThumbnailPaths(REPO_ROOT)
const boxes = await resolveThumbnailBoxes(REPO_ROOT, paths)
const layerName = { ui: '基础组件', biz: '业务组件', block: '楼层/骨架' } as Record<string, string>
console.log(['契约', '层', '原图', '内容包围盒 x,y 宽×高', '整屏', '显示缩放', '基准图'].join('\t'))
for (const c of all) {
  const b = boxes[c.name]!
  const inset = 2 * (GAP + (b.fillsScreen ? 0 : PADDING))
  const scale = Math.min(1, (INNER.width - inset) / b.width, (INNER.height - inset) / b.height)
  console.log([c.name, layerName[c.layer], `${b.imageWidth}×${b.imageHeight}`, `${b.x},${b.y} ${b.width}×${b.height}`, b.fillsScreen ? '是' : '', scale.toFixed(3), paths[c.name]!.split('/').slice(-1)[0]].join('\t'))
}
