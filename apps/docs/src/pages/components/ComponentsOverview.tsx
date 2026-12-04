// 组件总览（方案 §5.1）：照 HeroUI「All Components」——按分组排卡片，卡片上方缩略图、下方名称。
// 缩略图是图片，按需加载（loading="lazy"），不给每张卡片开 iframe；它只是名称旁边的装饰图，alt 留空。
// 组件在缩略区里水平、垂直居中（设计负责人 2026-10-09，参照 HeroUI 的组件总览卡片）；同日第二次调整：缩略图要清晰、组件外围不要白色背景——
// 缩略图改成 pnpm docs:thumbnails 按 docs.overview-thumbnail-density 的像素密度生成的透明背景、裁到组件本身的图（data/thumbnails.ts），直接放在缩略区里，外面没有画布。
// 放得下就按真实尺寸，放不下（ImageViewer 这样的整屏组件、骨架，宽的楼层）就等比缩小到放得下，不裁掉内容。尺寸算法在 styles/overview.css，这里只把组件的真实尺寸交给它。
// 组件暗黑模式 D5：深色外壳里换成暗色缩略图（同一套生成，透明背景，组件按暗色取值渲染）。按外壳当前的主题只放一套的地址，另一套不请求，切换主题时才请求。
import type { CSSProperties } from 'react'
import { Link, useSearchParams } from 'react-router'
import { COMPONENT_GROUPS } from '../../data/contracts.js'
import type { NavIndexEntry } from '../../data/contracts.js'
import { statusLabel } from '../../data/status.js'
import { thumbnailOf } from '../../data/thumbnails.js'
import { DocsHeading } from '../../layout/DocsHeading.js'
import type { ResolvedTheme } from '../../theme/theme.js'
import { useDocsTheme } from '../../theme/useDocsTheme.js'
import { DraftOverviewPreview } from './DraftOverviewPreview.js'

// 分组与组内排序由 data/contracts.ts 的 COMPONENT_GROUPS 定义（左侧目录共用）。契约是构建期数据，运行时不变，所以只算一次；
// 空分组不画
const OVERVIEW_GROUPS = COMPONENT_GROUPS.map((group) => ({ id: group.id, title: group.title, items: group.items() })).filter(
  (group) => group.items.length > 0,
)

/** 缩略图：透明背景、只有组件本身的图，直接放在缩略区里（没有画布）。组件的真实尺寸来自生成缩略图时量的结果（data/thumbnails.ts），不是写死的数值；
 * img 带上真实尺寸的宽高，图还没加载时版面就已经排好，加载完不跳动 */
function OverviewThumbnail({ name, theme }: { name: string; theme: ResolvedTheme }) {
  const thumbnail = thumbnailOf(name, theme)
  if (!thumbnail) return null
  const size = {
    '--thumb-width': thumbnail.width,
    '--thumb-height': thumbnail.height,
    // 组件的真实宽度（CSS 像素）：放得下时就按它显示，不放大
    '--thumb-natural-width': `${thumbnail.width}px`,
  } as CSSProperties
  return (
    // 整屏（内容占满设备框）本身就是一块屏幕，四周不另加留白（data-fills-screen，样式见 overview.css）
    <img
      className="docs-overview-thumb-image"
      src={thumbnail.src}
      alt=""
      loading="lazy"
      decoding="async"
      width={thumbnail.width}
      height={thumbnail.height}
      data-fills-screen={thumbnail.fillsScreen ? '' : undefined}
      style={size}
    />
  )
}

function OverviewCard({ contract, theme }: { contract: NavIndexEntry; theme: ResolvedTheme }) {
  return (
    <Link to={`/components/${contract.name}`} className="docs-overview-card">
      <div className="docs-overview-thumb docs-border">
        {contract.status === 'draft' && !thumbnailOf(contract.name, theme)
          ? <DraftOverviewPreview name={contract.name} source={contract.source} theme={theme}/>
          : <OverviewThumbnail name={contract.name} theme={theme} />}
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
  // 外壳当前的深浅色：整页读一次，交给每张卡片
  const theme = useDocsTheme()
  const [params] = useSearchParams()
  const paymentOnly = params.get('collection') === 'payment'
  const groups = paymentOnly ? OVERVIEW_GROUPS.map(group => ({...group,items:group.items.filter(item => item.source.includes('/payment-'))})).filter(group => group.items.length) : OVERVIEW_GROUPS
  return (
    <div>
      <h1 className="docs-text-h1 docs-fg">{paymentOnly ? '支付结果业务组件' : '全部组件'}</h1>
      <p className="docs-page-lead docs-text-body docs-fg-muted">{paymentOnly ? '按场景背景、支付头部、按钮区域与购后运营模块拆分，点击卡片检查各场景、参数和使用规则。' : '设计系统的基础组件、业务组件、楼层和骨架，点卡片进入详情。'}</p>
      {groups.map((group) => (
        <section key={group.id} className="docs-overview-section">
          <DocsHeading level={2} id={group.id} className="docs-text-h2 docs-fg">
            {group.title}
          </DocsHeading>
          <div className="docs-overview-grid">
            {group.items.map((c) => (
              <OverviewCard key={c.name} contract={c} theme={theme} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
