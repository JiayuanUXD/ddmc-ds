# 购物车结算底栏（CartSettleBar）设计与实现规范

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；(d) 等由接手 T4 同日按新增的测试更新；接手 T7 加实时计算与多选语义后再更新；只写仓库里能核实的内容）：
- (a) API：事件载荷与命名符合——`checkAll`（`{ checked, checkedIds }`，`checkedIds` 是点击之后全部已勾选的商品 id：全选时是 `items` 的全部 id，取消时为空；没传 `items` 时恒为空数组）、`settle`（`{ count, total }`）；禁用是独立的 `disabled: boolean`（CONVENTIONS §6）。新增可选 props `items`（`{ id, price, originPrice? }[]`）、`quantities`、`checkedIds`：传了 `items` 时合计/已减/件数/全选/禁用由组件按整数分计算（`index.tsx:16`–`:70`），上面五个展示字段不再起作用（接手 T7）。全选改为多选语义 `SelectButtonOption selectionMode="multiple"`（`index.tsx:99`，`role="checkbox"`，复验收 §4 次要-6）；
- (b) 视觉证据：历史对照表（`docs/superpowers/reports/2026-09-29-phase4-5-evidence/`） §4.5 共 7 行（一致 6、偏差 1：已减金额字号 11 vs 12，≤ 2px 按主会话裁定不处理），`verify-table.mjs` 0 失败（接手 T14 建表，证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/`；整修 A 复跑 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/`）。接手整修 A 改正：栏内边距 6/9/6/18；「全选」12/14 #1A1A1A；合计与按钮间距 6；结算按钮不再用 ui Button 绿色 Large 30（ui Button 没有红色类型），改为楼层里的 `Pressable`——宽 105（`cart-settle-bar.button-width`）、红色渐变 `gradient.promo-red`（#FF5758→#EF3D3E 向右）、全圆角、上下 12 左右 14、文字 `type-standard-16 text-inverse`，高 42；没有已选商品时是原生 disabled 按钮并置灰（`opacity-disabled`，与原来 ui Button 的 disabled 相同）。计算样式用例 `packages/blocks/test/browser/restore.test.tsx`「建议修复 6」。旧表（复验收逐行核对 `docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/ra-logs/table-verify.txt` 判为不符的行）已整篇替换；全选行按接手 T7 的真实行为写（真实页面里全选真的联动，见 (d)）；
- (c) 示例：契约变体 3 个（default、empty、computed），示例 3 个（`cart-settle-bar.demos.tsx:7`、`:24`、`:41`），一一对应；computed 是接手 T7 新增的「按商品实时计算」；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:99`、`:100`（computed 变体 `checkAll` `{ checked: true, checkedIds: ['c1', 'c2'] }`、default 变体 `settle` `{ count: 3, total: '72.60' }`），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`，全选是 checkbox，聚焦后按空格；去结算按 Enter）两组逐条执行，断言恰好发出一次、载荷符合契约（接手 T4、T7）；真实页面——`packages/page/test/browser/cart-page.test.tsx:44`–`:104`（合计、已减、件数按算式随数量与勾选变化，全选/取消全选，都不选时「去结算」不可用，接手 T7）；
- 转为 stable 的条件：对照表已逐行重做（接手 T14，见 (b)），表里「偏差」行由设计负责人认可或修复。

## 什么时候用

购物车页底部常驻的结算栏：全选、合计金额、优惠明细和「去结算」按钮。放在 `primary` 骨架的 `footer` 插槽（不是 `content`），购物车页就是这么用的。

## 常见误用

> AI 草稿，待负责人确认：只依据代码与契约核对过的行为，不含设计判断。

- 传了 `items` 还手写 `totalPrice`、`discountDesc`、`selectedCount`、`allChecked`、`disabled` → 传了 `items` 时合计、已减、件数、全选由楼层按 `checkedIds`、`quantities`（缺省按 1 件）计算，这几个手写字段只在没传 `items` 时才原样使用
- 已选 0 件 → 结算按钮自动禁用（不用再写 `disabled: true`）
- 「已减」只统计写了 `originPrice` 的商品
- `floatingActions` 不传 → 不显示反馈和回顶按钮；事件只有 `checkAll`、`settle`（以及悬浮操作、赠品条等子区域的事件）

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

## 穷举结算栏补齐（2026-11-10）

按Bn9R2vKLyTWAeYNxGyODhq 5562:20484读取的完整上下文和截图，新增可选assistant提示区及deliveryFee说明，复用OptionalPressable、Icon与既有文字/颜色变量。助手按lead/quantity/tail/benefit展示业务传入的已减、差额件数、指定商品和折扣，不推算促销；无assistantPress回调时入口为静态文案。配送费原价只有传入时划线。reference模式采用紧凑卡片价格并将已减同行显示；computed默认排版保持。仅穷举页配置该组合，不恢复此前被隐藏的顶部免配送费提示条，不新增页面状态。参考报价仍禁用结算。

## 2026年11月新源

以fucM4mOhsEJgHxHLEqcnhd 8318:86173的19种状态和8318:76882的5种提示为准，source-examples提供原稿快照，feeSummary接收业务费用说明，不能据文案推算资格。结算金额复用扩展的Price settle；高度最小54。原computed模式和参考快照分离。所有组合在组件文档查看，不扩展页面状态下拉。

## 2026-11-12同步

以fucM4mOhsEJgHxHLEqcnhd 8259:98462最新组件集为准：两行配送、compact数量输入、赠品券/盲盒/免费菜、失效套餐内容区摘要以及新版活动条已同步。组件目录的figma-*示例对应真实源节点；去除已从源集合删除的普通品多行失效示例，火锅多行有效改为8420:34936。保留旧调用兼容，不另增购物车页面或促销状态菜单。结算底栏组合CartGiftBar；费用与权益仍由业务传入。

## 最新购物车页面顺序与悬浮操作

按Figma fucM4mOhsEJgHxHLEqcnhd 8436:26705接入新页面。CartSettleBar可开启floatingActions并声明feedbackPress/feedbackClose；默认不影响其他页面。Primary内容区增加primary-scroll-content标识供同设备回顶定位，不改变已有滚动锁定。CartItemGroup支持rowGifts多件附属赠品；flush为无额外四周内层留白。没有实际反馈去向时入口纯展示，不绑定空toast或伪造提交成功。

## 2026-11-13 会话实时合计

interactiveCart会话内，结算栏从会话有效、已加购商品读取items/quantities/checkedIds并使用computed，覆盖原静态reference报价。以整数分汇总已勾选现价×数量，件数为已勾选数量，已减仅为划线原价与现价的差额；零件禁用结算。全选同步会话内可选择商品。移除该交互页固定示例的凑单提示及费用摘要，避免商品变化后仍声称已达某个促销/配送条件；不在展示层猜测额外满减、券、运包费，需业务另给结构化规则/报价。独立组件reference示例保持原用途。
