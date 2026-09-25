# 优惠活动（PromoActivities）使用规则

参考：ddds `src/blocks/优惠活动/index.tsx`（Figma 25708:144137）。内部复用 `@ddmc-ds/ui` 的 `Tag`
（活动标签）与 `Button`（底部"查看全部"）。

## 什么时候用

优惠面板（`sheet` 浮层）里展示满减/任选/绿卡专享等优惠活动明细，`content` 插槽内使用，紧跟在
`PriceEstimate` 之后。

## Props 与期望的 mock 路径

全部路径以 `coupon.activities` 为前缀：

| Prop | 类型 | mock 路径 | 说明 |
|------|------|------|------|
| `activities` | `Activity[]`（必填） | `coupon.activities` | 活动列表 |

`Activity` 形状：

| 字段 | 类型 | 说明 |
|------|------|------|
| `badge` | `string` | 红色实心标签文字，如"满两件""N元任选""绿卡专享" |
| `text` | `string` | 活动文案 |
| `gifts` | `Gift[]`（默认 `[]`） | 赠品行列表 |

`Gift` 形状：`{ name: string; quantity: string; image?: string }`（`image` 不传则不渲染图片）。

## 事件

| 事件 | 载荷 | 说明 |
|------|------|------|
| `viewAll` | 无 | 点击底部"查看全部"按钮，与 ddds `查看全部` 对应 |

## 决策：标签固定用 `Tag variant="solid" color="red" size="18"`

ddds 的 `<标签 类型="实心" 颜色="红色" 尺寸="18">` 直接对应 `@ddmc-ds/ui` 已迁移的 `Tag` 组件同一
变体组合，不再引入专属组件值——颜色/圆角/内边距全部由 `Tag` 自己的契约与组件值负责。

## 决策：`赠品` 用对象数组，字段名与 `CouponList`/其余楼层的数组字段风格一致

ddds 的赠品字段是 `名`/`数量`/`图`；新实现改为 `name`/`quantity`/`image`，与本仓库其余楼层的
"对象数组、每个字段都标中文名"约定一致。本阶段的 mock 数据（`coupon.activities` 的"绿卡专享"活动）
没有赠品图片，`image` 字段留空即可，不需要新增图片资源。

## 常见误用

- 把 `PromoActivities` 放进 `footer` 插槽 → 只放 `content`
- 期望标签支持自定义颜色 → 目前固定红色实心，与 ddds 一致（ddds 源码里也没有其它颜色的用例）

## 示例

```tsx
import { blocks, demoBlockContext } from '@ddmc-ds/blocks'

blocks.PromoActivities.render(
  { activities: [{ badge: '满两件', text: '满两件立享8.00折；满3件立享6.50折', gifts: [] }] },
  demoBlockContext('promo-activities-1'),
)
```
