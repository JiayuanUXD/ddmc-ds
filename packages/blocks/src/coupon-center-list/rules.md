# CouponCenterList 优惠券列表

## 什么时候用

我的优惠券页核心列表楼层，复用 `couponCard.*` 组件视觉变量，完整支持金额券、膨胀券、隐藏面额券、折扣券、兑换券、赠品券、配送券以及历史优惠券置灰态。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 指望楼层自己切页签 → 楼层没有页签栏，只显示 `status` 等于 `activeTab` 的券，切换要靠页面改 `activeTab`
- `faceValue` 里再写 `¥` → `faceType: 'amount'` 时楼层自己加 `¥`，只写数字；`faceUnit`（如「折」）只在 `discount` 里显示
- 给历史券配按钮或膨胀提示 → 不会显示：`status: 'history'`，或 `actionMode` 为 `used`/`expired` 时是置灰态，只显示「已使用/已过期」，`expandHint` 不渲染、`urgent` 不标红
- 不传 `memberBadge` → 默认 `true`，每张券都带绿卡图标，非会员券要写 `false`
- 以为 `expanded: true` 会隐藏「立即膨胀」→ 它只在面额区加「已膨胀」小标，按钮由 `actionMode` 决定
- `usePress`、`expandPress` 都带 `{ id }`，没绑定时按钮渲染成不可交互

## 组件状态：draft

本楼层为 App 全链路页面第 2 批新增的草稿态楼层（出处：`Figma AJikPirZmrpaP59L6Gqhnn 25721:192567`）。待设计负责人评审各类券面细节后转为 `stable`。

## 优惠券页面组合

沿用 `coupons` 页面，以 CouponCard 渲染未使用与历史券，不另画一套券样式。`grouped` 可选，用于商品、配送及包装券分组；默认不分组。使用按钮通过 `usePress` 跳转凑单页，详细规则由 `scopeDetails` 提供；范围通过 `scopeChange` 上报券 ID 与完整展开 ID，页面写回 `expandedScopeIds`，每张独立展开。

保持 draft。正式截图基准须在 Apple 芯片 Mac 上生成并逐张检查；本机浏览器检查不替代正式验收。

`actionMode="expand"` 同时展示上「立即膨胀」、下「去使用」，分别发 `expandPress` 与 `usePress`，直接使用不改变膨胀状态。

多张券由结构化count传入，透传到CouponCard数量角标及9px叠层；stackable控制可叠加角标。cornerTag保留兼容，结构化字段优先。会员身份同时决定数量与可叠加角标的粉/金配色。

优惠券页使用混合排列，不显示类型分组标题；保留items传入顺序。券面类型、会员身份、数量叠层均继续显示。提单页仍沿用自己的选券分组规则。

历史页面通过 `historyTab` 分别过滤 `actionMode="used"` 或 `"expired"`，不混排这两类；省略该字段保留原列表兼容行为。包装券、会员标识、长有效期、可叠加和多张叠层继续复用 CouponCard。`endLogo` 为页面提供的原始品牌素材，随列表滚动至末尾，不吸底。出处：`Figma usBvCSYldbv2uJ3lINQbgm 5709:96606、5709:96641、5709:97552`。
