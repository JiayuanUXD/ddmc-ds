# 购物车头部提示（CartHeader）设计与实现规范

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；(d) 等由接手 T4 同日按新增的测试更新；接手 T8 加实时差额后更新；只写仓库里能核实的内容）：
- (a) API：符合。事件 `sitePress`（`{ siteName }`）、`addMorePress`（`{ neededAmount }`）；接手 T8（T7 评审 Minor 1：「还差 10.5 元」写死、与实时合计矛盾）新增可选 `items`/`quantities`/`checkedIds`（与 CartSettleBar 同形），传了就按整数分算当前金额 = Σ 已选售价 × 数量、差额 = 门槛 − 当前金额，文案「还差 X 元免配送费」/「已免配送费」；`currentAmount`、`notice` 改为可选（不传时同样由组件算出文案），旧变体不变；免配送费门槛 39 元是示例值——ddds `src/dev/pages/购物车.tsx` 没有免配送费门槛（只有「满49元享最低7.5折换购，还差49元」`:406` 与「配送费¥0」`:530`）；
- (b) 视觉证据：对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §4.3 共 6 行（一致 4、偏差 2），`verify-table.mjs` 0 失败（接手 T14 建表，证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/`；整修 A 复跑 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/`）。接手整修 A 按 ddds `购物车.tsx` 改正：站点名按「配送至：…」12/14 #4D4D4D（`:389`），满减文案与「去凑单」12/14/400（`:406`、`:409`）；计算样式用例 `packages/blocks/test/browser/ddds-restore.test.tsx`「建议修复 6」。剩下两条偏差：满减条底（ddds 是白卡片里的一行，实现是浅绿独立横条，版式不同）、送达时效 11 vs 12（≤ 2px，按主会话裁定不处理）。旧表（复验收逐行核对 `docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/ra-logs/table-verify.txt` 判为不符的行）已整篇替换；
- (c) 示例：契约变体 3 个（default、free、computed），示例 3 个（`cart-header.demos.tsx:7`、`:25`、`:42`），一一对应；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:87`、`:88`（`sitePress` `{ siteName: '叮咚长宁站' }`、`addMorePress` `{ neededAmount: 10.5 }`），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`，聚焦后按 Enter）两组逐条执行，断言恰好发出一次、载荷符合契约（接手 T4）；computed 变体「去凑单」`{ neededAmount: 21.2 }`（同文件 `:260`，接手 T8）；真实页面——`packages/page/test/browser/cart-page.test.tsx:133`、`:144`（默认「还差 1.30 元免配送费」，c1 加一后「已免配送费」且没有「去凑单」，取消勾选 c2 后「还差 21.20 元免配送费」，接手 T8）；
- 转为 stable 的条件：对照表已按 ddds 逐行重做（接手 T14，见 (b)），表里「偏差」行由设计负责人认可或修复。

## 1. 结构与排版
- 顶部展示当前站点名称与配送时效说明，支持点击切换/查看站点。
- 下方胶囊容器提供免运费门槛进度，提示还需凑单金额，未满足时展示「去凑单」快捷入口。
- 页面里把 `items` 绑定为与 CartItemGroup/CartSettleBar 相同的商品 mock，`quantities`/`checkedIds` 绑定同一组页面变量（购物车页是 `cartQuantities`/`cartCheckedIds`），差额随加减数量、勾选实时变化。

## 2. 变量约束
- 容器背景使用 `vars.color.bg.card` 与 `vars.color.bg.brandSubtle`。
- 文本使用语义化排版类：站点名 `type-standard-12 text-secondary`、满减文案 `type-standard-12 text-primary`、「去凑单」`type-standard-12 text-brand`（接手整修 A）、补充说明 `type-standard-11 text-secondary`。
- 尺寸与间距均使用 `vars.space` 系列变量，严格禁止硬编码。
