# FrenzyHeroHeader 今日疯抢会场页头

## 什么时候用

今日疯抢大促会场顶部主视觉区，展示标题、订阅按钮、赚次数任务条以及三列「省心价·闭眼买」横滑爆品卡。搭配 `SecondaryTemplate`（`header: "none"`，`statusBarTheme: "light"`）使用。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 不传 `noticeText` → 默认显示「没有次数了，去做任务赚次数吧」的提示条，不需要时要自己改文案；`noticeAction` 没有载荷
- 以为点订阅后状态会自己变 → 楼层只发 `subscribeToggle`（无载荷），「已订阅」「+ 订阅」由页面改 `subscribed` 决定
- `flashItemPress` 的载荷是 `{ id }`；`back`、`sharePress`、`cartPress` 没有载荷，没绑定时渲染成不可交互

## 组件状态：draft

本楼层为 App 全链路页面第 3 批新增的草稿态楼层（出处：`Figma AJikPirZmrpaP59L6Gqhnn 25708:78288`）。待设计负责人验收后转为 `stable`。
