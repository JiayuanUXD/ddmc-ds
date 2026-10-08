# T15 人工核对：DeepSeek 真实生成（修复轮重跑，3 条非关键词描述）

- 被验证的代码：提交 `064fadc`（T15 修复：系统提示词加「可用图片」一节；E_ASSET_MISSING 回传附候选）。
- 模型：`deepseek-flash`（T15 由 `GET https://api.deepseek.com/models` 选定，见 `models.txt`），经命令前缀 `DEEPSEEK_MODEL=deepseek-flash` 的进程环境传入；密钥只从工作树根 `.env.local` 读取，`.env.local` 未改。
- 命令：计划 T15 Step 2 原样（`--dir`/`--root` 指向 scratchpad 副本 `t15-content`，生成结果没有进仓库 `content/`）。
- 上一轮（`099965d`）的日志与核对改名保留：`gen-N-run1.log`、`gen-N-retry-run1.log`、`check-pages-run1.log`、`precheck-run1.txt`、`review-run1.md`。

## 总结

| 描述 | 结果 | 轮数 | 校验错误回传 | check:pages | 是否符合描述 |
|---|---|---|---|---|---|
| 1 订单详情页 | 成功，exit=0（`gen-1.log`） | 1/3 | 没有发生（第 1 轮即通过） | 覆盖到 `ai-demo-1`，无问题 | 符合（三项都有）；另有 3 个描述外楼层 |
| 2 搜索结果页 | 成功，exit=0（`gen-2.log`） | 1/3 | 没有发生 | 覆盖到 `ai-demo-2`，无问题 | 部分符合：商品流、双列、按销量都有；「搜索框」用的是首页头部楼层，带地址/扫码/AI 入口，且与二级页标题栏叠成两层头部 |
| 3 积分商城页 | 成功，exit=0（`gen-3.log`） | 1/3 | 没有发生 | 覆盖到 `ai-demo-3`，无问题 | 部分符合：积分余额、签到按钮、商品列表都有；但兑换商品用普通商品卡，积分数值被渲染成「¥500积分」 |

`check-pages.log`：先列出副本 `pages/` 下的 10 个目录（含 `ai-demo-1`…`ai-demo-3`），`pnpm check:pages --root <副本>` 输出「检查了 10 个页面，没有发现问题。」，exit=0。`check:pages` 本身不逐页打印 id，所以日志开头附了目录清单；10 = 原有 7 页 + 3 个生成页。

三条都在第 1 轮通过，**本轮没有任何校验错误需要回传**，所以「E_ASSET_MISSING 附候选」这条修复在真实调用里没有被触发；它只由单元测试（`packages/page/test/ai-assets.test.ts` 的 fetch 替身用例：第 1 轮编造 `radish-main.jpg` → 第 2 轮请求带「可用候选：product/radish-main.jpg…」→ 改正后通过）验证过。上一轮 6 次失败全卡在资源名，本轮三页共 17 处 `$asset` 全部取自「可用图片」清单。

两条共同的问题（`check:pages` 不检查，所以不影响 exit=0，但如实记下）：
- **事件绑定只有 toast**（页面 2、3）：如「已加入购物车」「签到成功，积分 +5」，没有任何真实动作，toast 宣称了没发生的结果——违反计划 P9（每条绑定至少一个真实动作，toast 不能宣称没发生的结果）。这些页面如果放进仓库 `content/pages/`，会被 `packages/page/test/no-toast-only.test.ts` 拦下。系统提示词没有写 P9 规则，这是生成侧的另一个缺口，不在本次修复范围。
- 页面 1 没有写任何 `on`，按 P9「没有去向的控件不绑定」是允许的（楼层渲染成不可交互）。

## 逐条记录

### 描述 1：生成一个订单详情页，展示配送状态、骑手信息和订单商品清单

骨架 `secondary`（标题「订单详情」）；楼层（content 槽，从上到下）：

| # | 楼层 | 内容 | 对应描述 |
|---|---|---|---|
| 0 | OrderStatusHeader 订单状态行 | 「配送中」+「详细信息」 | 配送状态 ✓ |
| 1 | OrderActionBar 订单详情操作栏 | `state: delivering`，「尽快送达（预计16:30前）」、提示条、说明 | 配送状态 ✓ |
| 2 | OrderRiderPanel 小哥面板 | 骑手「丁小咚」，未读 2 | 骑手信息 ✓ |
| 3 | OrderInfoRows 订单信息行 | 预约时间、收货地址 | 描述外（订单详情常见信息） |
| 4 | OrderItem 订单商品项 | 4 件商品 + 5 行费用；图片：鸡蛋 → `profile/order/product-thumb.png`（鸡蛋）、海鲜捞汁 → `cart/product-haoxian.png`（海鲜捞汁）、元气森林气泡水 → `checkout/product-yuanqi-qipaoshui.png`、小葱 → `cart/product-xiaocong.png`，图文对应 | 订单商品清单 ✓ |
| 5 | OrderRewardEntry 订单奖励入口 | 「叮咚鱼塘奖励 20g 饲料待领取」 | 描述外 |
| 6 | AdSlot 广告位 | 只传 `alt`，用楼层自带的帧占位图 | 描述外 |

