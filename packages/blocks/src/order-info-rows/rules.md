# 订单信息行（OrderInfoRows）使用规则

> 视觉源：Figma `AJikPirZmrpaP59L6Gqhnn`（DDMC APP UI Kits）订单详情帧 `25708:175995` 的「预约时间/收货地址」`25708:176005`（两行「列表」实例，组件 `10204:54355`）。取数依据：`docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/inventory.md` §1.2。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T13 新建；只写仓库里能核实的内容）：
- (a) API：符合。参数 `rows`（`{ label, value }[]`，至少 1 行）；纯展示，帧里没有可点的控件，所以没有事件（也因此不列入 `event-payloads.test.tsx` 的 `COVERED_BLOCKS`——那里要求列入的楼层至少有一个事件）；
- (b) 视觉证据：计算样式断言 `packages/blocks/test/browser/order-detail-blocks.test.tsx:164`、`:174` 两条（白底 r=12、页面边距、行高 46/62；标题与内容的字号颜色、右对齐、分隔线），用例名写节点 id。组件值 `order-info-rows.divider`、`order-info-rows.value-text`。全局对照表由接手 T14 重做；逐项对照见对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §5.8 共 6 行（一致 6、偏差 0），`verify-table.mjs` 0 失败、不能自动核对的行有人工结论（接手 T14，证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/`）；偏差逐行写在表的「结论」列；
- (c) 示例：契约变体 1 个（`default`），示例 1 个同名、props 相同；
- (d) 测试：没有事件；真实订单详情页的位置与 mock 时间自洽——`packages/page/test/browser/order-detail-page.test.tsx:55`、`:81`；
- 转为 stable 的条件：对照表 §5.8 的「偏差」行由设计负责人认可或修复（全局对照表已在接手 T14 重做）；
- 主体提交：接手 T13 `ba8d630`。

## 什么时候用

订单详情里只读的「标题 — 内容」信息卡，如预约时间、收货地址（地址与联系人两行）。放在 `content` 插槽，楼层自己留出左右与上方的页面边距（9）。需要点进去的行不要用它（它没有事件）。

## Props 与期望的 mock 路径

订单详情页传 `content/mocks/order-detail.json` 的 `infoRows`。

| Prop | 类型 | 说明 |
|------|------|------|
| `rows[].label` | `string` | 左侧标题，14/16/400 `text-tertiary` |
| `rows[].value` | `string` | 右侧内容，14/16/400、右对齐；多行用 `\n` 分隔 |

## 常见误用

- 预约时间与操作卡片里的「预计 HH:MM 前」对不上 → mock 要自洽（页面测试会查：预计送达落在预约时间段里）
- 把可点的行放进来 → 它没有事件，不会变成控件

## 结构与设计变量

- 外包 div：左右与上方 `space.page.gutter`；卡片 `color.bg.card`、`radius.card`。
- 每行：内边距 `space.15`、间距 `space.9`、纵向居中；标题不收缩；内容 `order-info-rows.value-text`（#333333）、`white-space: pre-line`、右对齐。
- 除最后一行外，行底 0.5 内侧分隔线 `order-info-rows.divider`（#EEEEEE，`25708:176006` sw=0/0/0.5/0），用 inset box-shadow 画，不改变行高。
- 帧里两行实例宽 357（FIXED），没有拉满 372，是帧里的瑕疵（inventory §7 第 8 条），这里按铺满实现。

## 触控热区

没有可交互目标。
