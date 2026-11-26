import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { Icon, OptionalPressable } from '@ddmc-ds/ui'
import { vars } from '@ddmc-ds/tokens'

interface HistoryExpansion {
  expanded: boolean
  onChange?: (payload: { expanded: boolean }) => void
}

/** 按实际换行截断，并为历史末尾的展开按钮预留位置。 */
function SearchTagRows({ children, history }: { children: ReactNode; history?: HistoryExpansion }) {
  const ref = useRef<HTMLDivElement>(null)
  const id = useId()
  const maxRows = history && !history.expanded ? 2 : 3
  const isHistory = Boolean(history)
  useLayoutEffect(() => {
    const root = ref.current
    if (!root) return
    const fit = () => {
      const toggle = root.querySelector<HTMLElement>('[data-search-history-toggle]')
      const tags = (Array.from(root.children) as HTMLElement[]).filter((tag) => tag !== toggle)
      tags.forEach((tag) => { tag.hidden = false })
      const tops = tags.map((tag) => tag.offsetTop)
      const rows = [...new Set(tops)].sort((a, b) => a - b)
      tags.forEach((tag, i) => { tag.hidden = rows.indexOf(tops[i]!) >= maxRows })
      if (toggle) {
        toggle.hidden = rows.length <= 2
        const lastTop = rows[Math.min(maxRows, rows.length) - 1] ?? 0
        const visible = tags.filter((tag) => !tag.hidden)
        while (!toggle.hidden && toggle.offsetTop > lastTop && visible.length) {
          visible.pop()!.hidden = true
        }
      }
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(root)
    document.fonts.ready.then(fit)
    return () => observer.disconnect()
  }, [children, maxRows, isHistory])
  return (
    <div
      ref={ref}
      id={id}
      data-search-history-tags={isHistory ? '' : undefined}
      data-search-discovery-tags={isHistory ? undefined : ''}
      className="relative flex flex-wrap gap-9 overflow-hidden px-9 pt-6"
      style={{ maxHeight: `calc((${vars.size['28']} + ${vars.space['9']}) * ${maxRows} - ${vars.space['9']} + ${vars.space['6']})` }}
    >
      {children}
      {history && (
        <OptionalPressable
          data-search-history-toggle=""
          aria-label={history.expanded ? '收起搜索历史' : '更多搜索历史'}
          aria-expanded={history.expanded}
          aria-controls={id}
          title={history.expanded ? '收起' : '更多'}
          onPress={history.onChange && (() => history.onChange?.({ expanded: !history.expanded }))}
          className="hit-area-min-y relative inline-flex h-28 w-28 shrink-0 items-center justify-center rounded-6 bg-page text-primary"
        >
          <Icon name={history.expanded ? 'Up 2' : 'Down 2'} size={16} />
        </OptionalPressable>
      )}
    </div>
  )
}

export function DiscoveryTags({ children }: { children: ReactNode }) {
  return <SearchTagRows>{children}</SearchTagRows>
}

export function HistoryTags({ children, expanded, onChange }: HistoryExpansion & { children: ReactNode }) {
  return <SearchTagRows history={{ expanded, onChange }}>{children}</SearchTagRows>
}
