# 暗黑模式三处取色的决定（设计负责人 2026-10-14）

> 日期：2026-10-14 ｜ 分支 `feat/dark-decisions`（工作树 `.claude/worktrees/dark-decisions`，基于 main `b57cbeb9`）｜ 实现提交 `eb631341`；本证据与验收记录补记是紧随其后的一个提交
> 需求：验收记录 `docs/superpowers/reports/2026-10-13-dark-mode-acceptance.md` §7 第 1–3 条。设计负责人原话「分割线用 #515151，其余按你的推荐」：
> 1. 分割线夜间取 `#515151`；2. 金色标签描边取夜间稿的 `#7B5A1F`；3. 会员文字夜间对比度做到 4.5:1 以上（换更浅的绿）。

## 结论

- 三个决定都落到了设计变量：语义 3 个（描边·浅、会员·文字、价格·会员）、组件值 12 个（9 条分割线、3 条金色描边）、新原始色 1 个（`color.rank-gold.810`），另有 2 个原始色只改说明（最近原始色变了）。
- 组件代码只改了一处：「我的」页子卡的会员价从 会员·默认 改用 价格·会员（浅色同为 `#218F47`，像素不变），理由见「取舍」第 3 条。
- 浅色截图基准一张没变；暗色截图基准更新 46 张（组件 18、楼层与骨架 21、页面 7），全部是严格比对（阈值 0）下因这三个决定而变的那些，更新后严格比对只剩改动前就有的 `toast-basic-dark` 抖动；「全部组件」暗色缩略图更新 18 张，浅色 0 张。
- 门禁全部通过（全量测试里 apps/docs 的缩略图用例超时 1 次，单独重跑与整包重跑都通过，见「门禁」）；治理阶段 0–6 没有漂移，阶段 6 仍是 `tokens.darkPalette`、`tokens.darkDerived` 两条待确认（只更新了摘要与清单）。
- 导出 7 页都在 2253 KB 以内，首页 2,289,910 字节（改前 2,289,742，+168），余量 16,957 字节。

## 1. 分割线夜间取 `#515151`

依据：业务页走查标注「分割线统一改为5号色（即515151）」（Figma J8ggVhfJYKHceGctw21hOo 5834:21145）、「这5个弹窗分割线统一改为5号色（即515151）」（5834:23918），两个节点都在已核对节点清单里。取代对照表规则「所有分割线在暗黑模式下都替换为6号色」（#2D2D2D）。

### 1.1 改了哪些变量

| 设计变量 | 浅色（不变） | 夜间改前 → 改后 | 元数据 |
|---|---|---|---|
| `color.border.subtle`（语义 描边·浅） | `#F5F5F5` | `#2D2D2D`（`{color.neutral.800}`）→ `#515151`（`{color.neutral.675}`） | `rule` 不变；`darkSpecOverride` `#F5F5F5 → #0C0C0C` 不变（浅色取值在对照表里是页面背景那一行） |
| `checkout-address-delivery.remark-border`（收货备注上边线） | `#EBEBEB` | `#2D2D2D`（`{color.border.default}`）→ `#515151`（`{color.border.subtle}`） | 新记 `darkDesignOverride` `6105:5813 #2D2D2D`（提单页夜间稿画的是 #2D2D2D，按决定不照它取） |
| `checkout-price-detail.subtotal-border`（价格明细小计上分隔线） | `#EBEBEB` | 同上 | 新记 `darkDesignOverride` `6105:5929 #2D2D2D` |
| `coupon-card.divider`（使用范围分隔线） | `#CCCCCC` | 同上 | 去掉 `darkDesignOverride`（夜间稿 4755:14969 就是 #515151）；去掉 `darkSpecOverride`（白天 #CCCCCC 正好是对照表 #CCCCCC → #515151 那一行，不再偏离） |
| `coupon-card.member-divider`（会员券分隔线） | `#FFE796` | 同上 | 去掉 `darkDesignOverride`（4755:14957 是 #515151） |
| `coupon-card.regular-border`（普通券描边，兼画普通券分区虚线） | `#FFD6D6` | 同上 | 去掉 `darkDesignOverride`（4755:15487 是 #515151） |
| `menu.divider`（菜单分隔线） | 20% 白 | 同上 | — |
| `order-info-rows.divider`（订单信息行分隔线） | `#EEEEEE` | 同上 | 去掉 `darkDesignOverride`（6009:20832 是 #515151） |
| `order-rider-panel.safety-divider`（安心配送竖分隔线） | `#B3E0B6` | 同上 | — |
| `search-bar.divider-bg`（扫码与输入区之间的分隔线） | `#CCCCCC` | 同上 | 去掉 `darkSpecOverride`（同 coupon-card.divider） |

9 条组件分割线都是 `rule`，说明统一改成「按规则推出：设计负责人 2026-10-14 决定分割线夜间取 5 号色 #515151，依据业务页走查标注……；引用语义颜色 描边·浅的夜间值」，各自再写夜间稿里这条线的取值；原来「按裁定 2 先取规则，交设计负责人定」的写法都去掉了。
组件分割线改成引用语义 描边·浅（需求要求「能引用语义颜色就引用语义颜色」；`.dark.json` 里引用语义颜色取它的夜间值，守卫允许）。

### 1.2 `color.border.subtle` 的全部用处

| 用在 | 位置 | 用途 | 出现的页面 |
|---|---|---|---|
| ui `Dialog`（弹窗） | 按钮行的上边线、左右两个按钮之间的竖线 | 分割线 | 页面里的占位浮层（第一屏截图里没有） |
| biz `AddToCartBar`（商详加购栏） | 顶部 0.5px 分隔线 | 分割线 | 商详（经 blocks `BottomActionBar`） |
| blocks `CartItemGroup`（购物车商品组） | 商品行之间的下边线 | 分割线 | 购物车 |
| blocks `CartSettleBar`（购物车结算栏） | 上边线 | 分割线 | 购物车 |
| blocks `CategoryView`（分类页商品区） | 排序栏的下分隔（内阴影）、商品行之间的下边线 | 分割线 | 分类 |
| blocks `IngredientNutrition`（营养成分表） | 首列右侧的竖分隔 | 分割线 | 商详 |
| 设计变量 | 9 条组件分割线的夜间取值（1.1） | 分割线 | 同上各组件 |

除了分割线没有别的用处：没有组件拿它当底色、文字、图标色或描边。需求里提到的「走查标注里次要按钮描边也是 #515151」与它无关——次要按钮描边是组件值（如 `order-action-bar.button-border`），白天 `#CCCCCC`，夜间本来就按对照表取 `#515151`，这次没动。
文档站外壳的 `docs.color.border`（app 层）引用的是描边·默认那一档，不受影响。

### 1.3 组件值里夜间仍是 `#2D2D2D` 的（没改）

