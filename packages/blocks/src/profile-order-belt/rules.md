# 订单状态金刚区（ProfileOrderBelt）设计与实现规范

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；(d) 等由接手 T4 同日按新增的测试更新；只写仓库里能核实的内容）：
- (a) API：符合。订单状态入口的角标 `items[].badge` 用 Badge 的数据形状（`badgeDataSchema`，CONVENTIONS §7；`profile-order-belt.contract.ts:9`，接手 T4 由 number 改过来，示例与页面 mock `content/mocks/profile.json` 同步改为 `{ "count": n }`，提交 `eb98340`）。事件 `orderStatusPress`（`{ key, label }`）、`allOrdersPress`（无载荷）符合；
- (b) 视觉证据：对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §3.19（第 402–403 行）2 行；复验收逐行核对（`docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/ra-logs/table-verify.txt`）：2 行都不符（`我的.tsx:160`、`:155`）；
- (c) 示例：契约变体 2 个（default、empty-badge），示例 2 个（`profile-order-belt.demos.tsx:7`、`:28`），一一对应；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:108`、`:109`（`orderStatusPress` `{ key: 'unshipped', label: '待发货' }`、`allOrdersPress`），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`，聚焦后按 Enter）两组逐条执行，断言恰好发出一次、载荷符合契约（接手 T4）；角标形状——`packages/blocks/test/blocks.test.tsx:914`、`:920`（接受 Badge 数据、拒绝裸数字；数字与文字角标都能显示、count 为 0 不显示）；
- 转为 stable 的条件：对照表按 ddds 逐行重做（每行可复核）。

## 1. 结构与排版
- 白色圆角卡片，顶部展示标题与「全部订单」入口，下方等间距排列 5 个履约状态。
- 每个状态项包含 24px 图标、可选的角标与描述文字。角标 `items[].badge` 是 Badge 的数据形状（`{ count?, type?, max?, showZero?, text? }`，CONVENTIONS §7）：数字写 `{ "count": 2 }`，小红点写 `{ "type": "dot" }`；不传或 `{ "count": 0 }` 不显示（接手 T4 由 number 改为这个形状）。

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
