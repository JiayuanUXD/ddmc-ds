# T7 评审：购物车、分类页、商详的真交互与分类页滚动

评审范围：`e647abf..958f101`（`60bd8b6` T6 遗留、`bb1fcfd` 主体、`958f101` 门禁证据）；diff 包 `review-T7.diff`；计划第 1–166 行 + `### Task 7`；`task-T7-notes.md`；实现报告 `task-T7-report.md`。
本次复核：逐项比对 Interfaces 与 page.json 绑定；核对 rules.md「组件状态」段引用的行号（全部对上，见下）；到 ddds 只读核对购物车图文出处行；打开新基准图与 `product-expired.png`；在工作树上重跑 3 个真实页面浏览器测试文件（10/10 通过）；看了 RED/GREEN 日志、提示词字数日志与干净检出门禁汇总。

## 一、符合性（Spec）：✅（附 ⚠️）

| 项 | 结论 | 依据 |
|---|---|---|
| `SelectButtonOption.selectionMode` | ✅ | 默认 `single` 时仍是 `role="radio"`；`multiple` 且有 `onPress` → `<button type="button" role="checkbox" aria-checked>`；没有 `onPress` → `<span role="checkbox" aria-checked aria-disabled="true">`；视觉用同一个 `SelectButtonMark`（`SelectButtonOption.tsx:432-465`）。计划要的三条 ui 用例都有（`components.test.tsx:452/469/480`） |
| `defineBlock` 的 `fillHeight` | ✅ | `defineBlockContract` 把它剥掉，不进契约和清单；为 true 时外包元素加 `className="flex flex-1 flex-col min-h-0"`，类名与计划一字不差（`define.ts:384-390, 414, 429-434`） |
| CartItemGroup props 与载荷 | ✅ | 新增 `quantities?`、`checkedIds?`、`expiredVisible`（default true）；`itemQuantityChange` 载荷 `{ id, quantity, quantities, totalQuantity }`，`itemCheck` 载荷 `{ id, checked, checkedIds }`，都是点击后的完整新值；没传时退回 `items[]`（`index.tsx:17-33`） |
| CartSettleBar props 与载荷 | ✅ | `items?: {id, price, originPrice?}[]`、`quantities?`、`checkedIds?`；传了 `items` 时五个展示值都由组件计算；`checkAll` 载荷 `{ checked, checkedIds }` |
| 金额按整数分计算 | ✅ | `toCents`/`formatCents` 先换成整数分再计算，输出两位小数（`cart-settle-bar/index.tsx:16-24, 41-71`）；默认状态 37.70 / 8.79、加 1 件后 46.60 / 12.69 这类容易出浮点误差的结果，都由真实页面测试写死断言 |
| CategoryView | ✅ | `fillHeight: true`；新增 `categoryId?`、`activeCategoryId?`，两个都给且不相等时显示已有空态（`index.tsx:62-63, 217`） |
| CouponList | ✅ | 新增 `claimedIds?`；在其中的券按钮改为 `'use'`；`claim` 载荷 `{ couponId, claimedIds }`，已领的券不重复加入（`index.tsx:18-28`） |
| cart/page.json | ✅ | vars、逐字段 props、7 条绑定都与计划一致；`sitePress`/`addMorePress` 删除；`empty` 状态的 vars 已清空（数量、勾选、角标）；`expired` 状态同步改为逐字段，并补了 vars（c1 一件商品，角标 2），比计划多做了一步，做法正确 |
| category/page.json | ✅ | `vars.categoryId`，header 改逐字段并用 `$var` 取选中值；`categorySelect` → `set`；view 加 `activeCategoryId`，mock 加 `categoryId: "seafood"`；删掉 3 条只弹 toast 的绑定；`cartAdd` 改为 increment + toast；`searchPress` 保留。`productPress` 改成跳转页面 id `product-detail`（P9 要求优先写页面 id，正确） |
| product-detail/page.json | ✅ | `claimedCouponIds` 变量、两个 CouponList 的 `claimedIds`、`claim` → `set`；删除 `template.on.share`。NavBar 在没有处理函数时，分享按钮经 OptionalPressable 渲染成 `<span>`，不可交互，符合 P1-R11 |
| P9 / `NOT_YET_FIXED` | ✅ | 名单删掉 cart、category、product-detail 三项；RED 日志里三页分别是 8、5、3 条违规（与 T4 建立时的数字一致），GREEN 时为 0 |
| 载荷表 | ✅ | CartItemGroup、CartSettleBar（computed 变体）、CategoryHeader（改按 `role: 'tab'` 找目标）已按新载荷改写；CategoryView 一行保留；`COVERED_BLOCKS` 加了 CouponList，并有 2 条用例；点击、键盘各跑一遍（checkbox 用空格） |
| 分类页滚动 | ✅ | `category-scroll.test.tsx:38` 断言了三件事：`scrollHeight > clientHeight`、`scrollTop > 0`、最后一张卡片下沿 ≤ TabBar 顶边；视口取 `layout.screen`。真实页面用例 `category-page.test.tsx:30` 做同样的「最后一张可见」断言。RED 时实测失败值是 1064 = 1064、924 > 765，与复验收测出的问题一致 |
| 购物车图文对应 | ✅ | 到 ddds 逐行核对过：`购物车.tsx:177/184/192/194`（元气森林）、`:129/146/150/151`（海鲜捞汁）、`:244/254`、`:297/309/315/319`（失效商品）、`:217/230`（小葱），全部准确。打开 `product-expired.png` 看过，确实是红洋葱 |
| rules.md「组件状态」 | ✅ | 改动的 6 个组件/楼层 (a)–(d) 都已更新。核对了引用的行号：`cart-item-group/index.tsx:17/33/82`、`cart-settle-bar/index.tsx:16/70/99`、`category-header/index.tsx:55/73/74`、`category-view/index.tsx:62/63/217`、`coupon-list/index.tsx:18/28`、`event-payloads.test.tsx:63/65/92/96/99/100/221/231/250/251`、页面测试和 ui 测试的各行，全部对得上；`event-payloads` 原有行号没有移动 |
| 截图基准（P5） | ✅ | 只新增 1 张 `cart-settle-bar-computed`，打开核对过：全选框未选中、合计 ¥17.80、已减 ¥7.80、「去结算(2)」，与算式一致；其余基准没有变化 |
| T6 遗留 1–3 | ✅ | 兜底摘要跳过表格，有用例，并用真实清单扫描确认；不以 `sk-` 开头的密钥两条用例，变异验证过；`.env.local` 无法解析时的报错原文固定、不含文件内容 |
| P1 门禁 / 提交 | ✅ | 在干净检出 `bb1fcfd` 上跑：g0–g9 exit 0，g3 共 6404 条全部通过，g10 没有漂移，g11 99.5%，g12 为空；主体提交信息与计划原文一致 |