| 组件值 | 用途 | 不改的理由 |
|---|---|---|
| `cart-button.oos-stroke` | 缺货加购按钮的描边 | 描边，不是分割线 |
| `notification.tag-bg` | 标签底 | 规则「标签填充色换 6 号色」 |
| `tag.bg-neutral-subtle` | 灰色标签底 | 同上（7256:27809） |
| `select-button.disabled-fill` | 不可选勾选按钮底 | 规则「checkbox-填充色替换为6号色」（7256:28007） |
| `product-summary.spec-avatar-icon-color` | 规格占位图标 | 对照表 `#E6E6E6 → #2D2D2D`，图标不是分割线 |
| `stepper.cell-border` | 步进器三格各自的描边（`inset` 内阴影画的框） | 是格子的描边，不是分割线；原来按色差归到对照表 `#EDEDED` 那一行取 `#2D2D2D`，不变 |

`packages/tokens/test/dark-mode.test.ts` 把这 6 个钉成名单：以后哪个分割线又取回 `#2D2D2D` 会报出来。

### 1.4 用 `color.border.default` 直接画的分割线（没改，见「取舍」第 1 条与疑虑 1）

描边·默认（`#E6E6E6`，对照表 `#E6E6E6 → #2D2D2D`）不在这次决定里，夜间仍是 `#2D2D2D`。下面这些组件直接用它画分割线，夜间还是 `#2D2D2D`：
ui `Cell`（行下边线）、`Tabs`（下边线）、`TabBar`（上边线；夜间稿 2102:33437 也是 #2D2D2D，D4 有用例钉住）、`SegmentedFilter`（下边线）；biz `ProductInfoList`（虚线行分隔）、`DividerTitle`（标题两侧的线）、`IconGrid`（线）；blocks `OrderItem`（商品行下边线）、`ProductSummary`（规格之间的竖线）、`ServiceBar`（细线）。
它同时也用作描边：`OrderItem`、`OrderItemCorridor` 的灰色标签描边，`ProductSummary` 的小胶囊描边，导出查看器工具条的下拉框边。

> 注（评审修复）：本小节是第一轮的判断，其中 `IconGrid`（分页指示器轨道底色）与 `ServiceBar`（小标签外框）后来改判为不是分割线；哪些是分割线、改了哪些，以「裁定后的补充修改」一节为准。

## 2. 金色标签描边夜间取 `#7B5A1F`

依据：夜间稿 4 处深金标签（Figma J8ggVhfJYKHceGctw21hOo 6105:6064、3777:76557、3777:66965、4953:44772）的描边与色板对比 7768:8400「gold (yyy)」Opacity 03 都是 `#7B5A1F`；对照表的 `#735520` 只有一处。与分割线同一个原则：以设计师实际画的夜间稿为准。

| 设计变量 | 浅色（不变） | 夜间改前 → 改后 | 元数据 |
|---|---|---|---|
| `color.rank-gold.810`（新原始色，榜单金·810） | — | 新登记 `#7B5A1F` | 暂定；说明写节点、决定、与最近原始色 `color.rank-gold.850 (#735520)` 色差 ΔE2000 = 2.38、治理项 `tokens.darkPalette` |
| `promo-bar.gold-chip-border`（促销栏金色券描边） | `#E3CA9E` | `#735520`（`{color.rank-gold.850}`）→ `#7B5A1F`（`{color.rank-gold.810}`） | `spec` → `design`；去掉 `darkDesignOverride`，记 `darkSpecOverride` `#E3CA9E → #735520` |
| `promo-bar.surge-border`（膨胀标签描边） | `#E3CA9E` | 同上 | 同上 |
| `product-card.green-cashback-border`（商卡绿卡返现右侧块描边） | `#E3CA9E` | 同上 | 同上（对照表写明的用途就是它，按决定一起改） |

- 原始色补齐（`packages/tokens/README.md`「原始色补齐」）：按原值登记、按取值插进色阶。`#7B5A1F` 的明度在 rank-gold.800（`#955931`）与 825（`#77553A`）之间，取 810；与 `#735520` 色差 2.38，超过自动合并阈值 2，登记为新档位。
  `tools/figma/test/dark-palette.test.ts` 复算色差：它插进来之后，`rank-gold.850` 的最近原始色从 `rank-gold.860`（6.31）变成它（2.38），`yellow.800` 的从 `rank-gold.850`（8.06）变成它（5.78），两条说明随之更新（守卫要求）。
- `color.rank-gold.850`（`#735520`）保留：它仍是对照表 `#E3CA9E` 那一行的夜间值（对照表本身的守卫要求每个夜间值都在原始色层），而且 语义 状态·警示·描边 `color.status.warning-border`（推不出，借对照表的棕色描边一行）还引用它。没有守卫要求删掉不再被组件引用的原始色；`dark-mode.test.ts` 钉住「源文件里引用它的只剩 状态·警示·描边」。
- 截图：只有促销栏（`promo-bar-default-dark`）与 Tag 的 `custom-gradient` 示例（`tag-custom-gradient-dark`）两张因金色描边而变（`#735520 → #7B5A1F`，默认比较器认不出这么小的差别，严格比对才看得到，见「截图基准」）。二级页骨架示例与商详页的第一屏里看不到促销栏的金色标签，商卡的绿卡返现块不在任何示例的截图里，都没有因此变化。

## 3. 会员文字夜间对比度不低于 4.5:1

### 3.1 改了哪些变量

| 设计变量 | 浅色（不变） | 夜间改前 → 改后 | 元数据 |
|---|---|---|---|
| `color.member.text`（会员·文字） | `#006600` | `#006600`（`{color.member-green.700}`）→ `#5EBC79`（`{color.member-green.300}`） | `unresolved` → `rule`（对照表的规则「文字颜色或透明度需特殊处理」+ 设计负责人的决定） |
| `color.price.member`（价格·会员） | `#218F47` | `#218F47`（`{color.member-green.500}`）→ `#5EBC79`（`{color.member-green.300}`） | `spec` → `rule`；记 `darkSpecOverride` `#218F47 → #218F47`（对照表是彩色夜间不变，会员价是文字，没照这一行取） |

取色：用已登记的会员绿色阶（`member-green.*`，没有跑到别的色相），取在会员文字实际出现的所有夜间底色上都不低于 4.5:1 的**最深一档**（离原来的会员绿最近）。`#3DA55E`（member-green.400）在「我的」页子卡底上不够，所以是 `#5EBC79`（member-green.300）。

### 3.2 对比度计算表（WCAG 2.x 相对亮度；夜间整屏 16% 黑蒙层不计入，与 D1–D5 所有对比度的算法一致）

| 底色（夜间） | `#006600`（原 会员·文字） | `#218F47`（原 价格·会员 / 会员·默认） | `#3DA55E`（member-green.400） | **`#5EBC79`（member-green.300，选用）** | `#86D299`（member-green.200） |
|---|---|---|---|---|---|
| 卡片底 `#1F1F1F` | 2.28 | 3.99 | 5.29 | **7.02** | 9.18 |
| 页面底 `#0C0C0C` | 2.70 | 4.74 | 6.28 | **8.33** | 10.89 |
| 会员浅底 `#16301F`（`color.member.subtle`） | 1.96 | 3.44 | 4.57 | **6.06** | 7.92 |
| 6 号色 `#2D2D2D`（弹窗底等，目前没有会员文字） | 1.90 | 3.33 | 4.42 | **5.87** | 7.67 |
| 「我的」页子卡底，字的 em 框下沿（卡片底叠 `#1F723C` 光晕约 36%，≈ `#1F3D2A`） | — | 2.89 | 3.83 | **5.08** | 6.65 |
| 同上，取到行框最下沿（光晕约 47%，≈ `#1F462D`，最保守） | — | 2.58 | 3.42 | **4.54** | 5.93 |

