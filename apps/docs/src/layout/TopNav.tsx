// 顶部栏（方案 §3.1）：第一行站名与版本、搜索、深浅色；第二行栏目标签。HeroUI 顶部栏里与本项目
// 无关的元素（Pro 横幅、GitHub 星数、语言切换、Web/Native、AI 浮钮）不照搬。
import { Link, useLocation } from 'react-router'
import { dsVersion } from 'virtual:ddmc-nav-index'
import { ThemeToggle } from '../theme/ThemeToggle.js'
import { SECTIONS, sectionOf } from './sections.js'
import { ShellIcon } from './ShellIcon.js'

export interface TopNavProps {
  onOpenSearch: () => void
  /** 窄屏时打开左侧目录抽屉；不传就不显示菜单按钮 */
  onOpenMenu?: () => void
}

export function TopNav({ onOpenSearch, onOpenMenu }: TopNavProps) {
  const { pathname } = useLocation()
  const current = sectionOf(pathname)

  return (
    <header className="docs-header">
      <div className="docs-header-inner">
        <div className="docs-header-row">
          {onOpenMenu && (
            <button type="button" className="docs-icon-button" aria-label="打开目录" onClick={onOpenMenu}>
              <ShellIcon name="Burger" size={24} />
            </button>
          )}
          <Link to="/" className="docs-brand">
            <span className="docs-text-brand">叮咚设计系统</span>
            <span className="docs-text-label docs-fg-muted">v{dsVersion}</span>
          </Link>
          <div className="docs-header-center">
            <button type="button" className="docs-search-trigger docs-text-nav" onClick={onOpenSearch} aria-keyshortcuts="Meta+K Control+K">
              <ShellIcon name="Search" size={16} />
              <span className="flex-1 text-left">搜索</span>
              <kbd className="docs-kbd docs-text-nav">⌘K</kbd>
            </button>
          </div>
          <ThemeToggle />
        </div>
        <nav className="docs-tabs-row" aria-label="栏目">
          {SECTIONS.map((section) => (
            <Link key={section.key} to={section.to} className="docs-tab docs-text-label" aria-current={current?.key === section.key ? 'page' : undefined}>
              {section.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  )
}