⚠️ 偏离计划（都已判为可接受，理由见第四节）：CategoryHeader 不在计划的 Files 列表里；多了一个商详领券的真实页面测试文件；`SelectButton` 契约仍是 `stable`。

## 二、做得好的地方

- 金额计算单独抽成 `summarize()`，规则写在函数注释里；真实页面测试把算式写在注释里、断言写死结果，正好覆盖 Review Focus #3 要求的形式。
- 受控与非受控兼容：不传 `quantities`/`checkedIds`/`items` 时完全按旧行为走，旧示例和基准都没有变化。
- `expired` 与 `empty-filter` 状态原来的 patch 是把整份 `$mock` 浅合并，props 改成逐字段后这种写法会失效。实现方发现了这个问题并一并改掉，没有留下隐蔽的回归。
- 为了不让 21 份 rules.md 引用的行号失效，新增的 CouponList 用例放到文件末尾。证据 README 里的图文对应表写成「图 → ddds 文件:行 → 标题」，每一行都能复核。
- RED 失败值能和复验收的测量对上（1064 = 1064、924 > 765），证明测试测到的是真问题。

## 三、问题

### Critical
无。

### Important
无。

### Minor
1. **购物车头部的「还差 10.5 元免配送费」是静态 mock，与实时合计矛盾**（`content/mocks/cart.json:6-7`）。默认合计 37.70，应当是「还差 1.30 元」；勾选、清空购物车后，头部也不会变。这个矛盾在 T7 之前就有（原来合计是静态的 72.60，已经超过 39 元门槛，头部还写「还差 10.5」），不是本任务引入的。要修，需要 CartHeader 新增 items/quantities/checkedIds 一类字段（page.json 没有派生值机制），超出 T7 的 Files 与 Interfaces。建议主会话把它写进 T16 逐页点击记录的已知问题，或者另派小任务处理。详见第四节。
2. **「去使用」按钮点了没有可见反应**（`coupon-list/index.tsx:28`、`content/pages/product-detail/page.json` 的两个 `claim`）。可用券 available-1…3 默认就是「去使用」，领券后的会员券也变成「去使用」。点它们仍会发出 `claim`，`set claimedCouponIds` 写进的是同一个值，界面没有变化。这是计划层面的缺口：`claim` 把「领取」和「使用」合并成了一个事件，计划规定的绑定就是 `set`。它比原来的「领取成功」假 toast 好，但仍属于 Review Focus #3 说的「控件点了没反应」。建议 T16 记录里写明，或者按 coupon-list/rules.md「决策」一节，把 use 拆成单独事件，绑定 `navigate 适用商品`。
3. **两个楼层的数量兜底不一致**：CartSettleBar 里 `quantities` 缺某件商品时按 1 件算（`cart-settle-bar/index.tsx:59`），CartItemGroup 退回 `item.quantity`；数量下限一个是 `min(0)`（`cart-settle-bar.contract.ts:22`），一个是 `min(1)`（`cart-item-group.contract.ts:31`）。当前页面变量总是给全，没有表现出来；但如果两者绑定的变量缺项，合计和列表会对不上。
4. **`toCents` 遇到不合法的价格写法时悄悄按 0 分算**（`cart-settle-bar/index.tsx:16-20`），坏数据会被藏起来、不报错。可以在契约里给 `price` 加正则，让 `check:pages` 能拦下来。
5. **`event-payloads.test.tsx:169` 的 `]; const CASES = [...]` 把两条语句写在一行**，只是为了保持行号不动，可读性差，以后的格式化可能把它拆开。另外 CartSettleBar 旧模式（不传 `items`）下的 `checkAll` 载荷 `{ checked, checkedIds: [] }` 不再有用例覆盖。
6. **商详 `template.on.cart` 跳转写的是中文页名「购物车」**（`product-detail/page.json:17`），但页面 id `cart` 已经存在，P9 要求优先写页面 id。这是旧问题，本任务改过这个文件，可以顺手改掉。
7. 提示词只剩 827 字余量（79,173/80,000），本身不是缺陷；T11–T13 很可能要启用压缩第 ③ 步，建议主会话派发时预先说明。

