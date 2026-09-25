import type { CSSProperties } from 'react'
import { vars } from '@ddmc-ds/tokens'
import type { Demo } from '@ddmc-ds/ui'
import { defineBlock, demoBlockContext } from '../define.js'
import { priceEstimateDef } from './price-estimate.contract.js'

const cardBorder: CSSProperties = { borderWidth: vars.size['0-5'], borderStyle: 'solid', borderColor: vars.priceEstimate.border }

export const priceEstimateBlock = defineBlock({
  ...priceEstimateDef,
  render: (props) => (
    <div className="px-page-gutter pb-page-gutter">
      <p className="type-standard-12 mb-6 text-secondary">{props.title}</p>
      <div className="overflow-hidden rounded-12 bg-card" style={cardBorder}>
        <div className="flex items-baseline justify-between px-12 py-9" style={{ background: vars.priceEstimate.headerBg }}>
          <span className="type-standard-12 text-price">
            预估单价 <span className="type-price-20">¥{props.estimatedPrice}</span>
          </span>
          {props.total && <span className="type-standard-12 text-secondary">{props.total}</span>}
        </div>
        {props.rows.map((row, i) => (
          <div key={`${i}-${row.label}`} className="flex items-center justify-between px-12 py-9">
            <span className="type-standard-12 text-primary">{row.label}</span>
            <span className={`type-standard-12 ${row.discount ? 'text-price' : 'text-primary'}`}>
              {row.value}
              {row.originalValue && <s className="ml-4 type-strike-10 text-disabled">{row.originalValue}</s>}
            </span>
          </div>
        ))}
      </div>
    </div>
  ),
})

export const demos: Demo[] = [
  {
    name: 'default',
    label: '购买 1 份',
    render: () =>
      priceEstimateBlock.render(
        {
          title: '购买 1 份享受以下优惠',
          estimatedPrice: '16.9',
          rows: [
            { label: '商品金额（绿卡价）', value: '￥19.9' },
            { label: '促销（满15.0元减3.0元）', value: '-￥3', discount: true },
          ],
        },
        demoBlockContext('price-estimate-demo'),
      ),
  },
  {
    name: 'multi',
    label: '购买 3 份',
    render: () =>
      priceEstimateBlock.render(
        {
          title: '购买 3 份享受以下优惠',
          estimatedPrice: '11.94',
          total: '合计 ¥47.76',
          rows: [
            { label: '商品金额（绿卡价）', value: '￥19.9', originalValue: '3 × ¥19.9' },
            { label: '促销（满15.0元减3.0元）', value: '-￥3', discount: true },
          ],
        },
        demoBlockContext('price-estimate-demo-multi'),
      ),
  },
]
