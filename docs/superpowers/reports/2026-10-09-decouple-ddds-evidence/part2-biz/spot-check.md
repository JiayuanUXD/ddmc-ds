# 人工抽查：随机 20 个改动块（共 86 块，random.seed(20261011)），旧→新逐块读过

## packages/biz/src/product-card/rules.md
- 旧：- 转为 stable 的条件：对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §2.6（第 114–123 行，10 行）按复验收逐行核对（`2026-09-30-phase4-5-reacceptance-evidence/ra-logs/table-verify.txt`）有 3 行出处不符、2 行部分一致，需要改正；并通过全量视觉与可访问性审查。
+ 新：- 转为 stable 的条件：历史对照表（`docs/superpowers/reports/2026-09-29-phase4-5-evidence/` 下的对照表 §2.6，10 行）按复验收逐行核对（`2026-09-30-phase4-5-reacceptance-evidence/ra-logs/table-verify.txt`）有 3 行出处不符、2 行部分一致，需要改正；并通过全量视觉与可访问性审查。

## packages/biz/src/module-title/assets/layers.ts
- 旧：  // 模块标题.tsx:28-32 今：left 0, top 4, 13.885×13.931，容器 60×22
+ 新：  // 今：left 0, top 4, 13.885×13.931，容器 60×22

## packages/biz/src/product-card/rules.md
- 旧：## ddds 对照表
+ 新：## 设计稿对照表

## packages/biz/src/module-title/assets/layers.ts
- 旧：// 像素来自 ddds `模块标题.tsx`，换算是「像素 ÷ 容器边长 × 100」，四舍五入到 4 位小数。
+ 新：// 像素来自设计稿「模块标题」（Figma An7YbG0EWIpL2ha3r1Wd0B 10145:19273），换算是「像素 ÷ 容器边长 × 100」，四舍五入到 4 位小数。

## packages/biz/src/member-badge/rules.md
- 旧：## ddds 对照表
+ 新：## 设计稿对照表

## packages/biz/src/coupon-card/CouponCard.tsx
- 旧： * 不代表它一定可交互，两件事分开判断。对比 ddds 仍保留两处简化：「使用范围」分隔线不用负外边距
+ 新： * 不代表它一定可交互，两件事分开判断。对比设计稿仍保留两处简化：「使用范围」分隔线不用负外边距

## packages/biz/src/add-to-cart-bar/rules.md
- 旧：ddds 加购栏本来就是直接调用徽标组件（`<徽标 类型="数字" 尺寸="小" count={购物车badge} />`，没有传"描边"），本组件的购物车角标现在改为 `<Badge type={badge.type ?? 'count'} size="small" count={badge.count} ... />`（不传 `bordered`，默认 `false`）——与 ddds 完全一致地复用同一个组件，不再是本组件自己内联实现的 `CartBadge`。这与 `packages/ui/src/nav-bar` 的购物车角标（`bordered` 传 `true`，额外加了 1px
+ 新：设计稿加购栏本来就是直接用徽标组件（数字类型、小尺寸，没有描边），本组件的购物车角标现在改为 `<Badge type={badge.type ?? 'count'} size="small" count={badge.count} ... />`（不传 `bordered`，默认 `false`）——与设计稿一致地复用同一个组件，不再是本组件自己内联实现的 `CartBadge`。这与 `packages/ui/src/nav-bar` 的购物车角标（`bordered` 传 `true`，额外加了 1px 白色描边）不同，是两处场景各自的选择，不是疏漏。

## packages/biz/src/module-title/assets/layers.ts
- 旧：  // 模块标题.tsx:40-44 日：left 16.55, top 4.31, 11.344×13.625
+ 新：  // 日：left 16.55, top 4.31, 11.344×13.625

## packages/biz/src/product-card/product-card.demos.tsx
- 旧：// 决定 D-7 起为 390 − 2×9 = 372）。原来写死 357，是旧机型 375 − 2×9，与 ddds 业务组件文档「357 宽」示例行同一个数（src/dev/component-docs/业务组件.tsx:24-25；ddds 商品卡片文档本身不用这个宽度）；接手 T2 修复轮 1（评审 M-7）改为由设计变量推导。
+ 新：// 决定 D-7 起为 390 − 2×9 = 372）。原来写死 357，是旧机型 375 − 2×9；接手 T2 修复轮 1（评审 M-7）改为由设计变量推导。

## packages/biz/src/add-to-cart-bar/rules.md
- 旧：`Icon` 目前只有一个 "Star" 图标（没有描边/填充两种状态的星形变体），ddds 原始的 `加购栏` 也没有 `favorited` 这个 prop。本组件把 `favorited=true` 表现为图标颜色从 `icon-primary` 切换为 `text-price`（价格红），未收藏为默认的深色描边星形。如果后续设计确认需要一个真正的"实心星"图标，应该给 `Icon` 补充对应的图标资源，而不是在本组件里内联一个自定义 SVG。
+ 新：`Icon` 目前只有一个 "Star" 图标（没有描边/填充两种状态的星形变体），设计稿「加购栏」也没有收藏态。本组件把 `favorited=true` 表现为图标颜色从 `icon-primary` 切换为 `text-price`（价格红），未收藏为默认的深色描边星形。如果后续设计确认需要一个真正的"实心星"图标，应该给 `Icon` 补充对应的图标资源，而不是在本组件里内联一个自定义 SVG。

