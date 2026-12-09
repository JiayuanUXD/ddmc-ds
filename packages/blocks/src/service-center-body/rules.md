# ServiceCenterBody 客服进度与常见问题

## 什么时候用

联系客服页中部内容区，横向展示「服务进度」工单与「订单服务」卡片，下方提供按分类页签筛选的常见问题列表，支持普通用户（品牌绿）与绿卡会员（暖金棕）双主题。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- `activeFaqTab` 默认 `focus` → `faqTabs` 里没有这个 key 时，常见问题列表是空的（只显示 `tab` 等于它的问题，没有兜底显示全部）
- 以为点分类后问题会自己切 → 只发 `faqTabChange`（`{ key }`），选中态由页面改 `activeFaqTab`；`faqPress` 的载荷是 `{ id, title }`
- `ticketTitle`、`ticketStatus` 默认是「问题处理」「处理中」，没有工单时别留着默认值；`allTicketsPress`、`ticketDetailPress`、`orderDetailPress` 没有载荷

## 组件状态：draft

本楼层为 App 全链路页面第 2 批新增的草稿态楼层（出处：`Figma AJikPirZmrpaP59L6Gqhnn 25708:163111` 与 `25708:163275`）。待设计负责人验收后转为 `stable`。
