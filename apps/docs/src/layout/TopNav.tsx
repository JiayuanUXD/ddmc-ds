// 顶部导航：品牌名 + 三个入口（设计变量/组件/页面），呼应架构方案 §7.2 的栏目划分（省去指南/覆盖率/
// 搜索——阶段 1 的最小文档站没有这些内容，加空链接没有意义）。右侧是深浅色切换（ThemeToggle）。
// 真正的分层浏览在 Sidebar，这里只给一个从任意页面都能回到三大分区的快速入口。
import { vars } from '@ddmc-ds/tokens'
import { Link } from 'react-router'
import { allContracts } from '../data/contracts.js'
import { pageSummaries } from '../data/content.js'
import { ThemeToggle } from '../theme/ThemeToggle.js'

export function TopNav() {
  const firstContract = allContracts[0]
  const firstPage = pageSummaries[0]

  return (
    <header
      className="flex shrink-0 items-center justify-between border-b docs-border docs-bg-surface px-32"
      style={{ height: vars.docs.topNavHeight }}
    >
      <Link to="/" className="type-header-16 docs-fg">
        叮咚设计系统 · 文档站
      </Link>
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
      </nav>
      <ThemeToggle />
    </header>
  )
}
