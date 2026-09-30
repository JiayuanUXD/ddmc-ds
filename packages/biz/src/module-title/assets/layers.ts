// P3-R20：今日疯抢字形的位置是资产相对 60×22 容器的内部比例，不登记成逐层设计变量。
// 像素来自 ddds `模块标题.tsx`，换算是「像素 ÷ 容器边长 × 100」，四舍五入到 4 位小数。
// 容器宽高仍是 `module-title.frenzy-width/height`，因为框本身要有尺寸，不是某一层的 inset。
import type { LayeredImageLayer } from '@ddmc-ds/ui'
import charFeng from './frenzy-char-feng.svg'
import charJin from './frenzy-char-jin.svg'
import charQiang from './frenzy-char-qiang.svg'
import charRi from './frenzy-char-ri.svg'
import flame from './frenzy-flame.svg'

/** 四个字形，顺序即绘制顺序。火焰单独叠在最上面，因为它还要旋转。 */
export const FRENZY_CHAR_LAYERS: LayeredImageLayer[] = [
  // 模块标题.tsx:28-32 今：left 0, top 4, 13.885×13.931，容器 60×22
  { src: charJin, inset: '18.1818% 76.8583% 18.4955% 0%' },
  // 模块标题.tsx:40-44 日：left 16.55, top 4.31, 11.344×13.625
  { src: charRi, inset: '19.5909% 53.51% 18.4773% 27.5833%' },
  // 模块标题.tsx:52-56 疯：left 30.56, top 4, 13.901×13.931
  { src: charFeng, inset: '18.1818% 25.8983% 18.4955% 50.9333%' },
  // 模块标题.tsx:64-68 抢：left 45.87, top 4, 13.962×13.931
  { src: charQiang, inset: '18.1818% 0.28% 18.4955% 76.45%' },
]

// 模块标题.tsx:76-81 火焰：left 35.93, top 8.53, 6.787×9.032，rotate(-11.31deg)
export const FRENZY_FLAME: LayeredImageLayer = {
  src: flame,
  inset: '38.7727% 28.805% 20.1727% 59.8833%',
}

export const FRENZY_FLAME_TRANSFORM = 'rotate(-11.31deg)'
