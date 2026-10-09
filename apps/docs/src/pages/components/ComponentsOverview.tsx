// 组件总览（方案 §5.1）：照 HeroUI「All Components」——按分组排卡片，卡片上方缩略图、下方名称。
// 缩略图是截图基准图，按需加载（loading="lazy"），不给每张卡片开 iframe；它只是名称旁边的装饰图，alt 留空。
// 组件在缩略区里水平、垂直居中（设计负责人 2026-10-09，参照 HeroUI 的组件总览卡片）：按构建期量好的组件内容包围盒把组件从截图里裁出来，
// 放得下就按真实尺寸（截图 1 像素 = 1 个 CSS 像素），放不下（整屏的浮层、骨架，宽的楼层）就等比缩小到放得下，不裁掉内容。尺寸与位置的算法在
// styles/overview.css，这里只把包围盒的数字交给它。
import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { COMPONENT_GROUPS } from '../../data/contracts.js'
import type { NavIndexEntry } from '../../data/contracts.js'
import { statusLabel } from '../../data/status.js'
import { thumbnailBox, thumbnailUrl } from '../../data/thumbnails.js'
import { DocsHeading } from '../../layout/DocsHeading.js'

// 分组与组内排序由 data/contracts.ts 的 COMPONENT_GROUPS 定义（左侧目录共用）。契约是构建期数据，运行时不变，所以只算一次；
// 空分组不画
const OVERVIEW_GROUPS = COMPONENT_GROUPS.map((group) => ({ id: group.id, title: group.title, items: group.items() })).filter(
  (group) => group.items.length > 0,
)

/** 缩略图：浅色画布（没有描边）里是按包围盒裁出来的组件。包围盒的数字都是从截图里量出来的（见 scripts/thumbnails-plugin.ts），不是写死的数值；
 * img 带上原图宽高，图还没加载时版面就已经排好，加载完不跳动 */
function OverviewThumbnail({ name }: { name: string }) {
  const src = thumbnailUrl(name)
  const box = thumbnailBox(name)
  if (!src || !box) return null
  const crop = {
    '--thumb-content-x': box.x,
    '--thumb-content-y': box.y,
    '--thumb-content-width': box.width,
    '--thumb-content-height': box.height,
    '--thumb-image-width': box.imageWidth,
    // 内容的真实宽度：截图 1 像素就是 1 个 CSS 像素（截图像素比例 1:1，见 packages/ui/vitest-preset.ts）
    '--thumb-content-natural-width': `${box.width}px`,
  } as CSSProperties
  return (
    // 整屏（内容占满设备框）本身就是一块屏幕，画布不加留白（data-fills-screen，样式见 overview.css）
    <div className="docs-overview-thumb-canvas" data-fills-screen={box.fillsScreen ? '' : undefined}>
      <div className="docs-overview-thumb-crop" style={crop}>
        <img src={src} alt="" loading="lazy" width={box.imageWidth} height={box.imageHeight} />
      </div>
    </div>
  )
}

function OverviewCard({ contract }: { contract: NavIndexEntry }) {
  return (
    <Link to={`/components/${contract.name}`} className="docs-overview-card">
      <div className="docs-overview-thumb docs-border">
        <OverviewThumbnail name={contract.name} />
      </div>
      <div className="docs-overview-card-title">
        <span className="docs-text-card-title docs-fg">{contract.label}</span>
        <span className="docs-text-nav docs-fg-subtle">{contract.name}</span>
        {contract.status === 'draft' && <span className="docs-badge docs-text-badge">{statusLabel('draft')}</span>}
      </div>
    </Link>
  )
}

export function ComponentsOverview() {
  return (
    <div>
      <h1 className="docs-text-h1 docs-fg">全部组件</h1>
      <p className="docs-page-lead docs-text-body docs-fg-muted">设计系统的基础组件、业务组件、楼层和骨架，点卡片进入详情。</p>
      {OVERVIEW_GROUPS.map((group) => (
        <section key={group.id} className="docs-overview-section">
          <DocsHeading level={2} id={group.id} className="docs-text-h2 docs-fg">
            {group.title}
          </DocsHeading>
          <div className="docs-overview-grid">
            {group.items.map((c) => (
              <OverviewCard key={c.name} contract={c} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
