// 本页目录（方案 §3.3）：从正文容器 [data-docs-article] 的二、三级标题生成；正文按需加载，用
// MutationObserver 等内容到齐后重建。滚动时高亮当前所在的节：最后一个顶边已经滚过顶部栏的标题；
// 滚到页面底部时高亮最后一项。没有 id 的标题按出现顺序补 toc-<序号>。
import { useEffect, useState } from 'react'

export interface TocItem {
  id: string
  text: string
  level: 2 | 3
}

const EPSILON = 1

export function collectTocItems(root: ParentNode): TocItem[] {
  return [...root.querySelectorAll<HTMLHeadingElement>('h2, h3')].map((heading, index) => {
    if (!heading.id) heading.id = `toc-${index}`
    return { id: heading.id, text: heading.textContent?.trim() ?? '', level: heading.tagName === 'H2' ? 2 : 3 }
  })
}

export function activeTocId(items: readonly TocItem[], offset: number): string | undefined {
  const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - EPSILON
  if (atBottom && items.length > 0) return items.at(-1)!.id
  let active = items[0]?.id
  for (const item of items) {
    const element = document.getElementById(item.id)
    if (element && element.getBoundingClientRect().top - offset <= EPSILON) active = item.id
  }
  return active
}

function headerOffset(): number {
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--docs-top-nav-height')) || 0
}

export function Toc() {
  const [items, setItems] = useState<TocItem[]>([])
  const [activeId, setActiveId] = useState<string>()

  useEffect(() => {
    const article = document.querySelector('[data-docs-article]')
    if (!article) return
    let frame = 0
    const refresh = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => setItems(collectTocItems(article)))
    }
    refresh()
    const observer = new MutationObserver(refresh)
    observer.observe(article, { childList: true, subtree: true, characterData: true })
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    const onScroll = () => setActiveId(activeTocId(items, headerOffset()))
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [items])

  if (items.length < 2) return null

  return (
    <nav className="docs-toc" aria-label="本页目录">
      <div className="docs-toc-title docs-text-nav">本页目录</div>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              className="docs-toc-link docs-text-toc"
              data-level={item.level}
              aria-current={item.id === activeId ? 'location' : undefined}
              onClick={(event) => {
                event.preventDefault()
                document.getElementById(item.id)?.scrollIntoView({ block: 'start' })
                setActiveId(item.id)
              }}
            >
              {item.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
