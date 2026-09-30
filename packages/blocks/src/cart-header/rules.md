# 购物车头部提示（CartHeader）设计与实现规范

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；(d) 等由接手 T4 同日按新增的测试更新；只写仓库里能核实的内容）：
- (a) API：符合。事件 `sitePress`（`{ siteName }`）、`addMorePress`（`{ neededAmount }`）；
- (b) 视觉证据：对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §3.15（第 355–356 行）2 行；复验收逐行核对（`docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/ra-logs/table-verify.txt`）：2 行都不符（`购物车.tsx:155`、`:170` 指向别的元素）。本文件没有写 ddds 出处；
- (c) 示例：契约变体 2 个（default、free），示例 2 个（`cart-header.demos.tsx:7`、`:25`），一一对应；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:87`、`:88`（`sitePress` `{ siteName: '叮咚长宁站' }`、`addMorePress` `{ neededAmount: 10.5 }`），由同文件「真实点击 → 事件与载荷」（`:200`）与「键盘触发」（`:210`，聚焦后按 Enter）两组逐条执行，断言恰好发出一次、载荷符合契约（接手 T4）；
- 转为 stable 的条件：对照表按 ddds 逐行重做（每行可复核）。

## 1. 结构与排版
- 顶部展示当前站点名称与配送时效说明，支持点击切换/查看站点。
- 下方胶囊容器提供免运费门槛进度，提示还需凑单金额，未满足时展示「去凑单」快捷入口。

## 2. 变量约束
- 容器背景使用 `vars.color.bg.card` 与 `vars.color.bg.brandSubtle`。
- 文本使用语义化排版类：`type-header-16 text-primary`、`type-header-14 text-brand`、`type-standard-11 text-secondary`。
- 尺寸与间距均使用 `vars.space` 系列变量，严格禁止硬编码。
