# 接手 T13 截图基准变化（P5）

按 P5：先不带 `-u` 跑 `pnpm --filter @ddmc-ds/blocks exec vitest run --project browser` 与 `pnpm --filter @ddmc-ds/ui exec vitest run --project browser`，
失败只来自下面这些新示例（缺基准，`toMatchScreenshot` 首次运行自动写入）；之后再跑一遍全部通过、没有改写任何已有基准。每张新基准都用 Read 打开看过。

## 新增（8 张，都是新示例，真实视觉）

| 基准 | 原因 | 看过的内容 |
|---|---|---|
| `packages/blocks/test/browser/__screenshots__/blocks.test.tsx/order-status-header-default-chromium-darwin.png` | 新楼层 OrderStatusHeader（状态行 25708:175997） | 左「配送中」大字，右「详细信息 >」 |
| `…/blocks.test.tsx/order-rider-panel-default-chromium-darwin.png` | 新楼层 OrderRiderPanel（小哥面板 25708:176004） | 骑手头像、「丁小咚」，右侧「在线联系」带红色角标 2、「拨打电话」 |
| `…/blocks.test.tsx/order-info-rows-default-chromium-darwin.png` | 新楼层 OrderInfoRows（25708:176005） | 两行：预约时间 11月28日 16:00-16:30；收货地址两行右对齐 |
| `…/blocks.test.tsx/order-reward-entry-default-chromium-darwin.png` | 新楼层 OrderRewardEntry（鱼塘 25708:176008） | 鱼塘图标、「叮咚鱼塘奖励」，右「20g」红字 +「饲料待领取 >」 |
| `…/blocks.test.tsx/ad-slot-default-chromium-darwin.png` | 新楼层 AdSlot（广告位 25708:176020） | 白卡居中浅灰「叮咚买菜」字标（帧里的占位） |
| `…/blocks.test.tsx/page-notice-white-button-chromium-darwin.png` | PageNotice 新变体 white-button（通知条 25708:176002） | 左关闭 ×、「开启消息通知，及时获取订单配送信息」，右绿色渐变「去开启」 |
| `packages/ui/test/browser/__screenshots__/components.test.tsx/notice-bar-white-button-chromium-darwin.png` | ui NoticeBar 新示例 white-button | 同上（ui 层） |
| `packages/ui/test/browser/__screenshots__/components.test.tsx/nav-bar-service-chromium-darwin.png` | ui NavBar 新示例 service（订单详情标题栏 25708:176038） | 返回箭头、居中「订单详情」、右侧耳机图标 |

## 删除（2 张）

| 基准 | 原因 |
|---|---|
| `…/blocks.test.tsx/order-timeline-delivering-chromium-darwin.png` | OrderTimeline 按 Q8 A 删除 |
| `…/blocks.test.tsx/order-timeline-completed-chromium-darwin.png` | 同上 |

## 改动

无。SecondaryTemplate 多了可选参数 `showService`，没有新变体，已有的 5 张骨架基准不变。
