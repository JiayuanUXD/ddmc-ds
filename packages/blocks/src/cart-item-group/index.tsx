import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { QuantityControl, SelectButtonOption } from '@ddmc-ds/ui'
import { Price } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
import { cartItemGroupDef } from './cart-item-group.contract.js'

export const cartItemGroupBlock = defineBlock({
  ...cartItemGroupDef,
  render: (props, ctx) => {
    const onItemCheck = ctx.handler('itemCheck')
    const onItemQuantityChange = ctx.handler('itemQuantityChange')
    const onItemPress = ctx.handler('itemPress')
    const onClearExpired = ctx.handler('clearExpired')

    return (
      <div
        className="flex flex-col"
        style={{
          gap: vars.space['9'],
          paddingLeft: vars.space['9'],
          paddingRight: vars.space['9'],
        }}
      >
        {/* 在售商品卡片组 */}
        <div
          className="bg-card rounded-card flex flex-col"
          style={{
            paddingLeft: vars.space['9'],
            paddingRight: vars.space['9'],
            paddingTop: vars.space['10'],
            paddingBottom: vars.space['10'],
          }}
        >
          {/* 分组头部 */}
          <div
            className="flex items-center justify-between"
            style={{
              paddingBottom: vars.space['8'],
            }}
          >
            <span className="type-header-16 text-primary">{props.title}</span>
          </div>

          {/* 商品项列表 */}
          <div className="flex flex-col">
            {props.items.map((item, index) => {
              const isLast = index === props.items.length - 1
              return (
                <div
                  key={item.id}
                  className={`flex items-center ${!isLast ? 'border-b border-subtle' : ''}`}
                  style={{
                    paddingTop: vars.space['9'],
                    paddingBottom: vars.space['9'],
                    gap: vars.space['8'],
                  }}
                >
                  {/* 选择勾选框 */}
                  <SelectButtonOption
                    state={item.checked ? 'selected' : 'unselected'}
                    onPress={() => onItemCheck?.({ id: item.id, checked: !item.checked })}
                    aria-label={`勾选${item.title}`}
                  />

                  {/* 商品图片 */}
                  <button
                    type="button"
                    onClick={onItemPress ? () => onItemPress({ id: item.id }) : undefined}
                    className="shrink-0 cursor-pointer border-none bg-transparent p-0 overflow-hidden rounded-2"
                    style={{
                      width: vars.size['72'],
                      height: vars.size['72'],
                    }}
                  >
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover block"
                    />
                  </button>

                  {/* 商品右侧详情与控制 */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between" style={{ height: vars.size['72'] }}>
                    <div className="flex flex-col" style={{ gap: vars.space['2'] }}>
                      <button
                        type="button"
                        onClick={onItemPress ? () => onItemPress({ id: item.id }) : undefined}
                        className="text-left cursor-pointer border-none bg-transparent p-0"
                      >
                        <span className="type-header-14 text-primary line-clamp-1 block">
                          {item.title}
                        </span>
                      </button>
                      <div className="flex items-center" style={{ gap: vars.space['6'] }}>
                        {item.spec && (
                          <span className="type-standard-11 text-tertiary">{item.spec}</span>
                        )}
                        {item.benefitTag && (
                          <span
                            className="type-standard-11 text-price rounded-2"
                            style={{
                              backgroundColor: vars.color.bg.brandSubtle,
                              paddingLeft: vars.space['4'],
                              paddingRight: vars.space['4'],
                            }}
                          >
                            {item.benefitTag}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* 价格与步进器 */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-baseline" style={{ gap: vars.space['4'] }}>
                        <Price value={item.price} />
                        {item.originPrice && (
                          <s className="type-strike-10 text-disabled">¥{item.originPrice}</s>
                        )}
                      </div>
                      <QuantityControl
                        value={item.quantity}
                        min={1}
                        onChange={({ value }) => onItemQuantityChange?.({ id: item.id, quantity: value })}
                        itemLabel={item.title}
                      />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* 失效商品折叠/清理区 */}
        {props.expiredItems && props.expiredItems.length > 0 && (
          <div
            className="bg-card rounded-card flex flex-col"
            style={{
              paddingLeft: vars.space['9'],
              paddingRight: vars.space['9'],
              paddingTop: vars.space['10'],
              paddingBottom: vars.space['10'],
            }}
          >
            <div className="flex items-center justify-between" style={{ paddingBottom: vars.space['8'] }}>
              <span className="type-header-14 text-secondary">
                失效商品 ({props.expiredItems.length})
              </span>
              <button
                type="button"
                onClick={
                  onClearExpired
                    ? () => onClearExpired({ count: props.expiredItems!.length })
                    : undefined
                }
                className="cursor-pointer border-none bg-transparent p-0 type-standard-12 text-tertiary"
              >
                清空失效商品
              </button>
            </div>
            <div className="flex flex-col">
              {props.expiredItems.map((item, idx) => {
                const isLast = idx === props.expiredItems!.length - 1
                return (
                  <div
                    key={item.id}
                    className={`flex items-center opacity-disabled ${!isLast ? 'border-b border-subtle' : ''}`}
                    style={{
                      paddingTop: vars.space['8'],
                      paddingBottom: vars.space['8'],
                      gap: vars.space['8'],
                    }}
                  >
                    <span
                      className="type-standard-11 text-disabled rounded-full shrink-0 flex items-center justify-center"
                      style={{
                        backgroundColor: vars.color.bg.page,
                        width: vars.size['18'],
                        height: vars.size['18'],
                      }}
                    >
                      !
                    </span>
                    <img
                      src={item.image}
                      alt={item.title}
                      className="shrink-0 object-cover block rounded-2"
                      style={{
                        width: vars.size['44'],
                        height: vars.size['44'],
                      }}
                    />
                    <div className="flex-1 min-w-0 flex items-center justify-between">
                      <span className="type-standard-12 text-secondary truncate">{item.title}</span>
                      <span className="type-standard-11 text-disabled shrink-0">{item.reason}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    )
  },
})

export default cartItemGroupBlock
