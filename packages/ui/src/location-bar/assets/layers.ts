// 控制方裁决 P3-R20（task-11-fix1-brief.md）：福利中心三层图像资产的 `inset` 是资产自身相对其
// 24×24 容器的内部比例，不是设计变量，不登记 token——写法与 tab-bar/assets/layers.ts 同一套约定
// （百分比字面量，`pnpm lint:tokens` 的 `allowPercentages: true` 放行）。
//
// 设计稿这三层原本是像素绝对定位（Figma AJikPirZmrpaP59L6Gqhnn 22716:7743），按控制方裁决换算成"像素 ÷ 24 × 100"，
// 四舍五入到 4 位小数，注释里写清楚换算前的像素来源；渲染写法与「底部导航」（Figma An7YbG0EWIpL2ha3r1Wd0B 3908:19561）的
// LayerImg helper（`position:absolute` 包装 div + `alt=""` `aria-hidden` 铺满 100%×100% 的 `<img>`）。
import type { LayeredImageLayer } from '../../layered-image.js'
import welfareInnerSrc from './welfare-inner.svg'
import welfareOuter1Src from './welfare-outer1.svg'
import welfareOuter2Src from './welfare-outer2.svg'

// Track C（fix-wave.md、final-review.md minor「层图助手在 TabBar 与 LocationBar 里各写一份」）：
// 渲染这份数据的 helper 单一来源到 `src/layered-image.tsx`（`LocationBar.tsx` 改用它的
// `<LayeredImage>`，不再自己内联一遍 map），这里的形状也直接复用同一个类型，不再单独声明一份结构
// 相同的 `LocationBarAssetLayer`。
export type LocationBarAssetLayer = LayeredImageLayer

/** 顺序即绘制顺序（后一项叠在前一项上面）：outer1（渐变底）→ outer2（白色遮罩）→ inner（蔬果插画）。
 * "免费菜"印章文字叠在最上面，不是图片资产，定位逻辑见 LocationBar.tsx。 */
export const WELFARE_LAYERS: LocationBarAssetLayer[] = [
  // 外层（设计稿像素）：top:0,left:0,width:24,height:22.56，容器 24×24。bottom=(24-22.56)/24=6%。
  { src: welfareOuter1Src, inset: '0% 0% 6% 0%' },
  // 中层（设计稿像素）：top:0,left:0,width:24,height:21.09，容器 24×24。bottom=(24-21.09)/24=12.125%。
  { src: welfareOuter2Src, inset: '0% 0% 12.125% 0%' },
  // 内层（设计稿像素）：top:2.88,left:3,width:19.11,height:19.12，容器 24×24。
  // top=2.88/24=12%；left=3/24=12.5%；right=(24-3-19.11)/24=1.89/24=7.875%；
  // bottom=(24-2.88-19.12)/24=2/24=8.3333%。
  { src: welfareInnerSrc, inset: '12% 7.875% 8.3333% 12.5%' },
]

/** "免费菜"印章文字的垂直位置：设计稿距顶 14.5（水平方向用 `left:50%` +
 * `translateX(-50%)` 居中，不是 inset，不需要换算），容器高 24px：14.5/24=60.4167%。 */
export const WELFARE_STAMP_TOP_PERCENT = '60.4167%'
