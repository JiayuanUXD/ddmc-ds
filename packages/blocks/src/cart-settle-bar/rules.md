# 购物车结算底栏（CartSettleBar）设计与实现规范

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；(d) 等由接手 T4 同日按新增的测试更新；接手 T7 加实时计算与多选语义后再更新；只写仓库里能核实的内容）：
- (a) API：事件载荷与命名符合——`checkAll`（`{ checked, checkedIds }`，`checkedIds` 是点击之后全部已勾选的商品 id：全选时是 `items` 的全部 id，取消时为空；没传 `items` 时恒为空数组）、`settle`（`{ count, total }`）；禁用是独立的 `disabled: boolean`（CONVENTIONS §6）。新增可选 props `items`（`{ id, price, originPrice? }[]`）、`quantities`、`checkedIds`：传了 `items` 时合计/已减/件数/全选/禁用由组件按整数分计算（`index.tsx:16`–`:70`），上面五个展示字段不再起作用（接手 T7）。全选改为多选语义 `SelectButtonOption selectionMode="multiple"`（`index.tsx:99`，`role="checkbox"`，复验收 §4 次要-6）；
- (b) 视觉证据：对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §4.5 共 7 行（一致 6、偏差 1：已减金额字号 11 vs 12，≤ 2px 按主会话裁定不处理），`verify-table.mjs` 0 失败（接手 T14 建表，证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/`；整修 A 复跑 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/`）。接手整修 A 按 ddds `购物车.tsx:511-541` 改正：栏内边距 6/9/6/18；「全选」12/14 #1A1A1A；合计与按钮间距 6；结算按钮不再用 ui Button 绿色 Large 30（ui Button 没有红色类型），改为楼层里的 `Pressable`——宽 105（`cart-settle-bar.button-width`）、红色渐变 `gradient.promo-red`（#FF5758→#EF3D3E 向右，与 ddds ΔE2000 0）、全圆角、上下 12 左右 14、文字 `type-standard-16 text-inverse`，高 42；没有已选商品时是原生 disabled 按钮并置灰（`opacity-disabled`，与原来 ui Button 的 disabled 相同）。计算样式用例 `packages/blocks/test/browser/ddds-restore.test.tsx`「建议修复 6」。旧表（复验收逐行核对 `docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/ra-logs/table-verify.txt` 判为不符的行）已整篇替换；全选行按接手 T7 的真实行为写（真实页面里全选真的联动，见 (d)）；
- (c) 示例：契约变体 3 个（default、empty、computed），示例 3 个（`cart-settle-bar.demos.tsx:7`、`:24`、`:41`），一一对应；computed 是接手 T7 新增的「按商品实时计算」；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:99`、`:100`（computed 变体 `checkAll` `{ checked: true, checkedIds: ['c1', 'c2'] }`、default 变体 `settle` `{ count: 3, total: '72.60' }`），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`，全选是 checkbox，聚焦后按空格；去结算按 Enter）两组逐条执行，断言恰好发出一次、载荷符合契约（接手 T4、T7）；真实页面——`packages/page/test/browser/cart-page.test.tsx:44`–`:104`（合计、已减、件数按算式随数量与勾选变化，全选/取消全选，都不选时「去结算」不可用，接手 T7）；
- 转为 stable 的条件：对照表已按 ddds 逐行重做（接手 T14，见 (b)），表里「偏差」行由设计负责人认可或修复。

## 1. 结构与排版
- 常驻在购物车骨架底部的固定操作栏，集成全选勾选框、合计金额与去结算按钮。
- 最小高度 `vars.size['44']`，上下 `space.6`、左 `space.18`、右 `space.9`（接手整修 A），上边框使用 `border-t border-subtle`。

## 2. 状态与交互
- 点击全选触发 `checkAll` 事件，传递 `{ checked: boolean, checkedIds: string[] }`。
- 点击去结算按钮在非禁用态下触发 `settle` 事件，传递 `{ count: number, total: string }`。
- 未选中任何商品（`selectedCount === 0`）或显式 `disabled` 时，按钮处于禁用态。
- 实时计算（传了 `items` 时，接手 T7）：金额先换成整数分再算，结果格式化为两位小数——合计 = Σ 已选商品售价 × 数量；已减 = Σ 已选且有划线价的 (划线价 − 售价) × 数量（为 0 时不显示「已减」）；件数 = Σ 已选数量；全选 = 至少一件且全部已选；件数为 0 时禁用。`quantities` 里没写的商品按 1 件算，不传 `checkedIds` 视为都没勾选；售价写法不合法（不是「数字」或「数字.一到两位」）时按 0 分算。
- 传了 `items` 却是空列表（购物车空态）时没有可选的商品：「全选」不给 `onPress`，渲染成不可交互的复选框（`aria-disabled`，不是按钮、Tab 不到），不做「点了没反应」的控件（接手 T16 逐页点击发现，用例 `packages/page/test/browser/cart-page.test.tsx`「购物车空态」）。
- 页面用法（`content/pages/cart/page.json`）：`items` 与 CartItemGroup 用同一份 mock 商品列表（多出来的字段被契约忽略），`quantities`/`checkedIds` 绑定与 CartItemGroup 相同的页面变量；`checkAll` → `set cartCheckedIds = $event.checkedIds`；`settle` → `navigate checkout`。

## 3. 变量约束
- 背景使用 `vars.color.bg.card`，边框使用 `vars.color.border.subtle`。
- 文本使用 `type-standard-12 text-primary`（全选、合计）、`type-standard-11 text-price`（已减）、`type-standard-16 text-inverse`（结算按钮）；结算按钮底 `vars.gradient.promoRed`、宽 `vars.cartSettleBar.buttonWidth`（接手整修 A）。
- 金额使用 `Price` 业务组件渲染。
- 尺寸间距统一使用 `vars.space` 与 `vars.size`。
