# 订单状态行（OrderStatusHeader）使用规则

> 视觉源：Figma `AJikPirZmrpaP59L6Gqhnn`（DDMC APP UI Kits）订单详情帧 `25708:175995` 的「订单详情/状态栏」`25708:175997`。取数依据：`docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/inventory.md` §1.2。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T13 新建；只写仓库里能核实的内容）：
- (a) API：符合。参数 `status`（必填）、`detailText`（默认「详细信息」）；事件 `detailPress` 没有载荷；
- (b) 视觉证据：计算样式断言 `packages/blocks/test/browser/order-detail-blocks.test.tsx:48`、`:58` 两条（高 24、左内边距 6、页面边距 9、20/24/500；「详细信息」14/16/400、向右箭头与间距 3），用例名写节点 id。没有组件值。全局对照表由接手 T14 重做；逐项对照见对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §5.6 共 6 行（一致 6、偏差 0），`verify-table.mjs` 0 失败、不能自动核对的行有人工结论（接手 T14，证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/`）；偏差逐行写在表的「结论」列；
- (c) 示例：契约变体 1 个（`default`），示例 1 个同名、props 相同；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:287`，由同文件「真实点击」（`:221`）与「键盘触发」（`:231`）两组执行；真实订单详情页「详细信息」打开履约轨迹占位浮层——`packages/page/test/browser/order-detail-page.test.tsx:123`；无处理器守卫、触控热区探针、卡片按钮守卫都遍历全部变体；
- 转为 stable 的条件：「详细信息」的去向有设计（Q7）；对照表 §5.6 的「偏差」行由设计负责人认可或修复（全局对照表已在接手 T14 重做）；
- 主体提交：接手 T13 `ba8d630`。

## 什么时候用

订单详情最上面的一行：左边大号订单状态（如「配送中」「待支付」），右边「详细信息 >」入口。放在 `content` 插槽第一项，楼层自己留出左右与上方的页面边距（9）。只有一行文字和一个入口，不放按钮组（按钮放 OrderActionBar）。

## Props 与期望的 mock 路径

订单详情页把 `content/mocks/order-detail.json` 的 `statusHeader` 整个传入（`{ "$mock": "order-detail.statusHeader" }`）；待支付状态 patch 成 `statusHeaderPendingPay`。

| Prop | 类型 | 说明 |
|------|------|------|
| `status` | `string` | 订单状态，20/24/500 |
| `detailText` | `string` | 右侧入口文字，默认「详细信息」 |

## 事件

| 事件 | 载荷 | 控件 |
|------|------|------|
| `detailPress` | 无 | 右侧「详细信息 >」 |

没有绑定时入口渲染成不可交互的 `<span>`。订单详情页绑 `openOverlay orderTracking`（履约轨迹占位浮层，D-6）。

## 常见误用

- 把订单状态写进 OrderActionBar 的 `statusTitle` → 那是操作卡片里的说明（如「尽快送达（预计16:30前）」），状态本身放这里
- 「详细信息」只弹 toast → 违反 P9；没有去向就不绑定

## 结构与设计变量

- 外包 div：左右与上方 `space.page.gutter`（「信息」`25708:175996` pad 9 / gap 9）。
- 行：底 `color.bg.page`（帧里 #F5F5F5，与页面同色）、左内边距 `space.6`、间距 `space.15`、纵向居中；高由 20/24 的状态文字撑出 24。
- 状态 `type-header-20` `text-primary`（`25708:175998`）；入口 `type-standard-14` `text-primary`（`25708:176000`）+ Icon「Right 2」16（`25708:176001` 是组件 `12431:52144`「Left 2」旋转 180°），间距 `space.3`（`25708:175999`）。

## 触控热区

「详细信息」视觉 75×16，挂 `hit-area-min`（纵向扩到 44，横向本来就超过 44）；行内没有别的可交互目标。触控热区探针遍历全部变体，本楼层没有例外。
