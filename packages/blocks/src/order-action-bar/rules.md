# 订单详情操作栏（OrderActionBar）使用规则

> 已确认（2026-10-08）：按 Figma 节点重做后改写；设计负责人 2026-09-30 决定三份 rules.md 恢复为草稿、按 Figma 重做后再确认，接手 T11 评审通过后由主会话依据设计负责人授权确认（Q6，治理项 `rules.orderBlocksRulesDraft`）。
>
> 视觉源：Figma `AJikPirZmrpaP59L6Gqhnn`（DDMC APP UI Kits）「订单操作」组件 `10204:23480`（单个组件，不是组件集；母版默认就是待支付）与订单详情_配送中帧 `25708:175995` 里的实例 `25708:176003`（配送中）。取数依据：`docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/inventory.md` §2.1、§6。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T11 按 Figma 节点整篇改写；只写仓库里能核实的内容）：
- (a) API：符合。参数 `state`（`pendingPayment` | `delivering`）、`statusTitle`、`tip`、`compensationLabel`、`statusNote`、`payCountdown`、`showAddItems`；8 个按钮级事件都没有载荷（`morePress`、`compensationPress`、`sharePress`、`modifyPress`、`payPress`、`reorderPress`、`urgePress`、`addItemsPress`）。原来的 `buttonPress { state, action }`（`action` 有中文值「追加商品」「催单」）、`morePress { state }` 与 `pending-pay`/`pending-sort`/`in-transit` 三个状态删除（接手 T11，提交 `aab4c8c`）；
- (b) 视觉证据：按 Figma 节点逐项还原，计算样式断言 `packages/blocks/test/browser/order-blocks.test.tsx:54` 起（390 与 375 两种容器下左右都留 9）、`:73` 起 6 条（描边按钮、实心「去支付」、标题与说明文字、提示条图标色、追加商品胶囊与切图、每个状态的按钮文案），用例名写节点 id。组件值 `order-action-bar.button-border`（由 color.neutral.200 推导）与 `order-action-bar.tip-icon`（提示条 Notice 图标色，接手 T12 前置小项从借用 `faq.answer-tag-bg` 改为自己登记，提交 `4226af4`），`packages/tokens/test/provenance.test.ts` 守着出处格式。逐项对照见历史对照表（`docs/superpowers/reports/2026-09-29-phase4-5-evidence/`） §5.11 共 13 行（一致 12、偏差 1），`verify-table.mjs` 0 失败、不能自动核对的行有人工结论（接手 T14，证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/`）；偏差逐行写在表的「结论」列；
- (c) 示例：契约变体 3 个（`pending-payment`、`delivering`、`delivering-add-items`），示例 3 个同名、props 相同；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:127`–`:134`（8 个事件各一条），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`）两组逐条执行；「事件全部未绑定时不渲染可交互控件」守卫（`packages/blocks/test/blocks.test.tsx`）、触控热区探针（`packages/blocks/test/browser/touch-targets.test.tsx`，全部变体，不再有例外）与卡片按钮守卫（`packages/blocks/test/browser/card-buttons.test.tsx`）都遍历全部变体；
- 转为 stable 的条件：设计负责人确认本文件（`rules.orderBlocksRulesDraft`）；对照表 §5.11 的「偏差」行由设计负责人认可或修复（全局对照表已在接手 T14 重做）。

## 什么时候用

订单详情页（`order-detail`）上方的状态与操作卡片：一行状态标题，可带提示条、「超时补偿」与灰色说明；下面左边「更多」、右边这个状态的操作按钮。放在 `content` 插槽，一个页面一个实例；订单状态不同时用页面状态的 `patch` 换整份 props。

只有两种状态有设计来源：`pendingPayment`（待支付，「订单操作」组件母版的默认内容）与 `delivering`（配送中，订单详情帧里的实例）。待分拣、已送达、已取消等状态在 Figma 里没有设计，按设计负责人授权（Q7 取 C）不做，契约里也没有这些值。

## 变体选择

| `state` | 变体 / 示例 | 右侧按钮（从左到右） | 出处 |
|------|------|------|------|
| `pendingPayment` | `pending-payment` | 分享、修改订单信息、去支付 + `payCountdown`（唯一的实心按钮） | 组件母版 `10204:23451`/`23453`/`23454` |
| `delivering` | `delivering`、`delivering-add-items` | 再来一单、分享、催单 | 帧实例 `I25708:176003;10204:23451`/`23453`/`23454` |

- `showAddItems: true` 在按钮组最后加「追加商品」胶囊（Figma 布尔属性 `Show 追单按钮#25929:2`，两份状态里默认都隐藏），对应变体 `delivering-add-items`。
- `state` 只决定按钮组；`statusTitle`、`tip`、`compensationLabel`、`statusNote` 要和 `state` 一起传。母版的待支付有提示条（「支付后尽快送达时间将更新，早支付早送达」），帧里的配送中把提示条隐藏了。
- 按钮样式按帧里的实例做（D-2）：库母版（库文件 `An7YbG0EWIpL2ha3r1Wd0B`，Primary `3036:23570` 实心绿、Secondary `3036:23594` 绿描边）在帧实例里被覆盖成灰描边黑字（`I25708:176003;10204:23451;3036:23571`、`I25708:176003;10204:23454;3036:23595`）。只有母版待支付的「去支付」（`10204:23454`）是实心渐变白字。

