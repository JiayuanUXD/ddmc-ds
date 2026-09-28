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

/** menu.arrow-right（18px，阶段 3 任务 10 登记）解析成数字，供 `Menu` 的 `arrowRight` prop
 * 未传入时作为默认值——`arrowRight` 参与 `paddingRight` 数值运算（渲染时才拼进 style 对象），
 * 不能直接用 `vars.menu.arrowRight` 拿到的 `var(--menu-arrow-right)` 引用字符串。 */
export const MENU_ARROW_RIGHT_PX: number = Number.parseFloat(values.menu.arrowRight)
