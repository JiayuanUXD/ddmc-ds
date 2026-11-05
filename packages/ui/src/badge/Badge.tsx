import type { CSSProperties } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { badgeMeta } from './badge.meta.js'

export type BadgeType = 'count' | 'dot' | 'text'
export type BadgeSize = 'large' | 'small'

/** 徽标数据形状（CONVENTIONS.md §7）：任何组件要在图标/入口上叠加一个数量/红点/文字角标，对外的
 * prop 统一叫 `badge`，形状就是这里——`Badge` 组件 props 的子集，不含 `size`/`bordered`/
 * `aria-label`/`className`（那些是渲染角标的组件自己决定的展示细节，不该由"要不要显示角标"的调用方
 * 逐个指定）。契约层的同名 zod 形状见 `badge.contract.ts` 导出的 `badgeDataSchema`，两者手动保持
 * 一致（`z.infer<typeof badgeDataSchema>` 结构上等于这个接口）。 */
export interface BadgeData {
  type?: BadgeType
  count?: number
  max?: number
  showZero?: boolean
  text?: string
}

export interface BadgeProps {
  /** 类型：count=数字（默认）、dot=红点、text=文字（对应 Figma 变体「左下直角」，左下角为直角） */
  type?: BadgeType
  /** 尺寸：large=大（默认，搭配 24px 及以上图标）、small=小（搭配 18px 及以下图标） */
  size?: BadgeSize
  /** count 类型：显示的数值 */
  count?: number
  /** count 类型：数值超过多少显示 "<max>+"。默认 99 */
  max?: number
  /** count 类型：count 为 0 时是否仍显示。默认 false（不显示） */
  showZero?: boolean
  /** text 类型：显示的文字，如 "上新啦"。默认 "标签" */
  text?: string
  /** 是否显示 0.5px 白色内描边。默认 true，可显式传 false 关闭 */
  bordered?: boolean
  /** 无障碍名称覆盖：dot 类型默认不朗读（装饰性），传入后改为朗读该文案；count 类型溢出时默认已有
   * "超过 <max>" 的中文朗读，一般不需要传 */
  'aria-label'?: string
  className?: string
}

const markers = componentMarkers(badgeMeta)

const BORDER_STYLE: CSSProperties = {
  // inset 阴影保留半像素宽度，不占用文字空间或改变角标外尺寸。
  boxShadow: `inset 0 0 0 ${vars.size['0-5']} ${vars.color.text.inverse}`,
}

const DOT_SIZE: Record<BadgeSize, string> = {
  large: vars.badge.dotSizeLarge,
  small: vars.badge.dotSizeSmall,
}

const LABEL_TEXT: Record<BadgeSize, string> = {
  large: vars.badge.labelTextLarge,
  small: vars.badge.labelTextSmall,
}

const COUNT_HEIGHT_CLASS: Record<BadgeSize, string> = { large: 'h-16', small: 'h-12' }
const COUNT_SQUARE_CLASS: Record<BadgeSize, string> = { large: 'w-16', small: 'w-12' }
const COUNT_MIN_WIDTH_CLASS: Record<BadgeSize, string> = { large: 'min-w-16', small: 'min-w-12' }
const COUNT_PADDING_X: Record<BadgeSize, string> = { large: vars.badge.countPaddingXLarge, small: vars.badge.countPaddingXSmall }

const TEXT_HEIGHT_CLASS: Record<BadgeSize, string> = { large: 'h-16', small: 'h-14' }
const TEXT_PADDING_LEFT: Record<BadgeSize, string> = { large: vars.badge.textPaddingLeftLarge, small: vars.badge.textPaddingLeftSmall }
const TEXT_PADDING_RIGHT: Record<BadgeSize, string> = { large: vars.badge.textPaddingRightLarge, small: vars.badge.textPaddingRightSmall }

/**
 * 叠加在 icon、头像、商品图片角落的提示角标；组件本身不定位，由调用方通过 `className`/`style`
 * 绝对定位到父元素上（见 rules.md）。不是可交互元素，不会抢焦点。
 */
export function Badge({
  type = 'count',
  size = 'large',
  count,
  max = 99,
  showZero = false,
  text,
  bordered = true,
  'aria-label': ariaLabelProp,
  className,
}: BadgeProps) {
  if (type === 'dot') {
    const dotSize = DOT_SIZE[size]
    const decorative = ariaLabelProp == null
    const style: CSSProperties = { width: dotSize, height: dotSize, boxSizing: 'border-box', ...(bordered ? BORDER_STYLE : {}) }
    return (
      <span
        {...markers}
        aria-hidden={decorative ? true : undefined}
        aria-label={decorative ? undefined : ariaLabelProp}
        className={['inline-block shrink-0 rounded-full bg-status-error', className].filter(Boolean).join(' ')}
        style={style}
      />
    )
  }

  if (type === 'text') {
    // Track C（fix-wave.md）：不再用默认文案"标签"掩盖调用方忘记传 text 的情况——与 count 类型
    // 未传 count 时不渲染（第 127 行）对称，text 类型未传 text 时同样不渲染，而不是显示一个和业务
    // 无关的占位字符串。
    if (text == null) return null
    const style: CSSProperties = {
      font: LABEL_TEXT[size],
      paddingLeft: TEXT_PADDING_LEFT[size],
      paddingRight: TEXT_PADDING_RIGHT[size],
      boxSizing: 'border-box',
      ...(bordered ? BORDER_STYLE : {}),
    }
    return (
      <span
        {...markers}
        aria-label={ariaLabelProp}
        className={[
          'inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-8 rounded-bl-0 bg-status-error text-inverse',
          TEXT_HEIGHT_CLASS[size],
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        style={style}
      >
        {text}
      </span>
    )
  }

  // count
  if (count == null) return null
  if (count === 0 && !showZero) return null
  const overflow = count > max
  const display = overflow ? `${max}+` : String(count)
  const single = !overflow && display.length <= 1
  const ariaLabel = ariaLabelProp ?? (overflow ? `超过 ${max}` : undefined)

  const style: CSSProperties = {
    font: LABEL_TEXT[size],
    paddingLeft: single ? undefined : COUNT_PADDING_X[size],
    paddingRight: single ? undefined : COUNT_PADDING_X[size],
    boxSizing: 'border-box',
    ...(bordered ? BORDER_STYLE : {}),
  }

  return (
    <span
      {...markers}
      aria-label={ariaLabel}
      className={[
        'inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-status-error text-inverse',
        COUNT_HEIGHT_CLASS[size],
        single ? COUNT_SQUARE_CLASS[size] : COUNT_MIN_WIDTH_CLASS[size],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={style}
    >
      {display}
    </span>
  )
}