子卡底的取法：子卡底是卡片底上叠一层自上而下的光晕（`profile-header.subcard-bg` 夜间 `#1F723C` 0% @82% → 80% @100%），会员价的字在子卡 122px 高里的 93–113px（浏览器实测），落在光晕里，越往下越浓。
浏览器用例按字的 em 框下沿（行框中线 + 字号的一半，字形不会再往下）那一行算，7 个字都 ≥ 4.5:1；按整个行框最下沿算（最保守）也是 4.54:1。

### 3.3 其余会员相关文字

| 设计变量 | 夜间 | 用作 | 结论 |
|---|---|---|---|
| `color.member.default`（会员·默认 `#218F47`） | 不变 | 文字：biz `MemberBadge` 会员年限角标的字；「我的」页子卡的会员价（已改用 价格·会员，见取舍 3） | **不改**：`MemberBadge` 的字写在胶囊底切图 `pill-bg.svg`（`#FFECBE → #F1CE7C` 浅金渐变）上，切图不随主题变，夜间仍是浅金底；`#218F47` 在上面 2.73–3.54:1（与浅色相同），换成 `#5EBC79` 只剩 1.55–2.01:1。另外它是对照表行（彩色不变），也有 `bg-member`、`border-member` 工具类（目前没人用） |
| `color.member.pressed`（`#006600`） | 不变 | 按下态（底色） | 不改：不是文字（工具类目前没人用） |
| `color.member.subtle`、`color.member.gold`、`gradient.member-*` | — | 底色、渐变 | 不改：不是文字 |
| `checkout-member-card.badge-text`（`#00B740`） | 在角条底 `#4D452D` 上 3.56:1 | 提单页绿卡会员卡片左上角条的字（小号标签字） | 不改（见疑虑 4）：它是角标上的标签字，按 D2 评审定的成对「字 / 底」≥3:1 管（浅色 `#018751` 在 `#FFF2DB` 上也只有 4.14:1）；取值本身是推不出（绿卡会员卡片没有夜间稿），用的是品牌绿、不是会员绿。要在 `#4D452D` 上到 4.5:1，会员绿色阶里要用到 `#86D299`（5.30:1；`#5EBC79` 只有 4.06:1），超出这次「会员文字」的范围 |
| `checkout-member-card.muted-text`（`#999999`） | 在 `#16301F` 上 4.99:1 | 划线价与说明 | 已达标 |
| `coupon-card.member-accent`（`#FFF4CB`）、`member-use-text`（`#77553A`） | 12.43:1；按钮字在不变的金色按钮上 4.41–5.72:1 | 会员券面额、按钮字 | 不改：金色系，按优惠券夜间稿（`design`）取 |
| `product-card.green-cashback-text`（`#955931`） | 不变 | 绿卡返现块的字 | 不改：底不随主题变，与浅色相同 |
| `profile-header.status-color`（`#FFE3A0`） | 不变 | 会员卡状态字 | 不改：浅金字，写在叠了 60% 黑的会员卡底图上，不是会员绿深色字的问题 |

## 取舍（需求没覆盖、按「以设计师实际画的夜间稿/走查标注为准、改动面最小」自己定的）

1. **描边·默认 `color.border.default` 不改**（1.4）。决定的范围按需求与验收记录写的「语义描边 `color.border.subtle` 与 9 条组件分割线」；描边·默认是对照表行 `#E6E6E6 → #2D2D2D`（色板对比里是「6 Black10%」，不是「5 Black20%-分割线」），又同时用作标签、胶囊、下拉框的描边，底部导航上边线的夜间稿 2102:33437 也是 `#2D2D2D`。改它会连带改描边、偏离对照表和夜间稿，改动面大；不改则这些组件里的分割线夜间仍是 `#2D2D2D`（与走查标注「全局分割线」不完全一致）。列为疑虑 1，等设计负责人看。
2. **分割线的依据仍标 `rule`**，规则换成设计负责人决定的「分割线换 5 号色」。夜间稿与决定不一致的两条（提单页 6105:5813、6105:5929 画的是 `#2D2D2D`，看来是走查标注之前的稿）按现有约定记 `darkDesignOverride`；原来记反向证据的 4 条现在照夜间稿取，去掉。
3. **「我的」页子卡的会员价改用 价格·会员**（组件代码唯一的改动，`packages/blocks/src/profile-header/index.tsx` 5 处引用 + `rules.md` 一句）。会员·文字在组件里没有人用，只改它的话这个决定在页面上没有任何效果；真正以会员绿写在夜间深色底上的字是「我的」页子卡的会员价（用的是 会员·默认，3.99:1）。会员·默认 又给会员年限角标做字（底是不随主题变的浅金切图），整体换浅绿会把角标弄坏。所以让子卡会员价改用语义上更准确的 价格·会员（「会员价用会员绿」，浅色同值、浅色像素不变），把 价格·会员 一起按决定换成 `#5EBC79`，会员·默认 不动。
4. **选 `#5EBC79`（member-green.300）而不是 400**：400 在卡片底、页面底、会员浅底上都过 4.5:1，但在子卡光晕上只有 3.42–3.83:1；300 是在会员文字实际出现的所有底色上都过线的最深一档。
5. **`color.status.warning-border` 仍借 `#735520`**：它是推不出项，借的是对照表棕色描边那一行，那一行本身没变；决定只说金色标签描边。`rank-gold.850` 因此保留。
6. **新档位取 810**：800 与 825 之间的中点是 812.5，不是整数；取 810（与已有档位同为 5 的倍数）。命名与档位仍在 `tokens.darkPalette` 里等认可。

## 测试（先 RED，再实现）

RED（`red/`，只有测试、没有实现时跑的输出）：

| 文件 | 失败 / 总数 | 失败原因 |
|---|---|---|
| `red/tokens.txt`（`dark-mode.test.ts`、`dark-components.test.ts`） | 19 / 49 | 分割线仍 `#2D2D2D`、`color.rank-gold.810` 不存在、金色描边仍 `#735520`、会员文字仍 `#006600`、依据计数与 override 名单是旧的 |
| `red/figma-dark-palette.txt` | 1 / 2 | 暗色不透明原始色名单里没有 rank-gold.810 |
| `red/governance-seeds-phase6.txt` | 8 / 18 | 摘要与清单还是旧的（41 个原始色、计数、分割线一问、会员文字） |
| `red/blocks-dark-review.txt` | 3 / 21 | 分割线 `rgb(45, 45, 45)`、金色描边 `rgb(115, 85, 32)`、子卡会员价 `rgb(33, 143, 71)` |
| `red/ui-dark-review.txt` | 2 / 26 | 弹窗按钮行、菜单分隔线 `rgb(45, 45, 45)` |

新增与改动的断言：

