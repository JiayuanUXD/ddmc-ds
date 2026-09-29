// 左侧分组目录：设计变量（十一个类别 + 组件值 + 普查与覆盖）＋ 按层分组的组件清单（基础组件/
// 业务组件/楼层与骨架，需求 3）＋ 页面清单。组件/楼层清单来自 @ddmc-ds/ui、@ddmc-ds/biz、
// @ddmc-ds/blocks 导出的 contracts（经 data/contracts.ts 的轻量入口，不拖入组件实现/antd-mobile，
// 见该文件注释）。
//
// 设计变量类别的中文名/展示顺序改从 data/token-categories.ts 的 TOKEN_CATEGORIES 派生（阶段 2
// 任务 7 修复轮 1，minor 3.1）：此前这里、TokensPage.tsx、TokenSearch.tsx 各自维护一份同样内容的
// Record/数组，见该文件的注释——特别是"为什么不放进 data/tokens.ts"那一段：Sidebar 是常驻外壳，
// 不能因为要拿这份类别标签列表就连带把整份 tokens.json 也拖进首屏。
import { vars } from '@ddmc-ds/tokens'
import type { Layer } from '@ddmc-ds/ui/contracts'
import type { ReactNode } from 'react'
import { NavLink } from 'react-router'
import { contractsByLayer } from '../data/contracts.js'
import { pageSummaries } from '../data/content.js'
import { TOKEN_CATEGORIES } from '../data/token-categories.js'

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

      <SidebarGroup title="质量">
        <NavLink to="/coverage" className={linkClassName}>
          覆盖率
        </NavLink>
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
