// 左侧目录（方案 §3.2）：只列当前栏目的内容，当前项浅底圆角高亮（NavLink 自带 aria-current="page"）。
// 组件栏目最上面是「总览 > 全部组件」（只在总览页本身高亮，所以带 end），下面按 基础组件 / 业务组件 / 楼层 / 骨架
// 分组，组内按中文名排序；草稿组件带「草稿」小标记。
import type { ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router'
import { contractsByLayer, isTemplateContract } from '../data/contracts.js'
import type { NavIndexEntry } from '../data/contracts.js'
import { allPageNav } from '../data/pages.js'
import { statusLabel } from '../data/status.js'
import { TOKEN_CATEGORIES } from '../data/token-categories.js'
import { sectionOf } from './sections.js'

export interface SidebarProps {
  /** 抽屉里点了目录项后关闭抽屉 */
  onNavigate?: () => void
}

const COMPONENT_GROUPS: { title: string; items: () => NavIndexEntry[] }[] = [
  { title: '基础组件', items: () => contractsByLayer('ui') },
  { title: '业务组件', items: () => contractsByLayer('biz') },
  { title: '楼层', items: () => contractsByLayer('block').filter((c) => !isTemplateContract(c.name)) },
  { title: '骨架', items: () => contractsByLayer('block').filter((c) => isTemplateContract(c.name)) },
]

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <div className="docs-sidebar-group-title docs-text-label">{title}</div>
      <div className="docs-sidebar-list">{children}</div>
    </div>
  )
}

function Item({ to, end, onNavigate, children }: { to: string; end?: boolean; onNavigate?: () => void; children: ReactNode }) {
  return (
    <NavLink to={to} end={end} className="docs-nav-link docs-text-nav" onClick={onNavigate}>
      {children}
    </NavLink>
  )
}

export function Sidebar({ onNavigate }: SidebarProps) {
  const { pathname } = useLocation()
  const section = sectionOf(pathname)
  // 首页、未找到页不属于任何栏目；单页栏目（覆盖率）没有目录——不能只靠外壳拦着，挂到 /coverage 上也不出空导航
  if (!section || section.sidebar === false) return null

  return (
    <nav aria-label={`${section.label}目录`}>
      {section.key === 'tokens' && (
        <Group title="设计变量">
          {TOKEN_CATEGORIES.map(({ category, label }) => (
            <Item key={category} to={`/tokens/${category}`} onNavigate={onNavigate}>
              {label}
            </Item>
          ))}
        </Group>
      )}
      {section.key === 'components' && (
        <>
          <Group title="总览">
            <Item to="/components" end onNavigate={onNavigate}>
              全部组件
            </Item>
          </Group>
          {COMPONENT_GROUPS.map((group) => {
            const items = group.items()
            if (items.length === 0) return null
            return (
              <Group key={group.title} title={group.title}>
                {items.map((c) => (
                  <Item key={c.name} to={`/components/${c.name}`} onNavigate={onNavigate}>
                    <span className="flex-1">{c.label}</span>
                    {c.status === 'draft' && <span className="docs-badge docs-text-badge">{statusLabel('draft')}</span>}
                  </Item>
                ))}
              </Group>
            )
          })}
        </>
      )}
      {section.key === 'pages' && (
        <Group title="页面">
          {allPageNav.map((p) => (
            <Item key={p.id} to={`/pages/${p.id}`} onNavigate={onNavigate}>
              {p.title}
            </Item>
          ))}
        </Group>
      )}
    </nav>
  )
}
