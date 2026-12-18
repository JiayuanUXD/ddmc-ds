# 提单价格明细（CheckoutPriceDetail）使用规则

> 视觉源：Figma `AJikPirZmrpaP59L6Gqhnn`（DDMC APP UI Kits）提单页帧 `25720:188895` 的「价格明细模块」`25720:188948`（372×325）。取数依据：`docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/inventory.md` §1.1。替换提单页原来的 PriceEstimate（PriceEstimate 仍给商品详情、订单详情用）。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T12 新建；只写仓库里能核实的内容）：
- (a) API：符合。参数 `rows[]`（`label`、`subtitle`、`tag`、`help`、`hint`、`originalValue`、`value`、`tone`、`arrow`、`note`、`loose`）、`balance { label, text, highlight }`、`balanceChecked`、`balanceAriaLabel`、`subtotal { discount, label, currency, amount }`；事件 `balanceChange`，载荷 `{ checked }`（点击之后的状态）（接手 T12，主体提交号见本节末行）；
- (b) 视觉证据：按 Figma 节点逐项还原，计算样式断言 `packages/blocks/test/browser/checkout-blocks.test.tsx:219` 起 6 条（整块高与左右 9、商品金额、配送费、开通绿卡与活动立减、余额、小计），用例名写节点 id。组件值 6 个 `checkout-price-detail.*`，描述写 Figma 节点 id 与原值（`packages/tokens/test/provenance.test.ts` 守着）。逐项对照见历史对照表（`docs/superpowers/reports/2026-09-29-phase4-5-evidence/`） §5.5 共 11 行（一致 11、偏差 0），`verify-table.mjs` 0 失败、不能自动核对的行有人工结论（接手 T14，证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/`）；偏差逐行写在表的「结论」列；
- (c) 示例：契约变体 1 个（`default`），示例 1 个同名、props 相同；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:276`（`balanceChange { checked: false }`），由同文件「真实点击」（`:221`）与「键盘触发」（`:231`）两组执行；真实提单页里余额开关真的切换——`packages/page/test/browser/checkout-page.test.tsx:63`；「事件全部未绑定时不渲染可交互控件」守卫、触控热区探针、卡片按钮守卫都遍历全部变体；
- 转为 stable 的条件：对照表 §5.5 的「偏差」行由设计负责人认可或修复（全局对照表已在接手 T14 重做）；开关尺寸与金额联动需要设计确认（见「常见误用」与「结构」）；
- 主体提交：接手 T12 `f1718a6`。

## 什么时候用

提单页（`checkout`）的价格明细卡片：逐行金额（商品金额、配送费、包装费、开通绿卡、活动立减、优惠券…）、余额抵扣开关、小计。放在 `content` 插槽；楼层自己留出左右与上方的页面边距（9）。只是展示提单前的预估，不是可编辑表单。

## Props 与期望的 mock 路径

提单页把 `content/mocks/checkout.json` 的 `priceDetail.rows`、`priceDetail.balance`、`priceDetail.subtotal` 分别传入，`balanceChecked` 绑页面变量 `useBalance`。

| Prop | 说明 |
|------|------|
| `rows[].label` / `value` | 行标题与金额（整段文字，如「¥102」「-¥50」） |
| `rows[].originalValue` | 划线原价 |
| `rows[].subtitle` / `tag` / `help` | 标题右侧的灰字、描边标签、问号 |
| `rows[].hint` | 金额左侧的灰色小字，如「已选最大优惠」 |
| `rows[].tone` | `default`、`discount`（红）、`dark`（#333333） |
| `rows[].arrow` / `loose` / `note` | 右箭头、上下内边距 12、第二行说明 |
| `balance` / `balanceChecked` | 余额行与开关状态 |
| `subtotal` | 小计行：`discount`、`label`、`currency`、`amount` |

## 事件

| 事件 | 载荷 | 控件 |
|------|------|------|
| `balanceChange` | `{ checked }` | 余额开关（`role="switch"`，名称取 `balanceAriaLabel`） |

