# GreenCardHeader 绿卡会员页头

## 什么时候用

绿卡会员频道页顶部的会员尊享卡片、返现动态与五大权益金刚入口。搭配 `SecondaryTemplate`（`header: "none"`，`statusBarTheme: "light"`）使用。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 不传 `tickers`（默认 `[]`）→ 顶部返现滚动提示条整块不渲染
- `shortcutPress` 的载荷是 `{ id }`；`back`、`cartPress`、`renewPress` 没有载荷
- 快捷入口 `icon` 只能是 `Vip`、`Gift`、`Coupon 1`、`Coffee`、`Calendar` 之一

## 组件状态：draft

本楼层为 App 全链路页面第 3 批新增的草稿态楼层（出处：`Figma AJikPirZmrpaP59L6Gqhnn 25699:43007`）。待设计负责人验收后转为 `stable`。


## 已登记、尚未使用的设计变量

| 设计变量 | 取值 | 保留原因 |
|---|---|---|
| `green-card-header.badge-bg` | `#FFEDBE 0% → #FFE3A0 50% → #F5D282 100%` | 原稿渐变背景登记；页面已复用公共会员样式，保留原有取值供负责人按覆盖率规则确认清理。 |