- `packages/tokens/test/dark-mode.test.ts`：新增「设计负责人 2026-10-14 的决定」一组 8 条——描边·浅 `#515151` 与说明；9 条组件分割线引用描边·浅、`#515151`、说明写决定与两个走查节点；组件值里仍是 `#2D2D2D` 的 6 个名单；`rank-gold.810` 的取值、标签、说明；三条金色描边引用 810、`design`、`darkSpecOverride`；`rank-gold.850` 只剩 状态·警示·描边 引用；会员·文字与价格·会员取会员绿色阶、在卡片底/页面底/会员浅底上 ≥ 4.5:1；会员·默认 仍是 `#218F47`。
  改了的原有断言：预期表三行（`border.subtle`、`price.member`、`member.text`）、依据计数 32/14/7 → 31/16/6、`darkSpecOverride` 名单加 `price.member`、会员文字说明里的对比度（改成新取值在三种底上的对比度，并写原取值）、暗色原始色 40 → 41。
  RED 之后改过一处测试本身：「分割线：组件值里的 9 条……」的中文标签筛选原来没限定颜色类型，把尺寸变量 `search-bar.divider-height` 也筛进来了，加上 `type === 'color'`（与 `dark-components.test.ts` 同样口径）。
- `packages/tokens/test/dark-components.test.ts`：`SPEC_OVERRIDES` 去掉 2 条分割线、加 3 条金色描边（20 → 21）；`DESIGN_OVERRIDES` 去掉 4 条分割线与 2 条金色描边、加提单页 2 条（7 → 3）；依据计数 spec 12 → 9、design 73 → 76；分割线一条从 `#2D2D2D` 改成 `#515151` 并要求引用描边·浅。
- `tools/figma/test/dark-palette.test.ts`：不透明暗色原始色 30 → 31（加 rank-gold.810），色差逐个复算。
- `tools/governance/test/seeds-phase6.test.ts`：原始色 41 个；RULE/UNRESOLVED 名单；darkPalette 语义 31、组件 9 + 76、三条金色描边的 detail 行；darkDerived 语义 16/6、对照表偏离 4 + 14 条、分割线两条反向证据、摘要不再问「#2D2D2D 还是 #515151」、会员文字一句。
- `packages/blocks/test/browser/dark-review.test.tsx`：分割线一组改为 `#515151` 并加购物车结算栏上边线、浅色不变一条；新增促销栏金色描边（夜间 `#7B5A1F`、浅色 `#E3CA9E`）；新增「我的」页子卡会员价（夜间不再是 `#218F47`，在子卡底与卡片底上 ≥ 4.5:1；浅色仍是 `#218F47`）。
- `packages/ui/test/browser/dark-review.test.tsx`：新增弹窗按钮行分割线、菜单分隔线（夜间 `#515151`，浅色不变）。底部导航上边线仍断言 `#2D2D2D`（描边·默认，没改）。

## 截图基准与缩略图

做法（脚本 `scripts/strict-dark.sh`）：临时把 7 个截图测试文件里暗色那几处 `toMatchScreenshot` 改成 `threshold 0`、`includeAA true`（浅色不动），整文件跑 ui、biz、blocks、page，跑完换回、删失败截图与 `.vitest-attachments`。

1. `screenshots/strict-dark-before.txt`：改动之前，暗色只有 `toast-basic-dark` 不一致（5454 个像素，D4 记过的既有抖动），其余 293 张暗色（组件、楼层与骨架 286 张，页面 7 张）逐像素相同。
2. `screenshots/strict-dark-after-change.txt`：改完设计变量、还没更新基准时：47 张不一致 = 46 张受这次决定影响 + `toast-basic-dark`（同样 5454 个像素）。同一次运行里浅色截图（默认比较器）全部通过。
3. 把这 46 张删掉，用 `vitest run -u` 重新生成（`screenshots/update-run.txt`；ui 的 components.test.tsx 第一次因为 `-u` 写在文件名前面被当成了取值而没跑到，补跑了一次，如实记在文件里）。
4. `screenshots/strict-dark-after-update.txt`：更新之后又只剩 `toast-basic-dark`（5454 个像素，未动它的基准）。
5. `git status`：改动的 png 恰好是这 46 张暗色，没有一张浅色、没有新增或删除。

更新的 46 张（`screenshots/all-46-stats.txt` 逐张写了尺寸、变了的像素数与最多的「改前颜色 → 改后颜色」）：

| 包 | 张数 | 基准 | 原因 |
|---|---|---|---|
| ui | 8 | `dialog-{feedback,confirm,input,stacked,multi-actions,scrollable}-dark`、`menu-default-dark`、`tag-custom-gradient-dark` | 弹窗按钮行分割线、菜单分隔线 `#2D2D2D → #515151`；Tag 示例里的膨胀标签描边 `#735520 → #7B5A1F` |
| biz | 10 | `coupon-card-{regular-use,regular-claim,member-use,member-expanded}-dark`、`add-to-cart-bar-{default,empty-cart,out-of-stock,favorited}-dark`、`search-bar-{default,without-ai}-dark` | 优惠券分隔线与普通券描边、加购栏上边线、搜索栏分隔线 |
| blocks | 21 | `promo-bar-default-dark`、`bottom-action-bar-{default,out-of-stock}-dark`、`coupon-list-{member,available}-dark`、`ingredient-nutrition-default-dark`、`home-header-default-dark`、`category-view-default-dark`、`cart-item-group-default-dark`、`cart-settle-bar-{default,empty,computed}-dark`、`profile-header-default-dark`、`checkout-address-delivery-default-dark`、`checkout-price-detail-default-dark`、`order-info-rows-default-dark`、`template-secondary-{default,immersive,standard,none,immersive-backdrop}-dark` | 金色描边；各处分割线；「我的」页子卡会员价 `#218F47 → #5EBC79` |
| page | 7 | `page-{cart,category,checkout,home,order-detail,product-detail,profile}-dark` | 同上（整页有 16% 夜间蒙层，颜色读数是乘过 0.84 的，如 `#262626 → #444444`、`#1C783C → #4F9E66`） |

前后对比（`scripts/compare.py` 生成，三栏：改前 | 改后 | 差异，差异栏里变了的像素标成品红；统计在 `screenshots/before-after-stats.txt`）：

- `screenshots/page-order-detail-dark-before-after.png`：订单详情整页，订单信息行分割线。
- `screenshots/dialog-confirm-dark-before-after.png`：确认弹窗按钮行的横线与竖线。
- `screenshots/cart-item-group-default-dark-before-after.png`：购物车商品行分割线（描边·浅）。
- `screenshots/coupon-card-regular-use-dark-before-after.png`：普通券分区虚线与描边。
- `screenshots/promo-bar-default-dark-before-after.png`：膨胀标签与金色券的描边。
- `screenshots/profile-header-default-dark-before-after.png`：「我的」页子卡会员价（5折、满69减30、¥0）。

「全部组件」缩略图（`pnpm docs:thumbnails`，日志 `gates/docs-thumbnails.txt`）：暗色 18 张变了（AddToCartBar、BottomActionBar、CartItemGroup、CartSettleBar、CategoryView、CheckoutAddressDelivery、CheckoutPriceDetail、CouponCard、CouponList、Dialog、HomeHeader、IngredientNutrition、Menu、OrderInfoRows、ProfileHeader、PromoBar、SearchBar、SecondaryTemplate），`sources.json` 只有这 18 条 `dark` 里的 `baselineHash`、`webpHash` 变了；浅色 95 张 2,323,932 字节逐字节不变，暗色 2,238,742 → 2,239,868 字节。

