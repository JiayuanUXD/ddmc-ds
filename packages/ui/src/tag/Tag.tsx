import type { CSSProperties, ReactNode } from 'react'
import { vars, type ColorTokenPath, type GradientTokenPath } from '@ddmc-ds/tokens'
import { componentMarkers, resolveTokenVar } from '../contract/index.js'
import { spaceToPx, type RadiusToken, type SpaceStep } from '../token-values.js'
import { tagMeta } from './tag.meta.js'

export type TagVariant = 'basic' | 'solid' | 'outline' | 'dashed'
export type TagColor = 'green' | 'red' | 'blue' | 'neutral'
export type TagSize = '28' | '24' | '20' | '18' | '14' | '18-compact' | '24-search' | '28-search'

/** 自定义色调（裁决 2）：背景/描边/文字分别取一个颜色类设计变量路径（如 "color.brand.default"、
 * "promo-bar.discount-bg"）。传入后完全覆盖 `color` 预设——见 rules.md「决策：自定义色调何时用」。
 * `bg` 可省略：背景改由 `gradient` 提供时，不需要再给一个纯色 `bg`（两者同时存在时 `gradient` 优先）。
 *
 * fix round 2（P3-R17）：三个字段的类型是 `ColorTokenPath`（`@ddmc-ds/tokens` 按 `$type: "color"`
 * 生成的字符串字面量联合），不是裸 `string`——TSX 源码里写一个不存在、或 `$type` 不是 color 的路径
 * 直接编译不过（`pnpm typecheck`），零运行时开销。非 TSX 字面量场景（page.json、契约 variants）
 * 仍由 `tagContract` 的语法校验 + node 端 `isTokenOfKind` 兜底，两层分工见 rules.md。 */
export interface TagTone {
  bg?: ColorTokenPath
  border?: ColorTokenPath
  text: ColorTokenPath
}

export interface TagProps {
  /** 类型：basic=浅底色，solid=主色填充，outline=透明+实线描边，dashed=透明+虚线描边。默认 basic。
   * 传入 `tone`/`gradient` 时不生效（颜色完全由 tone/gradient 决定，见 rules.md） */
  variant?: TagVariant
  shape?: 'default' | 'image-corner' | 'speech'
  /** 颜色：green/red/blue/neutral。默认 green。传入 `tone`/`gradient` 时不生效 */
  color?: TagColor
  /** 尺寸：对应高度 28/24/20/18/14px。默认 24 */
  size?: TagSize
  /** 圆角：true=胶囊形。默认 false */
  pill?: boolean
  /** 自定义色调：Figma 未覆盖的一次性颜色组合（如促销栏的标签/券）。传入后覆盖 `variant`/`color` 预设 */
  tone?: TagTone
  /** 自定义渐变背景：渐变类设计变量路径。传入后背景改为该渐变，忽略 `tone.bg`/`color` 预设的纯色背景。
   * fix round 2（P3-R17）：类型是 `GradientTokenPath`（按 `$type: "gradient"` 生成的字面量联合），
   * 不是裸 `string`，见 `TagTone` 顶部注释。 */
  gradient?: GradientTokenPath
  children: ReactNode
  className?: string
}

const COLOR_TOKENS: Record<TagColor, { primary: string; subtleBg: string }> = {
  green: { primary: vars.color.brand.default, subtleBg: vars.color.brand.subtle },
  red: { primary: vars.color.status.error, subtleBg: vars.tag.bgRedSubtle },
  blue: { primary: vars.color.status.info, subtleBg: vars.tag.bgBlueSubtle },
  // 灰色浅底单独登记为 tag.bg-neutral-subtle：浅色与页面底同值，夜间按「标签-填充色替换为6号色」取 #2D2D2D（组件暗黑模式 D4）
  neutral: { primary: vars.color.text.primary, subtleBg: vars.tag.bgNeutralSubtle },
}

interface SizeSpec {
  textClass: string
  paddingXKey: SpaceStep
  paddingYKey: SpaceStep
  pillExtraXKey?: SpaceStep
  radiusKey: RadiusToken
}

const SIZE_SPEC: Record<TagSize, SizeSpec> = {
  '28-search': { textClass: 'type-standard-12', paddingXKey: '9', paddingYKey: '6', radiusKey: '6' },
  '18-compact': { textClass: 'type-standard-11', paddingXKey: '4', paddingYKey: '2', radiusKey: '6' },
  '24-search': { textClass: 'type-standard-12', paddingXKey: '9', paddingYKey: '5', radiusKey: '3' },
  '28': { textClass: 'type-standard-14', paddingXKey: '12', paddingYKey: '6', radiusKey: '6' },
  '24': {
    textClass: 'type-standard-12',
    paddingXKey: '9',
    paddingYKey: '5',
    pillExtraXKey: '2',
    radiusKey: '3',
  },
  '20': { textClass: 'type-standard-11', paddingXKey: '6', paddingYKey: '3', radiusKey: '6' },
  '18': {
    textClass: 'type-standard-11',
    paddingXKey: '6',
    paddingYKey: '2',
    pillExtraXKey: '2',
    radiusKey: '3',
  },
  '14': {
    textClass: 'type-standard-10',
    paddingXKey: '3',
    paddingYKey: '1',
    pillExtraXKey: '2',
    radiusKey: '3',
  },
}

