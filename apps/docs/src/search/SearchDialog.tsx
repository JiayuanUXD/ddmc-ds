// 搜索弹窗（方案 §6）：原生 <dialog> + 组合框模式——焦点始终在输入框里，上下键移动选中项，回车跳转，
// Esc 或点遮罩关闭。结果按分组展示，分组按组内最高分排序。输入为空时显示「最近搜索」。
import { Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useNavigate } from 'react-router'
import { searchDocs } from 'virtual:ddmc-search-index'
import { DocsIcon } from '../icons/DocsIcon.js'
import { pushRecent, readRecent } from './recent.js'
import { groupHits, highlightParts, search, SEARCH_GROUP_LABELS, valueHits } from './search-core.js'
import type { SearchDoc, ValueHit } from './search-core.js'

export interface SearchDialogProps {
  onClose: () => void
}

interface ResultSection {
  title: string
  docs: SearchDoc[]
}

/** 标出文字里命中搜索词的部分（方案 §6「匹配到的文字加高亮」）。标题（中文名）与副标题（英文名、设计变量路径、页面 id）
 * 都走它：工程师多半搜英文或路径，命中在副标题里（最终评审 M3） */
function Highlighted({ text, query }: { text: string; query: string }) {
  return highlightParts(text, query).map((part, k) =>
    part.hit ? (
      <mark key={k} className="docs-search-mark">
        {part.text}
      </mark>
    ) : (
      <span key={k}>{part.text}</span>
    ),
  )
}

/** 命中的取值前面写的字：设计变量只有一个取值的写「取值」，夜间取值与浅色不同的分别写「浅色取值」「夜间取值」 */
function valueLabel(hit: ValueHit, doc: SearchDoc): string {
  if (hit.theme === 'dark') return '夜间取值'
  return (doc.values?.length ?? 0) > 1 ? '浅色取值' : '取值'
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
    // 输入法组字期间的按键（拼音输入法里回车是把字母原样上屏，方向键是翻候选词）属于输入法，不能当成
    // 「选中并跳转」「移动选中项」。Chrome / Firefox 组字期间 isComposing 为 true；Safari 是在
    // compositionend 之后才发确认用的回车，此时 isComposing 已经是 false，只能靠 keyCode 229 认出来。
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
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
          <DocsIcon icon={Search} size={20} />
          <input
            className="docs-search-input docs-text-search-input"
            role="combobox"
            aria-label="搜索文档"
            aria-expanded={flat.length > 0}
            aria-controls="docs-search-results"
            aria-autocomplete="list"
            aria-activedescendant={flat[activeIndex] ? `docs-search-option-${activeIndex}` : undefined}
            placeholder="搜索组件、设计变量、页面、指南、快速入门"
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
                        <Highlighted text={doc.title} query={trimmed} />
                      </span>
                      {/* 设计变量按取值命中时（含夜间取值），副标题后面写出命中的取值（评审修复，2026-10-14），让人知道为什么命中；路径、中文名已经说明了的不写 */}
                      <span className="docs-search-subtitle docs-text-toc docs-fg-muted">
                        <Highlighted text={doc.subtitle} query={trimmed} />
                        {valueHits(doc, trimmed).map((hit) => (
                          <span key={hit.theme} className="docs-search-value">
                            {` · ${valueLabel(hit, doc)} `}
                            <Highlighted text={hit.text} query={trimmed} />
                          </span>
                        ))}
                      </span>
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>
        {/* 没有结果的提示放在列表外面（listbox 里只能是分组和选项）；role="status" 的容器一直在，
            里面的提示出现、变化时读屏才会播报 */}
        <div role="status">
          {sections.length === 0 && (
            <p className="docs-search-empty docs-text-nav docs-fg-muted">{trimmed ? `没有找到「${trimmed}」相关的内容` : '输入关键词开始搜索'}</p>
          )}
        </div>
      </div>
    </dialog>
  )
}
