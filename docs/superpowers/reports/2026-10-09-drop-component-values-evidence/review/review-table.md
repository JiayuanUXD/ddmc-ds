# 60 条候选逐条复核表（2026-10-09）

候选来源：主会话在 main `ba31ee2` 上生成的 `unused-candidates.txt`（本目录 `unused-candidates-from-main-session.txt`），即 tier: component、
但不在任何组件/楼层使用清单（`dist-manifest/{components,blocks}.json` 的 `tokens`）里的组件值。本分支在同一提交上重算，结果相同
（`../baseline/component-token-counts.txt`）。

复核方法（逐条）：
1. 在全部已跟踪文件里搜 CSS 变量名、`vars` 驼峰访问链、叶子驼峰名、点分路径、别名引用 `{路径}`，按区域（实现代码、测试、设计变量源、普查/治理数据、文档）分组
   ——`../scripts/scan-references.mjs`，原始输出 `reference-scan.txt`；
2. 对实现代码里的命中逐处人工看是不是这个变量（叶子名相同的别的变量、同名 prop、注释都排除）；
3. 查最新代理普查 `governance/census/2026-09-26-proxy-5/coverage.json`：哪些取值只靠这条变量算作已覆盖；
4. 按任务书的做法「整体删、跑覆盖率、把新出现未覆盖样本对应的变量加回来」实测：删掉 31 条（60 条里扣掉 29 条确认有人用的），
   覆盖率 1810→1797，新出现 13 个未覆盖取值，对应 13 条加回（`../deletion/step1-*`）；只删最终 18 条后覆盖率 1810/1819 不变（`../deletion/step2-*`）。
5. 「其实有人用」的 29 条里 28 条由 `pnpm manifest` 的扫描补漏（提交 `b055dc9`）后进入使用清单，在组件页的「设计变量」一节可见；
   `menu.arrow-right` 扫描无法看到（用法在组件目录之外），写进 Menu 的 rules.md「间接使用的设计变量」一节。

结论分类：**删** = 确实没人用且删除不影响覆盖率；**留·覆盖率** = 没人用但删了覆盖率下降，写进所属组件 rules.md「已登记、尚未使用的设计变量」；
**留·间接使用** = 其实有人用（静态清单看不到），修扫描或写进 rules.md「间接使用的设计变量」。

