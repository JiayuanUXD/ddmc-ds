import { values } from '@ddmc-ds/tokens'

/** values.space 的数字阶梯键；排除 "card"/"page" 两个带用途的嵌套对象（不是纯像素阶梯） */
export type SpaceStep = Exclude<keyof typeof values.space, 'card' | 'page'>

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