## 治理

- `pnpm governance seed --phase 6`：`tokens.darkPalette`、`tokens.darkDerived` 的摘要（`tools/governance/src/seeds-phase6.ts` 里手写的部分）与 detail（从源文件生成）随之更新：分割线一问写成已决定（并点出描边·默认没改、请看本记录），金色描边写成按夜间稿取、新原始色单独一组「设计负责人 2026-10-14 决定后 1 个」，会员文字写决定与取值，不再列为推不出、不再是「建议先看」的重点。两条仍是待确认（其余条目还没定），没有关掉。
- `pnpm governance seed --phase 1`：新原始色也是暂定设计变量，`tokens.provisional` 的名单与计数 872 → 873。
- `pnpm governance check --phase 0` 到 `6`：没有漂移提示，待确认项与之前相同（阶段 0–3、6 有原有的待确认项，4、5 没有）。

## 文档

- `docs/superpowers/reports/2026-10-13-dark-mode-acceptance.md` §7 第 1–3 条各补一句「设计负责人 2026-10-14 已决定……（实现提交 `eb631341`）」，原文不删。
- `docs/guides/dark-mode.md`「待设计负责人确认的事项」：例子换掉，补一段三处已定的内容（含描边·默认没改）。
- `packages/tokens/README.md`：配色方案的规则后面补一句三处决定；原始色补齐表里 675、800、850 三行补注；语义颜色依据计数 31/16/6 与描边·浅、会员文字两处；组件值依据计数 9/76、分割线规则、金色描边、`darkDesignOverride` 的例子；补一段登记 `rank-gold.810`。
- 根 `README.md` 暗黑模式「待确认」一条：例子换成遮罩，补一句三处已定。
- `packages/blocks/src/profile-header/rules.md`：子卡价格改用 `color.price.member`。

## 门禁（`gates/`，实现提交之前同一份工作区上跑的，脚本 `scripts/gates.sh`）

跑在实现提交 `eb631341` 之前同一份工作区上。环境 arm64、Node v24.14.0、pnpm 11.7.0（`gates/env.txt`）；不用 timeout 包装。

| 日志 | exit | 命令 | 关键输出 |
|---|---|---|---|
| `tokens-build.txt`、`tokens-build-diff.txt` | 0 | `pnpm tokens:build` | dist 与提交的一致（diff 是相对改动前 HEAD 的，9 个产物文件） |
| `typecheck.txt` | 0 | `pnpm -r run typecheck` | 12 个包 |
| `lint-tokens.txt` | 0 | `pnpm lint:tokens` | 检查了 545 个文件，没有发现写死的数值 |
| `test.txt` | 1 | `pnpm -r --no-bail run test` | apps/docs 的 `thumbnails.test.ts` 有 1 条超时（`Test timed out in 5000ms`，暗色缩略图哈希那条，要读 95 张 PNG 算哈希；另一个工作树同时在跑测试），其余全过：tokens 11 个文件 407 条、token-lint 126、governance 119、ui 53 个文件 2,126 条、figma 346、biz 454、blocks 1,353、structure 1,382、page 495、export 106 通过 4 跳过、docs 58 个文件 1,325 条 |
| `test-rerun-docs-thumbnails.txt` | 0 | 单独重跑 `apps/docs` 的 `test/thumbnails.test.ts` | 22 条全过 |
| `test-rerun-docs-all.txt` | 0 | 再把 `apps/docs` 整包跑一次 | 59 个文件 1,326 条全过 |
| `docs-build.txt`、`docs-first-screen.txt` | 0 | `pnpm docs:build` | 首屏（`index.html` 同步加载的 JS，算法同 `build-lazy.test.ts`）308,038 字节，与 main 相同，预算 600,000 |
| `export.txt`、`export-bytes.txt` | 0 | `pnpm export` | 7 页都 ≤ 2253 KB（见下一节） |
| `governance-p0.txt` … `governance-p6.txt` | 1,1,1,1,0,0,1 | `pnpm governance check --phase N` | 阶段 0–3 是原有的待确认项（1、3、5、6 条），4、5 没有，6 是 `tokens.darkDerived`、`tokens.darkPalette` 两条；7 份日志里都没有「漂移」「尚未写入」 |
| `tokens-coverage.txt` | 0 | `pnpm tokens:coverage` | 总体 99.5%（1810/1819），已登记例外 41 次，与之前相同；普查目录的 coverage.json/md 只有时间戳变化，已还原 |
| `docs-thumbnails.txt` | 0 | `pnpm docs:thumbnails` | 见「截图基准与缩略图」 |
| `leftovers.txt` | — | 找失败截图与 `.vitest-attachments` | 没有 |

全量测试里那条超时：失败信息是超时（5 秒），不是缩略图哈希不一致；按约束单独重跑这个文件（22 条全过），又把 apps/docs 整包重跑了一次（1,326 条全过），如实记录在上表。

## 导出 7 页字节

预算 2253 KB（2,306,867 字节）。改前取 main `b57cbeb9`（本分支开工时，`gates/export-bytes-before.txt`），改后取 `gates/export-bytes.txt`：

| 页面 | 改前 | 改后 | 变化 | 余量 |
|---|---|---|---|---|
| home.html | 2,289,742 | 2,289,910 | +168 | **16,957** |
| category.html | 1,597,950 | 1,598,118 | +168 | 708,749 |
| profile.html | 1,095,585 | 1,095,743 | +158 | 1,211,124 |
| cart.html | 904,776 | 904,944 | +168 | 1,401,923 |
| product-detail.html | 1,158,267 | 1,158,435 | +168 | 1,148,432 |
| order-detail.html | 943,304 | 943,472 | +168 | 1,363,395 |
| checkout.html | 651,169 | 651,337 | +168 | 1,655,530 |

每页多 158–168 字节：会员·文字、价格·会员夜间与浅色不同了，进了 `tokens.css` 的深色、跟随系统、显式浅色三块（各 2 行）。分割线、金色描边只是同一行里的取值换了（长度相同），新原始色 `rank-gold.810` 只在 `primitives.css`，不进导出页。首页余量从 17,125 降到 16,957 字节。

## 疑虑

