// 「复制为 Markdown」按钮：详情没加载完时 aria-disabled，点了不做任何事（P1-R11 允许的禁用态）。
import { Icon } from '@ddmc-ds/ui'
import { useState } from 'react'
import type { NavIndexEntry } from '../../data/contracts.js'
import { buildComponentMarkdown, markdownInputFrom } from './component-markdown.js'
import type { ComponentDetail } from './ComponentPage.js'

export function CopyMarkdownButton({ nav, detail }: { nav: NavIndexEntry; detail: ComponentDetail | undefined }) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle')
  const copy = async () => {
    if (!detail) return
    try {
      await navigator.clipboard.writeText(buildComponentMarkdown(markdownInputFrom(nav, detail)))
      setState('done')
    } catch {
      setState('failed')
    }
  }
  return (
    <button type="button" className="docs-pill-button docs-text-label" aria-disabled={detail === undefined} onClick={() => void copy()}>
      <span aria-hidden="true">
        <Icon name="Copy" size={16} />
      </span>
      {state === 'done' ? '已复制' : state === 'failed' ? '复制失败' : '复制为 Markdown'}
    </button>
  )
}
