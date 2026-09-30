// P3-R20：AI 入口三层图相对 32×32 容器的内部比例，不登记成逐层设计变量。
// 像素来自 ddds `搜索栏.tsx`，换算是「像素 ÷ 32 × 100」，四舍五入到 4 位小数。
// 火花那一层 ddds 本来就是百分比 inset，原样照抄。
import type { LayeredImageLayer } from '@ddmc-ds/ui'
import aiCircle from './ai-circle.svg'
import aiGlyph from './ai-glyph.svg'
import aiSpark from './ai-spark.svg'

/** 圆底和字形会铺满自己的 inset 盒，和 ddds 给出的宽高一致。 */
export const SEARCH_AI_LAYERS: LayeredImageLayer[] = [
  // 搜索栏.tsx:20 圆：left 1px, top 1px, 30×30
  { src: aiCircle, inset: '3.125%' },
  // 搜索栏.tsx:21 字形：left 7.51, top 8.1, 16.576×13.431
  { src: aiGlyph, inset: '25.3125% 24.7313% 32.7156% 23.4688%' },
]

/**
 * 火花不铺满 inset 盒。ddds `搜索栏.tsx:22` 只写了 inset，图片保持自身 17.6653×9.29925。
 * 共享的 LayerImg 会把图片拉满盒子，用在这一层上会改形。
 */
export const SEARCH_AI_SPARK = {
  src: aiSpark,
  inset: '46.8% 23.5% 30.34% 24.47%',
}
