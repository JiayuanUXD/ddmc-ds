# CouponCenterFooter 优惠券底部福利栏

## 什么时候用

放置在 `SecondaryTemplate` 的 `footer` 插槽中，作为「我的优惠券」页底部吸底通栏入口按钮（默认「福利中心」）。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 不传 `buttonText` → 默认「福利中心」
- `actionPress` 没有载荷；没绑定时按钮渲染成不可交互

## 组件状态：draft

本楼层为 App 全链路页面第 2 批新增的草稿态楼层（出处：`Figma AJikPirZmrpaP59L6Gqhnn 25721:192567`）。待设计负责人验收后转为 `stable`。

## 优惠券页面组合

用于 `coupons` 页底部固定操作；`buttonText` 可选，默认保留原文案。只有绑定 `actionPress` 时才提供点击语义。选券确认传 `brand`，采用公共 Button 的 `solid` / `xxlarge`（品牌纯色、44px）规范；福利入口保持原有优惠券渐变。

保持 draft。正式截图基准须在 Apple 芯片 Mac 上生成并逐张检查；本机浏览器检查不替代正式验收。

## 新提单场景

scene="checkout" 复用公共 Button xlarge：品牌渐变42高、18号文案，15横向留白、8纵向留白，底部复用 HomeIndicator。摘要由选券列表顶部展示。原福利入口及购物车确认不使用该新场景。Figma usBvCSYldbv2uJ3lINQbgm 5927:33095。
