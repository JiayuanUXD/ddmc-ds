// 组件总览（方案 §5.1）：照 HeroUI「All Components」——按分组排卡片，卡片上方缩略图、下方名称。
// 缩略图是截图基准图，按需加载（loading="lazy"），不给每张卡片开 iframe。
import { vars } from '@ddmc-ds/tokens'
import { Link } from 'react-router'
import { allContracts, isTemplateContract } from '../../data/contracts.js'
import type { NavIndexEntry } from '../../data/contracts.js'
import { statusLabel } from '../../data/status.js'
import { thumbnailUrl } from '../../data/thumbnails.js'

const GROUPS: { id: string; title: string; match: (c: NavIndexEntry) => boolean }[] = [
  { id: 'group-ui', title: '基础组件', match: (c) => c.layer === 'ui' },
  { id: 'group-biz', title: '业务组件', match: (c) => c.layer === 'biz' },
  { id: 'group-block', title: '楼层', match: (c) => c.layer === 'block' && !isTemplateContract(c.name) },
  { id: 'group-template', title: '骨架', match: (c) => isTemplateContract(c.name) },
]

function byLabel(a: NavIndexEntry, b: NavIndexEntry): number {
  return a.label.localeCompare(b.label, 'zh-Hans-CN')
}

function OverviewCard({ contract }: { contract: NavIndexEntry }) {
  const src = thumbnailUrl(contract.name)
  return (
    <Link to={`/components/${contract.name}`} className="docs-overview-card">
      <div className="docs-overview-thumb docs-border">{src && <img src={src} alt={`${contract.label}示例截图`} loading="lazy" />}</div>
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
      {GROUPS.map((group) => {
        const items = allContracts.filter(group.match).sort(byLabel)
        if (items.length === 0) return null
        return (
          <section key={group.id} className="docs-overview-section">
            <h2 id={group.id} className="docs-text-h2 docs-fg">
              {group.title}
            </h2>
            <div className="grid grid-cols-3 gap-x-16" style={{ rowGap: vars.docs.overviewGridRowGap }}>
              {items.map((c) => (
                <OverviewCard key={c.name} contract={c} />
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
