import { values } from '@ddmc-ds/tokens'

/** values.space 的数字阶梯键；排除 "card"/"page"/"stack"/"inline" 四个带用途的嵌套对象
 * （不是纯像素阶梯——final-fix-D D1 新增 stack/inline 两个元素间距语义分组，与既有 card/page
 * 同样是嵌套对象，一并排除） */
export type SpaceStep = Exclude<keyof typeof values.space, 'card' | 'page' | 'stack' | 'inline'>

/** values.radius 里的阶梯名/用途名，"smoothing" 不是圆角取值，排除在外 */
export type RadiusToken = Exclude<keyof typeof values.radius, 'smoothing'>

/** 把 values.space 的某个像素阶梯解析成不带单位的数字，供需要数值运算（如叠加内边距）的组件使用 */
export function spaceToPx(step: SpaceStep): number {
  return Number.parseFloat(values.space[step])
}

/** 把 values.radius 的某个阶梯/用途名解析成不带单位的数字 */
export function radiusToPx(token: RadiusToken): number {
  return Number.parseFloat(values.radius[token])
}

/** values.radius 的全部阶梯/用途名（不含 smoothing），供 squircleContract 的 zod enum 使用——
 * token-lint 的 TL_VALUES（阶段 2 任务 4 需求 3）只允许本文件导入 values，squircle.contract.ts
 * 要拿到这份名单只能从这里导出，不能自己再 `import { values }`。 */
export const RADIUS_TOKEN_NAMES: RadiusToken[] = (Object.keys(values.radius) as Array<keyof typeof values.radius>).filter(
  (key): key is RadiusToken => key !== 'smoothing',
)

/** Squircle 组件未显式传入 smoothing 时的默认值（取 values.radius.smoothing）——同上，
 * Squircle.tsx 不再直接 import values，从这里取这个派生值。 */
export const DEFAULT_SMOOTHING: number = values.radius.smoothing

/** size.touch.min（44px，阶段 2 预登记、本任务是第一个消费方）解析成数字，供需要计算触控热区
 * 扩展量的组件使用（如 NoticeBar/Notification 的关闭图标、NoticeBar 的 CTA 按钮）。 */
export const TOUCH_TARGET_MIN_PX: number = Number.parseFloat(values.size.touch.min)

/** menu.arrow-right（18px，阶段 3 任务 10 登记）解析成数字，供 `Menu` 的 `arrowRight` prop
 * 未传入时作为默认值——`arrowRight` 参与 `paddingRight` 数值运算（渲染时才拼进 style 对象），
 * 不能直接用 `vars.menu.arrowRight` 拿到的 `var(--menu-arrow-right)` 引用字符串。 */
export const MENU_ARROW_RIGHT_PX: number = Number.parseFloat(values.menu.arrowRight)

/** 把一个 `visibleSizePx` 大小的可见内容，用等量 padding + 等量负 margin 扩展到至少
 * `size.touch.min`（44px）的触控热区，单侧扩展量：`(44 - visibleSizePx) / 2`，已经 ≥ 44 时返回 0
 * （不缩小既有视觉尺寸）。用法：`padding: expansion, margin: -expansion`——padding 让元素的
 * 可点击盒（含 padding）达到 44px；负 margin 把布局参与尺寸（margin box）抵消回原始可见尺寸，
 * 视觉上不会撑开周围间距/相邻元素位置（task-9-rulings.md 裁决 2：「reached through padding or an
 * expanded hit area, with no visual change」）。
 *
 * 只适用于本身背景透明的可见内容（如裸图标）：负 margin 会让元素的真实绘制区域轻微覆盖到相邻
 * 元素的布局位置，透明背景下这只会扩大不可见的可点击范围，不会有像素级视觉差异；如果可见内容
 * 本身有实色背景（如 NoticeBar 的 CTA 按钮胶囊），padding 会撑大这块背景本身的可见尺寸，需要改用
 * 「外层透明热区包裹内层可见内容」的写法，见 NoticeBar.tsx 的 actionText 渲染。 */
export function touchTargetExpansion(visibleSizePx: number): number {
  return Math.max(0, (TOUCH_TARGET_MIN_PX - visibleSizePx) / 2)
}
