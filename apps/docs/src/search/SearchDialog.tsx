// 搜索弹窗（方案 §6）：原生 <dialog> + 组合框模式——焦点始终在输入框里，上下键移动选中项，回车跳转，
// Esc 或点遮罩关闭。结果按分组展示，分组按组内最高分排序。输入为空时显示「最近搜索」。
import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useNavigate } from 'react-router'
import { searchDocs } from 'virtual:ddmc-search-index'
import { ShellIcon } from '../layout/ShellIcon.js'
import { pushRecent, readRecent } from './recent.js'
import { groupHits, highlightParts, search, SEARCH_GROUP_LABELS } from './search-core.js'
import type { SearchDoc } from './search-core.js'

export interface SearchDialogProps {
  onClose: () => void
}

interface ResultSection {
  title: string
  docs: SearchDoc[]
}

export function SearchDialog({ onClose }: SearchDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const resultsRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [recent, setRecent] = useState<SearchDoc[]>(readRecent)
  const trimmed = query.trim()

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  const sections = useMemo<ResultSection[]>(() => {
    if (!trimmed) return recent.length > 0 ? [{ title: '最近搜索', docs: recent }] : []
    return groupHits(search(searchDocs, trimmed)).map((g) => ({ title: SEARCH_GROUP_LABELS[g.group], docs: g.hits.map((h) => h.doc) }))
  }, [trimmed, recent])
  const flat = sections.flatMap((s) => s.docs)

  const close = () => {
    dialogRef.current?.close()
    onClose()
  }
  const choose = (doc: SearchDoc) => {
    setRecent(pushRecent(doc))
    close()
    navigate(doc.href)
  }

  // 焦点始终留在输入框里，浏览器不会替我们滚动 aria-activedescendant 指向的选项：
  // 键盘移动选中项时，要自己把它滚进结果列表的可见范围（搜「按钮」有 40 条，一屏放不下）。
  const moveActive = (next: number) => {
    setActiveIndex(next)
    resultsRef.current?.querySelector(`#docs-search-option-${next}`)?.scrollIntoView({ block: 'nearest' })
  }

  const onKeyDown = (event: ReactKeyboardEvent) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      moveActive(Math.min(activeIndex + 1, flat.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      moveActive(Math.max(activeIndex - 1, 0))
    } else if (event.key === 'Enter') {
      const doc = flat[activeIndex]
      if (doc) {
        event.preventDefault()
        choose(doc)
      }
    }
  }

  let offset = 0
  return (
    <dialog
      ref={dialogRef}
      className="docs-search-dialog"
      aria-label="搜索文档"
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) close()
      }}
    >
      <div className="docs-search-panel" onKeyDown={onKeyDown}>
        <div className="docs-search-input-row">
          <ShellIcon name="Search" size={24} />
          <input
            className="docs-search-input docs-text-search-input"
            role="combobox"
            aria-expanded="true"
            aria-controls="docs-search-results"
            aria-autocomplete="list"
            aria-activedescendant={flat[activeIndex] ? `docs-search-option-${activeIndex}` : undefined}
            placeholder="搜索组件、设计变量、页面、指南"
            value={query}
            autoFocus
            onChange={(event) => {
              setQuery(event.target.value)
              setActiveIndex(0)
              // 换了搜索词，选中项回到第一条，列表也要回到顶部，否则第一条可能还留在滚动位置之外
              resultsRef.current?.scrollTo({ top: 0 })
            }}
          />
          <kbd className="docs-kbd docs-text-nav">Esc</kbd>
        </div>
        <div ref={resultsRef} id="docs-search-results" role="listbox" aria-label="搜索结果" className="docs-search-results">
          {sections.length === 0 && (
            <p className="docs-search-empty docs-text-nav docs-fg-muted">{trimmed ? `没有找到「${trimmed}」相关的内容` : '输入关键词开始搜索'}</p>
          )}
          {sections.map((section) => {
            const start = offset
            offset += section.docs.length
            return (
              <div key={section.title} role="group" aria-label={section.title}>
                <div className="docs-search-group-title docs-text-label">{section.title}</div>
                {section.docs.map((doc, i) => {
                  const index = start + i
                  return (
                    <div
                      key={doc.href}
                      id={`docs-search-option-${index}`}
                      role="option"
                      aria-selected={index === activeIndex}
                      className="docs-search-option"
                      onMouseMove={() => setActiveIndex(index)}
                      onClick={() => choose(doc)}
                    >
                      <span className="docs-text-nav docs-fg">
                        {highlightParts(doc.title, trimmed).map((part, k) =>
                          part.hit ? (
                            <mark key={k} className="docs-search-mark">
                              {part.text}
                            </mark>
                          ) : (
                            <span key={k}>{part.text}</span>
                          ),
                        )}
                      </span>
                      <span className="docs-text-toc docs-fg-muted">{doc.subtitle}</span>
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
    </dialog>
  )
}
