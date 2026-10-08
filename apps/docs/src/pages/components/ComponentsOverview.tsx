// 组件总览（方案 §5.1）：照 HeroUI「All Components」——按分组排卡片，卡片上方缩略图、下方名称。
// 缩略图是截图基准图，按需加载（loading="lazy"），不给每张卡片开 iframe；它只是名称旁边的装饰图，alt 留空。
import { Link } from 'react-router'
import { COMPONENT_GROUPS } from '../../data/contracts.js'
import type { NavIndexEntry } from '../../data/contracts.js'
import { statusLabel } from '../../data/status.js'
import { thumbnailUrl } from '../../data/thumbnails.js'
import { DocsHeading } from '../../layout/DocsHeading.js'

// 分组与组内排序由 data/contracts.ts 的 COMPONENT_GROUPS 定义（左侧目录共用）。契约是构建期数据，运行时不变，所以只算一次；
// 空分组不画
const OVERVIEW_GROUPS = COMPONENT_GROUPS.map((group) => ({ id: group.id, title: group.title, items: group.items() })).filter(
  (group) => group.items.length > 0,
)

function OverviewCard({ contract }: { contract: NavIndexEntry }) {
  const src = thumbnailUrl(contract.name)
  return (
    <Link to={`/components/${contract.name}`} className="docs-overview-card">
      <div className="docs-overview-thumb docs-border">{src && <img src={src} alt="" loading="lazy" />}</div>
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
