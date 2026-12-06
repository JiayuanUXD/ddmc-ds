# 订单卡片列表（OrderCardList）使用规则

> 视觉源：Figma `AJikPirZmrpaP59L6Gqhnn`（DDMC APP UI Kits）待支付/待分拣/分拣中订单列表 `25708:176170`。

## 组件状态：draft

本楼层为全链路页面第 1 批新建草稿楼层：
- 还原订单列表卡片的下单时间、绿色状态字、5 宫格商品缩略图条、实付汇总与底部 `Button` 操作组，并支持按 `activeTab` 实时筛选订单。
- 转为 `stable` 的条件：设计负责人完成视觉与暗黑模式走查。

## 什么时候用

用于 `order-list` 页面主体，放在 `OrderListHeader` 下方。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 以为页签在这个楼层里 → 页签在 OrderListHeader，这里只按 `activeTab` 过滤：`all` 显示全部订单，其他只显示 `tabGroup` 相同的；页面要把两边的 `activeTab` 一起改
- 不传 `feeNote`、`hasMoreThumbnails`、`showMore` → 默认每张订单都带「(含配送费 ¥5.00)」、缩略图省略号和左下角「更多」；缩略图最多显示 5 张
- `cardPress`、`morePress` 的载荷是 `{ id }`，`actionPress` 是 `{ id, action }`（`action` 是按钮的 `key`）；按钮 `variant` 默认 `neutral`
