// 左侧分组目录：设计变量（5 个类别）＋ 按层分组的组件清单（基础组件/业务组件/楼层与骨架，需求 3）
// ＋ 页面清单。组件/楼层清单来自 @ddmc-ds/ui、@ddmc-ds/biz、@ddmc-ds/blocks 导出的 contracts。
import { vars } from '@ddmc-ds/tokens'
import type { Layer } from '@ddmc-ds/ui'
import type { ReactNode } from 'react'
import { NavLink } from 'react-router'
import { pageSummaries } from '../data/content.js'
import { contractsByLayer } from '../data/registry.js'

const TOKEN_CATEGORIES: { category: string; label: string }[] = [
  { category: 'color', label: '颜色' },
  { category: 'typography', label: '文字' },
  { category: 'spacing', label: '间距' },
  { category: 'radius', label: '圆角' },
  { category: 'shadow', label: '阴影' },
]

const LAYER_GROUPS: { layer: Layer; label: string }[] = [
  { layer: 'ui', label: '基础组件' },
  { layer: 'biz', label: '业务组件' },
  { layer: 'block', label: '楼层与骨架' },
]

function linkClassName({ isActive }: { isActive: boolean }): string {
  return isActive ? 'type-standard-14 text-brand' : 'type-standard-14 text-secondary'
}

function SidebarGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mb-24">
      <div className="mb-8 type-standard-11 text-tertiary">{title}</div>
      <div className="flex flex-col gap-6">{children}</div>
    </div>
  )
}

export function Sidebar() {
  return (
    <nav
      className="shrink-0 overflow-y-auto border-r border-default bg-card px-16 py-24"
      style={{ width: vars.docs.sidebarWidth }}
      aria-label="文档站导航"
    >
      <SidebarGroup title="设计变量">
        {TOKEN_CATEGORIES.map(({ category, label }) => (
          <NavLink key={category} to={`/tokens/${category}`} className={linkClassName}>
            {label}
          </NavLink>
        ))}
      </SidebarGroup>

      {LAYER_GROUPS.map(({ layer, label }) => {
        const contracts = contractsByLayer(layer)
        if (contracts.length === 0) return null
        return (
          <SidebarGroup key={layer} title={label}>
            {contracts.map((c) => (
              <NavLink key={c.name} to={`/components/${c.name}`} className={linkClassName}>
                {c.label}
              </NavLink>
            ))}
          </SidebarGroup>
        )
      })}

      {pageSummaries.length > 0 && (
        <SidebarGroup title="页面">
          {pageSummaries.map((p) => (
            <NavLink key={p.id} to={`/pages/${p.id}`} className={linkClassName}>
              {p.config.title}
            </NavLink>
          ))}
        </SidebarGroup>
      )}
    </nav>
  )
}