## packages/biz/src/add-to-cart-bar/AddToCartBar.tsx
- 旧： * 的可聚焦控件；见 packages/ui/src/pressable/rules.md）。AI 入口用 ddds 迁移来的品牌资源图
+ 新： * 的可聚焦控件；见 packages/ui/src/pressable/rules.md）。AI 入口用设计导出的品牌资源图

## packages/biz/test/components.test.tsx
- 旧：describe('splitPrice（价格拆分规则，与 ddds 一致）', () => {
+ 新：describe('splitPrice（价格拆分规则，与设计说明一致）', () => {

## packages/biz/src/icon-grid/rules.md
- 旧：- 视觉偏差校正：上下 padding 已校正为 12px，指示器上 padding 已校正为 4px，轨道底色已校正为 #E6E6E6（金刚位.tsx:121, 131, 177-178）；
- 旧：- 证据与行号：已在对照表中补齐精准 ddds 行号引用；
+ 新：- 视觉偏差校正：上下 padding 已校正为 12px，指示器上 padding 已校正为 4px，轨道底色已校正为 #E6E6E6；
+ 新：- 证据：此前逐行核对的记录见历史报告；

## packages/biz/test/browser/today-frenzy.test.tsx
- 旧：  it('原价删除线（C2）：使用 <s> 标签、textDecorationLine line-through，颜色是 ddds #C0C0C0（src/components/今日疯抢/今日疯抢.tsx:160，接手 T8）', async () => {
+ 新：  it('原价删除线（C2）：使用 <s> 标签、textDecorationLine line-through，颜色是设计取值 #C0C0C0（接手 T8）', async () => {

## packages/biz/src/search-bar/rules.md
- 旧：- 证据与行号：已在对照表中补齐精准 ddds 行号引用（`搜索栏.tsx:17-38`）；
+ 新：- 证据：此前逐行核对的记录见历史报告；

## packages/biz/src/product-card/rules.md
- 旧：| 加购按钮尺寸与状态 | `购物车按钮 尺寸="26px" 按钮状态="默认"` (商品卡片.tsx:429) | `<CartButton size="large" />` | 26px 购物车按钮 | 一致 |
+ 新：| 加购按钮尺寸与状态 | `购物车按钮 尺寸="26px" 按钮状态="默认"` | `<CartButton size="large" />` | 26px 购物车按钮 | 一致 |

## packages/biz/src/coupon-card/rules.md
- 旧：| `coupon-card.content-padding-right-with-button` | `78px` | ddds 优惠券卡片带按钮时信息区的 `pr-[78px]`（src/components/优惠券卡片/优惠券卡片.tsx 第 72 行） | 普查间距 78（1 次）只靠它覆盖 |
+ 新：| `coupon-card.content-padding-right-with-button` | `78px` | 优惠券卡片带按钮时信息区的右内边距 78px（Figma AJikPirZmrpaP59L6Gqhnn 25708:144224） | 普查间距 78（1 次）只靠它覆盖 |

## packages/biz/src/product-card/product-card.contract.ts
- 旧：    rankTag: z.string().optional().meta({ label: '榜单标签', description: '金色纯文字榜单标签，如 "水产海鲜榜 第1名"（ddds 商品卡片.tsx 第 317 行）' }),
+ 新：    rankTag: z.string().optional().meta({ label: '榜单标签', description: '金色纯文字榜单标签，如 "水产海鲜榜 第1名"（Figma An7YbG0EWIpL2ha3r1Wd0B 4079:54295）' }),

## packages/biz/src/add-to-cart-bar/rules.md
- 旧：ddds 的 `加购栏` 本身没有真正的禁用逻辑，`rules.md` 里的"缺货"只是一个建议用法（调用方自己传 `按钮文案="到货提醒"`）。本次接口要求 `outOfStock` 是会真正禁用按钮的 prop（缺货时置灰、不触发 `onPress`，原名 `onAdd`）。`Button` 现有的 `disabled` 态（置灰 + 不触发 `onPress`）已经能表达这个需求，本组件直接把 `outOfStock` 转发为 `<Button disabled={outOfStock}>`，不需要新建或改造 `Button`。
+ 新：设计稿「加购栏」本身没有禁用态，设计说明里的"缺货"只是一个建议用法（按钮文案改成"到货提醒"）。本次接口要求 `outOfStock` 是会真正禁用按钮的 prop（缺货时置灰、不触发 `onPress`，原名 `onAdd`）。`Button` 现有的 `disabled` 态（置灰 + 不触发 `onPress`）已经能表达这个需求，本组件直接把 `outOfStock` 转发为 `<Button disabled={outOfStock}>`，不需要新建或改造 `Button`。

## packages/biz/src/add-to-cart-bar/AddToCartBar.tsx
- 旧：// dimension.2 阶梯值（radius['2']）——朝向 AI 图标一侧做出"对话气泡"尖角，与 ddds 一致
+ 新：// dimension.2 阶梯值（radius['2']）——朝向 AI 图标一侧做出"对话气泡"尖角，与设计稿一致

