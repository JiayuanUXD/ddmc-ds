# T11 截图基准变化（packages/blocks/test/browser/__screenshots__/blocks.test.tsx/）

更新前先不带 `-u` 跑全部 blocks 测试（`baselines-before-update.log`）：失败只有三个订单楼层的 7 个示例截图与对应的 5 条「截图完整性」（新示例还没有基准），别的楼层没有变化。之后只对这三个楼层的示例 `-u`（`baselines-update.log`、`baselines-update-2.log`），每张都用 Read 打开看过。三个楼层都是按 Figma 节点整体重做（接手 T11），所以下面全部是**真实视觉变化**，不是截图容器高度变化。

## 删除（示例随契约变体改名或删除）

| 文件 | 原因 |
|---|---|
| `order-action-bar-pending-pay-chromium-darwin.png` | 状态 `pending-pay` 改为英文键 `pendingPayment`，示例改名 `pending-payment` |
| `order-action-bar-pending-sort-chromium-darwin.png` | 「待分拣」在 Figma 没有设计来源，按 Q7 取 C 删除 |
| `order-action-bar-in-transit-chromium-darwin.png` | 状态 `in-transit` 改为 `delivering`，示例改名 `delivering` |
| `order-item-long-list-chromium-darwin.png` | 示例改为与契约变体一一对应（`default`、`with-refund`），「六件订单」不是契约变体 |
| `order-item-corridor-more-items-chromium-darwin.png` | 示例改为与契约变体一一对应（`default`、`with-tags`）；帧里 8 张图的情形由 `default` 覆盖 |

## 新增

| 文件 | 看到的内容与原因 |
|---|---|
| `order-action-bar-pending-payment-chromium-darwin.png` | 组件母版 10204:23480 的待支付：标题、灰底提示条（绿色 Notice）、「超时补偿 ?」、灰色说明；按钮行「更多」+「分享」「修改订单信息」两个灰描边按钮 +「去支付02:03」绿渐变实心白字 |
| `order-action-bar-delivering-chromium-darwin.png` | 帧实例 25708:176003 的配送中：没有提示条；「再来一单」「分享」「催单」三个灰描边黑字按钮（原来前两个是绿底白字，复验收重要-3） |
| `order-action-bar-delivering-add-items-chromium-darwin.png` | 同上 + 最右「追加商品」绿渐变胶囊，左侧萝卜切图、右上「免配送费」角标（布尔属性 Show 追单按钮=true） |
| `order-item-with-refund-chromium-darwin.png` | 商品卡片母版 10204:25180 带「申请退款」：「申请退款」「加购物车」两个灰描边按钮 |
| `order-item-corridor-with-tags-chromium-darwin.png` | 组件母版 4470:134365：标题后「即时配送」绿色标签、第一张图右上蓝色渐变「冰鲜」温层标签、底部灰色「含不支持开发票商品」说明行 |

## 修改

| 文件 | 看到的变化与原因 |
|---|---|
| `order-item-default-chromium-darwin.png` | 按帧「商品信息」25708:176021 重做：卡片左右留 9 页边距（原来写死 372）；标题 14/16/400 两行（原来 500 一行）；右列「实付￥17.90/份」「数量: 1条」，没有划线价（原来是价格组件 + 划线价）；「加购物车」灰描边黑字（原来绿底白字）；第二件带「小贴士」行，第三件带折扣/营销/说明三个标签（一行不换行，伸到右列下方，同帧）与「称重退差价」提示条；下面「还有1种商品 ∨」与 5 行费用（实付金额红色）。第二次更新只改了标签行不换行（`baselines-update-2.log`） |
| `order-item-corridor-default-chromium-darwin.png` | 按帧实例 25720:188929 重做：左右留 9 页边距（原来写死 372）；8 张 54×54 图裁切不滚动；右侧「共10件 >」白底 + 左侧灰色模糊阴影（原来是白色渐变遮罩）；标题不再是按钮 |
