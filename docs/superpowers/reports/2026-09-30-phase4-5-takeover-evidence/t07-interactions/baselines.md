# 接手 T7 截图基准变化（P5）

先不带 `-u` 跑 `pnpm --filter @ddmc-ds/blocks run test`：唯一失败的截图是新示例 `CartSettleBar／computed` 缺基准（另两处失败是 CouponList.claim 载荷的旧断言，已按新载荷改）；CartItemGroup、CategoryView、CategoryHeader、CouponList 的既有基准全部通过，没有变化（这四个楼层只改了语义、受控方式与布局外包类，示例视觉不变）。

| 基准 | 变化 | 原因 |
|---|---|---|
| `packages/blocks/test/browser/__screenshots__/blocks.test.tsx/cart-settle-bar-computed-chromium-darwin.png` | 新增 | CartSettleBar 新示例「按商品实时计算」（`cart-settle-bar.demos.tsx:41`）：只勾了 c1（8.90 × 2，划线 12.80），已用 Read 打开核对——全选未选中、合计 ¥17.80、已减¥7.80、「去结算(2)」，与算式一致。由 `pnpm --filter @ddmc-ds/blocks exec vitest run --project browser -t "computed" -u` 生成。 |

其余基准没有新增或变化（`git status` 只有上面这一张未跟踪的 png）；失败截图 `*-1.png` 已全部删除。
