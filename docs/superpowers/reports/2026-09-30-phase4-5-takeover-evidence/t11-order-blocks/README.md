# 接手 T11 证据：三个订单楼层按 Figma 节点重做

OrderActionBar、OrderItem、OrderItemCorridor 按 T10 的取数清单 `../t10-figma/inventory.md`（Figma `AJikPirZmrpaP59L6Gqhnn`）重做：去掉写死的 372px、改为外包 div 留 9 页边距；按钮按帧实例改成灰描边黑字（只有待支付「去支付」实心）；按钮拆成按钮级事件、枚举改英文键；OrderActionBar 只保留有出处的待支付、配送中两个状态；清理无出处与估算的组件值；三份 rules.md 按新实现整篇改写并标为草稿；两个订单楼层的触控例外删除；登记 Q6（`rules.orderBlocksRulesDraft`，待确认）。本任务没有调用 Figma API，切图来自 `../t10-figma/images/`，逐字节复制。

## 文件

| 文件 | 内容 |
|---|---|
| `tdd/red-browser.log` | 先写 `packages/blocks/test/browser/order-blocks.test.tsx`、改 `event-payloads.test.tsx` 的订单用例、删 `touch-targets.test.tsx` 的两条订单例外，实现前运行：57 个用例失败（`exit=1`），失败全部来自三个订单楼层 |
| `tdd/red-governance-seeds.log` | `tools/governance/test/seeds-phase5.test.ts` 新增 Q6 用例后、改 seeds 前运行：2 个失败（缺 `rules.orderBlocksRulesDraft`；例外表与测试不一致） |
| `tdd/red-provenance.log` | `packages/tokens/test/provenance.test.ts` 的 `CHECKED_GROUPS` 加三个订单组后运行：14 个旧变量描述不合格（写「ddds」却没有行号、或没有节点 id） |
| `tdd/green-*.log` | 实现后同样三组命令：305、10、52 个用例全部通过 |
| `baselines-before-update.log` | 更新截图基准前不带 `-u` 跑全部 blocks 测试：失败只有三个订单楼层的 7 张截图与 5 条截图完整性 |
| `baselines-update.log`、`baselines-update-2.log` | 只对三个订单楼层示例 `-u` 的输出 |
| `baselines.md` | 每张新增、修改、删除的基准写原因（都打开看过） |
| `gates/` | 干净检出上的 P1 门禁原始输出（见该目录 `commit.txt` 与 `summary.md`） |

## 删除与新增的设计变量（P3 ⑤，都是阶段 4–5 新增、provisional，删除后 `grep` 全仓库没有消费者）

- 删除：`order-action-bar.secondary-border`（换成 `button-border`，由 color.neutral.200 推导）、`order-action-bar.secondary-radius`（→ `radius.full`）、`order-action-bar.button-text-line-height`（→ `type-standard-14`）；`order-item.card-width`（372）、`order-item.image-radius`（→ `radius.9`）、`order-item.cart-button-radius`（→ `radius.full`）、`order-item.cart-button-text-line-height`；`order-item-corridor.card-width`（372）、`item-radius`（→ `radius.9`）、`more-area-width`（78 估算值）、`more-area-height`（→ `item-size`）、`temperature-tag-bg`（rgba(0,0,0,0.6)，与 Figma 不符）、`temperature-tag-text-line-height`、`more-overlay-gradient`（白渐变，与 Figma 不符）。
- 新增：`order-action-bar.button-border`、`order-item.fee-row-padding-y`、`order-item.tip-label-bg`、`order-item-corridor.temperature-tag-gradient`、`order-item-corridor.more-shadow`、`order-item-corridor.more-shadow-blur`；改写描述：`order-item.image-size`、`order-item.image-overlay`、`order-item-corridor.item-size`。描述都写 Figma 节点 id 与原值。暂定变量数 778 → 770（`governance/pending/phase-1.json`）。

## 切图（G11，逐字节复制自 `../t10-figma/images/`）

| 楼层文件 | 来源 | 节点 |
|---|---|---|
| `packages/blocks/src/order-action-bar/assets/add-items-goods.png` | `I25708-176003-25929-24274.png` | 追加商品胶囊商品切图 `25929:24274` |
| `packages/blocks/src/order-action-bar/assets/free-delivery-badge.png` | `I25708-176003-25929-24295.png` | 「免配送费」角标 `25929:24295` |
| `packages/blocks/src/order-item/assets/tip-label.png` | `I25708-176024-10204-24285.png` | 小贴士字图 `10204:24285` |

商品图没有进 `content/assets/order/`：两组 Figma 商品图都是同一张占位图（`inventory.md` §3），页面 mock 仍用 T9 的 `cart/product-*.png`，所以 `PROVENANCE.json` 不变。
