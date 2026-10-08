// 「复制为 Markdown」按钮：详情没加载完时 aria-disabled，点了不做任何事（P1-R11 允许的禁用态）。
// 图标是 Gravity UI 的 copy（HeroUI 的「Copy Markdown」同一个图标），复制成功后换成 check（跟进计划 F2）。
import { Check, Copy } from '@gravity-ui/icons'
import { isTemplateContract } from '../../data/contracts.js'
import type { NavIndexEntry } from '../../data/contracts.js'
import { useCopy } from '../../hooks/useCopy.js'
import { DocsIcon } from '../../icons/DocsIcon.js'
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
        <DocsIcon icon={state === 'done' ? Check : Copy} size={16} />
        {state === 'done' ? '已复制' : state === 'failed' ? '复制失败' : '复制为 Markdown'}
      </button>
      <CopyStatus state={state} />
    </>
  )
}
