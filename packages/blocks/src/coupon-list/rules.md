# 优惠券列表区（CouponList）使用规则

参考：ddds `src/blocks/优惠券列表区/index.tsx`（Figma 专享券 25708:144209 / 可用优惠券
25708:144220）。内部渲染 `@ddmc-ds/biz` 的 `CouponCard` 列表。

## 什么时候用

优惠面板（`sheet` 浮层）里展示一组优惠券（会员专享券、可用优惠券等），`content` 插槽内使用。商详页
的优惠面板通常放两个实例：会员专享券在前，可用优惠券在后。

## Props 与期望的 mock 路径

优惠面板里有两个实例，分别对应 `content/mocks/coupon.json` 的 `memberCoupons`（会员专享）与
`availableCoupons`（可用优惠券）。

| Prop | 类型 | mock 路径（以 memberCoupons 为例） | 说明 |
|------|------|------|------|
| `title` | `string`（必填） | `coupon.memberCoupons.title` | 如"会员专享品牌券" |
| `coupons` | `CouponItem[]`（必填） | `coupon.memberCoupons.coupons` | 优惠券列表 |

`CouponItem` 字段与 `@ddmc-ds/biz` `CouponCard` 的契约同名同形（`type`/`amount`/`threshold`/
`title`/`memberBadge`/`remainingHint`/`expiry`/`note`/`scope`/`button`/`expanded`，详见
`packages/biz/src/coupon-card/rules.md`），多一个：

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | `string` | 事件载荷 `{ couponId }` 用它标识具体是哪一张券；页面内建议保持唯一 |

## 事件

| 事件 | 载荷 | 说明 |
|------|------|------|
| `claim` | `{ couponId: string }` | 点击某张券的按钮（"去使用"/"立即领取"/"立即膨胀"），`couponId` 为该券的 `id` |

## 决策：ddds 的"使用"/"领取"两个事件合并为一个 `claim`

ddds 按 `按钮` 字段的取值把点击分成 `使用`/`领取` 两个不同事件（载荷 `{ 标题 }`）。阶段 1 的优惠
面板没有真实的领取/核销后端，页面侧目前不需要区分这两种意图；新实现统一成一个 `claim` 事件，载荷
换成更适合跨页面追踪的 `{ couponId }`（而不是容易重复的标题文案）。如果后续阶段需要区分领取与
使用两种流程，应在这里拆回两个事件，而不是让页面配置自己解析 `couponId` 反推按钮类型。

## 决策："使用范围"行不接页面事件

`CouponCard` 的 `scope` 行本身支持独立的 `onScopePress` 回调，但本楼层没有为它声明单独的楼层事件
（任务书只要求 `claim` 一个事件）。`scope` 文字仍然会渲染（`CouponCard` 内部用 `Pressable` 包装），
只是点击暂时没有可观察的效果；后续阶段如果要展示使用范围详情，再补一个 `scopePress` 事件。

## 常见误用

- 把 `CouponList` 放进 `footer` 插槽 → 只放 `content`
- 忘记给每张券一个唯一 `id` → `claim` 事件的 `couponId` 会重复，页面侧无法区分点的是哪一张

## 示例

```tsx
import { blocks, demoBlockContext } from '@ddmc-ds/blocks'

blocks.CouponList.render(
  { title: '可用优惠券', coupons: [{ id: 'c1', amount: '6', threshold: '满 109 元使用', title: '优惠券名称', expiry: '有效期至 2026-08-31 23:59' }] },
  demoBlockContext('coupon-list-1'),
)
```
