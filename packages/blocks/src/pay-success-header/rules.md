# PaySuccessHeader 支付成功头部

## 什么时候用

支付成功页顶部的结果状态区，展示支付成功状态、预计送达时间、绿卡会员省钱提示、「查看订单」「追加商品」主副按钮以及消费小贴士。搭配 `SecondaryTemplate`（`header: "none"`）使用，楼层内部已预留状态栏安全区高度。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- `deliveryText` 没有默认值，是必填；`theme` 只有 `regular`、`member`，默认 `regular`
- `savingsText`、`tipText` 不传 → 会员省钱提示、小贴士整块不显示
- `done`、`viewOrder`、`addMore`、`tipPress` 都没有载荷；没绑定时对应位置渲染成不可交互

## 组件状态：draft

本楼层为 App 全链路页面第 2 批新增的草稿态楼层（出处：`Figma AJikPirZmrpaP59L6Gqhnn 25720:191897` 与 `25720:191939`）。待设计负责人完成双态视觉走查后可转为 `stable`。
