# 订单状态金刚区（ProfileOrderBelt）设计与实现规范

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；只写仓库里能核实的内容）：
- (a) API：不符合 CONVENTIONS §7。订单状态入口的角标 `items[].badge` 是 number（`profile-order-belt.contract.ts:9`），§7 要求角标数据用 Badge 的数据形状（`badgeDataSchema`）。事件 `orderStatusPress`（`{ key, label }`）、`allOrdersPress`（无载荷）符合；
- (b) 视觉证据：对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §3.19（第 402–403 行）2 行；复验收逐行核对（`docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/ra-logs/table-verify.txt`）：2 行都不符（`我的.tsx:160`、`:155`）；
- (c) 示例：契约变体 2 个（default、empty-badge），示例 2 个（`profile-order-belt.demos.tsx:7`、`:28`），一一对应；
- (d) 测试：点击——无；键盘测试：无；
- 转为 stable 的条件：角标改用 Badge 数据形状；对照表按 ddds 逐行重做；补两个事件的点击测试与键盘测试。

## 1. 结构与排版
- 白色圆角卡片，顶部展示标题与「全部订单」入口，下方等间距排列 5 个履约状态。
- 每个状态项包含 24px 图标、可选的小红点/数字角标与描述文字。

## 2. 状态与交互
- 点击状态项触发 `orderStatusPress`，传递 `{ key, label }`。
- 点击查看全部触发 `allOrdersPress`。

## 3. 变量约束
- 背景使用 `vars.color.bg.card`。
- 图标尺寸固定使用 24px。
- 文本使用 `type-header-16 text-primary` 与 `type-standard-12 text-secondary`。
- 间距统一使用 `vars.space` 变量。

## 触控热区

「全部订单」用 `hit-area-min-y`。它右边紧挨 5 个订单状态入口，热区右下角会被相邻目标抢走（CONVENTIONS §8.3）。探针允许这 1 个落点。
