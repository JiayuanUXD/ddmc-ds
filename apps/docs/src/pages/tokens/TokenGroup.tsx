// 变量页的分组折叠：用原生 details/summary，键盘可操作，收起时内容不参与渲染与布局。
import type { ReactNode } from 'react'

export function TokenGroup({
  title,
  count,
  defaultOpen = false,
  children,
}: {
  title: string
  count: number
  defaultOpen?: boolean
  children: ReactNode
}) {
  return (
    <details className="docs-token-group" open={defaultOpen}>
      <summary className="flex cursor-pointer select-none items-center gap-8 py-4 type-standard-12 docs-fg-subtle">
        <span>{title}</span>
        <span aria-hidden="true">·</span>
        <span>{count} 项</span>
      </summary>
      <div className="pt-4">{children}</div>
    </details>
  )
}
