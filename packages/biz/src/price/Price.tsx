import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { priceContract } from './price.contract.js'

export interface PriceProps {
  /** 价格数值字符串，如 "38.76"；组件内部按小数点拆分整数与小数 */
  value: string
  /** 计量单位，如 "/份" */
  unit?: string
  /** 价格右侧灰色附加信息，如 "约¥33.5/500g" */
  extra?: string
  className?: string
}

/**
 * 按小数点拆分价格：整数部分不含小数点，小数部分保留前导的点（如 ".76"）。
 * 没有小数点时小数部分为空字符串。不做补零/截断——ddds 的 `splitPrice` 就是这个规则
 * （`"9.9"` → `["9", ".9"]`，不是 `["9", ".90"]`），本组件按 ddds 原样迁移。
 */
export function splitPrice(value: string): [string, string] {
  const i = value.indexOf('.')
  return i < 0 ? [value, ''] : [value.slice(0, i), value.slice(i)]
}

const markers = componentMarkers(priceContract)

/** 售价：¥ + 整数 + 小数 + 单位 + 灰色附加信息，整数与小数分开排版（见 rules.md）。 */
export function Price({ value, unit, extra, className }: PriceProps) {
  const [int, dec] = splitPrice(value)
  return (
    <div {...markers} className={['inline-flex items-end gap-6 whitespace-nowrap', className].filter(Boolean).join(' ')}>
      <div className="flex items-end">
        <div className="flex items-baseline text-price">
          <span className="type-price-16">¥</span>
          <span className="type-price-28">{int}</span>
          {dec && <span className="type-price-16">{dec}</span>}
        </div>
        {unit && <span className="pb-5 type-standard-14 text-tertiary">{unit}</span>}
      </div>
      {extra && <span className="pb-5 type-standard-14 text-tertiary">{extra}</span>}
    </div>
  )
}
