# 购物车商品分组（CartItemGroup）设计与实现规范

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；(d) 等由接手 T4 同日按新增的测试更新；只写仓库里能核实的内容）：
- (a) API：事件载荷与命名符合——`itemCheck`（`{ id, checked }`）、`itemQuantityChange`（`{ id, quantity }`）、`itemPress`（`{ id }`）、`clearExpired`（`{ count }`）。勾选用的是 SelectButtonOption（`index.tsx:60`，单选语义 `role="radio"`），多选应为 checkbox 语义（复验收 §4 次要-6）；
- (b) 视觉证据：对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §3.16（第 366–368 行）3 行；复验收逐行核对（`docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/ra-logs/table-verify.txt`）：2 行一致、1 行不符（换购/满减提示条 `购物车.tsx:220`）；
- (c) 示例：契约变体 2 个（default、with-expired），示例 2 个（`cart-item-group.demos.tsx:8`、`:43`），一一对应；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:92`–`:96`（`itemCheck` `{ id: 'c1', checked: false }`、`itemQuantityChange` `{ id: 'c1', quantity: 3 }`、`itemPress` `{ id: 'c1' }`、`clearExpired` `{ count: 1 }`（with-expired 变体）），由同文件「真实点击 → 事件与载荷」（`:200`）与「键盘触发」（`:210`，聚焦后按 Enter）两组逐条执行，断言恰好发出一次、载荷符合契约（接手 T4）；勾选现在是 `role="radio"` 的原生按钮，同样按 Enter。复验收 §3 C4：页面绑定事件后数量控件受控于静态 mock（`index.tsx:121`–`:128`），导出页点「+」数量不变（接手 T7 改）；
- 转为 stable 的条件：勾选改为多选语义；对照表按 ddds 逐行重做；真实页面里数量、合计随操作变化（复验收 §3 C4）。

## 1. 结构与排版
- 分组卡片包裹在售商品列表，支持勾选单选按钮 `SelectButtonOption`、商品图片、标题规格及 `QuantityControl` 步进器。
- 支持可选的失效商品区，支持一键清空失效商品。

## 2. 状态与交互
- 勾选变化触发 `itemCheck` 事件。
- 数量变化触发 `itemQuantityChange` 事件。
- 商品点击触发 `itemPress` 事件。
- 清空失效商品触发 `clearExpired` 事件。

## 3. 变量约束
- 使用 `vars.color.bg.card`、`vars.color.bg.page` 与 `vars.color.border.subtle`。
- 文本使用 `type-header-16`、`type-header-14`、`type-standard-12`、`type-standard-11`、`type-strike-10`。
- 尺寸使用 `vars.size['72']`、`vars.size['44']`、`vars.size['18']`，禁止任何数字硬编码。
