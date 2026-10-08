# 提单地址与配送时效（CheckoutAddressDelivery）设计与实现规范

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；(d) 等由接手 T4 同日按新增的测试更新；只写仓库里能核实的内容）：
- (a) API：符合。事件 `addressPress`、`deliveryTimePress`，都没有载荷；
- (b) 视觉证据：对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §3.21（第 423–424 行）2 行；复验收逐行核对（`docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/ra-logs/table-verify.txt`）：2 行都没有出处（「Figma 提单页规范」没有节点 id）。ddds `src/dev/pages/` 里没有提单页；设计负责人 2026-09-30 决定 D-2 以 Figma 帧 `提单页` 25720:188895 为设计来源（接手 T12 按帧补齐）；
- (c) 示例：契约变体 2 个（default、empty-address），示例 2 个（`checkout-address-delivery.demos.tsx:7`、`:25`），一一对应；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:115`、`:116`（`addressPress`、`deliveryTimePress`，无载荷），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`，聚焦后按 Enter）两组逐条执行，断言恰好发出一次、载荷符合契约（接手 T4）。触控：未填地址（empty-address）时地址行只有 24 高，接手 T4 加了 `hit-area-min-y`，与下方配送时段行的热区仍重叠约 3px，登记为例外（`packages/blocks/test/browser/touch-targets.test.tsx` 的 `TOUCH_EXCEPTIONS.CheckoutAddressDelivery`，治理项 `rules.touchTargetExceptions`），见「触控热区」；
- 转为 stable 的条件：按 D-2 的帧还原并做逐项对照（每行写 Figma 节点 id）。

## 1. 结构与排版
- 白色圆角卡片，承载收货地址展示（支持标签、地址名、姓名、电话）以及配送时段与专送服务商选择。
- 当未设置收货地址时，展示「点击添加收货地址」高亮状态。

## 2. 状态与交互
- 点击地址区域触发 `addressPress`。
- 点击配送时段触发 `deliveryTimePress`。
- 页面里这两个事件打开的是占位浮层（接手 T5，设计负责人 2026-09-30 决定 D-6：浮层保留并标注）：提单页 `addressPress` 打开 `addressSelector`（选择收货地址需要地址选择器，尚未封装），`deliveryTimePress` 打开 `deliveryTime`（选择配送时段需要时间选择器，尚未封装）；面板里只有 SheetTemplate 的 `placeholder` 说明（`content/pages/checkout/page.json`）。

## 3. 变量约束
- 背景使用 `vars.color.bg.card`，边框使用 `vars.color.border.subtle`。
- 文本使用 `type-header-16 text-primary`、`type-header-14 text-brand`、`type-standard-14 text-secondary`。
- 标签采用 `@ddmc-ds/ui` 的 `Tag` 组件。
- 尺寸间距统一使用 `vars.space` 变量。

## 4. 对齐与触控热区
- 地址行、配送时段行在有事件绑定时渲染成 `<button>`，都显式写 `text-left`：整行文字靠左，长地址换行后第二行不再居中（交接 §5.5，接手 T4；守卫 `packages/blocks/test/browser/card-buttons.test.tsx`）。
- 地址行挂 `hit-area-min-y`（接手 T4 加）：有地址时行高 54，本来就超过 44；未填地址（`empty-address`）时只有 24 高，纵向扩到 44。配送时段行挂 `hit-area-min`。
- 未填地址时两行的中心距只有 41px，两个 44px 热区必然重叠约 3px，地址行底部 2 个探针落在配送时段行的热区上。触控热区守卫（`packages/blocks/test/browser/touch-targets.test.tsx`）为此登记了例外 `TOUCH_EXCEPTIONS.CheckoutAddressDelivery`（允许 2 个探针落在别处，CONVENTIONS §8.3），治理项 `rules.touchTargetExceptions` 已按设计负责人授权入账；提单页按 Figma 帧重做时（接手 T12）重新评估。
- 例外按楼层登记、不分变体，`allowMisses: 2` 也作用在 default 变体上；但有地址时地址行不需要它：5 个探针都落在自己身上、0 个落在别处——由测试钉住：`packages/blocks/test/browser/touch-targets.test.tsx:354`（default 变体「选择收货地址」，参考机型视口；接手 T4 修复轮 1，评审 M-4）。例外表本身没改（改表要同步治理种子并重新入账）。
