import type { CSSProperties, ReactNode } from 'react'
import { values, vars } from '@ddmc-ds/tokens'
import { componentMarkers } from '../contract/index.js'
import { tagContract } from './tag.contract.js'

export type TagVariant = 'basic' | 'solid' | 'outline' | 'dashed'
export type TagColor = 'green' | 'red' | 'blue' | 'neutral'
export type TagSize = '28' | '24' | '18' | '14'

export interface TagProps {
  /** 类型：basic=浅底色，solid=主色填充，outline=透明+实线描边，dashed=透明+虚线描边。默认 basic */
  variant?: TagVariant
  /** 颜色：green/red/blue/neutral。默认 green */
  color?: TagColor
  /** 尺寸：对应行高 28/24/18/14px。默认 24 */
  size?: TagSize
  /** 圆角：true=胶囊形。默认 false */
  pill?: boolean
  children: ReactNode
  className?: string
}

const COLOR_TOKENS: Record<TagColor, { primary: string; subtleBg: string }> = {
  green: { primary: vars.color.brand.default, subtleBg: vars.color.brand.subtle },
  red: { primary: vars.color.status.error, subtleBg: vars.tag.bgRedSubtle },
  blue: { primary: vars.color.status.info, subtleBg: vars.tag.bgBlueSubtle },
  neutral: { primary: vars.color.text.primary, subtleBg: vars.color.bg.page },
}

/** values.space 的数字阶梯键；排除 "card"/"page" 两个带用途的嵌套对象（不是纯像素阶梯） */
type SpaceStep = Exclude<keyof typeof values.space, 'card' | 'page'>

interface SizeSpec {
  textClass: string
  paddingXKey: SpaceStep
  paddingYKey: SpaceStep
  pillExtraXKey: SpaceStep
  radiusKey: keyof typeof values.radius
}

const SIZE_SPEC: Record<TagSize, SizeSpec> = {
  '28': { textClass: 'type-standard-14', paddingXKey: '12', paddingYKey: '6', pillExtraXKey: '0', radiusKey: '6' },
  '24': { textClass: 'type-standard-12', paddingXKey: '9', paddingYKey: '5', pillExtraXKey: '2', radiusKey: '3' },
  '18': { textClass: 'type-standard-11', paddingXKey: '6', paddingYKey: '2', pillExtraXKey: '2', radiusKey: '3' },
  '14': { textClass: 'type-standard-10', paddingXKey: '3', paddingYKey: '1', pillExtraXKey: '2', radiusKey: '3' },
}

function px(key: SpaceStep): number {
  return Number.parseFloat(values.space[key])
}

function variantStyle(variant: TagVariant, primary: string, subtleBg: string): CSSProperties {
  switch (variant) {
    case 'basic':
      return { background: subtleBg, color: primary }
    case 'solid':
      return { background: primary, color: vars.color.text.inverse }
    case 'outline':
      return { background: 'transparent', color: primary, borderStyle: 'solid', borderColor: primary, borderWidth: vars.size['0-5'] }
    case 'dashed':
      return { background: 'transparent', color: primary, borderStyle: 'dashed', borderColor: primary, borderWidth: vars.size['0-5'] }
  }
}

const markers = componentMarkers(tagContract)

/** 行内文字标签：标注商品/菜谱的属性、状态、来源等信息（见 rules.md 的类型/颜色/尺寸选择规则）。 */
export function Tag({ variant = 'basic', color = 'green', size = '24', pill = false, children, className }: TagProps) {
  const { primary, subtleBg } = COLOR_TOKENS[color]
  const spec = SIZE_SPEC[size]
  const paddingX = px(spec.paddingXKey) + (pill ? px(spec.pillExtraXKey) : 0)

  const style: CSSProperties = {
    ...variantStyle(variant, primary, subtleBg),
    borderRadius: pill ? vars.radius.full : vars.radius[spec.radiusKey],
    paddingLeft: paddingX,
    paddingRight: paddingX,
    paddingTop: vars.space[spec.paddingYKey],
    paddingBottom: vars.space[spec.paddingYKey],
  }

  return (
    <span
      {...markers}
      className={['inline-flex items-center gap-2 whitespace-nowrap', spec.textClass, className].filter(Boolean).join(' ')}
      style={style}
    >
      {children}
    </span>
  )
}
