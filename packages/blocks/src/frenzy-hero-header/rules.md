# FrenzyHeroHeader 今日疯抢会场页头

## 什么时候用

今日疯抢大促会场顶部主视觉区，复用已确认的频道标题栏、翻牌入口、赚次数任务条以及已确认的限时秒杀横滑楼层。搭配 `SecondaryTemplate`（`header: "none"`，`statusBarTheme: "light"`）使用。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 不传 `noticeText` → 默认显示「没有次数了，去做任务赚次数吧」的提示条，不需要时要自己改文案；`noticeAction` 没有载荷
- 以为点订阅后状态会自己变 → 楼层只发 `subscribeToggle`（无载荷），「已订阅」「+ 订阅」由页面改 `subscribed` 决定；入口位于标题栏“更多”菜单，选择订阅或取消后关闭菜单
- `flashItemPress` 的载荷是 `{ id }`；`back`、`sharePress`、`cartPress` 没有载荷，没绑定时渲染成不可交互

## 组件状态：draft

本楼层为 App 全链路页面第 3 批新增的草稿态楼层（出处：`Figma AJikPirZmrpaP59L6Gqhnn 25708:78288`）。待设计负责人验收后转为 `stable`。

## 复用已确认的频道组件

2026-12-09 姚映映确认接入已验收样式。页头复用 `FrenzyHeader`、任务条复用 `FrenzyFlipEntry`，品牌素材与透明萝卜沿用组件现有资产，不另行绘制。返回、分享、购物车、活动入口继续发出原事件；`subscribeToggle` 从“更多”菜单进入。没有绑定事件时不提供对应操作。状态栏仍由会场顶部留白承接。

品牌图固定展示“今日疯抢”；`title` 保留作会场语义名称。商品区的原参数和事件保持兼容。组件素材出处见对应业务组件的 `rules.md`。

## 会场商品区接入修正

移除手写商品卡与手写价格按钮。顶部商品复用 `FrenzyFloor` 的限时秒杀布局（标题切图、倒计时、横幅和 `FrenzyProductCard` 泳道卡）；单列列表直接复用 `FrenzyProductCard` 通栏布局，原价、标签、专享价、进度、库存和完单状态由现有商卡契约承接。页头 `flashItemPress` 只查看商品，新增 `flashItemBuy` 独立加购。商品数据适配只处理既有字段名（originPrice→originalPrice、sellingPoint→subtitle、discountLabel→benefit），不重画商卡。
