# PromoGatherFooter 凑单会场底部结算栏

## 什么时候用

放置在 `SecondaryTemplate` 的 `footer` 插槽中，作为满减/满折凑单会场的底部吸底合计与去购物车入口。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 不传 `count`、`totalText` → 默认显示「4 件」「¥39」，页面里要传真实值（楼层不会自己统计）
- 只有 `goCart` 一个事件，没有载荷；`buttonText` 默认「去购物车」

## 组件状态：draft

本楼层为 App 全链路页面第 3 批新增的草稿态楼层（出处：`Figma AJikPirZmrpaP59L6Gqhnn 25723:193261`）。待设计负责人验收后转为 `stable`。
