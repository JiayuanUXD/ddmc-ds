// 页面标题（最终评审 M5）：原来每一页的标题都是 index.html 里那一个，浏览器标签、历史记录、书签里分不清。
// 格式「页面 · 栏目 · 叮咚设计系统」，如「按钮 Button · 组件 · 叮咚设计系统」「颜色 · 设计变量 · 叮咚设计系统」；总览页用它自己的
// 标题（「全部组件 · 组件 · 叮咚设计系统」）；单页栏目（覆盖率）是「覆盖率 · 叮咚设计系统」；找不到的组件、页面、指南、类别只剩
// 「栏目 · 叮咚设计系统」；不属于任何栏目的地址（未找到页；首页 `/` 已改成跳到「简介」，2026-11-10）用 index.html 里的默认标题。
// 名称都取自外壳常驻的轻量索引（导航索引、页面索引、指南列表、设计变量类别），不等正文加载；本文件是常驻文件，
// 同样不能引入 @ddmc-ds/tokens 的运行时值、页面内容或指南正文（test/shell-imports.test.ts）。
import { useEffect } from 'react'
import { findContract } from '../data/contracts.js'
import { allGuides } from '../data/guides.js'
import { findPageNav } from '../data/pages.js'
import { findStart } from '../data/start.js'
import { TOKEN_CATEGORIES } from '../data/token-categories.js'
import { sectionOf } from './sections.js'
import type { SectionKey } from './sections.js'

const SITE_NAME = '叮咚设计系统'

/** 与 index.html 的 <title> 相同（test/browser/shell.test.tsx 核对） */
export const DEFAULT_DOCUMENT_TITLE = '叮咚设计系统 · 文档站'

/** 栏目里某一页自己的名称；rest 是栏目前缀后面的那一段（栏目本身是空字符串）。找不到返回 undefined */
function subpageTitle(key: SectionKey, rest: string): string | undefined {
  switch (key) {
    case 'components': {
      if (rest === '') return '全部组件'
      const nav = findContract(rest)
      return nav ? `${nav.label} ${nav.name}` : undefined
    }
    case 'pages':
      return rest === '' ? '全部页面' : findPageNav(rest)?.title
    case 'tokens':
      return TOKEN_CATEGORIES.find((c) => c.category === rest)?.label
    case 'guides':
      return allGuides.find((g) => g.slug === rest)?.title
    case 'start':
      return findStart(rest)?.title
    default:
      return undefined
  }
}

export function documentTitleFor(pathname: string): string {
  const section = sectionOf(pathname)
  if (!section) return DEFAULT_DOCUMENT_TITLE
  if (section.sidebar === false) return `${section.label} · ${SITE_NAME}`
  const rest = pathname.slice(section.prefix.length).replace(/^\/|\/$/g, '')
  return [subpageTitle(section.key, rest), section.label, SITE_NAME].filter(Boolean).join(' · ')
}

/** 按当前地址设置 document.title；外壳卸载时还原成它挂载之前的标题 */
export function useDocumentTitle(pathname: string): void {
  useEffect(() => {
    const previous = document.title
    return () => {
      document.title = previous
    }
  }, [])

  useEffect(() => {
    document.title = documentTitleFor(pathname)
  }, [pathname])
}
