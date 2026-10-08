# T12 截图基准变化（P5）

先不带 `-u` 跑 `pnpm --filter @ddmc-ds/blocks exec vitest run`：截图失败只有下面这些新增 / 重做的示例（`blocks.test.tsx` 7 条），没有别的楼层受影响；
然后只对这些示例 `-u`（`-t` 按示例名过滤），ui 同样只对 `notice-bar：white`、`nav-bar：large-title` 两条 `-u`。每张都用 Read 打开看过。

| 基准 | 变化 | 原因 |
|---|---|---|
| `packages/blocks/test/browser/__screenshots__/blocks.test.tsx/checkout-address-delivery-default-chromium-darwin.png` | 改 | 真实视觉变化：按帧 25720:188907 重做——「送货上门 / 站点自提」页签（异形连接切图）、地址与联系人、温馨提示、收货备注 |
| `…/checkout-address-delivery-empty-address-chromium-darwin.png` | 删（git rm） | 变体 `empty-address` 没有设计来源，按 Q7 取 C 删除 |
| `…/checkout-pay-bar-default-chromium-darwin.png` | 改 | 真实视觉变化：按帧 25720:189034 重做——「待支付 ¥88」「已优惠￥10.01」、红色渐变「立即支付」112×42 r=20；去掉「实付:」「明细」与顶部描边 |
| `…/checkout-pay-bar-disabled-chromium-darwin.png` | 删（git rm） | 变体 `disabled` 帧里没有，删除 |
| `…/page-notice-default-chromium-darwin.png` | 新 | 新楼层 PageNotice：白色通知条（ui NoticeBar `white`），左右与上方 9 |
| `…/page-notice-with-action-chromium-darwin.png` | 新 | PageNotice 带按钮（ui NoticeBar `green-card`） |
| `…/checkout-member-card-default-chromium-darwin.png` | 新 | 新楼层 CheckoutMemberCard（帧 25720:188930） |
| `…/checkout-price-detail-default-chromium-darwin.png` | 新 | 新楼层 CheckoutPriceDetail（帧 25720:188948；不含占位说明行） |
| `…/template-secondary-immersive-backdrop-chromium-darwin.png` | 新 | 二级页骨架新变体：渐变页头 + 白色大号标题，内容取提单页三个楼层的示例、底栏取支付栏示例 |
| `packages/ui/test/browser/__screenshots__/components.test.tsx/notice-bar-white-chromium-darwin.png` | 新 | ui NoticeBar 新类型 `white`（Figma 10139:52293） |
| `…/nav-bar-large-title-chromium-darwin.png` | 新 | ui NavBar `titleSize="large"`（18/22/600） |

没有变化的基准：
- 前置小项（提交 `4226af4`）把「查看更多」阴影模糊从 14px 改成 7px：`order-item-corridor-*`、`template-secondary-*` 等基准在比较阈值内仍然通过，`-u` 不改写，基准文件没有变化（视觉差异很小：阴影边缘变窄）。
- NoticeBar 其余四种类型只给按钮加了 `text-center`（内容只有图标或居中的胶囊），截图不变。

## 修复轮 1

绿卡会员顶行间距改为 24（`25720:188938`）：先不带 `-u` 跑，`checkout-member-card：default`、`checkout-price-detail：default`、`secondary：immersive-backdrop` 全部通过；再对 member-card 与 immersive-backdrop 跑 `-u`，基准文件没有改写，没有新增、修改或删除基准。打开 `checkout-member-card-default-chromium-darwin.png` 看过。原因：现有文案下两端对齐后，主文案与价格之间的实际距离远大于最小间距 24，像素不变。
