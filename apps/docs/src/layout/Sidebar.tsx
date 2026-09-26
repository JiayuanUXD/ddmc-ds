// 左侧分组目录：设计变量（十一个类别 + 普查与覆盖）＋ 按层分组的组件清单（基础组件/业务组件/
// 楼层与骨架，需求 3）＋ 页面清单。组件/楼层清单来自 @ddmc-ds/ui、@ddmc-ds/biz、@ddmc-ds/blocks
// 导出的 contracts（经 data/contracts.ts 的轻量入口，不拖入组件实现/antd-mobile，见该文件注释）。
import { vars } from '@ddmc-ds/tokens'
import type { Layer } from '@ddmc-ds/ui/contracts'
import type { ReactNode } from 'react'
import { NavLink } from 'react-router'
import { contractsByLayer } from '../data/contracts.js'
import { pageSummaries } from '../data/content.js'

// 与 TokensPage.tsx 的 CATEGORY_LABELS 是同一份类别集合（阶段 2 任务 7 需求 1：颜色/文字/间距/
// 尺寸/圆角/阴影/透明度/层级/模糊/动效/版式十一个类别，外加「普查与覆盖」页），两处分别维护——
// 一份是路由分发用的 Record（TokensPage），一份是带展示顺序的数组（这里，侧边栏要按固定顺序
// 展示分组链接）；变更类别时需要同步改两处。
const TOKEN_CATEGORIES: { category: string; label: string }[] = [
  { category: 'color', label: '颜色' },
  { category: 'typography', label: '文字' },
  { category: 'spacing', label: '间距' },
  { category: 'size', label: '尺寸' },
  { category: 'radius', label: '圆角' },
  { category: 'shadow', label: '阴影' },
  { category: 'opacity', label: '透明度' },
  { category: 'z', label: '层级' },
  { category: 'blur', label: '模糊' },
  { category: 'motion', label: '动效' },
  { category: 'layout', label: '版式' },
  { category: 'coverage', label: '普查与覆盖' },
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
