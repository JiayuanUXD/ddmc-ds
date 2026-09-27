# 价格文字标签（PriceTextTag）使用规则

视觉来源：ddds `src/components/价格文字标签/`（只读，Figma node `10145:67460`）。

## 什么时候用

"今日疯抢"场景中非标准疯抢价格的特殊价格标签（尝鲜价、补贴价等）。

## 什么时候不用

- 标准疯抢价 → 用 `FrenzyPriceTag`
- 普通商品价格 → 直接用文字样式，不用此组件
- 已在"今日疯抢"模块内使用时由内部自动渲染

## 变体选择

**`variant`（风格）：**

| 场景 | variant | 说明 |
|------|------|------|
| 显示价格数字 + 可选划线原价 | `pinkPrice` | 粉底 + 红色价格数字 |
| 尝鲜价、特惠价等文字描述 | `pinkText` | 粉底 + 红色文字 |
| 补贴价等强调场景 | `redText` | 红底 + 白色文字 |

## 关键 Props

- `variant="pinkPrice"` 时传 `price`（必填）和 `originalPrice`（可选划线原价）
- `variant="pinkText"` 或 `"redText"` 时传 `text`

## 示例

```tsx
import { PriceTextTag } from '@ddmc-ds/ui'

<PriceTextTag variant="pinkPrice" price="6.5" originalPrice="23.88" />
<PriceTextTag variant="pinkText" text="尝鲜价¥16.55" />
<PriceTextTag variant="redText" text="补贴价¥99.9" />
```

## 决策：粉底色复用 `color.status.errorSubtle`，不单独登记组件值

ddds 的粉底色是 `#FFEFEF`（Figma 专属值，源码注释"与色板无精确对应"）。实测这个值与语义值
`color.status.errorSubtle`（= `color.red.50` = `#FFF5F5`）的感知色差 ΔE2000 = 2.61——与
`frenzy-price-tag.badge-gradient` 说明里 `#FFF0F0` 归并到同一个语义值（ΔE2000 = 2.19）几乎同一
量级，都远低于人眼可分辨的阈值（一般认为 ΔE2000 < 2 几乎不可见，2-10 之间需要仔细对比才能看出
差异）。两个"今日疯抢"场景的粉底色因此都复用 `color.status.errorSubtle`，不为 0.61 的差值单独
登记一个 `price-text-tag.bg` 组件值。

## 决策：有划线原价时提供组合的无障碍名称

`pinkPrice` 风格带 `originalPrice` 时，现价与原价是两个独立的 `<span>`（一个在粉色药丸内，一个
在药丸外、带删除线），屏幕阅读器按视觉顺序朗读会念成"¥6.5 ¥23.88"，听不出哪个是原价、哪个是
现价。组件在外层容器加了 `aria-label="原价 ¥23.88，现价 ¥6.5"` 消除歧义；不带原价时现价数字本身
已经是完整信息，不需要额外的无障碍名称。

## ddds 对比

**Fix round 1 #3：以下 file:line 引用已按重新逐行核对的 ddds 源码更正（原引用普遍偏差 1-8 行，取值本身没有错）。**

| 属性 | ddds 取值（`价格文字标签.tsx`） | 新实现取值 | 匹配 |
|------|------|------|------|
| pinkPrice 药丸高度 | `16`（第 33 行） | `size.16` | ✅ |
| pinkPrice 药丸左右内边距 | `3`（第 34-35 行） | `space.3` | ✅ |
| pinkPrice 药丸底色 | `#FFEFEF`（第 14 行定义、第 36 行使用） | `color.status.errorSubtle`（ΔE2000=2.61，见上） | ⚠ 极近似 |
| pinkPrice 药丸圆角 | `10`（第 37 行） | `radius.10` | ✅ |
| pinkPrice 价格文字 | DdmcSans Bold 12px/14px 红色（第 42-46 行） | `text.price.12` + `color.price.default` | ✅ |
| 药丸与原价间距 | `gap: 3`（第 25 行） | `space.3` | ✅ |
| 原价文字 | PingFang 400 11px/14px `#808080` 删除线（第 55-60 行） | `text.standard.11` + `color.text.tertiary` + `textDecoration: line-through` | ✅ |
| pinkText/redText 高度 | `16`（第 79 行） | `size.16` | ✅ |
| pinkText/redText 左右内边距 | `4`（第 80-81 行） | `space.4` | ✅ |
| pinkText/redText 圆角 | `8`（第 83 行） | `radius.8` | ✅ |
| pinkText/redText 文字 | PingFang medium 11px/14px（第 88-91 行） | `price-text-tag.label-text`（新增组件值） | ✅ |
| redText 底色/文字色 | `#FF3133` / 白（第 82/92 行） | `color.status.error` / `color.text.inverse` | ✅ |
| pinkText 文字色 | `#FF3133`（第 92 行，`isRed` 为 false 时） | `color.price.default` | ✅ |

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 标准疯抢价格 | `FrenzyPriceTag` |
| 普通促销文字 | `Tag`（红色） |