function variantStyle(variant: TagVariant, primary: string, subtleBg: string): CSSProperties {
  switch (variant) {
    case 'basic':
      return { background: subtleBg, color: primary }
    case 'solid':
      return { background: primary, color: vars.color.text.inverse }
    case 'outline':
      return {
        background: 'transparent',
        color: primary,
        borderStyle: 'solid',
        borderColor: primary,
        borderWidth: vars.size['0-5'],
      }
    case 'dashed':
      return {
        background: 'transparent',
        color: primary,
        borderStyle: 'dashed',
        borderColor: primary,
        borderWidth: vars.size['0-5'],
      }
  }
}

/** 自定义色调/渐变（裁决 2）：`gradient` 优先于 `tone.bg` 提供背景；`tone.border` 存在时渲染实线
 * 描边，边框宽度复用 outline/dashed 变体同一个 hairline（`vars.size['0-5']`）。不套用 `variantStyle`
 * 的 basic/solid/outline/dashed 语义——自定义色调就是要绕开预设，直接拼出预设覆盖不了的组合
 * （如渐变底 + 描边 + 自定义文字色，这个组合在四个预设变体里都不存在）。 */
function customToneStyle(tone: TagTone | undefined, gradient: GradientTokenPath | undefined): CSSProperties {
  const style: CSSProperties = {}
  if (gradient) style.backgroundImage = resolveTokenVar(gradient)
  else if (tone?.bg) style.background = resolveTokenVar(tone.bg)
  if (tone?.text) style.color = resolveTokenVar(tone.text)
  if (tone?.border) {
    style.borderStyle = 'solid'
    style.borderColor = resolveTokenVar(tone.border)
    style.borderWidth = vars.size['0-5']
  }
  return style
}

const markers = componentMarkers(tagMeta)

/** 行内文字标签：标注商品/菜谱的属性、状态、来源等信息（见 rules.md 的类型/颜色/尺寸选择规则）。 */
export function Tag({
  variant = 'basic',
  color = 'green',
  size = '24',
  shape = 'default',
  pill = false,
  tone,
  gradient,
  children,
  className,
}: TagProps) {
  const spec = SIZE_SPEC[size]
  const visualHeight = size === '18-compact' ? vars.size['18'] : size === '24-search' ? vars.size['24'] : size === '28-search' ? vars.size['28'] : vars.size[size]
  const paddingX =
    spaceToPx(spec.paddingXKey) + (pill && spec.pillExtraXKey ? spaceToPx(spec.pillExtraXKey) : 0)

  // tone/gradient 缺席时走原有逻辑，产出与裁决 2 之前完全相同的 style 对象——保证既有 Tag 基准图
  // （tag-*.png）不受这次扩展影响。
  const colorStyle =
    tone || gradient
      ? customToneStyle(tone, gradient)
      : variantStyle(variant, COLOR_TOKENS[color].primary, COLOR_TOKENS[color].subtleBg)

  const style: CSSProperties = {
    ...colorStyle,
    height: size === '28-search' ? vars.size['28'] : size === '20' ? vars.size['20'] : undefined,
    ...(shape === 'image-corner'
      ? {
          borderTopLeftRadius: vars.radius['6'],
          borderTopRightRadius: vars.radius['1'],
          borderBottomRightRadius: vars.radius['6'],
          borderBottomLeftRadius: vars.radius['1'],
        }
      : { borderRadius: shape === 'speech' ? `${vars.radius['6']} calc(${visualHeight} / 2) calc(${visualHeight} / 2) ${vars.size['0']}` : pill ? vars.radius.full : vars.radius[spec.radiusKey], ...(shape === 'speech' ? {borderColor:vars.tag.speechBorder,borderWidth:vars.size['0-5'],borderStyle:'solid' as const}: {}) }),
    paddingLeft: paddingX,
    paddingRight: paddingX,
    paddingTop: vars.space[spec.paddingYKey],
    paddingBottom: vars.space[spec.paddingYKey],
  }

  return (
    <span
      {...markers}
      className={['inline-flex items-center gap-2 whitespace-nowrap', spec.textClass, className]
        .filter(Boolean)
        .join(' ')}
      style={style}
    >
      {children}
    </span>
  )
}
