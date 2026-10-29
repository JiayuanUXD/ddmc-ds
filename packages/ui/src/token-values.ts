// Track F（final-review.md I3）：改从 `@ddmc-ds/tokens/numeric` 导入，不再 `import { values }`
// 整份原始取值（~70KB，含全部 600+ 组件值分组，如 location-bar.welfareStampText）——本文件只用
// 到 space/radius 两个数字阶梯与 menu.arrowRight 一个具体值，`numeric` 是构建脚本
// （packages/tokens/scripts/build.ts 的 buildNumericModule）按这份实际用量单独产出的小模块，
// 三者的取值与完整 values 的对应子树逐字段一致（build.test.ts 有等值断言防止分叉），体积只有
// index.js 的零头。token-lint 的 TL_VALUES（阶段 2 任务 4 需求 3）原本"只允许本文件导入 values"
// 的豁免现在改成允许本文件导入 `@ddmc-ds/tokens/numeric` 的 `numeric`，见 tools/token-lint。
import { numeric } from '@ddmc-ds/tokens/numeric'

/** numeric.space 的数字阶梯键；排除 "card"/"page"/"stack"/"inline" 四个带用途的嵌套对象
 * （不是纯像素阶梯——final-fix-D D1 新增 stack/inline 两个元素间距语义分组，与既有 card/page
 * 同样是嵌套对象，一并排除） */
export type SpaceStep = Exclude<keyof typeof numeric.space, 'card' | 'page' | 'stack' | 'inline'>

/** numeric.radius 里的阶梯名/用途名，"smoothing" 不是圆角取值，排除在外 */
export type RadiusToken = Exclude<keyof typeof numeric.radius, 'smoothing'>

/** 把 numeric.space 的某个像素阶梯解析成不带单位的数字，供需要数值运算（如叠加内边距）的组件使用 */
export function spaceToPx(step: SpaceStep): number {
  return Number.parseFloat(numeric.space[step])
}

/** 把 numeric.radius 的某个阶梯/用途名解析成不带单位的数字 */
export function radiusToPx(token: RadiusToken): number {
  return Number.parseFloat(numeric.radius[token])
}

/** numeric.radius 的全部阶梯/用途名（不含 smoothing），供 squircleContract 的 zod enum 使用——
 * token-lint 的 TL_VALUES（阶段 2 任务 4 需求 3）只允许本文件导入原始取值，squircle.contract.ts
 * 要拿到这份名单只能从这里导出，不能自己再 `import { numeric }`。 */
export const RADIUS_TOKEN_NAMES: RadiusToken[] = (Object.keys(numeric.radius) as Array<keyof typeof numeric.radius>).filter(
  (key): key is RadiusToken => key !== 'smoothing',
)

/** Squircle 组件未显式传入 smoothing 时的默认值（取 numeric.radius.smoothing）——同上，
 * Squircle.tsx 不再直接 import numeric，从这里取这个派生值。 */
export const DEFAULT_SMOOTHING: number = numeric.radius.smoothing

/** menu.arrow-right（18px，阶段 3 任务 10 登记）解析成数字，供 `Menu` 的 `arrowRight` prop
 * 未传入时作为默认值——`arrowRight` 参与 `paddingRight` 数值运算（渲染时才拼进 style 对象），
 * 不能直接用 `vars.menu.arrowRight` 拿到的 `var(--menu-arrow-right)` 引用字符串。 */
export const MENU_ARROW_RIGHT_PX: number = Number.parseFloat(numeric.menu.arrowRight)

/** 把设计变量里的时长字符串（`"1500ms"`、`"1.5s"`）解析成毫秒数；单位不认识就抛错，不静默当成毫秒。 */
export function durationToMs(value: string): number {
  const match = /^(\d+(?:\.\d+)?)(ms|s)$/.exec(value.trim())
  if (!match) throw new Error(`无法解析时长 "${value}"：只认 "<数字>ms" 或 "<数字>s"`)
  const amount = Number.parseFloat(match[1]!)
  return match[2] === 's' ? amount * 1000 : amount
}

/** notice-bar.marquee-speed（暂定 40，按「每秒 40 像素」使用；number 类型）直接取数值，
 * 供 `NoticeBar` 文案溢出时的停顿滚动算整段时长。 */
export const NOTICE_BAR_MARQUEE_SPEED_PX_PER_S: number = numeric.noticeBar.marqueeSpeed

/** notice-bar.marquee-hold（暂定 1500ms）解析成毫秒数：停顿滚动开头与末尾各停住的时间，同上要参与数值运算。 */
export const NOTICE_BAR_MARQUEE_HOLD_MS: number = durationToMs(numeric.noticeBar.marqueeHold)

/** notice-bar.marquee-rounds（暂定 3，number 类型）：停顿滚动完整滚动的轮数，滚完后回到开头、恢复省略号静止。 */
export const NOTICE_BAR_MARQUEE_ROUNDS: number = numeric.noticeBar.marqueeRounds
