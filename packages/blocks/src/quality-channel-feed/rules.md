# QualityChannelFeed 品质之爱左右分栏商品流

## 什么时候用

品质之爱频道主体区域，采用左侧深绿分类导轨 + 右侧大图卖点卡片布局，突出展示有机/低GI/严选好物的核心卖点与口碑榜背书。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- `activeCategoryId` 默认 `rec`，`rec` 显示全部商卡；其他分类只显示 `categoryId` 相同的，筛出来为空时退回显示全部（不会出现空列表）
- 以为点左侧分类后右侧会自己切 → 只发 `categorySelect`（`{ id }`），选中态由页面改 `activeCategoryId`；`cardPress`、`add` 的载荷是 `{ id }`

## 组件状态：draft

本楼层为 App 全链路页面第 3 批新增的草稿态楼层（出处：`Figma AJikPirZmrpaP59L6Gqhnn 25699:23339`）。待设计负责人验收后转为 `stable`。
