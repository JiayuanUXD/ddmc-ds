# 接手 T4：截图基准变化（10 张，全部是有意的对齐修正）

按计划 P5：先不带 `-u` 跑一遍（`0-before-update-blocks.log`、`0-before-update-biz.log`：blocks、biz 两个包的全量运行，直接重定向保存、去掉了终端颜色，没有文件头；blocks 失败 8 条、biz 失败 2 条，正是下表这 10 张截图，别的测试全部通过），
逐张打开「旧基准 | 新截图」对比，确认只有文字对齐变了、尺寸不变，再用 `-t "<示例名>" -u` 只更新这 10 张（`1-update-blocks.log`、`2-update-biz.log`）。
没有「截图容器高度变化」这一类：10 张新旧尺寸完全相同。

原因都是同一个：这些按钮（`OptionalPressable` 绑定事件后渲染成原生 `<button>`）里的文字原来继承了 `<button>` 默认的 `text-align: center`，
交接 §5.5 的守卫（`packages/blocks/test/browser/card-buttons.test.tsx`、`packages/biz/test/browser/card-buttons.test.tsx`）要求卡片、整行显式写对齐，
改成 `text-left` 之后，比按钮窄、或换了行的那部分文字由居中变为靠左。

| 包 | 基准 | 尺寸（旧 → 新） | 看到的变化 | 改动与依据 |
|---|---|---|---|---|
| blocks | `checkout-address-delivery-default` | 390×111 → 390×111 | 地址折行后的第二行「楼 502室」由居中改为靠左 | 地址行 `<button>` 加 `text-left`（整行，文字靠左）；本楼层没有 ddds 对应物，设计来源是 D-2 的提单页帧，依据是交接 §5.5 |
| blocks | `coupon-list-available` | 390×142 → 390×142 | 券卡「限指定商品可用」由居中改为靠左 | CouponCard（biz）使用范围行加 `text-left`；ddds `src/components/优惠券卡片/优惠券卡片.tsx:84`–`:89` 是块级 `<div role="button">` 里的 `<p className="flex-1">`，文字靠左 |
| blocks | `coupon-list-member` | 390×133 → 390×133 | 同上 | 同上 |
| blocks | `order-timeline-completed` | 390×125 → 390×125 | 主状态「订单已送达」由在描述上方居中改为靠左 | 主状态行 `<button>` 加 `text-left`；本楼层没有 ddds/Figma 来源（Q8 已决定由接手 T13 删除），依据是交接 §5.5 |
| blocks | `order-timeline-delivering` | 390×165 → 390×165 | 主状态「商品正在极速配送中」由居中改为靠左 | 同上 |
| blocks | `profile-header-default` | 390×121 → 390×121 | 昵称下的手机号「138****8888」由在昵称行下居中改为靠左 | 头像昵称区 `<button>` 加 `text-left`；ddds `src/dev/pages/我的.tsx:219`–`:222` 账号行是左起排列的 flex 行 |
| blocks | `profile-header-regular` | 390×121 → 390×121 | 手机号「139****1234」由居中改为靠左 | 同上 |
| blocks | `profile-header-black-gold` | 390×121 → 390×121 | 手机号「136****9999」由居中改为靠左 | 同上（黑金变体本身按 Q4 由接手 T9 删除） |
| biz | `coupon-card-regular-use` | 390×111 → 390×111 | 「限指定商品可用」由居中改为靠左 | CouponCard 使用范围行加 `text-left`，依据同 coupon-list 两行 |
| biz | `coupon-card-member-use` | 390×102 → 390×102 | 同上 | 同上 |

其余这次改动过的按钮都写的是 `text-center`（紧凑控件：图标按钮、胶囊、宫格项、行尾的「文字 + 箭头」入口、ui 的 Button/CartButton/步进器），
它们原来的计算值本来就是 `center`，所以渲染不变；另外几处写 `text-left` 的（促销栏、服务栏、评价标题行、分类页搜索条、购物车站点行、「明细」、
订单泳道标题、「更多」、配料表行内片段）按钮宽度等于文字宽度或文字不折行，也不变——ui 1639、biz、blocks 的其余截图基准全部通过即为证据。
PrimaryTemplate 的 `cart` 示例把 `cartBadge: 5` 改写成 `badge: { count: 5 }`，`template-primary-cart` 基准逐像素不变（全量运行通过）。
