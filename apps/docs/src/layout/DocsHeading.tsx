// 带锚点链接的标题（跟进计划 F4、D3；补充说明裁定 2）：二、三级标题悬停或聚焦时显示一个 # 链接（lucide 的 hash 图标，F2 起的图标约定，
// 见 icons/DocsIcon.tsx），是真实的 <a href="#id">，可访问名称「链接到本节：<标题文字>」，键盘 Tab 可达。点它与点本页目录一样：
// 链接带 data-docs-hash-link，外壳（Shell）拦下来用路由把 hash 写进地址（replace），滚动交给 useHashScroll。
// 链接放在标题里（标题后面的兄弟元素不变，正文里「#api-props + 表格」这类相邻关系照旧）；图标没有文字，标题的 textContent（本页目录、
// 搜索用它）不带 #。标题自己的可访问名称用 aria-label 定为标题文字——不然读屏会把链接的名称也算进标题，读成「参数 链接到本节：参数」。
// 显示与隐藏写在样式表里（styles/shell.css 的 .docs-heading-anchor）。
//
// React 写的各节标题用 <DocsHeading>；指南（MDX）经 pages/guides/guide-components.tsx 把 h2、h3 换成它；组件页使用规则是 marked 渲染的
// HTML，由 pages/components/RulesProse.tsx 用 portal 把 <HeadingAnchor> 放进去。
import { Hash } from 'lucide-react'
import { isValidElement, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { DocsIcon } from '../icons/DocsIcon.js'
import { createSlugger, headingSlug } from './heading-slug.js'

/** React 节点里的文字（与渲染出来的 textContent 一致）：字符串、数字按顺序拼起来，元素取它的 children */
export function nodeText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(nodeText).join('')
  if (isValidElement<{ children?: ReactNode }>(node)) return nodeText(node.props.children)
  return ''
}

export const anchorLabel = (text: string) => `链接到本节：${text}`

export function HeadingAnchor({ id, text }: { id: string; text: string }) {
  return (
    <a className="docs-heading-anchor" href={`#${id}`} aria-label={anchorLabel(text)} data-docs-hash-link="">
      <DocsIcon icon={Hash} size={16} />
    </a>
  )
}

export interface DocsHeadingProps {
  level: 2 | 3 | 4
  /** 不给就按标题文字算，同一页里重名的去重（见 assignAutoIds） */
  id?: string
  className?: string
  children?: ReactNode
}

/** 不传 id 的标题带这个属性，值是按文字算出的 slug（没去重） */
const AUTO_ID_ATTR = 'data-docs-auto-id'

/** 页面上挂着的、不传 id 的标题：元素 → 设置它 id 的函数（见 assignAutoIds） */
const autoHeadings = new Map<HTMLElement, (id: string) => void>()

/** 不传 id 的标题在页面里的最终 id（F4 评审 Minor 3；F5 评审 Minor 1）：与指南构建期同一规则（createSlugger）——按文档顺序，重名的第一个
 * 不加序号、之后 -2、-3；页面上别的元素（显式给了 id 的标题、其它带 id 的元素）已经占着的 id 让开，与运行时补 id（heading-ids.ts）一致。
 * 任何一个自动标题挂载、卸载或文字变化时，按文档顺序把页面上全部自动标题整体重算一遍再各自设上：后插到已有同名标题前面的标题拿到不带
 * 序号的 id，原来的那个顺延成 -2（与构建期对同一份正文的结果一致），不会出现两个相同的 id */
function assignAutoIds() {
  // 只算登记着的：正在卸载的标题清理时还在文档里，不能再占序号；刚挂载、还没登记的会在自己登记时再算一遍
  const ordered = [...document.querySelectorAll<HTMLElement>(`[${AUTO_ID_ATTR}]`)].filter((heading) => autoHeadings.has(heading))
  const taken = new Set([...document.querySelectorAll('[id]')].filter((element) => !element.hasAttribute(AUTO_ID_ATTR)).map((element) => element.id))
  const slug = createSlugger((candidate) => taken.has(candidate))
  for (const heading of ordered) {
    const id = slug(heading.getAttribute(AUTO_ID_ATTR) ?? '')
    autoHeadings.get(heading)?.(id)
  }
}

export function DocsHeading({ level, id, className, children }: DocsHeadingProps) {
  const Tag = `h${level}` as const
  const text = nodeText(children).trim()
  const baseId = headingSlug(text)
  const ref = useRef<HTMLHeadingElement>(null)
  const [autoId, setAutoId] = useState(baseId)
  // 在浏览器绘制之前定下去重后的 id，页面上不会有一帧出现重复的 id；卸载时也重算（后面的同名标题顺延回来）
  useLayoutEffect(() => {
    const heading = ref.current
    if (id !== undefined || !heading) return
    autoHeadings.set(heading, setAutoId)
    assignAutoIds()
    return () => {
      autoHeadings.delete(heading)
      assignAutoIds()
    }
  }, [id, baseId])
  const headingId = id ?? autoId
  return (
    <Tag ref={ref} id={headingId} className={className} aria-label={text} {...(id === undefined ? { [AUTO_ID_ATTR]: baseId } : {})}>
      {children}
      <HeadingAnchor id={headingId} text={text} />
    </Tag>
  )
}