符合描述：三项都在，且用的是订单详情专用楼层。描述外多了 3 个楼层（信息行、奖励入口、广告位），与仓库订单详情页的构成相近，不算违背描述。没有事件绑定（`OrderItem` 的 `showAddToCart: true` 但没有 `on`，按钮渲染为不可交互）。

### 描述 2：生成一个搜索结果页：顶部是搜索框，下面按销量排列的双列商品流

骨架 `secondary`（标题「搜索结果」，`showCart: true`）；楼层：

| # | 楼层 | 内容 | 对应描述 |
|---|---|---|---|
| 0 | HomeHeader 首页顶部定位与搜索 | 地址「张建创业工坊」、站点「唐镇站」、热词「白萝卜」、AI 入口；`on`：addressPress/search/scan/aiPress 全是 toast | 搜索框：部分 ✓ |
| 1 | ProductWaterfall 双列商品瀑布流 | 8 件商品，`orderCount` 依次 2.1万、1.8万、1.2万、9800、7600、5400、3200、2100 人已下单；图片都取自 `goods/…` 与 `cart/product-yuanqi.png`，与标题对应；`on`：cardPress/add 都是 toast | 双列 ✓；按销量排列 ✓（静态数据按下单数降序） |

是否符合：
- 顶部搜索框：**部分符合**。仓库没有独立的搜索栏楼层（搜索栏只在 `HomeHeader`、`CategoryHeader` 里），模型选了首页头部，带出了地址、站点、扫码、AI 助手等搜索结果页不需要的内容；而且二级页骨架自带标题栏，页面顶部变成「标题栏 + 首页头部」两层。
- 双列商品流、按销量排列：符合（排序体现在数据顺序上，没有排序切换控件——描述也没要求）。
- 事件：6 条绑定全是 toast（含「已加入购物车」），违反 P9，见总结。

### 描述 3：生成一个积分商城页：顶部显示积分余额和签到按钮，下面是可兑换的商品列表

骨架 `secondary`（标题「积分商城」）；楼层：

| # | 楼层 | 内容 | 对应描述 |
|---|---|---|---|
| 0 | ProfileBenefitBar 权益栏 | 「1280 我的积分」「3 待用券」「0.00 余额·充值(元)」 | 积分余额 ✓（另带 2 个描述外数值） |
| 1 | PageNotice 页面通知条 | 「每日签到领积分，连续签到 7 天最高得 50 积分」+ 按钮「签到」；`on.actionPress` = toast「签到成功，积分 +5」 | 签到按钮 ✓（是通知条里的按钮） |
| 2 | ProductWaterfall 双列商品瀑布流 | 5 件商品，`price` 为 500/800/3000/1200/1800，`unit: "积分"`，利益点「仅需500积分｜…」；图片取自 `goods/…`，与标题对应；`on`：cardPress/add 都是 toast | 可兑换商品列表：部分 ✓ |

是否符合：
- 积分余额、签到按钮：在，但借用了「我的」页权益栏和通知条，不是专门的积分头部（仓库没有这种楼层）。
- 可兑换商品列表：**部分符合**。商品卡的价格位固定带「¥」（`packages/biz/src/product-card/ProductCard.tsx:146/167`），积分会渲染成「¥500积分」，语义不对；加购按钮的 toast 是「已加入兑换清单」，没有真实动作。
- 事件：3 条绑定全是 toast，其中「签到成功，积分 +5」宣称了没发生的结果，违反 P9。

## 结论

- 计划 T15 的完成标准「三条非关键词描述生成成功、`check:pages` 通过、附实际命令输出」：**达成**（3/3 成功，均 1 轮；`check:pages` 覆盖 10 页 exit=0；日志见 `gen-1..3.log`、`check-pages.log`）。
- 评审 C1「结构要符合描述」：描述 1 符合；描述 2、3 **部分符合**（原因见上：没有专用的搜索栏/积分楼层，模型借用现有楼层；积分价格显示成 ¥）。
- 另发现生成侧缺口：系统提示词没有 P9 事件绑定规则，模型生成 toast-only 绑定；`check:pages` 也不拦。需要的话另起任务。