1. **描边·默认画的分割线夜间仍是 `#2D2D2D`**（1.4、取舍 1）。如果设计负责人说的「分割线用 #515151」包括单元格、页签、底部导航上边线这些，有两种做法：A. 描边·默认夜间也改 `#515151`（一行设计变量，但标签/胶囊/下拉框的描边也会跟着变、偏离对照表 `#E6E6E6 → #2D2D2D` 与底部导航夜间稿）；B. 给这些组件的分割线单独登记组件值或新增一个语义「分割线」颜色（浅色同为 `#E6E6E6`，像素不变），只改分割线。需要设计负责人定范围。
2. 组件代码改了一处（取舍 3）。之前的说法是「定下来以后只改设计变量，不改组件代码」，这一处是因为「我的」页子卡的会员价原来用的语义不对（会员·默认 被两种底色相反的地方共用），改成语义更准的 价格·会员，浅色像素不变。
3. 子卡会员价的对比度依赖「我的」页子卡光晕的夜间取值（推不出，暂取 `#1F723C` 0→80%）：光晕以后改深，`#5EBC79` 可能不再够 4.5:1，浏览器用例会报出来。对比度都没算夜间整屏 16% 黑蒙层（与之前所有对比度同一口径）；算上的话所有组合都会低一些。
4. 会员相关的小号标签字没有按 4.5:1 改：会员年限角标（`MemberBadge`）的会员绿字在浅金底上 2.73–3.54:1（浅色就是这样，夜间没变）；提单页绿卡会员角条的字夜间 3.56:1（浅色 4.14:1）。如果设计负责人说的「会员文字」也包括这些标签字，需要另定（角条字可取 `#86D299`，会员年限角标要换字色或底图）。
5. 提单页夜间稿里「配送备注」「小计」两条线是 `#2D2D2D`，按决定改成了 `#515151`、记了反向证据；如果这两条是设计师有意画浅的，需要设计负责人说明。
6. 全量测试里 apps/docs 的缩略图新鲜度用例超时了一次（5 秒，另一个工作树同时在跑测试），单独重跑与整包重跑都通过（`gates/test-rerun-*.txt`）；截图基准的更新与严格比对都是整文件跑的，没有偶发失败。

## 裁定后的补充修改（主会话 2026-10-14）

主会话对上面的疑虑逐条裁定：疑虑 1 取做法二——设计负责人说的「分割线用 #515151」是**全部**分割线，标签、胶囊、下拉框这类描边不跟着变：新登记一个语义「描边·分割线」，用描边·默认画分割线的地方都改用它；疑虑 2–6 接受。
补充修改的实现提交 `31756d48`（证据与本节是紧随其后的提交）；RED 在 `red-fix/`，截图在 `screenshots-fix/`，门禁在 `gates-fix/`。

### 改了哪些变量

| 设计变量 | 浅色 | 夜间 | 元数据 |
|---|---|---|---|
| `color.border.divider`（新语义，描边·分割线，工具类 `border-divider`） | `#E6E6E6`（`{color.neutral.100}`，与 描边·默认 引用同一个原始色） | `#515151`（`{color.neutral.675}`） | `rule`；`darkSpecOverride` `#E6E6E6 → #2D2D2D`（白天取值在对照表里，这一行留给描边·默认）；说明写决定与走查节点 5834:21145、5834:23918 |
| `tab-bar.top-border`（新组件值，底部导航·上边线） | `#E6E6E6`（`{color.neutral.100}`，与原来用的描边·默认同值） | `#515151`（`{color.border.divider}`） | `rule`；`darkSpecOverride` `#E6E6E6 → #2D2D2D`；`darkDesignOverride` `2102:33437 #2D2D2D`（分类页夜间帧底部导航的上边线画的是 #2D2D2D，522:39268 同款，照「配送备注」「小计」记反向证据） |
| 9 条组件分割线（1.1 表） | 不变 | 仍是 `#515151`，夜间引用从 `{color.border.subtle}` 改成 `{color.border.divider}` | 说明里「引用语义颜色 描边·浅」改成「描边·分割线」，取值不变 |
| `color.border.default`（描边·默认） | 不变 | 仍是 `#2D2D2D`（对照表） | 只管外框描边 |

底部导航上边线登记成组件值，是为了有地方记反向证据（与 D4 登记 `tab-bar.bg` 同一做法：浅色写原始色，夜间单独写）；其余几处直接用语义 描边·分割线，没有夜间稿与决定相反的证据。

### `color.border.default` 的全部用处（改了哪些、没改哪些）

| 位置 | 用途 | 处理 |
|---|---|---|
| ui `Cell`（`border-b border-default`） | 单元格行分割线 | **改**：`border-divider` |
| ui `Tabs`（`borderBottomColor`） | 页签下沿线 | **改**：`vars.color.border.divider` |
| ui `TabBar`（`borderTopColor`） | 底部导航上边线 | **改**：组件值 `vars.tabBar.topBorder`（见上表） |
| ui `SegmentedFilter`（`borderBottomColor`） | 分段筛选下沿线 | **改**：`vars.color.border.divider` |
| biz `ProductInfoList` 2 处 | 标题下、行与行之间的虚线 | **改** |
| biz `DividerTitle` 2 处 | 「猜你喜欢」等分割标题两侧的细线（商详夜间稿的走查说明 3737:6444 第 5 条也记了这条横线应是 515151） | **改** |
| blocks `OrderItem` 的 `hairlineBottom`（用在 2 处） | 订单商品卡片下边线、「还有 N 种商品」行下边线 | **改** |
| blocks `ProductSummary` 规格之间的竖线 | 分区线 | **改** |
| blocks `OrderItem` 灰色说明标签、`OrderItemCorridor` 说明标签 | Tag 外框描边 | 不改 |
| blocks `ProductSummary` 小胶囊 | 外框描边 | 不改 |
| blocks `ServiceBar` 资质/服务小标签 | 外框描边 | 不改 |
| biz `IconGrid` 分页指示器 | 轨道底色（不是线） | 不改 |
| apps/export 查看器工具条 2 个下拉框 | 外框 | 不改 |
| ui `sheet.css` 的 `--adm-color-border` | 给将来嵌入的 antd-mobile 控件预留的外框色，目前没有组件画它 | 不改 |
| 组件值 `stepper.cell-border`、`cart-button.oos-stroke` 的夜间取值 | 步进器格子描边、缺货加购按钮描边 | 不改 |
| app 层 `docs.color.border`（文档站外壳） | 文档站自己的边框（深色另有 `docs.dark.json`） | 不改（不是组件，不在设计变量的暗黑模式里） |

新守卫 `tools/structure/test/border-roles.test.ts`：`packages/*/src`、`apps/*/src` 里还在用描边·默认的地方恰好是上表「不改」那 10 个文件（次数也对得上）。两者浅色同值，用错了只在暗色下露馅，以后新加一处会被拦下来，按用途选了再更新名单。

### `color.border.subtle` 与 `color.border.divider` 的分工

两者夜间都是 `#515151`，浅色不同：描边·浅是 `#F5F5F5`，用在设计稿画得很浅的那几处分割线（购物车商品行与结算栏、分类页排序栏与商品行、弹窗按钮行、商详加购栏、营养成分表首列，见 1.2）；描边·分割线是 `#E6E6E6`，是默认深浅的分割线。描边·浅本来就只用于分割线，并不与描边·分割线重复（浅色值不同，合并会改浅色像素），按裁定不做合并。
9 条组件分割线（浅色各有自己的取值）夜间改为引用描边·分割线，取值不变（仍是 `#515151`）。

### 测试（先 RED）

RED（`red-fix/`，只有测试时）：tokens 17 条失败（缺 `color.border.divider`、组件值计数与 override 名单、分割线引用）、governance 3 条、structure 1 条（守卫列出 16 个文件，比名单多出 Cell、Tabs、TabBar、SegmentedFilter、ProductInfoList、DividerTitle 6 个文件，OrderItem、ProductSummary 各多 1 次）、ui 2 条（底部导航上边线、单元格/页签/分段筛选）、biz 1 条、blocks 2 条，失败值都是 `rgb(45, 45, 45)`（#2D2D2D）。

