import type { ScaleGroup } from './types.js'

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
