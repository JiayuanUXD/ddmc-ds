// 左侧目录（方案 §3.2）：只列当前栏目的内容，当前项浅底圆角高亮（NavLink 自带 aria-current="page"）。
// 组件栏目最上面是「总览 > 全部组件」（只在总览页本身高亮，所以带 end），下面按 基础组件 / 业务组件 / 楼层 / 骨架
// 分组（分组定义在 data/contracts.ts 的 COMPONENT_GROUPS，组件总览页共用），组内按中文名排序；草稿组件带「草稿」小标记。
// 页面栏目同样以「总览 > 全部页面」开头，下面是每个页面。指南栏目按指南顺序列出每一篇。
// 快速入门栏目按 data/start-order.ts 分组列出文章，组里可以夹外链（「Figma」，新标签页打开设计稿）。
import { ArrowUpRightFromSquare } from '@gravity-ui/icons'
import type { ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router'
import { COMPONENT_GROUPS } from '../data/contracts.js'
import { allGuides } from '../data/guides.js'
import { allPageNav } from '../data/pages.js'
import { findStart } from '../data/start.js'
import { START_GROUPS } from '../data/start-order.js'
import { statusLabel } from '../data/status.js'
import { TOKEN_CATEGORIES } from '../data/token-categories.js'
import { DocsIcon } from '../icons/DocsIcon.js'
import { prefetchRoute } from './route-loaders.js'
import { sectionOf } from './sections.js'

export interface SidebarProps {
  /** 抽屉里点了目录项后关闭抽屉 */
  onNavigate?: () => void
}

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
    <NavLink
      to={to}
      end={end}
      className="docs-nav-link docs-text-nav"
      onClick={onNavigate}
      onPointerEnter={() => prefetchRoute(to)}
      onFocus={() => prefetchRoute(to)}
    >
      {children}
    </NavLink>
  )
}

export function Sidebar({ onNavigate }: SidebarProps) {
  const { pathname } = useLocation()
  const section = sectionOf(pathname)
  // 未找到页不属于任何栏目（首页 `/` 已改成跳到「简介」）；单页栏目（覆盖率）没有目录——不能只靠外壳拦着，挂到 /coverage 上也不出空导航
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
              <Group key={group.id} title={group.title}>
                {items.map((c) => (
                  // 「草稿」小标记紧跟在名称后面（照 HeroUI 目录里 New / Updated 标记的位置，最终评审 M8），不靠右对齐
                  <Item key={c.name} to={`/components/${c.name}`} onNavigate={onNavigate}>
                    <span>{c.label}</span>
                    {c.status === 'draft' && <span className="docs-badge docs-text-badge">{statusLabel('draft')}</span>}
                  </Item>
                ))}
              </Group>
            )
          })}
        </>
      )}
      {section.key === 'pages' && (
        <>
          <Group title="总览">
            <Item to="/pages" end onNavigate={onNavigate}>
              全部页面
            </Item>
          </Group>
          <Group title="页面">
            {allPageNav.map((p) => (
              <Item key={p.id} to={`/pages/${p.id}`} onNavigate={onNavigate}>
                {p.title}
              </Item>
            ))}
          </Group>
        </>
      )}
      {section.key === 'guides' && (
        <Group title="指南">
          {allGuides.map((g) => (
            <Item key={g.slug} to={`/guides/${g.slug}`} onNavigate={onNavigate}>
              {g.title}
            </Item>
          ))}
        </Group>
      )}
      {section.key === 'start' &&
        START_GROUPS.map((group) => (
          <Group key={group.title} title={group.title}>
            {group.items.map((item) =>
              'slug' in item ? (
                <Item key={item.slug} to={`/start/${item.slug}`} onNavigate={onNavigate}>
                  {findStart(item.slug)?.title ?? item.slug}
                </Item>
              ) : (
                // 外链（设计稿的 UI Kits 文件）：新标签页打开，图标提示它会离开本站；读屏读出「在新标签页打开」
                <a
                  key={item.external}
                  className="docs-nav-link docs-text-nav"
                  href={item.external}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`${item.label}（在新标签页打开）`}
                  onClick={onNavigate}
                >
                  <span>{item.label}</span>
                  <DocsIcon icon={ArrowUpRightFromSquare} size={16} />
                </a>
              ),
            )}
          </Group>
        ))}
    </nav>
  )
}
