import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { defineBlock } from '../define.js'
import { orderInfoRowsDef } from './order-info-rows.contract.js'

// 接手 T13：Figma AJikPirZmrpaP59L6Gqhnn 订单详情帧 25708:175995 的「预约时间/收货地址」25708:176005（白底 r=12，纵向 gap 0）。
// 每行是「列表」实例（组件 10204:54355「类型=单行; 右边=主信息; 左边=主标题」，25708:176006/176007）：pad 15、gap 9、纵向居中；
//   左标题 14/16/400 #808080（I25708:176006;3981:58506，type-standard-14 + text-tertiary）；
//   右内容 14/16/400 #333333 右对齐（I25708:176006;3981:58511 → order-info-rows.value-text），地址两行用 \n 分隔（I25708:176007;3981:58511）。
//   第一行下边线 0.5 #EEEEEE 内侧（25708:176006 sw=0/0/0.5/0 → order-info-rows.divider），用 inset box-shadow 画，不改变行高。
// 帧里两行实例宽 357（FIXED），没有拉满 372，右边空 15，是帧里的瑕疵（inventory §1.2、§7 第 8 条）——这里按铺满实现。
// 页面边距在外包 div 上（P3-R15）：左右与上方 space.page.gutter（「信息」25708:175996 pad 9 / gap 9）。

export const orderInfoRowsBlock = defineBlock({
  ...orderInfoRowsDef,
  render: (props) => {
    const lastRow = props.rows.at(-1)
    return (
      <div style={{ margin: `${vars.space.page.gutter} ${vars.space.page.gutter} 0` }}>
        <div className="flex flex-col bg-card" style={{ borderRadius: vars.radius.card }}>
          {props.rows.map((row, index) => (
            <div
              key={`${index}-${row.label}`}
              className="flex items-center"
              style={{
                padding: vars.space['15'],
                gap: vars.space['9'],
                boxShadow: row === lastRow ? 'none' : `inset 0 calc(${vars.size['0-5']} * -1) 0 0 ${vars.orderInfoRows.divider}`,
              }}
            >
              <span className="type-standard-14 text-tertiary shrink-0">{row.label}</span>
              <span className="type-standard-14 min-w-0 flex-1 whitespace-pre-line text-right" style={{ color: vars.orderInfoRows.valueText }}>
                {row.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    )
  },
})

export default orderInfoRowsBlock
