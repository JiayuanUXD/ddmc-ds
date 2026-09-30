// 栏目（方案 §3.1）：顶部栏第二行的标签与左侧目录都按它分。数据驱动——增删栏目只改这里。
// 标签顺序照方案 §3.1：设计变量 / 组件 / 页面 / 指南 / 覆盖率（裁决 P20：指南在覆盖率之前）。
// 组件、页面栏目的标签都指向各自的总览页，指南的标签指向第一篇指南（取自指南列表，顺序由 data/guides-order.ts 决定，不写死
// slug；最终评审 M7）；覆盖率是单页栏目（`sidebar: false`），没有左侧目录。没有总览页的栏目（设计变量、指南），地址删到栏目
// 那一级（/tokens、/guides）时跳到这里的 `to`（App.tsx）。
import { allGuides } from '../data/guides.js'

const firstGuide = allGuides[0]

export type SectionKey = 'tokens' | 'components' | 'pages' | 'guides' | 'coverage'

export interface SectionDef {
  key: SectionKey
  label: string
  /** 点栏目标签跳到哪里 */
  to: string
  /** 路径以它开头就算在这个栏目里 */
  prefix: string
  /** 单页栏目（如覆盖率）没有左侧目录 */
  sidebar?: false
}

export const SECTIONS: SectionDef[] = [
  { key: 'tokens', label: '设计变量', to: '/tokens/color', prefix: '/tokens' },
  { key: 'components', label: '组件', to: '/components', prefix: '/components' },
  { key: 'pages', label: '页面', to: '/pages', prefix: '/pages' },
  { key: 'guides', label: '指南', to: firstGuide ? `/guides/${firstGuide.slug}` : '/guides', prefix: '/guides' },
  { key: 'coverage', label: '覆盖率', to: '/coverage', prefix: '/coverage', sidebar: false },
]

export function sectionOf(pathname: string): SectionDef | undefined {
  return SECTIONS.find((s) => pathname === s.prefix || pathname.startsWith(`${s.prefix}/`))
}
