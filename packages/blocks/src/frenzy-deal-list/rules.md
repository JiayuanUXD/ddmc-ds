# FrenzyDealList 今日疯抢单列商品流

## 什么时候用

今日疯抢会场下半区的分类页签栏与单列抢购商卡列表，支持按品类筛选与一键抢购交互。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- `activeTab` 默认是 `rec`，`rec` 显示全部商卡；其他页签只显示 `tab` 等于它的商卡，筛出来为空时退回显示全部（不会出现空列表）
- 以为点页签后列表会自己切 → 只发 `tabChange`（`{ key }`），页签选中由页面改 `activeTab`；`cardPress`、`grabPress` 的载荷是 `{ id }`
- `discountLabel` 不传 → 默认「低至6.3折」，每张商卡都会带这个角标，要传各自的折扣；`unit` 默认「/盒」

## 组件状态：draft

本楼层为 App 全链路页面第 3 批新增的草稿态楼层（出处：`Figma AJikPirZmrpaP59L6Gqhnn 25708:78288`）。待设计负责人验收后转为 `stable`。

## 复用已确认的分类组件

2026-12-09 姚映映确认使用 `FrenzyCategoryTabs`，包含横滑分类与展开面板。选中状态由 `activeTab` 控制，选择分类或展开面板内的分类均发出原 `tabChange({ key })`，商品筛选逻辑不变；未绑定时只展示。分类组件素材与规范见对应业务组件 `rules.md`。

## 会场商品区接入修正

移除手写商品卡与手写价格按钮。顶部商品复用 `FrenzyFloor` 的限时秒杀布局（标题切图、倒计时、横幅和 `FrenzyProductCard` 泳道卡）；单列列表直接复用 `FrenzyProductCard` 通栏布局，原价、标签、专享价、进度、库存和完单状态由现有商卡契约承接。页头 `flashItemPress` 只查看商品，新增 `flashItemBuy` 独立加购。商品数据适配只处理既有字段名（originPrice→originalPrice、sellingPoint→subtitle、discountLabel→benefit），不重画商卡。

## 2026-12-15 feeds宽度适配

会场左右固定9px，列表商卡填满剩余宽度（375下357px，390下372px），商品图片、图文间距和抢购按钮保持尺寸，信息和价格底随可用空间增长。通过楼层继承变量指定列表宽度，独立商卡示例保留原357px参考宽度。
