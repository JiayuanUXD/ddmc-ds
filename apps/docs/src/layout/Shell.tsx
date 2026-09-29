// 外壳（方案 §3）：两行顶部栏 + 左侧分栏目录 + 正文 + 右侧本页目录，照 HeroUI 文档站版式。整页随窗口滚动，
// 顶部栏、侧边栏、本页目录吸顶。窄屏时左侧目录收进抽屉、隐藏本页目录，断点来自 docs.breakpoint-* 变量。
import { useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useLocation } from 'react-router'
import { useSearchLauncher } from '../search/useSearchLauncher.js'
import { Drawer } from './Drawer.js'
import { sectionOf } from './sections.js'
import { Sidebar } from './Sidebar.js'
import { Toc } from './Toc.js'
import { TopNav } from './TopNav.js'
import { useHashScroll } from './useHashScroll.js'
import { useMinWidth } from './useMinWidth.js'

export interface ShellProps {
  children?: ReactNode
}

export function Shell({ children }: ShellProps) {
  const { pathname } = useLocation()
  const wide = useMinWidth('--docs-breakpoint-sidebar')
  const showToc = useMinWidth('--docs-breakpoint-toc')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const closeDrawer = useCallback(() => setDrawerOpen(false), [])
  const search = useSearchLauncher()
  // 首页、未找到页不属于任何栏目；单页栏目（覆盖率，sidebar: false）也没有左侧目录
  const section = sectionOf(pathname)
  const hasSidebar = section !== undefined && section.sidebar !== false
  useHashScroll()

  useEffect(() => {
    setDrawerOpen(false)
  }, [pathname])

  return (
    <div className="docs-app">
      <TopNav onOpenSearch={search.open} onOpenMenu={!wide && hasSidebar ? () => setDrawerOpen(true) : undefined} />
      <div className="docs-layout">
        {wide && hasSidebar && (
          <aside className="docs-sidebar">
            <Sidebar />
          </aside>
        )}
        <main className="docs-article" data-docs-article>
          {children}
        </main>
        {showToc && <Toc />}
      </div>
      {!wide && hasSidebar && drawerOpen && (
        <Drawer onClose={closeDrawer}>
          <Sidebar onNavigate={closeDrawer} />
        </Drawer>
      )}
      {search.element}
    </div>
  )
}
