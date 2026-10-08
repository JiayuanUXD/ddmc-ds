# 预估价明细（PriceEstimate）使用规则

参考：ddds `src/blocks/预估价明细/index.tsx`（Figma 25708:144104 / 25708:144117）。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；只写仓库里能核实的内容）：
- (a) API：符合。没有事件（与 ddds 一致）；
- (b) 视觉证据：没有逐项对照表（`docs/superpowers/reports/` 下没有本组件的「属性｜ddds 文件:行｜设计变量｜解析值｜是否一致」表）；本文件「视觉简化」写了字号就近取值（ddds 13px 取 12px、11px 取 10px）；
- (c) 示例：契约变体 2 个（default、multi），示例 2 个（`price-estimate.demos.tsx:7`、`:23`），一一对应；
- (d) 测试：不可交互（没有事件），不需要点击、键盘测试；渲染测试见 `packages/blocks/test/blocks.test.tsx:399`–`:426`；
- 转为 stable 的条件：补逐项对照表，并在表里逐条说明「视觉简化」列出的字号差异。

## 什么时候用

优惠面板（`sheet` 浮层）里展示"按购买份数计算的预估到手价"，`content` 插槽内使用。商详页的优惠
面板通常按购买份数（1 份、3 份……）各放一个实例。

## Props 与期望的 mock 路径

优惠面板里有两个实例，分别对应 `content/mocks/coupon.json` 的 `estimate.single`（购买 1 份）与
`estimate.multi`（购买 3 份）。

| Prop | 类型 | mock 路径（以 single 为例） | 说明 |
|------|------|------|------|
| `title` | `string`（必填） | `coupon.estimate.single.title` | 如"购买 1 份享受以下优惠" |
| `estimatedPrice` | `string`（必填） | `coupon.estimate.single.estimatedPrice` | 不带 ¥，组件已渲染 |
| `total` | `string`（可选） | `coupon.estimate.multi.total` | 如"合计 ¥47.76"，购买多份时展示；购买 1 份不传 |
| `rows` | `Row[]`（必填） | `coupon.estimate.single.rows` | 明细行 |

`Row` 形状：

| 字段 | 类型 | 说明 |
|------|------|------|
| `label` | `string` | 如"商品金额（绿卡价）" |
| `value` | `string` | 需自带正负号/¥，如"-￥3" |
| `originalValue` | `string`（可选） | 划线原值，如"3 × ¥19.9" |
| `discount` | `boolean`（可选） | true 时该行文字显示为价格红色，默认 false |

## 事件

无（与 ddds 一致，`events: []`）。

## 决策：`明细` 单键包装被拉平

ddds 把整块数据包在单个 `明细` 键下（`props.明细.标题`……）。新实现拉平成 `title`/`estimatedPrice`/
`total`/`rows` 四个顶层字段，与 `ServiceBar` 拉平 `服务` 键的处理方式一致（阶段 1 既有约定）：mock
数据里每个购买份数是一个独立对象（`estimate.single`/`estimate.multi`），不再需要中间的包装键。

## 视觉简化

- 卡片头部底色/描边使用新增组件值 `price-estimate.header-bg`（别名 `color.red.50`）、
  `price-estimate.border`（别名 `color.red.150`），与 ddds 的 `accentRed.opacity5`/`opacity20`
  精确对应（同一色板色阶，不是近似值）。
- 标题（ddds fontSize 13）、明细行（ddds fontSize 13）在本系统字号阶梯里就近取 `type-standard-12`
  （12px），划线原值（ddds fontSize 11）取 `type-strike-10`（10px）；颜色全部精确对应现有语义值，
  不需要新增组件值：black90→`text-primary`、black70→`text-secondary`、black30→`text-disabled`
  （均是同一色阶 neutral.300/700/900 的既有映射）。

## 示例

```tsx
import { blocks, demoBlockContext } from '@ddmc-ds/blocks'

blocks.PriceEstimate.render(
  { title: '购买 1 份享受以下优惠', estimatedPrice: '16.9', rows: [{ label: '商品金额（绿卡价）', value: '￥19.9' }] },
  demoBlockContext('price-estimate-1'),
)
```