## Props 与期望的 mock 路径

订单详情页用 `content/mocks/order-detail.json` 的两份数据，整份作为 props：`actionBar`（默认，`delivering`）、`actionBarPendingPay`（页面状态 `pendingPayment`，同时把页面变量 `riderVisible` 设为 `false`、状态行换成 `statusHeaderPendingPay`）。

| Prop | 类型 | mock 路径 | 说明 |
|------|------|------|------|
| `state` | `'pendingPayment' \| 'delivering'`（必填） | `order-detail.actionBar.state` | 见「变体选择」 |
| `statusTitle` | `string`（必填） | `order-detail.actionBar.statusTitle` | 16/18/500，如「尽快送达（预计16:30前）」 |
| `tip` | `string`（可选） | `order-detail.actionBarPendingPay.tip` | 灰底提示条，左侧绿色 Notice 图标 |
| `compensationLabel` | `string`（可选） | `order-detail.actionBar.compensationLabel` | 「超时补偿」+ 问号图标，可点（`compensationPress`） |
| `statusNote` | `string`（可选） | `order-detail.actionBar.statusNote` | 14/16/400 #808080 |
| `payCountdown` | `string`（可选） | `order-detail.actionBarPendingPay.payCountdown` | 只在 `pendingPayment`，拼在「去支付」后面，如 `02:03` |
| `showAddItems` | `boolean`（可选） | — | 显示「追加商品」胶囊 |

## 事件

| 事件 | 载荷 | 控件 | 出现在 |
|------|------|------|------|
| `morePress` | 无 | 「更多」 | 两个状态 |
| `compensationPress` | 无 | 「超时补偿」 | 传了 `compensationLabel` 时 |
| `sharePress` | 无 | 分享 | 两个状态 |
| `modifyPress` | 无 | 修改订单信息 | `pendingPayment` |
| `payPress` | 无 | 去支付 | `pendingPayment` |
| `reorderPress` | 无 | 再来一单 | `delivering` |
| `urgePress` | 无 | 催单 | `delivering` |
| `addItemsPress` | 无 | 追加商品 | `showAddItems` 为 true 时 |

没有绑定的事件，对应控件渲染成不可交互的 `<span>`（外观不变，不能点、不能聚焦）。页面绑定建议（P9）：「更多」菜单、超时补偿说明、分享、催单的去向在两帧里都没有设计，没有真实去向时不要绑定，也不要只弹 toast 冒充成功；「去支付」「再来一单」能落到真实动作或 `navigate` 时再绑。

## 结构与设计变量

