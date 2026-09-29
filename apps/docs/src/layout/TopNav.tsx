// 顶部导航：品牌名 + 搜索入口（点击或 ⌘K / Ctrl+K 打开全站搜索）+ 四个入口（设计变量/组件/页面/覆盖率），
// 呼应架构方案 §7.2 的栏目划分（省去指南——还没有这些内容，加空链接没有意义）。右侧是深浅色切换（ThemeToggle）。
// 真正的分层浏览在 Sidebar，这里只给一个从任意页面都能回到各分区的快速入口。
// 阶段 4–5 修复波 Track 5.5（评审 I5）：覆盖率栏目此前缺失，现在有了真实页面，链接不再是空的。
import { vars } from '@ddmc-ds/tokens'
import { Link } from 'react-router'
import { allContracts } from '../data/contracts.js'
import { allPageNav } from '../data/pages.js'
import { ThemeToggle } from '../theme/ThemeToggle.js'
import { ShellIcon } from './ShellIcon.js'

export interface TopNavProps {
  /** 打开全站搜索（⌘K 弹窗），由外壳的 useSearchLauncher 提供 */
  onOpenSearch: () => void
}

export function TopNav({ onOpenSearch }: TopNavProps) {
  const firstContract = allContracts[0]
  const firstPage = allPageNav[0]

  return (
    <header
      className="flex shrink-0 items-center justify-between border-b docs-border docs-bg-surface px-32"
      style={{ height: vars.docs.topNavHeight }}
    >
      <Link to="/" className="type-header-16 docs-fg">
        叮咚设计系统 · 文档站
      </Link>
      <button type="button" className="docs-search-trigger docs-text-nav" onClick={onOpenSearch} aria-keyshortcuts="Meta+K Control+K">
        <ShellIcon name="Search" size={16} />
        <span className="flex-1 text-left">搜索</span>
        <kbd className="docs-kbd docs-text-nav">⌘K</kbd>
      </button>
      <nav className="flex items-center gap-24" aria-label="快速入口">
        <Link to="/tokens/color" className="type-standard-14 docs-fg-muted">
          设计变量
        </Link>
        {firstContract && (
          <Link to={`/components/${firstContract.name}`} className="type-standard-14 docs-fg-muted">
            组件
          </Link>
        )}
        {firstPage && (
          <Link to={`/pages/${firstPage.id}`} className="type-standard-14 docs-fg-muted">
            页面
          </Link>
        )}
        <Link to="/coverage" className="type-standard-14 docs-fg-muted">
          覆盖率
        </Link>
      </nav>
      <ThemeToggle />
    </header>
  )
}
