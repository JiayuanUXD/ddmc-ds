# NewArrivalsHeader 新品时令会场页头

## 什么时候用

新品·时令会场顶部模块，包含横向主推新品大图卡片、0元试吃报名卡片及下方新品分组切换页签，衔接双列商品瀑布流。搭配 `SecondaryTemplate`（`header: "none"`，`statusBarTheme: "light"`）使用。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 以为点页签后内容会自己切 → 只发 `tabChange`（`{ key }`），选中态由页面改 `activeTab`（默认 `new`）
- `heroAdd`、`trialApply` 的载荷是 `{ id }`；`back`、`sharePress`、`cartPress` 没有载荷
- 不传 `title`、`trialSchedule` → 显示默认文案「新品·时令」「每周三、五上新」

## 组件状态：draft

本楼层为 App 全链路页面第 3 批新增的草稿态楼层（出处：`Figma AJikPirZmrpaP59L6Gqhnn 25708:79093`）。待设计负责人验收后转为 `stable`。
