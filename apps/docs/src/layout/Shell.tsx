// 外壳（方案 §3）：两行顶部栏 + 左侧分栏目录 + 正文 + 右侧本页目录，照 HeroUI 文档站版式。整页随窗口滚动，
// 顶部栏、侧边栏、本页目录吸顶。窄屏时左侧目录收进抽屉、隐藏本页目录，断点来自 docs.breakpoint-* 变量。
// 手机宽度（窄于 docs.breakpoint-compact，最终评审 I-1）在 .docs-app 上标 data-compact，紧凑版式全部写在样式表里
// （[data-compact] 选择器）：媒体查询里不能用 var()，断点只能由这里读出来再交给 CSS。
import { useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useLocation } from 'react-router'
import { useSearchLauncher } from '../search/useSearchLauncher.js'
import { useDocumentTitle } from './document-title.js'
import { Drawer } from './Drawer.js'
import { NOTICES_HREF } from './notices.js'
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
  const compact = !useMinWidth('--docs-breakpoint-compact')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const openDrawer = useCallback(() => setDrawerOpen(true), [])
  const closeDrawer = useCallback(() => setDrawerOpen(false), [])
  const search = useSearchLauncher()
  // 首页、未找到页不属于任何栏目；单页栏目（覆盖率，sidebar: false）也没有左侧目录
  const section = sectionOf(pathname)
  const hasSidebar = section !== undefined && section.sidebar !== false
  useHashScroll()
  useDocumentTitle(pathname)

  useEffect(() => {
    setDrawerOpen(false)
  }, [pathname])

  // 视口变宽后左侧目录直接显示，抽屉的状态也要收起——否则再缩窄时它会自己重新打开（还抢走焦点）
  useEffect(() => {
    if (wide) setDrawerOpen(false)
  }, [wide])

  return (
    <div className="docs-app" data-compact={compact ? '' : undefined}>
      <TopNav onOpenSearch={search.open} onOpenMenu={!wide && hasSidebar ? openDrawer : undefined} menuOpen={drawerOpen} />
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
      {/* 页脚：只有一个指向第三方许可声明的链接（构建时生成，见 scripts/third-party-notices.ts）。新标签页打开，它是一份纯文本文件 */}
      <footer className="docs-footer">
        <a className="docs-footer-link docs-text-nav" href={NOTICES_HREF} target="_blank" rel="noreferrer">
          第三方许可声明
        </a>
      </footer>
      {!wide && hasSidebar && drawerOpen && (
        <Drawer onClose={closeDrawer}>
          <Sidebar onNavigate={closeDrawer} />
        </Drawer>
      )}
      {search.element}
    </div>
  )
}
