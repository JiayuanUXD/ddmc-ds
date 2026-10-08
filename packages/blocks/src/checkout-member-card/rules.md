# 提单绿卡会员（CheckoutMemberCard）使用规则

> 视觉源：Figma `AJikPirZmrpaP59L6Gqhnn`（DDMC APP UI Kits）提单页帧 `25720:188895` 的「绿卡会员」`25720:188930`（372×76）。取数依据：`docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/inventory.md` §1.1。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T12 新建；只写仓库里能核实的内容）：
- (a) API：符合。参数 `badgeText`、`title`、`price`、`originalPrice`、`note`、`noteHighlight`、`checked`（默认 true）、`checkLabel`；事件 `checkChange`，载荷 `{ checked }`（点击之后的状态）（接手 T12，主体提交号见本节末行）；
- (b) 视觉证据：按 Figma 节点逐项还原，计算样式断言 `packages/blocks/test/browser/checkout-blocks.test.tsx:172` 起 4 条（r=12、高 76、渐变底、两层内描边、左右各留 9；左上角条；主文案与右侧最小间距 24、价格、划线价、勾选；说明与标红），用例名写节点 id。组件值 8 个 `checkout-member-card.*`，描述写 Figma 节点 id 与原值（`packages/tokens/test/provenance.test.ts` 守着）。全局对照表由接手 T14 重做；逐项对照见对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §5.4 共 9 行（一致 8、偏差 1），`verify-table.mjs` 0 失败、不能自动核对的行有人工结论（接手 T14，证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/`）；偏差逐行写在表的「结论」列；
- (c) 示例：契约变体 1 个（`default`），示例 1 个同名、props 相同；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:275`（`checkChange { checked: false }`），由同文件「真实点击」（`:221`）与「键盘触发」（`:231`，checkbox 按空格）两组执行；真实提单页里勾选真的切换——`packages/page/test/browser/checkout-page.test.tsx:53`；「事件全部未绑定时不渲染可交互控件」守卫、触控热区探针、卡片按钮守卫都遍历全部变体；
- 转为 stable 的条件：对照表 §5.4 的「偏差」行由设计负责人认可或修复（全局对照表已在接手 T14 重做）；勾选后金额怎么变需要设计（见「常见误用」）；
- 主体提交：接手 T12 `f1718a6`。

## 什么时候用

提单页（`checkout`）的绿卡会员开通 / 续费卡片：左上角条（绿卡 logo + 一句权益）、主文案、价格与划线价、右侧多选勾选、底部说明。放在 `content` 插槽；楼层自己留出左右与上方的页面边距（9）。

## Props 与期望的 mock 路径

提单页把 `content/mocks/checkout.json` 的 `memberCard` 逐个字段传入，`checked` 绑页面变量 `greenCardChecked`。

| Prop | 类型 | 说明 |
|------|------|------|
| `badgeText` | `string` | 左上角条文案 |
| `title` | `string` | 主文案，一行 |
| `price` / `originalPrice` | `string` | 整段文字，如「¥299/年」「￥380」 |
| `note` / `noteHighlight` | `string`（可选） | 说明与其中标红的一段 |
| `checked` | `boolean` | 默认 true（帧里是选中态） |
| `checkLabel` | `string` | 勾选框的无障碍名称，默认「勾选续费绿卡会员」 |

## 事件

| 事件 | 载荷 | 控件 |
|------|------|------|
| `checkChange` | `{ checked }` | 右侧勾选（`role="checkbox"`） |

没有绑定时勾选渲染成不可交互的 `<span role="checkbox" aria-disabled="true">`。页面绑定建议（P9）：`checkChange` → `set` 页面变量（`{ "$event": "checked" }`），勾选真的切换。说明后的问号在帧里没有去向设计，不做成控件。

## 常见误用

- 勾选只弹 toast「已开通」 → 违反 P9；绑 `set`
- 指望取消勾选后价格明细与支付栏的金额跟着变 → 帧里没有取消勾选后的数字，本任务不推算（治理项 `rules.orderPagesStatesSource` 的 detail 写明）
- 照层名写文案（「限时双十一买一得十四十四」「开通绿卡，本单立减」）→ 那是旧层名，内容以文字层的 characters 为准

## 结构与设计变量

- 外包 div：左右与上方 `space.page.gutter`（9）。
- 卡片：`radius.card`；底 `checkout-member-card.bg`（Figma #FFFFFF 18% → #EFFFF1，按把手换算成 103.31°、#F9FFFA 0% → #EFFFF1 50.21%，近似）；两层 1px 内侧描边用两层 inset box-shadow 画，上层 `checkout-member-card.stroke-top`（#158237@0.75）、下层 `stroke-bottom`（#3CB963@0.1）；内边距上、左 `space.1`，右 `space.9`，下 `space.12`，纵向间距 `space.6`。
- 左上角条（`25720:188932`）：高 `size.20`，左上与右下 `radius.card`，底 `checkout-member-card.badge-bg`（#FFF2DB），右内边距 `space.6`；绿卡 logo 切图（`assets/green-card-logo.png`，`25720:188933`）宽 `checkout-member-card.logo-width`（38）高 `size.20`；文字 `checkout-member-card.badge-label`（12/14/500）、颜色 `badge-text`（#018751）。
- 下半（`25720:188937`）：左 `space.8`、间距 `space.3`。第一行两端对齐、最小间距 `space.24`（「顶」`25720:188938` gap 24）：主文案 `type-paragraph-14 text-primary`；右侧间距 `space.3`：价格 `type-header-14 text-primary` + 划线价 `type-standard-12`、`checkout-member-card.muted-text`（#889A8E）删除线 + 勾选（ui `SelectButtonOption` 多选，24×24，在 18 高的行里上下各伸出 3，用 `-my-3`）。第二行：说明 `type-standard-11`、`muted-text`，`noteHighlight` 用 `text-status-error` + Question circle 16（`muted-text`）。

## 示例

```json
{
  "badgeText": "续费绿卡会员享优惠",
  "title": "14天后过期，立即续费年卡会员",
  "price": "¥299/年",
  "originalPrice": "￥380",
  "note": "续费最高送价值39.99元好礼",
  "noteHighlight": "39.99元",
  "checked": { "$var": "greenCardChecked" }
}
```

## 触控热区

勾选是 ui `SelectButtonOption`（24×24，挂 `hit-area-min` 扩到 44×44）。它在卡片右侧，上下离卡片边各有 20 以上，左边是不可点的价格文字，探针全部落在自身，本楼层没有例外。