- `packages/tokens/test/dark-mode.test.ts`：预期表加 `color.border.divider`（rule、#515151），语义颜色 53 → 54、依据计数 31/17/6、`darkSpecOverride` 名单加 `color.border.divider`；新增一条「描边·分割线浅色与描边·默认引用同一个原始色、夜间 #515151、工具类 `border-divider`、说明写决定与节点；描边·默认夜间仍是 #2D2D2D」；组件分割线名单加 `tab-bar.top-border`、改为要求引用 `{color.border.divider}`。
- `packages/tokens/test/dark-components.test.ts`：颜色类组件值 203 → 204、`.dark.json` 条目 184 → 185、依据计数 rule 58 → 59、`SPEC_OVERRIDES` 21 → 22、`DESIGN_OVERRIDES` 3 → 4、处理方式「新增夜间取值」58 → 59、夜间变了的组件值 100 → 101；新增的 `tab-bar.top-border` 单独钉住浅色 `#E6E6E6`。
- `tools/governance/test/seeds-phase6.test.ts`：RULE 名单加 `color.border.divider`；darkDerived 语义 17/6、组件 59/41，对照表偏离 5 + 15 条，夜间稿反向证据 3 条；摘要写分工、不再问「要不要一起改」。
- `tools/structure/test/border-roles.test.ts`（新）：见上。
- 浏览器：ui 底部导航上边线从断言 #2D2D2D 改为 #515151（浅色 #E6E6E6），新增单元格行分割线、页签下沿线、分段筛选下沿线；biz 新增商品信息列表虚线、分割标题细线；blocks 新增订单商品行下边线（同时断言同一楼层灰色标签外框夜间仍是 #2D2D2D）、商详规格竖线。夜间都是 #515151、浅色都是 #E6E6E6。

### 截图基准与缩略图

同样的严格比对做法（`screenshots-fix/strict-dark-after-change.txt` → 删掉重生成 `update-run.txt`（`-u` 这次写在最后）→ `strict-dark-after-update.txt`）。改完未更新时暗色 41 张不一致 = 40 张受影响 + `toast-basic-dark`（同样 5454 个像素）；更新后只剩 `toast-basic-dark`。浅色全部通过，改动的 png 恰好是这 40 张暗色。

| 包 | 张数 | 基准 |
|---|---|---|
| ui | 19 | `cell-{default,with-trailing-info,button,avatar,switch,select-button}-dark`、`tab-bar-{default,with-badge,no-home-indicator,selected-mine,six-tab,with-ai-slot}-dark`、`tabs-{two,three,four}-column-dark`、`segmented-filter-{default,ascending,descending,selected-sortable-default}-dark` |
| biz | 3 | `divider-title-{default,recommend}-dark`、`product-info-list-default-dark` |
| blocks | 12 | `product-summary-default-dark`、`rich-text-detail-default-dark`、`order-item-{default,with-refund}-dark`、`template-primary-{home,category,cart,mine}-dark`、`template-secondary-{default,immersive,standard,none}-dark` |
| page | 6 | `page-{cart,category,home,order-detail,product-detail,profile}-dark`（提单页没有这几种线，不变） |

逐张统计 `screenshots-fix/all-40-stats.txt`（全部是 `#2D2D2D → #515151`，整页叠了 16% 蒙层读数是 `#262626/#252525 → #444444`）；前后对比图：`tab-bar-default-dark`、`cell-default-dark`、`tabs-three-column-dark`、`divider-title-default-dark`、`product-info-list-default-dark`、`page-order-detail-dark`（`screenshots-fix/*-before-after.png`）。

缩略图（`gates-fix/docs-thumbnails.txt`）：暗色 11 张变了（Cell、DividerTitle、OrderItem、PrimaryTemplate、ProductInfoList、ProductSummary、RichTextDetail、SecondaryTemplate、SegmentedFilter、TabBar、Tabs），`sources.json` 只有这 11 条 `dark` 里的 `baselineHash`、`webpHash` 变了；浅色 95 张 2,323,932 字节逐字节不变，暗色 2,239,868 → 2,243,180 字节。

### 治理、文档

- `pnpm governance seed --phase 1`（新语义与新组件值也是暂定设计变量，`tokens.provisional` 873 → 875）、`--phase 6`（darkDerived 摘要与清单）；阶段 0–6 没有漂移。
- Figma 回写（`dist/figma/semantic.json`、`component.json`）、`tokens-lite.json`（AI 生成页面用的设计变量清单）由 `pnpm tokens:build` 一起生成，新语义带 `modes.dark`；组件清单（`pnpm manifest`）从同一份产物读，不需要另外登记。
- `packages/tokens/README.md`：语义颜色 54 个、`rule` 17 个与描边·分割线一段、组件值 204/185/59/101、语义颜色一览加一行；`docs/guides/dark-mode.md`：已定三处那段改成「全部分割线」，「写新组件的规则」第 1 条补一句分割线与外框描边各用哪个；`rules.md`（OrderItem、ProductInfoList、DividerTitle）同步；验收记录 §7 第 1 条再补一句裁定。

### 门禁（`gates-fix/`）

跑在补充实现提交 `31756d48` 之前同一份工作区上（`scripts/gates.sh`）。

| 日志 | exit | 命令 | 关键输出 |
|---|---|---|---|
| `tokens-build.txt`、`tokens-build-diff.txt` | 0 | `pnpm tokens:build` | dist 与提交一致 |
| `typecheck.txt` | 0 | `pnpm -r run typecheck` | — |
| `lint-tokens.txt` | 0 | `pnpm lint:tokens` | 检查了 545 个文件，没有发现写死的数值 |
| `test.txt` | 1 | `pnpm -r --no-bail run test` | tools/figma 的 `coverage.test.ts`「重算结果与提交的最新普查 coverage.json 一致」1 条失败：新语义 描边·分割线 与 描边·默认 同为 `#E6E6E6`，普查里 `#E6E6E6` 这个取值的命中变量多了 `color.border.divider`（覆盖判定、次数都没变）。其余全过：tokens 408、token-lint 126、governance 119、ui 53 个文件 2,127 条、biz 455、blocks 1,355、structure 9 个文件 1,384、page 495、export 106 通过 4 跳过、docs 59 个文件 1,326 条（这次一次通过，没有超时） |
| `tokens-coverage.txt` | 0 | `pnpm tokens:coverage` | 按约定只经这条命令重写普查目录的 coverage.json/md：总体仍是 99.5%（1810/1819），已登记例外仍是 41；coverage.json 里 `#E6E6E6` 的命中变量加了 `color.border.divider`，其余只有生成时间变化。随实现提交一起提交 |
| `test-rerun-figma.txt` | 0 | 重写之后重跑 tools/figma 整包 | 24 个文件 346 条全过 |
| `docs-build.txt`、`docs-first-screen.txt` | 0 | `pnpm docs:build` | 首屏 308,038 字节，不变（预算 600,000） |
| `export.txt`、`export-bytes.txt` | 0 | `pnpm export` | 7 页都 ≤ 2253 KB（见下） |
| `governance-p0.txt` … `governance-p6.txt` | 1,1,1,1,0,0,1 | `pnpm governance check --phase N` | 待确认项与之前相同（1、3、5、6、0、0、2 条），都没有「漂移」「尚未写入」 |
| `docs-thumbnails.txt` | 0 | `pnpm docs:thumbnails` | 见上 |
| `leftovers.txt` | — | 失败截图与 `.vitest-attachments` | 没有 |

