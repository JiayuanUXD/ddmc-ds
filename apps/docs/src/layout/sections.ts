// 栏目（方案 §3.1）：顶部栏第二行的标签与左侧目录都按它分。数据驱动——后续栏目（组件总览、页面总览、
// 指南）上线时只改这里。覆盖率是单页栏目（`sidebar: false`），没有左侧目录。
import { allContracts } from '../data/contracts.js'
import { allPageNav } from '../data/pages.js'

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
  { key: 'components', label: '组件', to: `/components/${allContracts[0]?.name ?? ''}`, prefix: '/components' },
  { key: 'pages', label: '页面', to: `/pages/${allPageNav[0]?.id ?? ''}`, prefix: '/pages' },
  { key: 'coverage', label: '覆盖率', to: '/coverage', prefix: '/coverage', sidebar: false },
]

export function sectionOf(pathname: string): SectionDef | undefined {
  return SECTIONS.find((s) => pathname === s.prefix || pathname.startsWith(`${s.prefix}/`))
}
