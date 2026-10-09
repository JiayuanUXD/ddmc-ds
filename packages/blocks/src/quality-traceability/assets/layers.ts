// P3-R20：盾牌各层相对 15.75×18 容器的内部比例，不登记成逐层设计变量。
// 像素与内层 inset 来自设计稿「品控溯源」的盾牌（Figma AJikPirZmrpaP59L6Gqhnn 25708:142952）。先把「外框 + 内层 inset」折成
// 相对容器的一块矩形，再换成「像素 ÷ 容器边长 × 100」，四舍五入到 4 位小数。
// 外框本身就是整块容器，所以它的 inset 与设计稿原文相同。
// 容器宽高仍是 `quality-traceability.shield-width/height`。
import type { LayeredImageLayer } from '@ddmc-ds/ui'
import shieldBase from './shield-base.svg'
import shieldCheck from './shield-check.svg'
import shieldFrame from './shield-frame.png'
import shieldHighlight from './shield-highlight.svg'
import shieldInnerBorder from './shield-inner-border.svg'
import shieldMask from './shield-mask.svg'
import shieldOuterBorder from './shield-outer-border.svg'

/** 顺序即绘制顺序，与设计稿盾牌的叠放一致。 */
export const SHIELD_LAYERS: LayeredImageLayer[] = [
  // index.tsx:40 外框铺满 15.75×18，内层 inset -0.89% -1.53% -1.34% -1.53%
  { src: shieldFrame, inset: '-0.89% -1.53% -1.34% -1.53%' },
  // index.tsx:41 外描边，主体 1.13,1.13,13.5×15.75，内层 -1.65% -2.55% -2.18% -2.55%
  { src: shieldOuterBorder, inset: '4.834% 4.9254% 4.3147% 4.9889%' },
  // index.tsx:42 底色，主体，内层 0.53% 0 0 0
  { src: shieldBase, inset: '6.7415% 7.1111% 6.2222% 7.1746%' },
  // index.tsx:43 高光：left 1.13, top 1.21, 8.682×13.521
  { src: shieldHighlight, inset: '6.7222% 37.7016% 18.1611% 7.1746%' },
  // index.tsx:44 遮罩，主体，inset 0
  { src: shieldMask, inset: '6.2778% 7.1111% 6.2222% 7.1746%' },
  // index.tsx:45 内描边，主体，内层 0.53% 0 0 0
  { src: shieldInnerBorder, inset: '6.7415% 7.1111% 6.2222% 7.1746%' },
  // index.tsx:46 对勾：left 4.96, top 5.84, 6.672×5.969
  { src: shieldCheck, inset: '32.4444% 26.146% 34.3944% 31.4921%' },
]
