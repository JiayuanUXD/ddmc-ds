// 本页目录（方案 §3.3）：从正文容器 [data-docs-article] 的二、三级标题生成——再加一个例外：组件页「使用规则」里 rules.md 的
// 三级标题降级后是四级（h4，id 以 rules- 开头，见 pages/components/rules-markdown.ts），也进目录，作为最深的一级（裁决 P27）。
// 别处的四级标题不收，二、三级的约定不变。正文按需加载，用
// MutationObserver 等内容到齐后重建（标题的 id、文字、级别都没变就不更新状态）。滚动时高亮当前所在的节：
// 最后一个顶边已经滚过顶部栏的标题；页面能滚动、并且已经滚到底部时高亮最后一项（页面不能滚动就不算「到底」，
// 高亮第一项）。没有 id 的标题按出现顺序补 toc-<序号>；序号已经被文档里别的元素占着（比如后到的标题插在已经补过
// id 的标题前面，位置序号撞上了它的 id）就往后找一个空的，不会补出重复的 id。
import { useEffect, useState } from 'react'

export interface TocItem {
  id: string
  text: string
  level: 2 | 3 | 4
}

const EPSILON = 1

export function collectTocItems(root: ParentNode): TocItem[] {
  // 文档里已经有的 id（root 不在文档里时，root 自己的 id 也要算上）
  const taken = new Set([...root.querySelectorAll('[id]')].map((element) => element.id))
  const isTaken = (id: string) => taken.has(id) || document.getElementById(id) !== null
  return [...root.querySelectorAll<HTMLHeadingElement>('h2, h3, h4[id^="rules-"]')].map((heading, index) => {
    if (!heading.id) {
      let serial = index
      while (isTaken(`toc-${serial}`)) serial++
      heading.id = `toc-${serial}`
      taken.add(heading.id)
    }
    const level = heading.tagName === 'H2' ? 2 : heading.tagName === 'H3' ? 3 : 4
    return { id: heading.id, text: heading.textContent?.trim() ?? '', level }
  })
}

function sameItems(a: readonly TocItem[], b: readonly TocItem[]): boolean {
  return a.length === b.length && a.every((item, i) => item.id === b[i]!.id && item.text === b[i]!.text && item.level === b[i]!.level)
}

export function activeTocId(items: readonly TocItem[], offset: number): string | undefined {
  const scrollable = document.documentElement.scrollHeight > window.innerHeight + EPSILON
  const atBottom = scrollable && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - EPSILON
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
      frame = requestAnimationFrame(() => {
        // collectTocItems 会给没有 id 的标题补 id，放在更新函数外面执行（更新函数必须是纯的）
        const next = collectTocItems(article)
        setItems((previous) => (sameItems(previous, next) ? previous : next))
      })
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