## 四、对实现方疑虑的裁定

1. **CategoryHeader 改成 tablist/tab + `aria-selected`（计划 Files 没列）**：接受。计划 Step 1 明确要断言 `aria-selected`，不加选中语义就无法满足，属于为满足计划本身而做的最小必要偏离。视觉和基准都没有变化，载荷表、rules.md 也已同步。说明一点：没有回调时，OptionalPressable 会渲染成 `<span role="tab">`，不可聚焦，也没有方向键切换；这和 CategoryView 二级分类的做法一致，可以接受。
2. **`SelectButton` 契约保持 `stable`**：符合主会话之前的裁定。这次改动只给不在契约里的原子 `SelectButtonOption` 加了一个可选 prop：默认值和默认行为不变（有用例钉住 radio）、视觉不变、契约和清单不变，正是「只增不改、默认与视觉不变」的情况，不触发 G7。rules.md 已写明契约 `status` 仍为 stable。
3. **失效商品按图片内容写成「红洋葱」**：接受。图片确认是红洋葱，ddds `:315` 自己就是图文不符，README 写明了；价格取 `:319`，而失效行本来就不显示价格（`cart-item-group/index.tsx` 失效行只渲染标题和原因），没有误导。
4. **CartHeader「还差 10.5 元」与 ¥37.70 矛盾**：判为 **C4 同类缺陷（假数据和实时数据在同一页上矛盾），但不是 T7 必须修的**，所以列为 Minor 1，不阻塞本任务。理由：(a) 矛盾在 T7 之前就存在（72.60 对「还差 10.5」）；(b) 计划 T7 的 Files 和 Interfaces 都没有 CartHeader，P9 管的是事件绑定，而这里是展示值，按 P9 去掉了它的两个只弹 toast 的绑定之后，T7 的义务已经完成；(c) 修复需要给 CartHeader 加新的计算字段（契约变化），应当另起任务。要求是：不能沉默，主会话应当把它写进 T16 逐页点击记录，或者派一个后续小任务。
5. **系统提示词 79,173/80,000**：在上限内，压缩第 ③ 步没有被触发，符合 notes 的要求；风险见 Minor 7。
6. **另加商详领券的真实页面测试**：接受，而且有价值。它证明了商详「领取成功」不再只是 toast，按钮真的会变；rules.md 也引用了它。
7. **分类页商品点击改为跳转页面 id `product-detail`**：正确，P9 要求优先写存在的页面 id。
8. **CouponList 新用例放到文件末尾、保持行号**：接受。21 份 rules.md 的行号引用都核对过，没有移动。代价是 Minor 5 提到的写法可读性。

## 五、结论

**Assessment：Approved**

符合性 ✅（3 处偏离都可以接受）。代码质量没有 Critical 或 Important 问题，Minor 7 条。Minor 1 和 Minor 2 请主会话写进 T16 逐页点击记录，或派后续小任务处理。