### 导出 7 页字节

| 页面 | main `b57cbeb9` | 第一轮 `eb631341` | 补充修改后 | 本轮变化 | 余量 |
|---|---|---|---|---|---|
| home.html | 2,289,742 | 2,289,910 | 2,290,279 | +369 | **16,588** |
| category.html | 1,597,950 | 1,598,118 | 1,598,487 | +369 | 708,380 |
| profile.html | 1,095,585 | 1,095,743 | 1,096,112 | +369 | 1,210,755 |
| cart.html | 904,776 | 904,944 | 905,313 | +369 | 1,401,554 |
| product-detail.html | 1,158,267 | 1,158,435 | 1,158,808 | +373 | 1,148,059 |
| order-detail.html | 943,304 | 943,472 | 943,845 | +373 | 1,363,022 |
| checkout.html | 651,169 | 651,337 | 651,710 | +373 | 1,655,157 |

每页多约 370 字节：两个新变量（`--color-border-divider`、`--tab-bar-top-border`）各在 `:root`、深色、跟随系统、显式浅色四块里多一行，加上用到它的组件代码。首页余量 17,125 → 16,588 字节。

### 疑虑（裁定后）

1. 疑虑 1 按裁定解决：用描边·默认画的分割线都改成了 描边·分割线。判断「是不是分割线」是按代码里的用途逐处看的（上面的用处表）；以后新增的线要自己选对，守卫 `border-roles.test.ts` 只能拦住「又多了一处描边·默认」，拦不住新代码直接选错 描边·分割线。
2. 底部导航上边线、提单页两条线的夜间稿都是 `#2D2D2D`，按决定取 `#515151` 并记了反向证据；单元格、页签、分段筛选等没有逐个对得上的夜间稿取值（订单页夜间稿里同款单元格 6009:20832 的线是 `#515151`，与决定一致）。
3. 普查 coverage.json 随新语义变量重写了一次（命中变量多一个，数字不变），这是 `pnpm tokens:coverage` 的正常产物。
4. 第一轮的疑虑 2–6 主会话已接受，不变。
5. （评审提醒）各轮对比度都没算夜间整屏 16% 黑蒙层（与之前各轮算法一致）。算上蒙层（前景、底色都叠 16% 黑），会员文字 `#5EBC79` 在卡片底上约 5.31:1、页面底约 6.04:1、会员浅底约 4.75:1，「我的」页子卡最差约 3.78:1（行框最下沿；按字的 em 框下沿约 4.14:1）。

## 评审修复（Minor 1–5）

评审结论：需求符合、代码质量 Approved，Minor 5 条。修复提交 `8dde3349`；RED 在 `red-review/`，门禁在 `gates-review/`。

1. **描边·默认、描边·浅的说明改成裁定后的口径**：`color.light.json` 描边·默认「默认描边/分隔线颜色」→「默认描边颜色：标签、胶囊、下拉框、输入框等的外框描边；分割线用 描边·分割线（color.border.divider，浅色同值，夜间不同）」；
   `color.dark.json` 描边·默认去掉「与对照表的规则『所有分割线…6 号色』一致」，改为对照表行加「只管外框描边；分割线用 描边·分割线，设计负责人 2026-10-14 决定分割线夜间取 #515151」；描边·浅最后一句改为指向 描边·分割线（两者夜间同值，描边·浅是设计稿画得更浅的那几处）。
   `pnpm tokens:build` 后 dist 里 `tokens.json`、`tokens-lite.json`、`figma/semantic.json` 的说明随之变（`tokens.css` 不变）；治理阶段 6 的 detail 带说明原文，`pnpm governance seed --phase 6` 之后没有漂移（`gates-review/governance-p6-before-seed.txt` 是重新写入前的漂移提示）。
2. **`stepper.cell-border` 的理由**：改为「格子外框描边，白天 #EBEBEB 与对照表 #E6E6E6、#EDEDED 色差 1.08、0.42（都小于 2），按 #E6E6E6/#EDEDED → #2D2D2D 这一行取 #2D2D2D（描边·默认的夜间值）；三格共用一圈描边（0.5px 内阴影），不是分割线」。取值不变。
3. **逐条表**：用 `2026-10-09-dark-mode-evidence/D6/pending-tokens.py`（同一个脚本，`python3 -I`，仓库根）重新生成到本目录 `pending-tokens.md`（推不出 47 条、夜间稿反向证据 4 条、对照表偏离 27 条），表头前注明生成时间与旧表的关系；`docs/guides/dark-mode.md` 改指向它，并注明 D6 的旧表是 2026-10-13 的快照。旧表没有改。
4. **守卫正则**：`tools/structure/test/border-roles.test.ts` 改为 `vars\.color\.border(?:\.default\b|\[['"]default['"]\])|['"]color\.border\.default['"]|…`，认单双引号的设计变量路径与 `vars.color.border['default']`/`["default"]`（仓库里现在只有点号访问与单引号路径两种）。新增自测用例：8 种写法各计 1 次，`vars.color.border.divider`、`border-divider` 与注释里的写法计 0 次。
   RED（`red-review/structure-border-roles.txt`）：新用例配旧正则跑，双引号写法 `tone={{ border: "color.border.default" }}` 计 0 次而失败；换上新正则后 3 条全过。
5. **README §1.4** 末尾加注：IconGrid、ServiceBar 后来改判为不是分割线，以「裁定后的补充修改」一节为准。

另按评审提醒在「疑虑（裁定后）」补了第 5 条：对比度没算夜间整屏 16% 黑蒙层；算上之后会员文字在卡片底上约 5.31:1，「我的」页子卡最差约 3.78:1。

门禁（`gates-review/`，跑在修复提交之前同一份工作区上）：

| 日志 | exit | 命令 | 关键输出 |
|---|---|---|---|
| `tokens-build.txt`、`tokens-build-diff.txt` | 0 | `pnpm tokens:build` | 只有说明变了：`tokens.json`、`tokens-lite.json`、`figma/semantic.json` |
| `typecheck.txt` | 0 | `pnpm -r run typecheck` | — |
| `lint-tokens.txt` | 0 | `pnpm lint:tokens` | 检查了 545 个文件，没有发现写死的数值 |
| `test-tokens.txt` | 0 | tokens 包测试 | 11 个文件 408 条全过 |
| `test-structure.txt` | 0 | tools/structure 测试 | 9 个文件 1,385 条全过（多了守卫自测 1 条） |
| `test-figma.txt` | 0 | tools/figma 测试 | 24 个文件 346 条全过 |
| `governance-seed-p6.txt`、`governance-p1.txt`、`governance-p6.txt` | 0；1、1 | `pnpm governance seed --phase 6`；`check --phase 1`、`6` | 阶段 1 是原有的 3 条、阶段 6 是 2 条待确认，都没有漂移 |
| `test-docs-guides.txt` | 0 | apps/docs 的 `guides.test.ts`（指南改了一句，顺带跑） | 25 条全过 |

只改了说明与测试守卫，没有改取值：截图基准、缩略图、导出页面都不变（`tokens.css` 不变）。