| # | 设计变量 | 结论 | 依据 | 现在在哪里看得到 |
|---|---|---|---|---|
| 1 | `add-to-cart-bar.badge-text` | 删 | 已弃用（→ `badge.label-text-small`，2026-09-27）；实现代码零引用（命中的 `badgeText` 都是别的组件的同名字段/prop）；弃用别名不参与覆盖率比对 | — |
| 2 | `button.danger-gradient-bg` | 留·覆盖率（主会话裁定） | 实现代码零引用；普查渐变 `#FF3133→#EC1212@90`（1 次）只靠它精确命中，删掉后总覆盖率不变，但会落到以「出处证据不足」为由的已接受例外 `exception.insufficient-attribution-evidence`（例外 41→42）。初版删除，主会话裁定恢复、保留精确归属 | Button 的 rules.md |
| 3 | `checkout-price-detail.tag-border` | 留·间接使用 | `CheckoutPriceDetail` 把路径字符串传给 `Tag tone={{ border: 'checkout-price-detail.tag-border' }}`；扫描补上「路径字符串」后进入清单 | CheckoutPriceDetail 页「设计变量」 |
| 4 | `coupon-card.content-padding-right-with-button` | 留·覆盖率 | 实现按 rules.md「两处布局细节做了简化」没用它；普查间距 78（1 次）只靠它覆盖，删后未覆盖 | CouponCard 的 rules.md |
| 5 | `home-hero-info.spec-chip-text` | 留·覆盖率 | 「待迁移」组，没有同名契约，组内唯一一条；无人用；普查文字样式 13/16/400（1 次）只靠它覆盖。路径不改名 | ProductSummary 的 rules.md |
| 6 | `icon-grid.badge-font-size` | 删 | 实现代码零引用（IconGrid 角标字号用语义文字样式 `type-standard-9`，即 `text.standard.9`，9px）；不在普查任何取值的命中列表里 | — |
| 7 | `menu.arrow-right` | 留·间接使用 | `packages/ui/src/token-values.ts` 用 `numeric.menu.arrowRight` 解析成 `MENU_ARROW_RIGHT_PX`，作 Menu `arrowRight` 默认值；用法在组件目录之外，扫描看不到 | Menu 的 rules.md「间接使用的设计变量」 |
| 8 | `nav-bar.badge-text` | 删 | 已弃用（→ `badge.label-text-small`）；实现代码零引用；弃用别名不参与覆盖率 | — |
| 9 | `product-card.image-badge-gradient-blue` | 留·覆盖率 | 无人用（「商品图-三」角标未实现）；普查渐变（1 次）只靠它覆盖 | ProductCard 的 rules.md |
| 10 | `product-card.image-badge-gradient-green` | 留·覆盖率 | 同上 | ProductCard 的 rules.md |
| 11 | `product-card.image-badge-mini-text` | 留·覆盖率 | 同上；普查文字样式 6.5/6.55/600（1 次） | ProductCard 的 rules.md |
| 12 | `product-card.image-badge-shadow` | 留·覆盖率 | 同上；普查阴影（1 次） | ProductCard 的 rules.md |
| 13 | `product-card.image-badge-text` | 留·覆盖率 | 同上；普查颜色 #FF4E15（1 次） | ProductCard 的 rules.md |
| 14 | `product-card.image-badge-text-dark` | 留·覆盖率（主会话裁定） | 无人用；它是「商品图-三」图片角标两段文字（第 15、11 行那两条文字样式所在节点）的颜色。普查颜色 #333333（3 次）主归属是它；删后覆盖率不变，但主归属会变成语义无关的缺货胶囊底色 `product-card.out-of-stock-dark-bg`。初版删除时写成「删后仍覆盖、不影响归属」，这个说法不对（评审 Important 1）；按同一裁定恢复 | ProductCard 的 rules.md |
| 15 | `product-card.image-badge-text-style` | 留·覆盖率 | 无人用；普查文字样式 DdmcSans 13/17.39/700（1 次）只靠它覆盖 | ProductCard 的 rules.md |
| 16 | `product-card.image-tag-right-gap` | 留·覆盖率（主会话裁定） | 无人用；普查间距 69（1 次）只靠它精确命中，删后会按 ≤1px 规则巧合地归到语义无关的 `product-card.new-user-content-height`（68px）。初版删除，主会话裁定恢复 | ProductCard 的 rules.md |
| 17 | `product-card.light-green-badge-bg` | 留·覆盖率 | 无人用；普查颜色 #E6F8EC（1 次）只靠它覆盖 | ProductCard 的 rules.md |
| 18–25 | `product-image-tag-single.*`（bg-green、bg-orange、bg-pink、border-gray、border-red、text、text-gray、text-red） | 删 | 「待迁移」组，整组 8 条都是已弃用别名（→ `product-image-tag.*`）；命中的 `vars.productImageTag.*` 是替代组，不是它们；弃用别名不参与覆盖率；componentMap 早已不指向它。整份文件删掉 | — |
| 26 | `product-main-image.dim-gradient-bottom` | 留·覆盖率 | 「待迁移」组，无同名契约；ProductGallery 按「视觉简化」用 `product-gallery.scrim-*`，没用它；普查渐变（1 次）只靠它覆盖。路径不改名 | ProductGallery 的 rules.md |
| 27 | `product-main-image.dim-gradient-top` | 留·覆盖率 | 同上 | ProductGallery 的 rules.md |
| 28 | `promo-activities.item-text` | 留·覆盖率 | 无人用；普查文字样式 13/18/400（1 次）只靠它覆盖 | PromoActivities 的 rules.md |
| 29 | `promo-bar.discount-bg` | 留·间接使用 | PromoBar 把路径字符串传给 `Tag tone`；扫描补上后进入清单 | PromoBar 页「设计变量」 |
| 30–32 | `promo-bar.gold-chip-bg`、`gold-chip-border`、`gold-chip-text` | 留·间接使用 | 同上（金色券 tone） | PromoBar 页「设计变量」 |
| 33–34 | `promo-bar.red-chip-bg`、`red-chip-border` | 留·间接使用 | 同上（红色券 tone） | PromoBar 页「设计变量」 |
| 35 | `promo-bar.surge-bg` | 留·间接使用 | `Tag gradient="promo-bar.surge-bg"`；扫描补上后进入清单（普查渐变也只靠它覆盖） | PromoBar 页「设计变量」 |
| 36 | `promo-bar.surge-border` | 留·间接使用 | `Tag tone.border` | PromoBar 页「设计变量」 |
| 37 | `promo-bar.surge-label-text` | 删 | 已弃用（→ `text.standard.11`）；从未被引用；弃用别名不参与覆盖率 | — |
| 38 | `promo-bar.surge-text` | 留·间接使用 | `Tag tone.text` | PromoBar 页「设计变量」 |
| 39 | `promo-bar.top-label-text` | 删 | 已弃用（→ `text.standard.12`）；从未被引用 | — |
| 40 | `promo-bar.top-tag-bg` | 留·间接使用 | `Tag gradient="promo-bar.top-tag-bg"`（普查渐变也只靠它覆盖） | PromoBar 页「设计变量」 |
| 41 | `promo-bar.top-tag-text` | 留·间接使用 | `Tag tone.text` | PromoBar 页「设计变量」 |
| 42–43 | `quality-traceability.card-bg-gradient-1`、`-2` | 留·间接使用 | `vars.qualityTraceability.cardBgGradient1/2`：旧扫描把驼峰还原成 `card-bg-gradient1`，对不上带连字符的数字段；改按 `pathToAccessor` 匹配后进入清单（两道普查渐变也只靠它们覆盖） | QualityTraceability 页「设计变量」 |
| 44 | `review-area.green-tag-bg` | 留·覆盖率 | 无人用；普查颜色 #E8F9EE（1 次）只靠它覆盖 | ReviewArea 的 rules.md |
| 45–46 | `sheet.header-height`、`sheet.max-height` | 留·间接使用 | `packages/ui/src/sheet/sheet.css` 的 `var(--sheet-…)`；扫描补上组件目录 css 后进入清单 | Sheet 页「设计变量」 |
| 47–51 | `swiper.indicator-active-dot-color`、`indicator-dot-color`、`indicator-dot-radius`、`indicator-dot-size`、`indicator-dot-spacing` | 留·间接使用 | `packages/ui/src/swiper/swiper.css` 把它们映射到 antd-mobile 的 `--dot-*` 变量；扫描补上 css 后进入清单 | Swiper 页「设计变量」 |
| 52 | `tab.padding-x-two-col` | 删 | 「待迁移」组，组内唯一一条，已弃用（→ `tabs.padding-x-two-col`）；Tabs 用的是替代变量；弃用别名不参与覆盖率。整份文件删掉 | — |
| 53 | `tag.border-green-subtle` | 删 | 实现代码零引用；普查颜色 #B3E9C6（8 次）由语义变量 `color.status.success-border` 先命中（语义层优先于组件层），不靠它覆盖 | — |
| 54–60 | `toast.bg`、`toast.blur`、`toast.max-width`、`toast.min-width`、`toast.padding`、`toast.radius`、`toast.text` | 留·间接使用 | `packages/ui/src/toast/toast.css` 的 antd-mobile 覆盖样式；扫描补上 css 后进入清单（普查颜色 rgba(0,0,0,0.8) 也只靠 `toast.bg` 覆盖） | Toast 页「设计变量」 |

合计：**删 15 条**（弃用别名 13、无人用且普查里不靠它们覆盖 2：`icon-grid.badge-font-size`、`tag.border-green-subtle`）；**留 45 条**——只为覆盖率 16 条
（写进 7 个组件的 rules.md）、其实有人用 29 条（扫描补漏 28 条进入使用清单，`menu.arrow-right` 写进 Menu 的 rules.md）。
初版是删 18、留 42；第 2、16 行按主会话裁定改为保留（`../ruling/`），第 14 行评审后按同一裁定改为保留（`../review-fix/`）。

4 个「待迁移」组（没有同名契约）：`home-hero-info`（1 条，留·覆盖率）、`product-main-image`（2 条，留·覆盖率）、`product-image-tag-single`（8 条，全部删、删文件）、
`tab`（1 条，删、删文件）。四组里没有任何一条被组件用到；保留的 3 条路径不改名。
