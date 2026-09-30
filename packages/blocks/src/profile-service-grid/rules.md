# 常用服务网格（ProfileServiceGrid）设计与实现规范

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；(d) 等由接手 T4 同日按新增的测试更新；只写仓库里能核实的内容）：
- (a) API：符合。事件 `itemPress`（`{ id, label }`）；
- (b) 视觉证据：对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §3.20（第 413 行）只有 1 行，写的出处行号不是服务宫格所在的位置（ddds `src/dev/pages/我的.tsx` 的服务栏从第 470 行起）；
- (c) 示例：契约变体 1 个（default），示例 1 个（`profile-service-grid.demos.tsx:7`）；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:112`（`itemPress` `{ id: 'address', label: '收货地址' }`），由同文件「真实点击 → 事件与载荷」（`:200`）与「键盘触发」（`:210`，聚焦后按 Enter）两组逐条执行，断言恰好发出一次、载荷符合契约（接手 T4）；
- 转为 stable 的条件：对照表按 ddds 逐行重做（每个组件至少 5 行、每行可复核）。

## 1. 结构与排版
- 白色圆角卡片，内部以 4 列网格（九宫格形式）排列常用工具与服务入口。
- 每个网格项居中对齐，展示 24px 图标、服务标题与可选的提示小标签（如优惠券张数）。

## 2. 状态与交互
- 点击服务项触发 `itemPress` 事件，传递 `{ id, label }`。

## 3. 变量约束
- 背景使用 `vars.color.bg.card`。
- 图标尺寸固定使用 24px。
- 文本使用 `type-header-16 text-primary`、`type-standard-12 text-secondary`、`type-standard-10 text-price`。
- 尺寸间距统一使用 `vars.space` 变量。
