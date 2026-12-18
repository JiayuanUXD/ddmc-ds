# CouponCenterHeader 优惠券页头

## 什么时候用

我的优惠券页顶部导航栏（返回、标题、优惠券兑换入口）与下方的「未使用 / 历史优惠券 / 说明」切换条。配合 `SecondaryTemplate`（`header: "none"`）使用。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 以为点页签后列表会跟着切 → 页签在这个楼层，列表在 CouponCenterList；这里只发 `tabChange`（`{ tab }`），页面要同时改两边的 `activeTab`
- 不传 `unusedCount` → 默认显示「未使用(8)」，要传真实张数；历史页签不带数字
- `back`、`redeemPress`、`helpPress` 没有载荷；没绑定时对应位置渲染成不可交互

## 组件状态：draft

本楼层为 App 全链路页面第 2 批新增的草稿态楼层（出处：`Figma AJikPirZmrpaP59L6Gqhnn 25721:192567`）。待设计负责人验收后转为 `stable`。
