# T15 人工核对：DeepSeek 真实生成（3 条非关键词描述）

模型：`deepseek-flash`（来自 `GET https://api.deepseek.com/models`，见 `models.txt`），经命令前缀 `DEEPSEEK_MODEL=` 传入。每条描述先跑 1 次，失败后按补充说明重跑 1 次（日志 `gen-N.log`、`gen-N-retry.log`）。

## 总结

6 次运行（3 条描述 × 2）**全部失败**：每次都用满 3 轮，最后剩下的错误**全部**是 `E_ASSET_MISSING`（模型写的图片资源名在 `content/assets/` 里不存在）。没有任何一次产出可写盘的 page.json，所以没有 `ai-demo-N.page.json` 可以归档；`check-pages.log` 只检查了 scratchpad 副本里原有的 7 个页面（exit=0，「检查了 7 个页面，没有发现问题」），**不能**当作生成结果通过校验的证据。

## 根因（从日志与源码看到的）

- `packages/page/src/ai/prompt.ts:103` 只告诉模型「图片写 `{"$asset": "…"}`（`content/assets/` 下的相对路径）」，提示词与上下文里**没有给出 `content/assets/` 的实际资源清单**（`context.ts`、`prompt.ts`、`generator.ts` 中除上述一行外不含资源名）。
- 回传给模型的校验错误只有「找不到资源：xxx」，不含可用资源列表。模型于是每轮都编造 `placeholder.png`、`product-1.jpg`、`banner.jpg`、`radish-main.jpg`（真实路径形如 `product/radish-main.jpg`）。第 2、3 轮的错误条数不降，说明错误回传没有帮助修正。
- 这是 T6 接入的缺口（评审 C1「结构符合描述」之前先被资源引用卡住），不是 DeepSeek 密钥、模型或网络问题：6 次都能连通并返回合法 JSON，结构层面的校验错误（schema、楼层名、props）在 2–3 轮里被修正，只剩资源名。

## 逐条记录

### 描述 1：生成一个订单详情页，展示配送状态、骑手信息和订单商品清单

| 项 | 首次（gen-1.log） | 重跑（gen-1-retry.log） |
|---|---|---|
| 结果 | 失败，exit=1 | 失败，exit=1 |
| 轮数 | 3/3；第 2、3 轮各携带 3 条校验错误 | 3/3；第 2、3 轮各携带 3 条校验错误 |
| 剩余错误 | 3 个 `E_ASSET_MISSING`：`/slots/content/4/props/items/0..2/image`，值 `radish-main.jpg` | 3 个 `E_ASSET_MISSING`：`/slots/content/3/props/items/0..2/image`，值 `placeholder.png` |

结构是否符合描述：日志里只能看到出错路径，页面没有落盘，**无法逐项核对楼层清单是否含配送状态、骑手信息**；能确认的只有：content 槽里有一个带 3 条 `items`（含 image）的商品清单类楼层，位置在第 4 个（首次）或第 3 个（重跑）。不下「符合描述」的结论。

### 描述 2：生成一个搜索结果页：顶部是搜索框，下面按销量排列的双列商品流

| 项 | 首次（gen-2.log） | 重跑（gen-2-retry.log） |
|---|---|---|
| 结果 | 失败，exit=1 | 失败，exit=1 |
| 轮数 | 3/3；第 2 轮携带 8 条错误，第 3 轮携带 6 条 | 3/3；第 2、3 轮各携带 6 条错误 |
| 剩余错误 | 6 个 `E_ASSET_MISSING`：`/slots/content/1/props/products/0..5/image`，值 `placeholder.png` | 6 个 `E_ASSET_MISSING`：同一路径，值 `product-1.jpg` |

结构：content 槽第 1 项是带 6 个商品（`products`）的楼层，与「下面是商品流」一致；第 0 项应是搜索框，但未落盘，**无法核对**是否是搜索框、是否双列、是否按销量排序。首次第 1 轮后 8 条错误、第 2 轮后降到 6 条，说明有 2 条错误在回传后被修正（日志未列出具体内容，推断为非资源类）。

### 描述 3：生成一个积分商城页：顶部显示积分余额和签到按钮，下面是可兑换的商品列表

| 项 | 首次（gen-3.log） | 重跑（gen-3-retry.log） |
|---|---|---|
| 结果 | 失败，exit=1 | 失败，exit=1 |
| 轮数 | 3/3；第 2 轮携带 6 条错误，第 3 轮携带 7 条（反而增加） | 3/3；第 2、3 轮各携带 8 条错误 |
| 剩余错误 | 7 个 `E_ASSET_MISSING`：`content/0/props/image`（`banner.jpg`）、`content/2/props/products/0..3/image`（`product-1..4.jpg`）等 | 8 个 `E_ASSET_MISSING`：`content/1/props/tiles/0..3/image` 与 `content/2/props/products/0..3/image`，值均为 `placeholder.png` |

结构：content 槽里有商品列表楼层（`products`）；首次还出现 banner 图楼层（`content/0`），重跑出现 `tiles` 类楼层。积分余额、签到按钮是否存在无法核对（未落盘）。

## 结论

- C1 完成标准后半段（「结构符合描述」「check:pages 通过」「附实际命令输出」）**未达成**：命令输出已附，但生成本身失败。
- 需要主会话决定：补一个 T6 修复（把 `content/assets/` 资源清单放进提示词，或在 `E_ASSET_MISSING` 回传里附上可用资源列表）后重跑 T15 的三条生成；本任务按补充说明只做了计划规定的三条、每条最多重跑 1 次，没有改动 `packages/page/src`。
