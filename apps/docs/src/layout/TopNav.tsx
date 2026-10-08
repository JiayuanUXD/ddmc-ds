// 顶部栏（方案 §3.1）：第一行站名与版本、搜索、深浅色；第二行栏目标签。HeroUI 顶部栏里与本项目
// 无关的元素（Pro 横幅、GitHub 星数、语言切换、Web/Native、AI 浮钮）不照搬。
import { PanelLeft, Search } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { dsVersion } from 'virtual:ddmc-nav-index'
import { DocsIcon } from '../icons/DocsIcon.js'
import { ThemeToggle } from '../theme/ThemeToggle.js'
import { SECTIONS, sectionOf } from './sections.js'

export interface TopNavProps {
  onOpenSearch: () => void
  /** 窄屏时打开左侧目录抽屉；不传就不显示菜单按钮 */
  onOpenMenu?: () => void
  /** 抽屉现在是否开着，菜单按钮的 aria-expanded 跟着它 */
  menuOpen?: boolean
}

export function TopNav({ onOpenSearch, onOpenMenu, menuOpen = false }: TopNavProps) {
  const { pathname } = useLocation()
  const current = sectionOf(pathname)

  return (
    <header className="docs-header">
      <div className="docs-header-inner">
        <div className="docs-header-row">
          {onOpenMenu && (
            <button
              type="button"
              className="docs-icon-button"
              aria-label="打开目录"
              aria-haspopup="dialog"
              aria-expanded={menuOpen}
              onClick={onOpenMenu}
            >
              <DocsIcon icon={PanelLeft} size={18} />
            </button>
          )}
          <Link to="/" className="docs-brand">
            <span className="docs-brand-name docs-text-brand">叮咚设计系统</span>
            <span className="docs-brand-version docs-text-label docs-fg-muted">v{dsVersion}</span>
          </Link>
          <div className="docs-header-center">
            {/* 可访问名称固定是「搜索」（aria-label）：紧凑模式（手机宽度）下文字和快捷键提示都藏起来、只留图标，名称不能跟着没了；
                快捷键由 aria-keyshortcuts 说明 */}
            <button
              type="button"
              className="docs-search-trigger docs-text-nav"
              aria-label="搜索"
              onClick={onOpenSearch}
              aria-keyshortcuts="Meta+K Control+K"
            >
              <DocsIcon icon={Search} size={16} />
              <span className="docs-search-trigger-label flex-1 text-left">搜索</span>
              <kbd className="docs-kbd docs-text-nav">⌘K</kbd>
            </button>
          </div>
          <ThemeToggle />
        </div>
        <nav className="docs-tabs-row" aria-label="栏目">
          {SECTIONS.map((section) => (
            // 标签指向各栏目的入口页，不是「当前页面」本身（在 /components/Button 上，「组件」标签指向总览页 /components）：
            // 用 aria-current="true" 表示「当前栏目」，不用 "page"。左侧目录里的 NavLink 才是真正的当前页面（"page"）。
            <Link key={section.key} to={section.to} className="docs-tab docs-text-label" aria-current={current?.key === section.key ? 'true' : undefined}>
              {section.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  )
}