没有绑定时开关渲染成原生 disabled（不可聚焦、半透明）：ui Switch 没有「视觉不变但不可交互」的形态，P1-R11 不允许渲染点了没反应的控件。页面绑定建议（P9）：`balanceChange` → `set` 页面变量。各行右侧的箭头、问号在帧里没有去向设计，整行不做成控件。

## 常见误用

- 把帧里的占位文字「请改为线上真实文案」（`25720:188986`）写进 `note` → 不要传；帧里包装费行因此比实现高 17
- 指望打开或关闭余额后小计、待支付跟着变 → 帧里没有对应数字（帧里小计 ¥17、待支付 ¥88 本身也对不上），本任务不推算（治理项 `rules.orderPagesStatesSource` 的 detail）
- 余额开关只弹 toast → 违反 P9；绑 `set`

## 结构与设计变量

- 外包 div：左右与上方 `space.9`（9）。卡片白底、`radius.card`、上内边距 `space.9`。
- 金额行：左右 `space.9`，上下 `space.9`（`loose` 时 `space.12`，帧里只有配送费 `25720:188951`），两行之间 `space.3`。
  - 左侧间距 `space.3`：标题 `type-standard-14 text-primary`；副标题 `type-standard-12`、`checkout-price-detail.subtitle-text`（#999999）；标签 ui Tag 14，描边 `checkout-price-detail.tag-border`（由 color.neutral.200 推导）、文字 `color.text.tertiary`；问号 Question circle 16 `text-disabled`。
  - 右侧间距 `space.6`：灰字 `type-standard-11 text-tertiary`；划线原价 `type-standard-14 text-tertiary` 删除线（Figma 配送费的「¥5」是 SF UI Text 14/16.71，按 G5 归并成 16，所以配送费行 40、帧里 41）；金额 `type-header-14`，`default` `text-primary`、`discount` `text-status-error`、`dark` `checkout-price-detail.value-dark`（#333333）；右箭头切图（与 CheckoutAddressDelivery 同一张，`25720:188928`）宽 `checkout-price-detail.arrow-width`、高 `size.16`。
  - 第二行说明 `type-standard-11 text-tertiary`。
- 余额（`25720:189012`，组件 `19516:58283`「开」）：左右 `space.9`、最小高 `size.44`；文案 `type-standard-14 text-primary`，`highlight` 用 `type-header-14 text-status-error`；开关用 ui `Switch` medium（48×24）——帧里是 43×26（`I25720:189012;930:13468`），ui Switch 没有这一档，差 5×2，暂按 medium 做。
- 小计（`25720:189013`）：左右缩进 `space.9` 的 0.5 上分隔线（`checkout-price-detail.subtotal-border`，帧里是内阴影加两条白色内阴影遮掉两端）、上下 `space.12`、右对齐、底对齐、间距 `space.6`；「已优惠」`type-header-14 text-status-error`；「小计：」`type-header-14 text-primary`；币种 `type-price-14`；金额 `checkout-price-detail.subtotal-amount`（22/20/700 DdmcSans）。
- 帧里 `visible=false` 的层（金色「免基础配送费」标签、「本月还可免基础配送费5次」、各行隐藏的问号与箭头）与 `op=0` 的「包装费」占位层不还原。

## 示例

```json
{
  "rows": [
    { "label": "商品金额", "subtitle": "共10件", "originalValue": "¥112", "value": "¥102" },
    { "label": "优惠券", "hint": "已选最大优惠", "value": "-¥50", "tone": "discount", "arrow": true }
  ],
  "balance": { "label": "余额", "text": "用通用余额抵扣¥20", "highlight": "¥20" },
  "balanceChecked": { "$var": "useBalance" },
  "subtotal": { "discount": "已优惠 ¥4", "amount": "17" }
}
```

## 触控热区

余额开关挂 `hit-area-min`（44×44），在 44 高的行里，上下正好到行边，左右只有不可点的文字。其余行都不是控件。本楼层没有触控例外。

2026-12-07：couponPress 可绑定选券抽屉；couponSummary 显示已确认选券结果。未绑定事件时对应行不可交互，原默认金额布局不变。
