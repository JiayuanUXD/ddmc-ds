# 购物车商品分组（CartItemGroup）设计与实现规范

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；(d) 等由接手 T4 同日按新增的测试更新；接手 T7 按数量/勾选改为页面变量受控再更新；只写仓库里能核实的内容）：
- (a) API：事件载荷与命名符合——`itemCheck`（`{ id, checked, checkedIds }`）、`itemQuantityChange`（`{ id, quantity, quantities, totalQuantity }`）、`itemPress`（`{ id }`）、`clearExpired`（`{ count }`）；`checkedIds`/`quantities`/`totalQuantity` 是点击之后的完整新值（接手 T7）。新增可选 props `quantities`（商品 id → 数量）、`checkedIds`、`expiredVisible`（默认 true），传了就以它们为准，不传时退回 `items[].quantity`/`items[].checked`（`index.tsx:17`–`:33`）。勾选改为多选语义：`SelectButtonOption selectionMode="multiple"`（`index.tsx:82`，`role="checkbox"`，复验收 §4 次要-6，接手 T7）；
- (b) 视觉证据：对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §4.4 共 9 行（一致 8、偏差 1：商品行元素间距 8 vs 9，≤ 2px 按主会话裁定不处理），`verify-table.mjs` 0 失败（接手 T14 建表，证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/`；整修 A 复跑 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/`）。接手整修 A 按 ddds `购物车.tsx` 改正：商品图 75×75（`cart-item-group.image-size`）、白底圆角 9、图片 contain、上叠 #F8F8F8 正片叠底（`cart-item-group.image-overlay`，`:175-178`）；商品名 14/16/400（`:183`）；划线价 12/14 #808080（`type-strike-12 text-tertiary`，`:194`）；失效区标题 14/16/400 #1A1A1A（`:451`）；「清空失效商品」14/16 红字（`color.status.error`，`:452`）。商品图里的叠色层是定位元素，会画在左边勾选框 44 热区（向右探出 10、与商品图相隔 `space.8`）之上，所以勾选框加 `z-sticky`，与改版前一样由勾选框占住这 2px；计算样式用例 `packages/blocks/test/browser/ddds-restore.test.tsx`「建议修复 6」。旧表（复验收逐行核对 `docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/ra-logs/table-verify.txt` 判为不符的行）已整篇替换；接手 T7 只改语义与受控方式，视觉不变（两个示例的截图基准不变）；
- (c) 示例：契约变体 2 个（default、with-expired），示例 2 个（`cart-item-group.demos.tsx:8`、`:43`），一一对应；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:92`–`:96`（`itemCheck` `{ id: 'c1', checked: false, checkedIds: ['c2'] }`、`itemQuantityChange` `{ id: 'c1', quantity: 3, quantities: { c1: 3, c2: 1 }, totalQuantity: 4 }`、`itemPress` `{ id: 'c1' }`、`clearExpired` `{ count: 1 }`（with-expired 变体）），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`，勾选是 checkbox，聚焦后按空格；其余按 Enter）两组逐条执行，断言恰好发出一次、载荷符合契约（接手 T4、T7）；真实页面——`packages/page/test/browser/cart-page.test.tsx:44`–`:114`（点「+」数量真的加一、合计/已减/件数/TabBar 角标按算式同步变化；取消勾选、全选、清空失效商品；页面里没有 `role="radio"`，接手 T7）；层级——「清空失效商品」用 `z-sticky` 抬到带 `opacity-disabled` 的失效商品行之上（接手 T4，热区才不被盖住），根节点 `isolate` 把这个层级关在楼层里、不盖过页面上更早出现的 `z-sticky` 层（如沉浸式头部的状态栏），与 ProductCard 同一做法（接手 T4 修复轮 1，评审 M-3；`packages/blocks/test/browser/blocks.test.tsx:506`）；
- 转为 stable 的条件：对照表已按 ddds 逐行重做（接手 T14，见 (b)），表里「偏差」行由设计负责人认可或修复（复验收 §3 C4 的「真实页面里数量、合计随操作变化」与多选语义已由接手 T7 完成）。

## 1. 结构与排版
- 分组卡片包裹在售商品列表，支持多选勾选框（`SelectButtonOption selectionMode="multiple"`，`role="checkbox"`）、商品图片、标题规格及 `QuantityControl` 步进器。
- 支持可选的失效商品区，支持一键清空失效商品。

## 2. 状态与交互
- 勾选变化触发 `itemCheck`，载荷 `{ id, checked, checkedIds }`；`checkedIds` 是点击之后全部已勾选的商品 id（按列表顺序）。
- 数量变化触发 `itemQuantityChange`，载荷 `{ id, quantity, quantities, totalQuantity }`；`quantities` 是点击之后全部商品的数量，`totalQuantity` 是它们的和（页面用它更新 TabBar 购物车角标）。
- 商品点击触发 `itemPress` 事件。
- 清空失效商品触发 `clearExpired` 事件；楼层自己不删数据，页面把 `expiredVisible` 设为 false 后失效区消失。
- 页面用法（`content/pages/cart/page.json`）：`quantities`、`checkedIds`、`expiredVisible` 绑定页面变量 `cartQuantities`、`cartCheckedIds`、`expiredVisible`；`itemQuantityChange` → `set cartQuantities = $event.quantities` + `set cartCount = $event.totalQuantity`；`itemCheck` → `set cartCheckedIds = $event.checkedIds`；`clearExpired` → `set expiredVisible = false`。结算栏 CartSettleBar 读同两个变量实时计算合计。

## 3. 变量约束
- 使用 `vars.color.bg.card`、`vars.color.bg.page` 与 `vars.color.border.subtle`。
- 文本使用 `type-header-16`、`type-standard-14`、`type-standard-12`、`type-standard-11`、`type-strike-12`；「清空失效商品」颜色 `vars.color.status.error`（接手整修 A）。
- 尺寸使用 `vars.cartItemGroup.imageSize`（75，接手整修 A）、`vars.size['44']`、`vars.size['18']`，商品图叠色 `vars.cartItemGroup.imageOverlay`，禁止任何数字硬编码。
