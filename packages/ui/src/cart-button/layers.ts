import type { CSSProperties } from 'react'

// Figma Uj1oD0tCaUB7X71nbJKpWw 1:35，按原生图标边界换算百分比。
export const CART_ICON_INSETS: Record<'large' | 'largeDisabled' | 'medium' | 'small', CSSProperties> = {
  large: { top: '19.230770%', right: '19.230770%', bottom: '19.230770%', left: '19.230770%' },
  largeDisabled: { top: '19.230770%', right: '21.153847%', bottom: '19.230770%', left: '17.307693%' },
  medium: { top: '18.181819%', right: '18.181819%', bottom: '18.181819%', left: '18.181819%' },
  small: { top: '19.444445%', right: '22.222223%', bottom: '19.444445%', left: '16.666667%' },
}