- 外包 div 负责页面边距：左右与上方 `space.page.gutter`（9，两帧内容容器 `25708:175996` pad 9、gap 9）；卡片宽度随容器，不写死。
- 卡片：白底、`radius.card`（12）、内边距与上下两部分间距 `space.15`（`10204:23480`）。上半纵向间距 `space.6`：标题 `type-header-16 text-primary`（`10204:23440`）→ 提示条（地址距离提示「无法送货上门」`5702:192114`：`bg-page`、`radius.9`、上下 `space.9` 左 `space.6`、间距 `space.6`；Notice 16 的描边 #2FB157 用本楼层组件值 `order-action-bar.tip-icon`（#2EB057，ΔE2000 0.32，不引用 `faq.*`）；文字 `type-standard-12 text-primary`）→「超时补偿」`type-standard-14 text-primary` + Question circle 16，间距 `space.3`（`10204:23442`）→ 说明 `type-standard-14 text-tertiary`（`10204:23446`）。
- 下半两端对齐：「更多」`type-standard-14 text-primary`（`10204:23448`），按钮组间距 `space.6`（`10204:23449`）。
- 按钮（`order-button.tsx`，OrderItem 共用）：高 `size.30`、`radius.full`、左右 `space.12`、`type-standard-14 text-primary`；描边是 0.5px 内侧描边，用 `inset` box-shadow 画（颜色 `order-action-bar.button-border`），不用 CSS border——Chromium 在 1 倍屏上把 0.5px 的 border 取整成 1px，热区 `::before` 只盖 padding box，左右会各缺 1px。实心「去支付」：`gradient.brand` 底、`text-inverse`。
- 追加商品胶囊（`25929:24272`）：高 `size.30`、`radius.full`、左 `space.3` 右 `space.9`、间距 `space.1`；渐变 #24D74E→#2EBA5A 与 `gradient.brand` 两个色标 ΔE2000 0.25、0.15，复用 `gradient.brand`；左侧商品切图（`25929:24274`）与右上「免配送费」角标（`25929:24295`）是 T10 导出的切图，放在 `assets/`，位置写在 `assets/layers.ts`（百分比 inset）。

## 常见误用

- 写 `pending-pay`、`in-transit`、`completed` 等旧状态值 → 不符合契约，`pnpm check:pages` 报 `E_PROPS`；只有 `pendingPayment`、`delivering`
- 在 `on` 里写 `buttonPress` → 已删除，按钮各有自己的事件
- 只换 `state` 不换文案 → 标题、说明还是原来的
- 给没有去向的按钮绑只弹 toast 的动作（P9）→ 不绑定，按钮会渲染成不可点
- 放进 `footer` 插槽 → 契约 `slots` 只有 `content`

## 示例

订单详情页切到待支付（`content/pages/order-detail/page.json` 的 `states` 与 `content/mocks/order-detail.json`）：

```json
{
  "states": {
    "pendingPayment": {
      "label": "待支付",
      "vars": { "riderVisible": false },
      "patch": {
        "orderStatusHeader": { "$mock": "order-detail.statusHeaderPendingPay" },
        "orderActionBar": { "$mock": "order-detail.actionBarPendingPay" }
      }
    }
  }
}
```

```json
{
  "actionBarPendingPay": {
    "state": "pendingPayment",
    "statusTitle": "逾期未支付订单将自动取消",
    "tip": "支付后尽快送达时间将更新，早支付早送达",
    "compensationLabel": "超时补偿",
    "statusNote": "因特殊时期配送量大，暂时取消超时补偿，敬请谅解",
    "payCountdown": "02:03"
  }
}
```

## 触控热区

- 按钮（30 高）、「超时补偿」（16 高）、追加商品胶囊（30 高）挂 `hit-area-min-y`，纵向扩到 44、横向保持自身宽度；按钮之间间距 6，横向不重叠。
- 「更多」只有 28×16 的文字（`10204:23448`），挂 `hit-area-min`，四周扩到 44×44；左边是卡片内边距 15，上下是两部分之间的 15 与卡片内边距 15，不压到别的目标——由 `packages/blocks/test/browser/touch-targets.test.tsx:343`（`pending-payment`、`delivering`）钉住 5 个探针都落在自身。
- 触控热区守卫遍历全部 3 个变体，本楼层不再登记例外：原来的 `'*'`（允许 2 个探针落在别处）是描边按钮用 CSS border 造成的（见「结构与设计变量」），接手 T11 改用内侧 box-shadow 后删除（治理项 `rules.touchTargetExceptions`，Q3 订单部分）。

## 全圆角统一（2026-10-19）

固定尺寸的胶囊/圆形位置统一使用 `radius.full`，保持其尺寸、颜色、布局与非对称圆角不变。具体适用位置见组件实现。
