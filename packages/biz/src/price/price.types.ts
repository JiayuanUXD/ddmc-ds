export interface LegacyPriceProps {
  /** 价格数值字符串，如 "38.76"；组件内部按小数点拆分整数与小数 */
  value: string
  /** 计量单位，如 "/份" */
  unit?: string
  /** 价格右侧灰色附加信息，如 "约¥33.5/500g" */
  extra?: string
  className?: string
}

export type PriceSize = 'detail' | 'card' | 'compact' | 'cart' | 'settle'
export interface PriceProps extends LegacyPriceProps {
  /** 商详、单/双列商卡、三列紧凑商卡、购物车 */
  size?: PriceSize
  /** inline 单行；stacked 次要价格放第二行 */
  layout?: 'inline' | 'stacked'
  tone?: 'default' | 'member' | 'secondary' | 'unavailable'
  originalPrice?: string
  regularPrice?: string
  memberPrice?: string
  prefix?: string
  prefixStyle?: 'text' | 'badge'
  estimate?: string
  /** 购物车第二行的预估价格；不传时非购物车的 value 本身即预估价 */
  estimatedValue?: string
  extraPlacement?: 'inline' | 'below'
  onEstimatePress?: () => void
}
