# CouponCenterHeader 优惠券页头

## 什么时候用

我的优惠券页顶部导航栏（返回、标题、优惠券兑换入口）与下方的「未使用 / 历史优惠券 / 说明」切换条。配合 `SecondaryTemplate`（`header: "none"`）使用。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 以为点页签后列表会跟着切 → 页签在这个楼层，列表在 CouponCenterList；这里只发 `tabChange`（`{ tab }`），页面要同时改两边的 `activeTab`
- 不传 `unusedCount` → 默认显示「未使用(8)」，要传真实张数；历史页签不带数字
- `back`、`redeemPress`、`helpPress` 没有载荷；没绑定时对应位置渲染成不可交互

## 组件状态：draft

本楼层为 App 全链路页面第 2 批新增的草稿态楼层（出处：`Figma AJikPirZmrpaP59L6Gqhnn 25721:192567`）。待设计负责人验收后转为 `stable`。

优惠券页可放在secondary骨架header插槽固定导航与页签；列表放content滚动。unusedCount按张数汇总，包含多张券数量。

## 历史优惠券页（2026-12-11 核对）

`Figma usBvCSYldbv2uJ3lINQbgm 5709:96606、5709:96641`：历史券是独立页面，`mode="history"` 显示「已使用 / 已失效」，绿色文字与下划线表示选中。`historyTabChange` 上报 `{ tab }`，页面写回 `historyTab` 并同步列表。未使用页的历史入口跳转 `coupons-history`；历史页不展示未使用数量、说明或福利按钮。顶部配合骨架 `statusBarDensity="compact"` 使用库中44px状态栏。

## 兑换优惠券（2026-12-11）

入口只出现在未使用页，历史页不渲染。页头内组合库中Sheet/Input/Button/Toast，兑换专用零件放本楼层目录，未另建业务组件。Figma kBnCmJtYP9Z5XeuHcjljPt 888:112391、888:112400、888:112404、888:112406。

打开即聚焦兑换码输入，提交始终可用。trim后为空仅显示「请输入兑换码」，不发送redeemSubmit。非空发 `{ code }`，请求与响应由页面负责。`redemptionVersion` 每次响应递增；error优先显示redemptionMessage，缺省用「兑换码错误」；success关闭抽屉并在当前设备容器显示「兑换成功」。独立未接响应的示例显示错误兜底，不按输入内容猜测后端结果。

原型中打开即聚焦输入框，并复用库内Keyboard显示键盘。键盘与面板同时挂载并一同进入/退出，避免聚焦后插入键盘二次撑高；兑换按钮在键盘上方，空码或错误反馈时保持键盘。浮层移入及归还焦点使用preventScroll，保持当前页面及外层预览的滚动位置。Keyboard内置HomeIndicator，显示键盘时不重复叠加底部横条。Keyboard仅作原型示意，实际输入仍使用Input。

页面状态redeem/redeemSuccess/redeemBackendError由外部示例模拟不同响应，产品界面不放模拟开关，也不使用特殊兑换码决定成功。
