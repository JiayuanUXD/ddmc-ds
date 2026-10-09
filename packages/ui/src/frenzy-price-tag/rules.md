# 疯抢价标签（FrenzyPriceTag）使用规则

视觉来源：Figma An7YbG0EWIpL2ha3r1Wd0B 10145:21485。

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

无变体：只有一档尺寸、一种配色，与设计稿一致。

## 示例

```tsx
import { FrenzyPriceTag } from '@ddmc-ds/ui'

<FrenzyPriceTag price="5.8" />
<FrenzyPriceTag price="19.88" />
```

## 决策：角标用 CSS `clip-path`，不套 `<Icon>`

角标是"抢"两个字 + 左尖角（chevron）造型，用 `clip-path: polygon(...)` 在一个 `<div>`
上直接切出这个形状，没有任何内联 SVG 或图标资产。P3-R10/P3-R12（裸图标族改造）只适用于"设计稿是
一个内联 SVG 图形、图标库里又没有忠实对应资产"的情况——这里没有 SVG，只是纯 CSS 裁切一个容器，
不属于图标，因此没有引入新图标，直接用 `clip-path` 写法（尖角内缩量复用通用间距阶梯
`space.5`，与设计稿的 5px 相同）。

## 决策：无障碍名称

文字被拆成"¥""价格数字""抢"三个独立 `<span>`（对应价格区/角标两个不同背景色块），屏幕阅读器
按视觉顺序朗读会变成"¥ 5.8 抢"，语境不够清楚。组件在最外层容器加了 `aria-label="疯抢价 ¥5.8"`
这样的组合文案（视觉不受影响，只影响无障碍名称）。

## 设计稿对比

设计取值出处：Figma An7YbG0EWIpL2ha3r1Wd0B 10145:21485（此前逐行核对的记录见历史报告）。

| 属性 | 设计取值 | 新实现取值 | 匹配 |
|------|------|------|------|
| 整体高度 | `16` | `size.16` | ✅ |
| 整体底色 | `#FFF0F0` | `color.status.errorSubtle`（= `color.red.50` = `#FFF5F5`，ΔE2000=2.19，已作为例外归并，见 `frenzy-price-tag.json` 说明） | ⚠ 极近似 |
| 整体圆角 | `8` | `radius.8` | ✅ |
| 价格区左/右内边距 | `4`/`2` | `space.4`/`space.2` | ✅ |
| ¥ 符号字体 | DdmcSans Bold 10px/12px | `text.price.10` | ✅ |
| 价格数字字体 | DdmcSans Bold 14px/16px | `text.price.14` | ✅ |
| 价格文字颜色 | `#FF3133` | `color.price.default` | ✅ |
| 角标宽度 | `31` | `frenzy-price-tag.badge-width`（新增组件值） | ✅ |
| 角标底色渐变 | `linear-gradient(90deg, #FF8080 0%, #FF3133 100%)` | `frenzy-price-tag.badge-gradient`（阶段 2 已登记） | ✅ |
| 角标 chevron 尖角内缩 | `5px`（`polygon(5px 0, ...)`） | `space.5` | ✅ |
| 角标文字 | PingFang SC medium 11px/14px 白色 | `frenzy-price-tag.badge-text`（新增组件值）+ `color.text.inverse` | ✅ |

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 非标准疯抢价（尝鲜价/补贴价） | `PriceTextTag` |
| 普通促销标注 | `Tag`（红色实心） |
