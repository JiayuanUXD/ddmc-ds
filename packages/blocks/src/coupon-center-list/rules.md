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
