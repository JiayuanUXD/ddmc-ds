# PaySuccessBenefits 支付成功权益与活动

## 什么时候用

支付成功页中部区域，展示本单已领取的倒计时权益券、鱼塘等互动领奖入口，以及衔接下方双列瀑布流商品推荐的「猜你喜欢」分隔标题。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- `coupons` 为空 → 权益券区整块不渲染；没传 `activity` → 活动横幅不渲染；`recommendTitle` 不传就没有底部分隔标题
- `benefitTitle` 默认是「本单权益已领取」，有券时才合适，别在没有权益的页面里留着它
- `couponPress`、`activityPress` 的载荷是 `{ id }`，`rulePress` 没有载荷

## 组件状态：draft

本楼层为 App 全链路页面第 2 批新增的草稿态楼层（出处：`Figma AJikPirZmrpaP59L6Gqhnn 25720:191897`）。待设计负责人验收视觉与暗黑模式细节后转为 `stable`。
