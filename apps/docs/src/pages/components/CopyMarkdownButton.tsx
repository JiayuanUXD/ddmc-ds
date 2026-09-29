// 「复制为 Markdown」按钮：详情没加载完时 aria-disabled，点了不做任何事（P1-R11 允许的禁用态）。
import { Icon } from '@ddmc-ds/ui'
import { isTemplateContract } from '../../data/contracts.js'
import type { NavIndexEntry } from '../../data/contracts.js'
import { useCopy } from '../../hooks/useCopy.js'
import { buildComponentMarkdown, markdownInputFrom } from './component-markdown.js'
import type { ComponentDetail } from './ComponentPage.js'
import { CopyStatus } from './CopyStatus.js'

export function CopyMarkdownButton({ nav, detail }: { nav: NavIndexEntry; detail: ComponentDetail | undefined }) {
  const { state, copy } = useCopy()
  const onClick = () => {
    if (!detail) return
    // 先拼好再复制：拼的时候出错是程序错误，要照常抛出来（评审 I2）；useCopy 只接剪贴板这一步的失败
    void copy(buildComponentMarkdown(markdownInputFrom(nav, detail, { isTemplate: isTemplateContract(nav.name) })))
  }
  return (
    <>
      <button type="button" className="docs-pill-button docs-text-label" aria-disabled={detail === undefined} onClick={onClick}>
        <span aria-hidden="true">
          <Icon name="Copy" size={16} />
        </span>
        {state === 'done' ? '已复制' : state === 'failed' ? '复制失败' : '复制为 Markdown'}
      </button>
      <CopyStatus state={state} />
    </>
  )
}
