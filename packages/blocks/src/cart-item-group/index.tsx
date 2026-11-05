import React from 'react'
import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable, Stepper, SelectButtonOption } from '@ddmc-ds/ui'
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

    // 接手 T7（评审 C4）：数量与勾选以 quantities / checkedIds 为准（页面变量受控），不传时退回 items[] 里的值（旧示例不变）
    const quantityOf = (item: (typeof props.items)[number]) => props.quantities?.[item.id] ?? item.quantity
    const isChecked = (item: (typeof props.items)[number]) => (props.checkedIds ? props.checkedIds.includes(item.id) : item.checked)
    const currentQuantities = (): Record<string, number> => Object.fromEntries(props.items.map((item) => [item.id, quantityOf(item)]))
    const changeQuantity =
      onItemQuantityChange &&
      ((id: string, quantity: number) => {
        const quantities = { ...currentQuantities(), [id]: quantity }
        const totalQuantity = Object.values(quantities).reduce((sum, n) => sum + n, 0)
        onItemQuantityChange({ id, quantity, quantities, totalQuantity })
      })
    const toggleCheck =
      onItemCheck &&
      ((id: string, checked: boolean) => {
        const checkedIds = props.items.filter((item) => (item.id === id ? checked : isChecked(item))).map((item) => item.id)
        onItemCheck({ id, checked, checkedIds })
      })
    const showExpired = props.expiredVisible && props.expiredItems && props.expiredItems.length > 0

    return (
      // isolate（接手 T4 修复轮 1，评审 M-3）：下面「清空失效商品」按钮用 z-sticky 抬层，根节点建层叠上下文把这个层级关在楼层里，
      // 不外溢到页面骨架（否则会盖过沉浸式头部同为 z-sticky、在 DOM 里更靠前的状态栏）——与 ProductCard 根节点的 isolate 同一做法
      <div
        className="isolate flex flex-col"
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
                  {/* 选择勾选框：多选语义（复验收 §4 次要-6，接手 T7） */}
                  <SelectButtonOption
                    selectionMode="multiple"
                    state={isChecked(item) ? 'selected' : 'unselected'}
                    onPress={toggleCheck && (() => toggleCheck(item.id, !isChecked(item)))}
                    aria-label={`勾选${item.title}`}
                    // z-sticky（接手整修 A）：右边商品图里的叠色层是定位元素，会画在勾选框 44 热区（向右探出 10，与商品图相隔 space.8）之上；
                    // 抬层后与改版前一样由勾选框占住这 2px（层级由根节点的 isolate 关在楼层里，同下面「清空失效商品」的做法）
                    className="z-sticky"
                  />

                  {/* 商品图：75×75（Figma AJikPirZmrpaP59L6Gqhnn 21895:86322）、白底圆角 9、图片按 contain 铺，上叠 #F8F8F8 正片叠底 */}
                  <OptionalPressable
                    aria-label={`查看${item.title}`}
                    onPress={onItemPress && (() => onItemPress({ id: item.id }))}
                    className="relative shrink-0 cursor-pointer bg-card p-0 overflow-hidden rounded-9 text-center"
                    style={{
                      width: vars.cartItemGroup.imageSize,
                      height: vars.cartItemGroup.imageSize,
                    }}
                  >
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-contain block"
                    />
                    <span
                      aria-hidden="true"
                      data-part="image-overlay"
                      className="absolute inset-0"
                      style={{ backgroundColor: vars.cartItemGroup.imageOverlay, mixBlendMode: 'multiply' }}
                    />
                  </OptionalPressable>

                  {/* 商品右侧详情与控制（高与商品图相同，Figma AJikPirZmrpaP59L6Gqhnn 21895:86322） */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between" style={{ height: vars.cartItemGroup.imageSize }}>
                    <div className="flex flex-col" style={{ gap: vars.space['2'] }}>
                      <OptionalPressable
                        onPress={onItemPress && (() => onItemPress({ id: item.id }))}
                        className="hit-area-min-y relative text-left cursor-pointer bg-transparent p-0"
                      >
                        {/* 商品名 14/16/400 DARK（Figma AJikPirZmrpaP59L6Gqhnn 21895:86322） */}
                        <span className="type-standard-14 text-primary line-clamp-1 block">
                          {item.title}
                        </span>
                      </OptionalPressable>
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
                          // 划线价 12/14 GRAY #808080、删除线（Figma AJikPirZmrpaP59L6Gqhnn 21895:86322）
                          <s className="type-strike-12 text-tertiary">¥{item.originPrice}</s>
                        )}
                      </div>
                      {/* 没有接 onChange 时改用 defaultValue（非受控）：CONVENTIONS §3 允许"不传 onChange
                          也能用"，但受控的 value + 缺席的 onChange 会让加减号变成点了没反应的控件 */}
                      <Stepper
                        variant="shopping"
                        max={999}
                        {...(changeQuantity
                          ? { value: quantityOf(item) }
                          : { defaultValue: quantityOf(item) })}
                        min={1}
                        onChange={changeQuantity && (({ value }) => changeQuantity(item.id, value))}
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
        {showExpired && props.expiredItems && (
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
              {/* 失效区标题 14/16 DARK #1A1A1A（Figma AJikPirZmrpaP59L6Gqhnn 21895:86322） */}
              <span className="type-standard-14 text-primary">
                失效商品 ({props.expiredItems.length})
              </span>
              {/* 接手 T4（触控探针遍历全部变体后发现）：下面的失效商品行带 opacity-disabled，透明度会建立层叠上下文、画在本按钮
                  之上，热区往下扩的 15px 被第一行盖住（5 个探针有 2 个落在行上）。失效商品行不可交互，按 CONVENTIONS §8.3
                  热区探入纯展示元素不算重叠——用 z-sticky 把本按钮抬到它们上面，视觉不变。层级由根节点的 isolate 关在楼层里
                  （修复轮 1，评审 M-3），与 ProductCard 加购按钮的做法（z-sticky + 根节点 isolate）相同。 */}
              <OptionalPressable
                onPress={onClearExpired && (() => onClearExpired({ count: props.expiredItems!.length }))}
                className="hit-area-min-y z-sticky cursor-pointer bg-transparent p-0 type-standard-14"
                // 「清空失效商品」14/16 RED #FF3133（Figma AJikPirZmrpaP59L6Gqhnn 21895:86322）；红字表示破坏性操作，取 color.status.error
                style={{ position: 'relative', color: vars.color.status.error }}
              >
                清空失效商品
              </OptionalPressable>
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
