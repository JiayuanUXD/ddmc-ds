import type { ReactNode } from 'react'

/** 组件示例：`*.demos.tsx` 导出的 `demos` 数组元素形状，供文档站与测试消费 */
export interface Demo {
  name: string
  label: string
  render: () => ReactNode
}
