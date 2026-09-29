// 外壳布局：顶部导航 + 左侧分组目录 + 正文，参考 HeroUI 官网版式（架构方案 §7.2）。
// 正文列限制最大宽度并居中，两侧留白随窗口变宽自然增加——「生成留白」的最简单实现方式。
import { vars } from '@ddmc-ds/tokens'
import type { ReactNode } from 'react'
import { useSearchLauncher } from '../search/useSearchLauncher.js'
import { Sidebar } from './Sidebar.js'
import { TopNav } from './TopNav.js'

export interface ShellProps {
  children?: ReactNode
}

export function Shell({ children }: ShellProps) {
  const search = useSearchLauncher()
  return (
    <div className="flex min-h-screen flex-col docs-bg-muted">
      <TopNav onOpenSearch={search.open} />
      <div className="flex flex-1 items-stretch">
        <Sidebar />
        <main className="flex-1 px-32 py-32">
          <div className="mx-auto" style={{ maxWidth: vars.docs.contentMaxWidth }}>
            {children}
          </div>
        </main>
      </div>
      {search.element}
    </div>
  )
}
