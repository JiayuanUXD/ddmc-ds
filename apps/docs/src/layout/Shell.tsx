// 外壳（方案 §3）：两行顶部栏 + 左侧分栏目录 + 正文 + 右侧本页目录，照 HeroUI 文档站版式。整页随窗口滚动，
// 顶部栏、侧边栏、本页目录吸顶。窄屏时左侧目录收进抽屉、隐藏本页目录，断点来自 docs.breakpoint-* 变量。
// 手机宽度（窄于 docs.breakpoint-compact，最终评审 I-1）在 .docs-app 上标 data-compact，紧凑版式全部写在样式表里
// （[data-compact] 选择器）：媒体查询里不能用 var()，断点只能由这里读出来再交给 CSS。
// 锚点（跟进计划 F4）：本页目录项与标题的 # 链接都带 data-docs-hash-link，这里统一拦下点击，用路由把 hash 写进地址（replace：
// 不整页跳转、不新增历史记录，补充说明裁定 1、2），滚动交给 useHashScroll；正文里没有 id 的标题由 useHeadingIds 补上，
// 不依赖本页目录是否显示。
import { useCallback, useEffect, useState } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useSearchLauncher } from '../search/useSearchLauncher.js'
import { useDocumentTitle } from './document-title.js'
import { Drawer } from './Drawer.js'
import { ensureHeadingIds } from './heading-ids.js'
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

/** 正文里没有 id 的标题一直有 id（按需加载的内容到了也补）：本页目录（≥ 1280 才有）不在时同样如此，#slug 深链接才跳得过去 */
function useHeadingIds(): void {
  useEffect(() => {
    const article = document.querySelector('[data-docs-article]')
    if (!article) return
    ensureHeadingIds(article)
    const observer = new MutationObserver(() => ensureHeadingIds(article))
    observer.observe(article, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [])
}

/** 点 data-docs-hash-link 的链接（本页目录项、标题的 # 链接）：用路由写入 hash（replace）。带修饰键（新标签页打开等）、不是左键、
 * 别处已经处理过的点击不管，交给浏览器 */
function useHashLinkClick(): (event: MouseEvent) => void {
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  return useCallback(
    (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const link = (event.target as Element).closest?.('a[data-docs-hash-link]')
      const hash = link?.getAttribute('href')
      if (!hash?.startsWith('#')) return
      event.preventDefault()
      navigate({ pathname, search, hash }, { replace: true })
    },
    [navigate, pathname, search],
  )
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
  // 未找到页不属于任何栏目（首页 `/` 已改成跳到「简介」）；单页栏目（覆盖率，sidebar: false）也没有左侧目录
  const section = sectionOf(pathname)
  const hasSidebar = section !== undefined && section.sidebar !== false
  useHashScroll()
  useHeadingIds()
  const onHashLinkClick = useHashLinkClick()
  useDocumentTitle(pathname)

  useEffect(() => {
    setDrawerOpen(false)
  }, [pathname])

  // 视口变宽后左侧目录直接显示，抽屉的状态也要收起——否则再缩窄时它会自己重新打开（还抢走焦点）
  useEffect(() => {
    if (wide) setDrawerOpen(false)
  }, [wide])

  return (
    <div className="docs-app" data-compact={compact ? '' : undefined} onClick={onHashLinkClick}>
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
