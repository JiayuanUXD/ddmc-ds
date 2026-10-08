# 提单支付底栏（CheckoutPayBar）设计与实现规范

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；(d) 等由接手 T4 同日按新增的测试更新；只写仓库里能核实的内容）：
- (a) API：符合。事件 `payPress`（`{ amount }`）、`detailPress`（无载荷）；禁用是独立的 `disabled: boolean`（CONVENTIONS §6）；
- (b) 视觉证据：对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §3.22（第 434–435 行）2 行；复验收逐行核对（`docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/ra-logs/table-verify.txt`）：2 行都没有出处。设计来源同 D-2 的 Figma 帧 `提单页` 25720:188895；
- (c) 示例：契约变体 2 个（default、disabled），示例 2 个（`checkout-pay-bar.demos.tsx:7`、`:23`），一一对应；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:119`、`:120`（`payPress` `{ amount: '89.50' }`、`detailPress`），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`，聚焦后按 Enter）两组逐条执行，断言恰好发出一次、载荷符合契约（接手 T4）；
- 转为 stable 的条件：按 D-2 的帧还原并做逐项对照（每行写 Figma 节点 id）。

## 1. 结构与排版
- 结算提单页底部固定吸底栏，高度固定为 `vars.size['44']`，上边框为 `border-t border-subtle`。
- 左侧展示实付金额与优惠省钱明细入口，右侧为大号 Primary 主操作支付按钮。

## 2. 状态与交互
- 点击立即支付触发 `payPress`，传递 `{ amount }`。
- 点击明细触发 `detailPress`。
- `disabled` 状态下按钮禁用。

## 3. 变量约束
- 背景使用 `vars.color.bg.card`，边框使用 `vars.color.border.subtle`。
- 文本使用 `type-standard-12 text-primary`、`type-standard-11 text-price`、`type-standard-11 text-secondary`。
- 金额使用 `Price` 业务组件。
- 按钮采用 `@ddmc-ds/ui` 的 `Button` 组件。

## 触控热区

「明细」视觉约 34×14。它左边贴着优惠文案，所以用 `hit-area-min-e` 只往右扩，命中盒宽高都到 44px。支付按钮走 `Button` 的 `hit-area-min`。
