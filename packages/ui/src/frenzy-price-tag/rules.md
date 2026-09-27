# 疯抢价标签（FrenzyPriceTag）使用规则

视觉来源：ddds `src/components/疯抢价标签/`（只读，Figma node `10145:21485`）。

## 什么时候用

"今日疯抢"场次中的专属价格标签，渐变红底样式，带"抢"角标。

## 什么时候不用

- 普通商品价格展示 → 直接用文字，不用此组件
- 促销文字/补贴文字标签 → 用 `PriceTextTag`
- 已在"今日疯抢"模块内使用时，由该模块内部自动渲染，无需手动使用

## Props

| Prop | 类型 | 说明 |
|------|------|------|
| `price` | `string`（必填） | 疯抢价格文字，如 `"5.8"`、`"19.88"`、`"190.88"`；组件只负责展示，不做数字格式化/千分位 |

无变体：只有一档尺寸、一种配色，与 ddds 一致。

## 示例

```tsx
import { FrenzyPriceTag } from '@ddmc-ds/ui'

<FrenzyPriceTag price="5.8" />
<FrenzyPriceTag price="19.88" />
```

## 决策：角标用 CSS `clip-path`，不套 `<Icon>`

角标是"抢"两个字 + 左尖角（chevron）造型，ddds 源码用 `clip-path: polygon(...)` 在一个 `<div>`
上直接切出这个形状，没有任何内联 SVG 或图标资产。P3-R10/P3-R12（裸图标族改造）只适用于"ddds 画了
一个内联 SVG 图形、图标库里又没有忠实对应资产"的情况——这里没有 SVG，只是纯 CSS 裁切一个容器，
不属于图标，因此没有引入新图标，直接照抄 ddds 的 `clip-path` 写法（尖角内缩量复用通用间距阶梯
`space.5`，与 ddds 的字面量 5px 相同）。

## 决策：无障碍名称

文字被拆成"¥""价格数字""抢"三个独立 `<span>`（对应价格区/角标两个不同背景色块），屏幕阅读器
按视觉顺序朗读会变成"¥ 5.8 抢"，语境不够清楚。组件在最外层容器加了 `aria-label="疯抢价 ¥5.8"`
这样的组合文案（视觉不受影响，只影响无障碍名称）。

## ddds 对比

**Fix round 1 #3：以下 file:line 引用已按重新逐行核对的 ddds 源码更正（原引用普遍偏差 1-7 行，取值本身没有错）。**

| 属性 | ddds 取值（`疯抢价标签.tsx`） | 新实现取值 | 匹配 |
|------|------|------|------|
| 整体高度 | `16`（第 20 行） | `size.16` | ✅ |
| 整体底色 | `#FFF0F0`（第 21 行） | `color.status.errorSubtle`（= `color.red.50` = `#FFF5F5`，ΔE2000=2.19，已作为例外归并，见 `frenzy-price-tag.json` 说明） | ⚠ 极近似 |
| 整体圆角 | `8`（第 22 行） | `radius.8` | ✅ |
| 价格区左/右内边距 | `4`/`2`（第 31-32 行） | `space.4`/`space.2` | ✅ |
| ¥ 符号字体 | DdmcSans Bold 10px/12px（第 37-40 行） | `text.price.10` | ✅ |
| 价格数字字体 | DdmcSans Bold 14px/16px（第 46-49 行） | `text.price.14` | ✅ |
| 价格文字颜色 | `#FF3133`（第 41/50 行） | `color.price.default` | ✅ |
| 角标宽度 | `31`（第 58 行） | `frenzy-price-tag.badge-width`（新增组件值） | ✅ |
| 角标底色渐变 | `linear-gradient(90deg, #FF8080 0%, #FF3133 100%)`（第 11 行定义、第 61 行使用） | `frenzy-price-tag.badge-gradient`（阶段 2 已登记） | ✅ |
| 角标 chevron 尖角内缩 | `5px`（第 63 行 `polygon(5px 0, ...)`） | `space.5` | ✅ |
| 角标文字 | PingFang SC medium 11px/14px 白色（第 70-74 行） | `frenzy-price-tag.badge-text`（新增组件值）+ `color.text.inverse` | ✅ |

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 非标准疯抢价（尝鲜价/补贴价） | `PriceTextTag` |
| 普通促销标注 | `Tag`（红色实心） |
