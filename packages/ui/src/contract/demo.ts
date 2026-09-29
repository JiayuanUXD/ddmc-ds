import type { ReactNode } from 'react'

/** 组件示例：`*.demos.tsx` 导出的 `demos` 数组元素形状，供文档站与测试消费 */
export interface Demo {
  name: string
  label: string
  render: () => ReactNode
}

/** 生成内嵌 SVG data URI 占位图，纯离线无外部依赖，用于示例和中性占位（零写死规范：使用 SVG 命名色） */
export function placeholderImage(label: string, width = 300, height = 300): string {
  const fontSize = Math.max(12, Math.floor(Math.min(width, height) / 8))
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="whitesmoke"/><text x="50%" y="50%" font-size="${fontSize}" fill="gray" text-anchor="middle" dominant-baseline="middle" font-family="sans-serif">${label}</text></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}
