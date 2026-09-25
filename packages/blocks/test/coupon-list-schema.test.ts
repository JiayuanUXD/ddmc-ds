// C2（final-fix-C）：CouponList 的优惠券项 schema 曾经在 coupon-list.contract.ts 里重新手写一份，
// 字段名/类型与 @ddmc-ds/biz 的 CouponCard 契约凑巧一致，但 label/description 文案是各自维护的
// 两份拷贝（对比 packages/biz/src/coupon-card/coupon-card.contract.ts 与旧版
// packages/blocks/src/coupon-list/coupon-list.contract.ts 能看到好几处文案已经不一样了，如 "type"
// "amount""memberBadge""remainingHint""note""expanded" 的 description）——两处迟早会继续漂移。
// 改成直接复用 couponCardContract.props 的字段定义（同一个 zod 实例），从根上让漂移不可能发生。
import { describe, expect, it } from 'vitest'
import type { ZodRawShape, ZodType } from 'zod'
import { couponCardContract } from '@ddmc-ds/biz/contracts'
import { blockContracts } from '../src/contracts.js'

// CouponCard 契约里不进入"列表项"schema 的字段：两个事件回调改由楼层自己的 claim/scopePress 事件
// 表达（coupon-list.contract.ts 顶部注释与 rules.md 已说明），className 是单个卡片渲染时的类名，
// 列表场景不需要单独设置。
const EXCLUDED_FROM_ITEM_SCHEMA = new Set(['onButtonPress', 'onScopePress', 'className'])

function couponListItemShape(): ZodRawShape {
  // 通过公开契约（而不是私有的 couponItemSchema）拿到列表项 schema：CouponList 的顶层 props 是
  // { title, coupons: z.array(itemSchema) }，zod v4 的 ZodArray 用 `.element` 暴露元素 schema——
  // 与文件顶部 `satisfies Omit<BlockDef<typeof couponListProps.shape>, 'render'>` 用到的
  // `.shape` 是同一套已经在本仓库里验证过的 v4 API。
  const couponsField = blockContracts.CouponList.props.shape.coupons as unknown as { element: { shape: ZodRawShape } }
  return couponsField.element.shape
}

describe('CouponList 的优惠券项 schema 派生自 CouponCard 契约，不再手工复制一份（C2）', () => {
  const itemShape = couponListItemShape()
  const cardShape = couponCardContract.props.shape as Record<string, ZodType>
  const sharedFieldNames = Object.keys(cardShape).filter((key) => !EXCLUDED_FROM_ITEM_SCHEMA.has(key))

  it(`与 CouponCard 共享的 ${sharedFieldNames.length} 个字段是同一个 zod 定义（引用相同的实例，不是各自重复声明）`, () => {
    for (const key of sharedFieldNames) {
      expect(itemShape[key], `coupon-list 的 "${key}" 字段应该直接复用 couponCardContract.props.shape.${key}，而不是自己重新 z.xxx(...) 一遍`).toBe(
        cardShape[key],
      )
    }
  })

  it('列表专属的 id 字段之外，不包含 CouponCard 的事件回调 / className', () => {
    expect(itemShape.onButtonPress).toBeUndefined()
    expect(itemShape.onScopePress).toBeUndefined()
    expect(itemShape.className).toBeUndefined()
  })

  it('JSON Schema 结构等价：字段集合、必填集合、每个字段的 type/enum 都不变（说明书 C2 要求的"输出等价"；文案改成与 CouponCard 一致是有意为之，不在"等价"范围内单独锁死）', () => {
    const items = (blockContracts.CouponList.jsonSchema as { properties: { coupons: { items: Record<string, unknown> } } }).properties.coupons.items as {
      properties: Record<string, { type?: string; enum?: string[] }>
      required: string[]
      additionalProperties: boolean
    }
    const expectedKeys = ['id', 'type', 'amount', 'threshold', 'title', 'memberBadge', 'remainingHint', 'expiry', 'note', 'scope', 'button', 'expanded']
    expect(Object.keys(items.properties).sort()).toEqual([...expectedKeys].sort())
    expect(items.required.sort()).toEqual(['id', 'amount', 'threshold', 'title', 'expiry'].sort())
    expect(items.additionalProperties).toBe(false)
    expect(items.properties.type!.enum).toEqual(['member', 'regular'])
    expect(items.properties.button!.enum).toEqual(['use', 'claim', 'expand', 'none'])
    const booleanFields = new Set(['memberBadge', 'expanded'])
    for (const key of expectedKeys) {
      expect(items.properties[key]!.type, `字段 "${key}" 的 JSON Schema type`).toBe(booleanFields.has(key) ? 'boolean' : 'string')
    }
  })
})
