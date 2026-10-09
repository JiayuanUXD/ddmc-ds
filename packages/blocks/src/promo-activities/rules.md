# 优惠活动（PromoActivities）使用规则

参考：ddds `src/blocks/优惠活动/index.tsx`（Figma 25708:144137）。内部复用 `@ddmc-ds/ui` 的 `Tag`
（活动标签）与 `Button`（底部"查看全部"）。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；只写仓库里能核实的内容）：
- (a) API：符合。事件 `viewAll`（无载荷）；`activities[].badge` 是红色实心 Tag 的文字，不是 CONVENTIONS §7 说的叠在图标上的角标；
- (b) 视觉证据：没有逐项对照表（`docs/superpowers/reports/` 下没有本组件的「属性｜ddds 文件:行｜设计变量｜解析值｜是否一致」表）；
- (c) 示例：契约变体 1 个（default），示例 1 个（`promo-activities.demos.tsx:7`）；
- (d) 测试：点击——`packages/blocks/test/browser/blocks.test.tsx:360`（viewAll）；键盘测试：无；
- 转为 stable 的条件：补逐项对照表；补键盘测试。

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

## 已登记、尚未使用的设计变量

下面这条组件值登记在 `packages/tokens/src/component/promo-activities.json`，本楼层的活动文案没有用它，所以本页「设计变量」一节（只列实现真正用到的）里没有它。保留是因为最新代理普查（`governance/census/2026-09-26-proxy-5/`）里这个文字样式只靠它精确命中，删掉设计变量覆盖率就会下降。2026-10-09 舍弃文档站「设计变量 · 组件值」页时整理（原来只有那个页面列得出它）。

| 设计变量 | 取值 | 出处 | 为什么保留 |
|---|---|---|---|
| `promo-activities.item-text` | `13px/18px · 字重 400` | ddds「优惠活动」楼层单条活动文案（src/blocks/优惠活动/index.tsx 第 26 行） | 普查文字样式 13px/18px、字重 400（1 次）只靠它覆盖 |
