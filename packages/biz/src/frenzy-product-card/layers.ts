import type { LayeredImageLayer } from '@ddmc-ds/ui'
import body from './assets/mind-footer.svg'
import corner from './assets/mind-footer-corner.svg'
import glyph from './assets/mind-price-glyph.svg'
// Figma 4110:133007，原容器 118×27.042；内部切图像素位置换算百分比。
// body: x27.57 y8.217 w90.43 h18.748；corner: x0 y8.15 w39.037 h18.817；glyph: x5 y13 w28.031 h9。
export const mindFooterLayers: LayeredImageLayer[] = [
 { src: body, inset: '30.385% 0 0.285% 23.3644%' },
 { src: corner, inset: '30.1383% 66.9178% 0.2774% 0' },
 { src: glyph, inset: '48.0734% 72.0076% 18.6451% 4.2373%' },
]
