import type { ScaleGroup, SourceRole } from './types.js'

export const ROLE_LABELS: Record<SourceRole, string> = {
  library: '组件库',
  pages: '页面',
  proxy: '代理数据',
}

export const GROUP_LABELS: Record<ScaleGroup, string> = {
  color: '颜色',
  gradient: '渐变',
  typography: '文字样式',
  spacing: '间距',
  radius: '圆角',
  smoothing: '圆角平滑度',
  'size.width': '组件宽度',
  'size.height': '组件高度',
  'size.strokeWeight': '描边宽度',
  shadow: '阴影',
  blur: '模糊',
  opacity: '图层透明度',
}

/** 报告里各分组的锚点 id */
export function groupAnchor(group: ScaleGroup): string {
  return group.replace('.', '-')
}

/** Figma 自动生成的默认图层名：Frame 12、Auto layout、Section 3 之类，不能代表这个结构的业务含义 */
const DEFAULT_LAYER_NAME = /^(Frame|Group|Rectangle|Ellipse|Vector|Auto layout|Section)\s*\d*$/i

/** 候选组件的标题：取出现次数最多、且不是 Figma 默认名的图层名；names 已按次数降序 */
export function structureTitle(names: { name: string; count: number }[]): string {
  return names.find((x) => !DEFAULT_LAYER_NAME.test(x.name))?.name ?? '未命名结构'
}
