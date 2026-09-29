// 组件页头部（方案 §5.2）：中文名、英文名、状态；右上角「复制为 Markdown」；场景一句话；链接小标签。
import { Icon } from '@ddmc-ds/ui'
import { Link } from 'react-router'
import type { NavIndexEntry } from '../../data/contracts.js'
import { statusLabel } from '../../data/status.js'
import { useCopy } from '../../hooks/useCopy.js'
import type { ComponentDetail } from './ComponentPage.js'
import { CopyMarkdownButton } from './CopyMarkdownButton.js'
import { CopyStatus } from './CopyStatus.js'

export function figmaUrl(ref: { file: string; node: string }): string {
  return `https://www.figma.com/design/${ref.file}?node-id=${ref.node.replace(':', '-')}`
}

function CopySourceChip({ source }: { source: string }) {
  const { state, copy } = useCopy()
  return (
    <>
      <button type="button" className="docs-link-chip docs-text-label" title={source} onClick={() => void copy(source)}>
        <span aria-hidden="true">
          <Icon name="Document" size={16} />
        </span>
        {state === 'done' ? '已复制源码路径' : state === 'failed' ? '复制失败' : '源码'}
      </button>
      <CopyStatus state={state} doneText="已复制源码路径" />
    </>
  )
}

export function ComponentHeader({ nav, detail }: { nav: NavIndexEntry; detail: ComponentDetail | undefined }) {
  return (
    <header>
      <div className="docs-component-title-row">
        <div className="docs-component-title">
          <h1 className="docs-text-h1 docs-fg">{nav.label}</h1>
          <span className="docs-text-nav docs-fg-subtle">{nav.name}</span>
          <span className="docs-status-chip docs-text-badge" data-status={nav.status}>
            {statusLabel(nav.status)}
          </span>
        </div>
        <CopyMarkdownButton nav={nav} detail={detail} />
      </div>
      <p className="docs-page-lead docs-text-body docs-fg-muted">{nav.summary}</p>
      <div className="docs-link-chips">
        {nav.figma && (
          <a className="docs-link-chip docs-text-label" href={figmaUrl(nav.figma)} target="_blank" rel="noreferrer">
            <span aria-hidden="true">
              <Icon name="Link" size={16} />
            </span>
            Figma
          </a>
        )}
        <CopySourceChip source={nav.source} />
        {/* 用路由的 Link 而不是 <a href="#tokens">：地址栏里的 #tokens 由路由记下来，前进后退时由外壳的锚点滚动（useHashScroll）统一处理 */}
        <Link className="docs-link-chip docs-text-label" to="#tokens">
          设计变量
        </Link>
      </div>
    </header>
  )
}
