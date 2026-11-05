import type { CSSProperties } from 'react'

/** 原生资产的画布内定位比例，来自 Figma 8:107 / 9:1871；不缩放 SVG 根尺寸。 */
export const memberMarkLayers: Record<'large' | 'small' | 'cart' | 'estimate', CSSProperties> = {
  large: { left: '13.85%', top: '18.75%' },
  small: { left: 0, top: 0 },
  cart: { left: 0, top: 0 },
  estimate: { left: '11.34%', top: '30.57%' },
}
