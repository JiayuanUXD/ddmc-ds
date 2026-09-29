import type { CSSProperties, ReactElement } from 'react'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { vars } from '@ddmc-ds/tokens'
import { productInfoListMeta } from './product-info-list.meta.js'

export interface ProductInfoValue {
  /** 主值文本，如 "2022年12月01日" */
  text: string
  /** 行内灰色补充，自动附加全角括号，如 "时间以实物为准" → （时间以实物为准） */
  remark?: string
  /** 值下方的灰色说明行，如 "具体产地以实际购买商品批次为准" */
  description?: string
}

export interface ProductInfoRow {
  /** 左列参数名称，如 "生产日期" */
  name: string
  /** 右列值列表 */
  values: ProductInfoValue[]
}

export interface ProductInfoListProps {
  /** 标题，默认 "详情" */
  title?: string
  /** 参数行列表 */
  rows: ProductInfoRow[]
  className?: string
  style?: CSSProperties
}

export function ProductInfoList({
  title = '详情',
  rows = [],
  className,
  style,
}: ProductInfoListProps): ReactElement {
  const markers = componentMarkers(productInfoListMeta)

  return (
    <div
      {...markers}
      className={className}
      style={{
        display: 'flex',
        width: '100%',
        flexDirection: 'column',
        borderTopLeftRadius: vars.radius['12'],
        borderTopRightRadius: vars.radius['12'],
        backgroundColor: vars.color.bg.card,
        paddingLeft: vars.space['18'],
        paddingRight: vars.space['18'],
        paddingTop: vars.space['18'],
        boxSizing: 'border-box',
        ...style,
      }}
    >
      <div
        style={{
          borderBottom: `${vars.size['1']} dashed ${vars.color.border.default}`,
          paddingBottom: vars.productInfoList.headerPaddingBottom,
        }}
      >
        <p
          className="type-header-16"
          style={{
            lineHeight: vars.productInfoList.titleLineHeight,
            color: vars.color.text.primary,
            margin: vars.size['0'],
          }}
        >
          {title}
        </p>
      </div>

      {rows.map((row, i) => {
        const isLast = i === rows.length - 1
        return (
          <div
            key={`${row.name}-${i}`}
            style={{
              display: 'flex',
              alignItems: 'baseline',
              paddingTop: vars.productInfoList.rowPaddingY,
              paddingBottom: isLast
                ? vars.productInfoList.rowPaddingY
                : vars.productInfoList.rowPaddingBottomWithBorder,
              borderBottom: isLast
                ? undefined
                : `${vars.size['1']} dashed ${vars.color.border.default}`,
            }}
          >
            <p
              className="type-standard-14"
              style={{
                width: vars.productInfoList.labelWidth,
                flexShrink: 0,
                lineHeight: vars.productInfoList.labelLineHeight,
                color: vars.color.text.secondary,
                margin: vars.size['0'],
              }}
            >
              {row.name}
            </p>
            <div
              style={{
                display: 'flex',
                minWidth: vars.size['0'],
                flex: 1,
                flexDirection: 'column',
                gap: vars.space['9'],
              }}
            >
              {row.values.flatMap((v, j) => {
                const lines = [
                  <p
                    key={`v${j}`}
                    className="type-standard-14"
                    style={{
                      lineHeight: vars.size['16'],
                      color: vars.color.text.primary,
                      margin: vars.size['0'],
                    }}
                  >
                    {v.text}
                    {v.remark && (
                      <span
                        className="type-standard-12"
                        style={{
                          color: vars.color.text.tertiary,
                        }}
                      >
                        （{v.remark}）
                      </span>
                    )}
                  </p>,
                ]
                if (v.description) {
                  lines.push(
                    <p
                      key={`n${j}`}
                      className="type-standard-12"
                      style={{
                        lineHeight: vars.size['14'],
                        color: vars.color.text.tertiary,
                        margin: vars.size['0'],
                      }}
                    >
                      {v.description}
                    </p>,
                  );
                }
                return lines
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}
