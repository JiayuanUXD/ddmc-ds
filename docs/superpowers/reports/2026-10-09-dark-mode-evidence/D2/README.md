# 组件暗黑模式 D2：组件值的暗色取值

- 计划：`docs/superpowers/plans/2026-10-09-dark-mode.md`（Spec、Global Constraints、D2、Review Focus）；主会话补充说明 `.superpowers/sdd/dark-mode/D2-notes.md`（裁定 1–6）。
- 分支 `feat/dark-mode`，工作树 `.claude/worktrees/dark-mode`，起点 `50ee73bf`。
- 提交：`0418b49b`（实现与测试），本报告与证据所在的 docs 提交。
- 状态：**评审修复完成，待复审**（§10）。197 个颜色类组件值（含值里带颜色的 string 2 个）全部有着落；推不出的 39 个照实列进治理阶段 6 的 `tokens.darkDerived`；评审修复后受影响的门禁全部重跑通过。§1–§3 已按评审修复后的现状改过（取舍顺序、冲突表、计数、逐条表），§4–§9 保留第一版的记录，评审修复的改动、新测试与门禁见 §10。

## 1. 设计依据与证据的取舍

用 Figma API 读 `J8ggVhfJYKHceGctw21hOo`（令牌只经环境变量从工作树 `.env.local` 读，只发往 api.figma.com，没有打印、记录、提交）：
读了 15 个页面的完整节点树，逐个核对用到的 105 个节点（第一版 96 个，评审修复补 9 个），节点表见 `figma/nodes.md`，每个节点的原始取值摘在 `figma/node-values.md`（全部 120 个登记进 `tools/structure/test/fixtures/figma-verified-nodes.json`，basis=figma-api）。

用到三类依据：

1. **对照表** `7256:28010`「配色方案及规范」（D1 已核对）：白天取值在表里有的，夜间取表里原值（`spec`）。
2. **色板对比** `7768:8135`「暗夜模式配色方案 — Light / Dark 色板对比」（「模版-验收参考」页，D2 新找到）：
   与对照表同一套中性色、红绿橙蓝之外，多了三行蒙层（页面背景图蒙层夜间 60%、**商品图片蒙层夜间 0%**、全局遮罩 16%）与几组业务色
   （会员金、gold (yyy)、优惠券（wh）的 Brown1–4 与 yellow-opacity02、新品(cjx)），逐行见 `figma/7768-8135-rows.md`。
3. **各业务页的夜间稿**：首页、分类、商详、购物车、提单、订单详情、我的优惠券、深色模式开关等；其中四组白天/夜间成对的帧逐图层对齐过
   （商详 `3722:5690`↔`3722:6142`、优惠券 `4698:134930`↔`4755:14942`、首页 `540:82079`↔`1119:29244`、通用设置 `578:52828`↔`2315:25779`），
   对齐结果见 `figma/pairs.md`。夜间稿写进依据 `design`，说明里写到节点。

**取舍顺序**（评审修复后，按主会话裁定 2）：对照表与对照表写明的规则（`spec`、`rule`）→ 对照表外的看夜间稿与色板对比的业务行（`design`）→ 推不出（`unresolved`）。夜间稿与对照表或规则不一致的，取对照表或规则，夜间稿的取值用 `darkDesignOverride` 记成反向证据交设计负责人。第一版把「组件自己的夜间稿」排在对照表与规则前面，与裁定 2 相反，几条分割线因此取了 `#515151`（评审 I2，见 §10）。

**夜间稿里「与白天相同」的怎么看**：夜间稿大多是逐步改的，不少模块还停在白天取值（首页的叮咚特色卡片与今日疯抢、提单页的绿卡会员卡片、
商详的膨胀券与评价标签、组件库里的复合标签位与购物车按钮组件集等）。判断办法：夜间值与白天相同、又符合对照表的规则（彩色不变、按钮填充色不变、
商品图不压暗、背景图与遮罩由压暗层统一处理、黑色投影不变）的，当作有意不变（`design` 或 `rule`）；夜间值与白天相同、却违背规则或对照表的
（浅底、分割线还是白天的浅色），当作没改，不照它取——分割线按规则取 6 号色，浅底有对照表相近一行的先取那一行（`unresolved`）。
夜间值与白天不同的（设计稿特意改过）：对照表与规则管不到的照夜间稿取；与对照表或规则不一致的（4 条分割线夜间稿是 `#515151`、金色描边夜间稿是 `#7B5A1F`）按对照表与规则取，夜间稿记成反向证据（评审修复）。

**依据之间的冲突**（都按上面的顺序取，列入疑虑）：

| 白天 | 对照表 7256:28010 | 色板对比 7768:8135 | 本任务 |
|---|---|---|---|
| `#E3CA9E` | → `#735520`（绿卡营销标签描边） | gold (yyy) Opacity 03 → `#7B5A1F`；夜间稿 4 处深金标签的描边也都是 `#7B5A1F`（6105:6064、3777:76557、3777:66965、4953:44772） | 描边一律按对照表 `#735520`；促销栏两条描边记 `darkDesignOverride`，交设计负责人（色差 2.38） |
| `#955931` | → `#955931`（彩色不变） | 优惠券组 Brown2/3/4 → `#DCD3B7`/`#FFF4CB`/`#77553A` | 放在不变的浅底上按对照表不变；底变深的四组（促销栏金色券与膨胀券、商卡榜单标签、我的页低价爆品标签）按同文件夜间稿换成浅字 `#CEA066`/`#DCD3B7`（评审 I1），会员券主色列为推不出（要拆成两个组件值，D4） |
| `#FFF9E8` | 没有 | gold (yyy) → `#4D452D`；新品(cjx) → `#3D362D` | 商详的促销栏按 gold (yyy) 取 `#4D452D` |
| `#CCCCCC` 分割线 | → `#515151`；规则「所有分割线换 6 号色 #2D2D2D」 | 「5 Black20%-分割线」→ `#515151`；优惠券、订单详情夜间稿的分割线也是 `#515151` | 所有分割线按规则取 `#2D2D2D`（对照表那一行记 `darkSpecOverride`，夜间稿记 `darkDesignOverride`），交设计负责人定「分割线夜间是 #2D2D2D 还是 #515151」 |

## 2. 处理方式与计数

范围是全部颜色类组件值：`color` 154 个、`gradient` 35 个、`shadow` 6 个，加上 `$type` 是 `string`、取值里带颜色的 2 个（`keyboard.key-shadow`、`switch.thumb-shadow`，评审 I3 补进来），共 197 个——前 195 个里 145 个写了字面颜色（45 个文件；计划写的是「107 条、38 个文件」，口径不同），50 个引用原始色，按裁定 4 一并过了一遍。
裁定 4 的守卫：每个颜色类组件值要么浅色改引用语义颜色，要么在 `<组件>.dark.json` 里写了夜间取值并标依据，二者只居其一
（`packages/tokens/test/dark-components.test.ts`）。夜间与白天相同的照抄浅色写法，说明写「夜间不变」，推不出而暂取浅色的写「暂保留浅色取值」。

| 处理方式 | 个数 | 依据分布 | 夜间取值变了的 |
|---|---|---|---|
| 改引用语义（浅色改成引用语义颜色，解析值不变） | 19 | — | 17（`faq.question-tag-bg`→状态·警示、`icon-grid.badge-bg`→状态·错误 两条夜间也不变） |
| 新增夜间取值 | 52 | 对照表 9、夜间设计稿 22、按规则推出 21 | 52 |
| 夜间不变 | 87 | 对照表 2、夜间设计稿 48、按规则推出 37 | 0 |
| 待确认（推不出） | 39 | 推不出 39：先取对照表或色板对比里相近一行的夜间值 20、暂保留浅色取值 19 | 20 |
| 合计 | 197 | 对照表 11、夜间设计稿 70、按规则推出 58、推不出 39 | **89** |

（第一版是 195 个：改引用语义 19、新增夜间取值 50、夜间不变 91、待确认 35；对照表 16、夜间设计稿 77、按规则推出 48、推不出 35；夜间变了的 80 个。逐条变化见 §10。）

- 改引用的 19 个：文字（主要/次要/辅助）5 个、卡片底 1 个、红蓝浅底与描边 9 个、警示黄与错误红角标 2 个、两个渐变的全部色标（金刚位楼层底：卡片底 → 页面底；
  二级页页头：品牌绿 → 页面底；夜间稿 1119:29282 与 6105:5782 都是这样）。
- 夜间取值不写死：与白天不同的，颜色一律引用原始色或语义颜色（引用语义颜色时取它的夜间值，例如 `{color.text.primary}` 在夜间是 `#F9F9F9`）。
- 14 条白天取值在对照表里、夜间又没照那一行取，写 `darkSpecOverride`：横条两个、灵动岛、键盘文字、购物车按钮与加号的禁用填充、轮播选中点（按用途保持原值），
  搜索栏与优惠券「使用范围」两条分隔线（按分割线规则）、Notification 标签底（按标签填充规则），四条深金底上的棕字（对比度，评审 I1）。
  另有 6 条写 `darkDesignOverride`（夜间稿另有取值，按对照表与规则没照它取）：4 条分割线 `#515151`、促销栏两条金色描边 `#7B5A1F`。
- 覆盖率与普查归属：`pnpm tokens:coverage` 重算后与提交的 `coverage.json`/`coverage.md` 只差生成时间一行（99.5%，1810/1819，例外 41，每个取值的归属都不变），
  见 `coverage.txt`；重算产生的时间戳改动没有提交。

## 3. 逐条表（评审修复后的现状）

处理方式：改引用语义 / 新增夜间取值 / 夜间不变 / 待确认。依据：对照表 / 夜间设计稿 / 按规则推出 / 推不出。「写法」是源文件里的写法（改引用语义的是浅色写法，其余是 `<组件>.dark.json` 的写法）。

| # | 组件值 | 浅色（解析后） | 处理方式 | 依据 | 夜间（解析后） | 写法 | 出处与理由 |
|---|---|---|---|---|---|---|---|
| 1 | `button.danger-gradient-bg` | #FF3133 0% → #EC1212 100% | 夜间不变 | 按规则推出 | #FF3133 0% → #EC1212 100% | {color.red.500} / {color.red.700} | 按规则推出：按钮的强促销/危险渐变底，色标都是饱和红；对照表的规则「按钮填充色不变」、彩色夜间不变（由整屏 16% 黑蒙层统一压暗），夜间不变 |
| 2 | `cart-button.disabled-fill` | #CCCCCC | 夜间不变 | 按规则推出 | #CCCCCC | {color.neutral.200} | 按规则推出：对照表的规则「按钮填充色不变」，不可选中的灰色实心填充夜间不变；夜间稿也是这样（Figma J8ggVhfJYKHceGctw21hOo 560:44862「Button/购物车」，购物车换购弹层里不可选中的加购按钮仍是 #CCCCCC）。对照表有 #CCCCCC → #515151（中性灰一行），按用途没照它取（darkSpecOverride：#CCCCCC → #515151） |
| 3 | `cart-button.oos-stroke` | #DCDCDC | 待确认 | 推不出 | #2D2D2D | {color.border.default} | 推不出：夜间稿里没有「缺货加购」状态（Figma J8ggVhfJYKHceGctw21hOo 514:32389「Button/购物车」 只有浅色）。按描边取对照表最接近的一行 #E6E6E6 → #2D2D2D（色差 2.22，超过 2，不能直接归到这一行），暂取 #2D2D2D（与描边·默认的夜间值相同） |
| 4 | `cart-item-group.image-overlay` | #F8F8F8 | 夜间不变 | 夜间设计稿 | #F8F8F8 | #F8F8F8 | 夜间设计稿：商品图在夜间不压暗（Figma J8ggVhfJYKHceGctw21hOo 7768:8360「Rectangle」，色板对比「商品图片蒙层」白天 0% → 夜间 0%），商品图保留白底（提单页夜间稿 6105:5779「提单」里商品图下的「白底」仍是 #FFFFFF）。叠在商品图上的正片叠底色夜间不变 |
| 5 | `category-header.bg-gradient` | #E1FCEC 0% → #FFE9ED 102% | 夜间不变 | 夜间设计稿 | #E1FCEC 0% → #FFE9ED 102% | #E1FCEC / #FFE9ED | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 514:43092「bg」）：分类页头部渐变本身不变，上面另叠 #000000 80%。叠黑属于规则「背景图叠加60%的黑色」，由 D3 的背景压暗层统一实现，渐变夜间不变（实现时这个头部要列进 D3 的背景压暗清单） |
| 6 | `category-view.sidebar-active-shadow` | rgba(0,0,0,0.38)（-1px 5px 模糊 14px 扩展 -14px） | 夜间不变 | 按规则推出 | rgba(0,0,0,0.38)（-1px 5px 模糊 14px 扩展 -14px） | rgba(0,0,0,0.38) | 按规则推出：黑色半透明投影叠在更深的夜间底上自然变淡，夜间稿里同类投影都保持原值（Figma J8ggVhfJYKHceGctw21hOo 6105:5797「Rectangle 2889」 页签投影 #000000 6%）；分类页夜间稿 514:43123 的选中行没有画投影。夜间不变 |
| 7 | `cell.avatar-placeholder-bg` | #353535 | 待确认 | 推不出 | #353535 | #353535 | 推不出：夜间稿里没有列表行的头像占位；#353535 本身是深灰，叠在夜间卡片底 #1F1F1F 上仍能区分。暂保留浅色取值 |
| 8 | `checkout-address-delivery.remark-border` | #EBEBEB | 新增夜间取值 | 按规则推出 | #2D2D2D | {color.border.default} | 按规则推出：对照表的规则「所有分割线在暗黑模式下都替换为6号色」，取 #2D2D2D（语义颜色 描边·默认 的夜间值）；夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 6105:5813「Frame 42504」，提单页「配送备注」行的上边线）也是 #2D2D2D |
| 9 | `checkout-address-delivery.tab-shadow` | rgba(0,0,0,0.06)（0px 0px 模糊 28px 扩展 0px） | 夜间不变 | 夜间设计稿 | rgba(0,0,0,0.06)（0px 0px 模糊 28px 扩展 0px） | rgba(0,0,0,0.06) | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 6105:5797「Rectangle 2889」，提单页夜间稿「送货上门」选中页签）投影仍是 #000000 6%、模糊 28，夜间不变 |
| 10 | `checkout-address-delivery.tip-tag-bg` | #FFE9EA | 新增夜间取值 | 夜间设计稿 | #352020 | {color.status.error-subtle} | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 845:15655「温馨提示标签」，提单页甬道商卡的温馨提示标签）底色 #352020、描边 #812425，即红色浅底的夜间值，取语义颜色 状态·错误浅底 的夜间值 |
| 11 | `checkout-address-delivery.tip-text` | #333333 | 新增夜间取值 | 按规则推出 | #F9F9F9 | {color.text.primary} | 按规则推出：#333333 是组件库的主要文字灰（Dark/Primary），按对照表「文字颜色」一行（#1A1A1A → #F9F9F9）取主要文字的夜间值；夜间稿里 #333333 的文字都换成了 #F9F9F9（提单页 6105:5912「开通绿卡」金额、订单详情 6009:20832「单元格」内容文字） |
| 12 | `checkout-member-card.badge-bg` | #FFF2DB | 待确认 | 推不出 | #4D452D | {color.rank-gold.875} | 推不出：绿卡会员卡片没有夜间稿（见 checkout-member-card.bg）。浅金底 #FFF2DB 暂按最接近的金色浅底一行取夜间值：Figma J8ggVhfJYKHceGctw21hOo 7768:8135「暗夜模式配色方案 — Light / Dark 色板对比」 的「gold (yyy)」Opacity 005 #FFF9E8 → #4D452D（色差 3.48）。与角条文字 checkout-member-card.badge-text 成套暂取（字暂取品牌绿，见那一条） |
| 13 | `checkout-member-card.badge-text` | #018751 | 待确认 | 推不出 | #00B740 | {color.brand.default} | 推不出：绿卡会员卡片没有夜间稿（见 checkout-member-card.bg）。角条底暂取 #4D452D 之后，深绿字 #018751 在上面对比度只有 2.08:1；暂取品牌绿 #00B740（对照表里彩色不变的那一档绿），对比度约 3.56:1 |
| 14 | `checkout-member-card.bg` | #F9FFFA 0% → #EFFFF1 50.2% | 待确认 | 推不出 | #16301F 0% → #16301F 50.2% | {color.green.900} / {color.green.900} | 推不出：提单页夜间稿（Figma J8ggVhfJYKHceGctw21hOo 825:40687「送货上门全页面」）里绿卡会员卡片 833:14801 仍是浅色，没有夜间稿。暂按对照表绿色浅底一行（#F2FBF5 → #16301F；两个色标 #F9FFFA、#EFFFF1 与它的色差 1.71、4.47，与 #EBF8F0 一行 3.77、2.99）两个色标都取 #16301F |
| 15 | `checkout-member-card.muted-text` | #889A8E | 新增夜间取值 | 按规则推出 | #999999 | {color.text.tertiary} | 按规则推出：划线价与说明文字是辅助文字，按对照表「辅助文字、图标」一行（#4D4D4D、#808080 → #999999）取辅助文字的夜间值 |
| 16 | `checkout-member-card.stroke-bottom` | rgba(60,185,99,0.1) | 待确认 | 推不出 | rgba(60,185,99,0.1) | rgba(60,185,99,0.1) | 推不出：绿卡会员卡片没有夜间稿（见 checkout-member-card.bg）；浅绿 10% 透明描边暂保留浅色取值 |
| 17 | `checkout-member-card.stroke-top` | rgba(21,130,55,0.75) | 待确认 | 推不出 | rgba(21,130,55,0.75) | rgba(21,130,55,0.75) | 推不出：绿卡会员卡片没有夜间稿（见 checkout-member-card.bg）；深绿 75% 透明描边叠在夜间底上仍可见，暂保留浅色取值 |
| 18 | `checkout-price-detail.subtitle-text` | #999999 | 夜间不变 | 夜间设计稿 | #999999 | #999999 | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 6105:5871「列表」，提单页「商品金额」行的副标题「共10件」）仍是 #999999，与对照表「辅助文字、图标」的夜间值相同，夜间不变 |
| 19 | `checkout-price-detail.subtotal-border` | #EBEBEB | 新增夜间取值 | 按规则推出 | #2D2D2D | {color.border.default} | 按规则推出：对照表的规则「所有分割线在暗黑模式下都替换为6号色」，取 #2D2D2D（语义颜色 描边·默认 的夜间值）；夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 6105:5929「列表」，提单页「小计」行）也是 #2D2D2D，两端遮线的内阴影换成夜间卡片底 #1F1F1F |
| 20 | `checkout-price-detail.tag-border` | #CCCCCC | 新增夜间取值 | 对照表 | #515151 | {color.neutral.675} | 对照表（Figma J8ggVhfJYKHceGctw21hOo 7256:28010「配色方案及规范」）：#CCCCCC → #515151。提单页夜间稿 6105:5779 的营销标签描边同值 |
| 21 | `checkout-price-detail.value-dark` | #333333 | 新增夜间取值 | 夜间设计稿 | #F9F9F9 | {color.text.primary} | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 6105:5912「开通绿卡」，提单页「开通绿卡」行的金额）是 #F9F9F9，取语义颜色 文字·主要 的夜间值 |
| 22 | `coupon-card.cta-bg` | #FF0D01 0% → #FFA439 110.95% | 新增夜间取值 | 夜间设计稿 | #FF3A27 0% → #FFB95F 110.95% | {color.red.450} / {color.orange.350} | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 4755:14977「button」，优惠券「立即膨胀」按钮；白天稿 4698:134930 同一按钮是 #FF0D01 → #FFA439，与本变量相同）是 #FF3A27 → #FFB95F；色标位置沿用浅色 |
| 23 | `coupon-card.divider` | #CCCCCC | 新增夜间取值 | 按规则推出 | #2D2D2D | {color.border.default} | 按规则推出：对照表的规则「所有分割线在暗黑模式下都替换为6号色」，取 #2D2D2D（语义颜色 描边·默认 的夜间值）。对照表有 #CCCCCC → #515151（中性灰一行），这里按用途（分割线）没照它取。反向证据：优惠券夜间稿（Figma J8ggVhfJYKHceGctw21hOo 4755:14969「详细信息」，会员券「使用范围」行的上边线）是 #515151；按裁定 2 先取规则，交设计负责人定（darkSpecOverride：#CCCCCC → #515151） |
| 24 | `coupon-card.expand-bg` | #FF3133 0% → #FFA439 100% | 夜间不变 | 按规则推出 | #FF3133 0% → #FFA439 100% | #FF3133 / #FFA439 | 按规则推出：按钮渐变底，色标是饱和红与橙；对照表的规则「按钮填充色不变」、彩色夜间不变，夜间不变（夜间稿里同名按钮用的是 coupon-card.cta-bg 那组颜色，没有本变量这组的夜间稿） |
| 25 | `coupon-card.member-accent` | #955931 | 待确认 | 推不出 | #955931 | {color.rank-gold.800} | 推不出：这个变量同时用于会员券的面额文字与「去使用」按钮文字，优惠券夜间稿（Figma J8ggVhfJYKHceGctw21hOo 4755:14942「客户端」）把两处拆成两个取值——面额文字 #FFF4CB（色板对比 7768:8542「Brown3」）、按钮文字 #77553A（4755:14981，7768:8550「Brown4」），一个变量给不出两个夜间值。暂保留浅色取值（与对照表 #955931 → #955931 彩色不变一致），等拆分或认可。夜间对比度：面额区底（#5E4D25 30%、#5A4C28 30% 叠在夜间卡片底 #1F1F1F 上，约 #322D21、#312C22）与 #955931 只有 2.45–2.48:1，低于 3:1；拆成两个组件值（D4）之后面额文字取 #FFF4CB（约 12.4:1），按钮文字取 #77553A（写在不变的金色按钮上，4.41–5.72:1） |
| 26 | `coupon-card.member-bg` | #FFF4D9 9.6% → #FFFAED 63.5% | 新增夜间取值 | 夜间设计稿 | rgba(94,77,37,0.3) 9.6% → rgba(90,76,40,0.3) 63.5% | {color.rank-gold.860-a30} / {color.rank-gold.865-a30} | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 4755:14955「金额」，会员券左侧面额区）是 #5E4D25 30% → #5A4C28 30% 的渐变，叠在夜间卡片底 #1F1F1F 上（白天稿 4698:134930 同一位置是 #FFF4D9 → #FFFAED）；色标位置沿用浅色 |
| 27 | `coupon-card.member-border` | rgba(229, 163, 0, 0.2) | 待确认 | 推不出 | rgba(229, 163, 0, 0.2) | rgba(229, 163, 0, 0.2) | 推不出：优惠券夜间稿（Figma J8ggVhfJYKHceGctw21hOo 4755:14942「客户端」）的会员券卡片没有画描边（白天稿也没有，变量来自组件库）；金色 20% 透明描边叠在夜间卡片底上仍可见，暂保留浅色取值 |
| 28 | `coupon-card.member-button-bg` | #FFECBE 0.79% → #F1CE7C 99.18% | 夜间不变 | 夜间设计稿 | #FFECBE 0.79% → #F1CE7C 99.18% | #FFECBE / #F1CE7C | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 4755:14980「button」，会员券「去使用」按钮）仍是 #FFECBE → #F1CE7C，与规则「按钮填充色不变」一致，夜间不变 |
| 29 | `coupon-card.member-divider` | #FFE796 | 新增夜间取值 | 按规则推出 | #2D2D2D | {color.border.default} | 按规则推出：对照表的规则「所有分割线在暗黑模式下都替换为6号色」，取 #2D2D2D（语义颜色 描边·默认 的夜间值）。反向证据：优惠券夜间稿（Figma J8ggVhfJYKHceGctw21hOo 4755:14957「Line 64」，会员券左右分区虚线）是 #515151；按裁定 2 先取规则，交设计负责人定 |
| 30 | `coupon-card.regular-bg` | #FFEDED 9.6% → #FFF0F0 63.5% | 新增夜间取值 | 夜间设计稿 | rgba(186,90,90,0.08) 9.6% → rgba(232,151,151,0.08) 63.5% | {color.red.600-a8} / {color.red.350-a8} | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 4755:15485「金额」，普通券左侧面额区）是 #BA5A5A 8% → #E89797 8% 的渐变，叠在夜间卡片底 #1F1F1F 上（白天是 #FFEDED → #FFF0F0）；色标位置沿用浅色 |
| 31 | `coupon-card.regular-border` | #FFD6D6 | 新增夜间取值 | 按规则推出 | #2D2D2D | {color.border.default} | 按规则推出：对照表的规则「所有分割线在暗黑模式下都替换为6号色」，取 #2D2D2D（语义颜色 描边·默认 的夜间值）（本变量同时用于普通券描边与左右分区虚线；夜间稿里普通券卡片本身没有画描边）。反向证据：优惠券夜间稿（Figma J8ggVhfJYKHceGctw21hOo 4755:15487「Line 64」，普通券左右分区虚线，白天是 #FFD6D6）是 #515151；按裁定 2 先取规则，交设计负责人定 |
| 32 | `coupon-card.stamp-color` | #F0CB72 | 新增夜间取值 | 夜间设计稿 | #F3DB98 | {color.member-gold.250} | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 4755:15008「已过期」，「已膨胀」印章）是 #F3DB98；色板对比 7768:8380「会员金-2」#F0CB72 → #F3DB98 同值 |
| 33 | `dingdong-features.activity-button-gradient` | rgba(255,49,51,0.9) 0% → rgba(236,18,18,0.9) 100% | 夜间不变 | 按规则推出 | rgba(255,49,51,0.9) 0% → rgba(236,18,18,0.9) 100% | rgba(255,49,51,0.9) / rgba(236,18,18,0.9) | 按规则推出：活动入口按钮的红色渐变底，对照表的规则「按钮填充色不变」、彩色夜间不变，夜间不变 |
| 34 | `dingdong-features.activity-button-shadow` | rgba(0,0,0,0.3)（0px 1px 模糊 4px 扩展 0px） | 夜间不变 | 按规则推出 | rgba(0,0,0,0.3)（0px 1px 模糊 4px 扩展 0px） | rgba(0,0,0,0.3) | 按规则推出：黑色半透明投影叠在更深的夜间底上自然变淡，夜间稿里同类投影都保持原值（Figma J8ggVhfJYKHceGctw21hOo 6105:5797「Rectangle 2889」）。夜间不变 |
| 35 | `dingdong-features.card-gradient` | #F5F5F5 0% → #FDFDFD 100% | 新增夜间取值 | 按规则推出 | #0C0C0C 0% → #1F1F1F 100% | {color.neutral.950} / {color.neutral.850} | 按规则推出：两个色标逐个查对照表——#F5F5F5 是「页面背景」一行 → #0C0C0C；#FDFDFD 与「商卡背景」#FFFFFF 色差 0.40（小于 2）归到这一行 → #1F1F1F。首页夜间稿（Figma J8ggVhfJYKHceGctw21hOo 1119:29254「Frame 1312321285」）的同款卡片仍是浅色，没有改 |
| 36 | `dingdong-features.tile-text-color` | #1A1A1A | 改引用语义 | — | #F9F9F9 | 浅色改为 {color.text.primary} | 浅色改引用语义颜色（解析值不变），夜间跟着语义颜色的夜间值（semantic/color.dark.json） |
| 37 | `faq.answer-tag-bg` | #2EB057 | 夜间不变 | 夜间设计稿 | #2EB057 | #2EB057 | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 2835:8352「标签/02」，商详常见问题「答」角标）仍是 #2EB057，彩色夜间不变 |
| 38 | `faq.card-bg` | #FAFAFC | 新增夜间取值 | 夜间设计稿 | #272727 | {color.neutral.825} | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 2835:8345「Frame 1312321598」，商详常见问题的问答卡片）是 #272727 |
| 39 | `faq.question-tag-bg` | #FFB51C | 改引用语义 | — | #FFB51C | 浅色改为 {color.status.warning} | 浅色改引用语义颜色（解析值不变），夜间跟着语义颜色的夜间值（semantic/color.dark.json） |
| 40 | `frenzy-price-tag.badge-gradient` | #FF8080 0% → #FF3133 100% | 夜间不变 | 按规则推出 | #FF8080 0% → #FF3133 100% | #FF8080 / {color.red.500} | 按规则推出：「抢」角标的红色渐变底，色标都是饱和红，彩色夜间不变（由整屏 16% 黑蒙层统一压暗） |
| 41 | `home-indicator.bar-color-dark` | #FFFFFF | 夜间不变 | 按规则推出 | #FFFFFF | {color.white.1000} | 按规则推出：深色页面用的白色横条，取值本身夜间不变（见 home-indicator.bar-color-light）（darkSpecOverride：#FFFFFF → #1F1F1F） |
| 42 | `home-indicator.bar-color-light` | #000000 | 夜间不变 | 按规则推出 | #000000 | {color.neutral.1000} | 按规则推出：横条按所在页面的深浅取色（组件的 theme 参数），浅色页面用黑条、深色页面用白条；暗黑模式下页面变深，由 D3 让横条跟页面主题联动改用 bar-color-dark，两个变量本身夜间不变（夜间稿 Figma J8ggVhfJYKHceGctw21hOo 2315:25779「通用设置（深色模式）」 的横条是浅色）（darkSpecOverride：#000000 → #FFFFFF） |
| 43 | `icon-grid.badge-bg` | #FF3133 | 改引用语义 | — | #FF3133 | 浅色改为 {color.status.error} | 浅色改引用语义颜色（解析值不变），夜间跟着语义颜色的夜间值（semantic/color.dark.json） |
| 44 | `icon-grid.block-bg-gradient` | #FFFFFF 0% → #F5F5F5 100% | 改引用语义 | — | #1F1F1F 0% → #0C0C0C 100% | 浅色改为 {color.bg.card} / {color.bg.page} | 浅色改引用语义颜色（解析值不变），夜间跟着语义颜色的夜间值（semantic/color.dark.json） |
| 45 | `icon-grid.card-bg` | rgba(255,255,255,0.97) | 待确认 | 推不出 | #1F1F1F | {color.bg.card} | 推不出：首页夜间稿（Figma J8ggVhfJYKHceGctw21hOo 1119:29244「首页-新版」）的金刚位没有单独的卡片底；色板对比只给了白色 50% 一档（7768:8228「0-white-透明bg」#FFFFFF/50% → #1F1F1F/50%），没有 97%。暂取商卡背景的夜间值 #1F1F1F（不透明） |
| 46 | `icon-grid.label-color-small` | #333333 | 新增夜间取值 | 按规则推出 | #F9F9F9 | {color.text.primary} | 按规则推出：#333333 是组件库的主要文字灰（Dark/Primary），按对照表「文字颜色」一行取主要文字的夜间值；首页夜间稿的金刚位文字（Figma J8ggVhfJYKHceGctw21hOo 1119:29305「标题」）就是 #F9F9F9 |
| 47 | `icon-grid.label-color-standard` | #4D4D4D | 改引用语义 | — | #999999 | 浅色改为 {color.text.secondary} | 浅色改引用语义颜色（解析值不变），夜间跟着语义颜色的夜间值（semantic/color.dark.json） |
| 48 | `ingredient-nutrition.card-bg` | #FAFAFC | 新增夜间取值 | 夜间设计稿 | #272727 | {color.neutral.825} | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 2835:8241「清洁标签」，商详配料卡）是 #272727；营养表底 2835:8257 同值 |
| 49 | `ingredient-nutrition.right-fade-gradient` | #FAFAFC 0% → rgba(250,250,252,0) 100% | 新增夜间取值 | 夜间设计稿 | #272727 0% → rgba(39,39,39,0) 100% | {color.neutral.825} / {color.neutral.825-a0} | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 2835:8289「Rectangle 34624289」，商详营养成分表右侧渐隐）是 #272727 → #272727 透明；色标位置沿用浅色 |
| 50 | `ingredient-nutrition.switcher-bg` | #F8F8F9 | 新增夜间取值 | 夜间设计稿 | #515151 | {color.neutral.675} | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 2835:8250「Frame 1312321635」，商详营养成分「每100g / 每500g」切换器外框）是 #515151，选中块是 #2D2D2D |
| 51 | `keyboard.bg` | rgba(209,213,219,0.9) | 待确认 | 推不出 | rgba(209,213,219,0.9) | rgba(209,213,219,0.9) | 推不出：提单页夜间稿（Figma J8ggVhfJYKHceGctw21hOo 895:38510「后4位重复」）里的数字键盘 895:38585 仍是浅色系统键盘（底 #D1D5DB 90%、按键白底黑字），895:38057 也是浅色系统键盘组件，可能是没有改；没有深色键盘的设计稿。暂保留浅色取值 |
| 52 | `keyboard.key-secondary-bg` | #ADB3BC | 待确认 | 推不出 | #ADB3BC | #ADB3BC | 推不出：夜间稿里只有浅色系统键盘（见 keyboard.bg），功能键底色暂保留浅色取值 |
| 53 | `keyboard.key-shadow` | 0px 1px 0px rgba(0,0,0,0.3) | 夜间不变 | 按规则推出 | 0px 1px 0px rgba(0,0,0,0.3) | 0px 1px 0px rgba(0,0,0,0.3) | 按规则推出：按键底部的黑色投影叠在更深的夜间底上自然变淡，夜间稿里同类投影都保持原值（Figma J8ggVhfJYKHceGctw21hOo 895:38585「Numeric Keyboard」，提单页夜间屏数字键盘的按键投影仍是 #000000 30%）。夜间不变 |
| 54 | `keyboard.key-text` | #000000 | 待确认 | 推不出 | #000000 | {color.neutral.1000} | 推不出：夜间稿里只有浅色系统键盘（见 keyboard.bg），按键文字仍是黑色；暂保留浅色取值。夜间对比度：字母键底用的是语义颜色 卡片底（夜间 #1F1F1F），黑字在上面只有 1.27:1，低于 3:1（功能键底 #ADB3BC 不变，9.95:1）；要么整套键盘保持浅色、字母键底改用固定白（D4），要么出深色键盘稿（darkSpecOverride：#000000 → #FFFFFF） |
| 55 | `location-bar.badge-text` | #3F292A | 夜间不变 | 夜间设计稿 | #3F292A | #3F292A | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 1119:29954「免费菜」，首页「免费菜」印章）文字仍是 #3F292A，写在印章图形上，夜间不变 |
| 56 | `location-bar.station-badge-bg` | rgba(255,255,255,0.3) | 夜间不变 | 夜间设计稿 | rgba(255,255,255,0.3) | rgba(255,255,255,0.3) | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 1119:29925「站点」，首页地址栏的站点角标）仍是白色 30%，叠在页头背景图上，夜间不变 |
| 57 | `menu.bg` | rgba(0, 0, 0, 0.8) | 待确认 | 推不出 | rgba(0, 0, 0, 0.8) | rgba(0, 0, 0, 0.8) | 推不出：夜间稿里没有气泡菜单；黑色 80% 本身是深色浮层，叠在夜间页面上与页面底对比变弱，要不要换成卡片底等设计负责人定。暂保留浅色取值 |
| 58 | `menu.divider` | rgba(255, 255, 255, 0.2) | 新增夜间取值 | 按规则推出 | #2D2D2D | {color.border.default} | 按规则推出：对照表的规则「所有分割线在暗黑模式下都替换为6号色」，取 #2D2D2D（语义颜色 描边·默认 的夜间值）。夜间稿里没有气泡菜单；菜单底黑色 80% 暂保留（menu.bg），#2D2D2D 的线在上面仍可见 |
| 59 | `notice-bar.bg-dark` | #3C3C3C | 待确认 | 推不出 | #3C3C3C | #3C3C3C | 推不出：夜间稿里没有一般/倒计时类型的深色通知条；#3C3C3C 本身是深灰，暂保留浅色取值 |
| 60 | `notice-bar.close-icon-inverse` | rgba(255,255,255,0.6) | 待确认 | 推不出 | rgba(255,255,255,0.6) | rgba(255,255,255,0.6) | 推不出：跟随深色通知条底色（见 notice-bar.bg-dark），白色 60% 关闭图标暂保留浅色取值 |
| 61 | `notice-bar.close-icon-muted` | #999999 | 夜间不变 | 夜间设计稿 | #999999 | #999999 | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 6009:20795「通知条」）的关闭图标仍是 #999999，与对照表「辅助文字、图标」的夜间值相同，夜间不变 |
| 62 | `notice-bar.white-button-text` | #333333 | 新增夜间取值 | 夜间设计稿 | #F9F9F9 | {color.text.primary} | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 6009:20795「通知条」，订单详情页的白色带按钮通知条）文字是 #F9F9F9、底是 #1F1F1F，取语义颜色 文字·主要 的夜间值 |
| 63 | `notification.bg-default` | rgba(255,255,255,0.8) | 待确认 | 推不出 | #1F1F1F | {color.bg.card} | 推不出：夜间稿里没有 Notification；色板对比只给了白色 50% 一档（7768:8228「0-white-透明bg」#FFFFFF/50% → #1F1F1F/50%），没有 80%。暂取商卡背景的夜间值 #1F1F1F（不透明） |
| 64 | `notification.tag-bg` | #808080 | 新增夜间取值 | 按规则推出 | #2D2D2D | {color.neutral.800} | 按规则推出：对照表的规则「标签填充色换 6 号色 #2D2D2D」，取 #2D2D2D（color.neutral.800）；标签上是白字（darkSpecOverride：#808080 → #999999） |
| 65 | `notification.tag-bg-important` | #FFE9EA | 新增夜间取值 | 按规则推出 | #352020 | {color.status.error-subtle} | 按规则推出：同一个浅粉标签底 #FFE9EA 在夜间稿里是 #352020（Figma J8ggVhfJYKHceGctw21hOo 845:15655「温馨提示标签」），即对照表红色浅底一行（#FFF5F5 → #352020）的夜间值，取语义颜色 状态·错误浅底 的夜间值 |
| 66 | `order-action-bar.button-border` | #CCCCCC | 新增夜间取值 | 对照表 | #515151 | {color.neutral.675} | 对照表（Figma J8ggVhfJYKHceGctw21hOo 7256:28010「配色方案及规范」）：#CCCCCC → #515151。订单详情夜间稿 6009:20796「状态」里描边按钮同为 #515151 |
| 67 | `order-action-bar.tip-icon` | #2EB057 | 夜间不变 | 按规则推出 | #2EB057 | #2EB057 | 按规则推出：提示条的绿色图标，彩色夜间不变（由整屏 16% 黑蒙层统一压暗） |
| 68 | `order-info-rows.divider` | #EEEEEE | 新增夜间取值 | 按规则推出 | #2D2D2D | {color.border.default} | 按规则推出：对照表的规则「所有分割线在暗黑模式下都替换为6号色」，取 #2D2D2D（语义颜色 描边·默认 的夜间值）；白天 #EEEEEE 与对照表「分割线」#EDEDED 色差 0.21，那一行也是 #2D2D2D。反向证据：订单详情夜间稿（Figma J8ggVhfJYKHceGctw21hOo 6009:20832「单元格」，订单页夜间屏里同款单元格都是）这条线是 #515151，与规则不一致；按裁定 2 先取规则，交设计负责人定「分割线夜间是 #2D2D2D 还是 #515151」 |
| 69 | `order-info-rows.value-text` | #333333 | 新增夜间取值 | 夜间设计稿 | #F9F9F9 | {color.text.primary} | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 6009:20832「单元格」，订单详情「预约时间」行的内容文字）是 #F9F9F9，取语义颜色 文字·主要 的夜间值 |
| 70 | `order-item-corridor.image-overlay` | #F8F8F8 | 夜间不变 | 夜间设计稿 | #F8F8F8 | #F8F8F8 | 夜间设计稿：商品图在夜间不压暗（Figma J8ggVhfJYKHceGctw21hOo 7768:8360「Rectangle」「商品图片蒙层」夜间 0%），商品图保留白底（提单页夜间稿 6105:5779 的「白底」仍是 #FFFFFF）。叠在商品图上的正片叠底色夜间不变 |
| 71 | `order-item-corridor.more-shadow` | rgba(204, 204, 204, 0.6) | 待确认 | 推不出 | rgba(204, 204, 204, 0.6) | rgba(204, 204, 204, 0.6) | 推不出：提单页夜间稿（Figma J8ggVhfJYKHceGctw21hOo 6105:5846「透明渐变」，商品泳道「查看更多」左侧的阴影）仍是 #CCCCCC、图层不透明度 0.6，与白天相同，像是没有改——违背对照表（#CCCCCC → #515151），也没有规则支持；按对照表应是 #515151 60%，要不要这样改等设计负责人定。暂保留浅色取值 |
| 72 | `order-item-corridor.temperature-tag-gradient` | #3F72F2 0% → #265BE1 100% | 夜间不变 | 按规则推出 | #3F72F2 0% → #265BE1 100% | #3F72F2 / #265BE1 | 按规则推出：商品图上的温层标签，色标都是饱和蓝；商品图在夜间不压暗（色板对比 7768:8360「商品图片蒙层」夜间 0%），彩色夜间不变 |
| 73 | `order-item.image-overlay` | rgba(0, 0, 0, 0.03) | 待确认 | 推不出 | rgba(0, 0, 0, 0.03) | rgba(0, 0, 0, 0.03) | 推不出：两份设计稿说法不一——色板对比（Figma J8ggVhfJYKHceGctw21hOo 7768:8360「Rectangle」「商品图片蒙层」）说商品图夜间不加蒙层，订单详情夜间稿 6009:20904「image 8」却在商品图上叠了 #000000 16%（与整屏 16% 蒙层同值，可能是提前画进去的整屏蒙层）。暂保留浅色取值 #000000 3% |
| 74 | `order-item.tip-label-bg` | #FFF4E4 0% → #FCE8DB 100% | 待确认 | 推不出 | #392A1C 0% → #392A1C 100% | {color.orange.900} / {color.orange.900} | 推不出：订单详情夜间稿（Figma J8ggVhfJYKHceGctw21hOo 6009:21012「Rectangle 2198」）的小贴士左块仍是浅色（#FFE9C9 → #F8D1B6 上叠白色 50%，与白天相同），同一帧别的浅色块都改了，像是没有改。暂按对照表橙色浅底一行（#FFF8F2 → #392A1C；两个色标与它的色差 4.31、6.06）两个色标都取 #392A1C |
| 75 | `order-rider-panel.check-dot` | #00BF30 | 夜间不变 | 按规则推出 | #00BF30 | #00BF30 | 按规则推出：检测标签的绿色勾选圆点，彩色夜间不变（由整屏 16% 黑蒙层统一压暗） |
| 76 | `order-rider-panel.check-text` | #2FB157 | 夜间不变 | 按规则推出 | #2FB157 | #2FB157 | 按规则推出：检测标签的绿色文字，彩色夜间不变（由整屏 16% 黑蒙层统一压暗） |
| 77 | `order-rider-panel.safety-bg` | #F2FFF4 | 新增夜间取值 | 按规则推出 | #16301F | {color.green.900} | 按规则推出：浅绿底 #F2FFF4 与对照表绿色浅底 #EBF8F0 色差 1.85（小于 2）归到这一行，取它的夜间值 #16301F（与 D1 语义颜色 会员·浅底 的做法相同：色差只用来找对照表的行，夜间值仍取那一行的原值） |
| 78 | `order-rider-panel.safety-divider` | #B3E0B6 | 新增夜间取值 | 按规则推出 | #2D2D2D | {color.border.default} | 按规则推出：头部「安心配送」后面的竖分隔线，对照表的规则「所有分割线在暗黑模式下都替换为6号色」，取 #2D2D2D（与描边·默认的夜间值相同） |
| 79 | `order-rider-panel.safety-text` | #7DAD85 | 待确认 | 推不出 | #7DAD85 | #7DAD85 | 推不出：夜间稿里没有小哥面板（订单页夜间稿只有待分拣、待取货等状态，配送中是浅色）；说明文字是带绿的灰 #7DAD85，写在夜间浅绿底 #16301F 上仍可读，暂保留浅色取值 |
| 80 | `price-estimate.border` | #FFD6D6 | 待确认 | 推不出 | #812425 | {color.status.error-border} | 推不出：夜间稿里没有预估价明细卡片；浅红描边 #FFD6D6 暂按对照表红色描边一行（#FFC1C2 → #812425，色差 6.23）取 #812425（语义颜色 状态·错误描边 的夜间值） |
| 81 | `price-estimate.header-bg` | #FFF5F5 | 改引用语义 | — | #352020 | 浅色改为 {color.status.error-subtle} | 浅色改引用语义颜色（解析值不变），夜间跟着语义颜色的夜间值（semantic/color.dark.json） |
| 82 | `primary-template.hero-mask` | rgba(0,0,0,0.45) 0% → rgba(0,0,0,0.12) 28% → rgba(0,0,0,0) 55% | 夜间不变 | 按规则推出 | rgba(0,0,0,0.45) 0% → rgba(0,0,0,0.12) 28% → rgba(0,0,0,0) 55% | rgba(0,0,0,0.45) / rgba(0,0,0,0.12) / rgba(0,0,0,0) | 按规则推出：头图遮罩是叠在头图上的黑色渐变；对照表的规则「背景图叠加60%的黑色」由 D3 的背景压暗层统一实现，遮罩本身夜间不变 |
| 83 | `product-card.frenzy-price-gradient` | #FF6031 15.98% → #FF2E2E 92.52% | 夜间不变 | 按规则推出 | #FF6031 15.98% → #FF2E2E 92.52% | #FF6031 / #FF2E2E | 按规则推出：疯抢专享价的红色渐变底，色标都是饱和红，彩色夜间不变（由整屏 16% 黑蒙层统一压暗） |
| 84 | `product-card.green-cashback-border` | #E3CA9E | 新增夜间取值 | 对照表 | #735520 | {color.rank-gold.850} | 对照表（Figma J8ggVhfJYKHceGctw21hOo 7256:28010「配色方案及规范」）：#E3CA9E → #735520（绿卡营销标签描边颜色） |
| 85 | `product-card.green-cashback-gradient` | #0C6C4E 0% → #179849 54.73% | 夜间不变 | 夜间设计稿 | #0C6C4E 0% → #179849 54.73% | #0C6C4E / #179849 | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 1119:29951「Rectangle 3155」，首页夜间稿的绿卡返现左块）仍是 #0C6C4E → #128840，深绿彩色夜间不变 |
| 86 | `product-card.green-cashback-text` | #955931 | 夜间不变 | 对照表 | #955931 | {color.rank-gold.800} | 对照表（Figma J8ggVhfJYKHceGctw21hOo 7256:28010「配色方案及规范」）：#955931 → #955931（彩色夜间不变） |
| 87 | `product-card.image-badge-gradient-blue` | #3F72F2 18% → #265BE1 96% | 夜间不变 | 夜间设计稿 | #3F72F2 18% → #265BE1 96% | #3F72F2 / #265BE1 | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 509:45919「商品图-三」，夜间商卡组件库里的商品图角标）与白天相同；商品图在夜间不压暗（色板对比 7768:8360「商品图片蒙层」夜间 0%），图上的角标夜间不变 |
| 88 | `product-card.image-badge-gradient-green` | #01784C 2% → #015F42 86% | 夜间不变 | 夜间设计稿 | #01784C 2% → #015F42 86% | #01784C / #015F42 | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 509:45919「商品图-三」，夜间商卡组件库里的商品图角标）与白天相同；商品图在夜间不压暗（色板对比 7768:8360「商品图片蒙层」夜间 0%），图上的角标夜间不变 |
| 89 | `product-card.image-badge-shadow` | rgba(39,95,237,0.5)（0px 0px 模糊 0.5px 扩展 0px） | 夜间不变 | 夜间设计稿 | rgba(39,95,237,0.5)（0px 0px 模糊 0.5px 扩展 0px） | rgba(39,95,237,0.5) | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 509:45919「商品图-三」，夜间商卡组件库里的商品图角标）与白天相同；商品图在夜间不压暗（色板对比 7768:8360「商品图片蒙层」夜间 0%），图上的角标夜间不变 |
| 90 | `product-card.image-badge-text` | #FF4E15 | 夜间不变 | 夜间设计稿 | #FF4E15 | #FF4E15 | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 509:45919「商品图-三」，夜间商卡组件库里的商品图角标）与白天相同；商品图在夜间不压暗（色板对比 7768:8360「商品图片蒙层」夜间 0%），图上的角标夜间不变 |
| 91 | `product-card.image-badge-text-dark` | #333333 | 夜间不变 | 夜间设计稿 | #333333 | #333333 | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 509:45919「商品图-三」，夜间商卡组件库里的商品图角标）与白天相同；商品图在夜间不压暗（色板对比 7768:8360「商品图片蒙层」夜间 0%），图上的角标夜间不变 |
| 92 | `product-card.light-green-badge-bg` | #E6F8EC | 新增夜间取值 | 夜间设计稿 | #16301F | {color.bg.brand-subtle} | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 509:45909「Frame 42418」，夜间商卡的「五星」浅绿角标）是 #16301F，即对照表绿色浅底一行的夜间值，取语义颜色 背景·品牌浅底 的夜间值 |
| 93 | `product-card.order-count-text` | #B28E60 | 夜间不变 | 夜间设计稿 | #B28E60 | #B28E60 | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 509:39734「_下单促销位」，夜间商卡组件 509:39724 里的「2.1万人已下单」）仍是 #B28E60；色板对比 7768:8392「gold (yyy)」Primary #B28E60 → #B28E60。夜间不变 |
| 94 | `product-card.out-of-stock-dark-bg` | #333333 | 夜间不变 | 夜间设计稿 | #333333 | #333333 | 夜间设计稿：缺货胶囊画在商品图上，商品图在夜间不压暗（Figma J8ggVhfJYKHceGctw21hOo 7768:8360「Rectangle」「商品图片蒙层」夜间 0%；夜间商卡组件库的缺货遮罩 509:45924 与白天相同），夜间不变 |
| 95 | `product-card.out-of-stock-mask` | rgba(255,255,255,0.5) | 夜间不变 | 夜间设计稿 | rgba(255,255,255,0.5) | rgba(255,255,255,0.5) | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 509:45924「缺货商品-双」，夜间商卡组件库的缺货遮罩）仍是白色 50%，叠在不压暗的商品图上，夜间不变（色板对比 7768:8228 的白色 50% → #1F1F1F 50% 是页面上的半透明白底，不是商品图遮罩） |
| 96 | `product-card.out-of-stock-overlay-bg` | rgba(0,0,0,0.5) | 夜间不变 | 夜间设计稿 | rgba(0,0,0,0.5) | rgba(0,0,0,0.5) | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 509:45943「到货提醒=无」，夜间商卡组件库「补货中」胶囊）仍是黑色 50%，夜间不变 |
| 97 | `product-card.promo-text-border` | rgba(255,49,51,0.3) | 夜间不变 | 夜间设计稿 | rgba(255,49,51,0.3) | rgba(255,49,51,0.3) | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 509:39724「布局方式=双列商卡」，夜间商卡的促销信息框）描边仍是 #FF3333 30%，夜间不变 |
| 98 | `product-card.rank-banner-bg` | rgba(255,199,69,0.1) | 夜间不变 | 夜间设计稿 | rgba(255,199,69,0.1) | {color.yellow.400-a10} | 设计稿标注（Figma J8ggVhfJYKHceGctw21hOo 3128:27878「榜单背景色改为：#FFC745 10%（不区分白天、暗夜模式）」）：榜单背景色不区分白天、暗夜模式；夜间商卡组件 514:35435 同值。夜间不变 |
| 99 | `product-card.rank-tag-bg` | #F6EACE | 待确认 | 推不出 | #4D452D | {color.rank-gold.875} | 推不出：夜间商卡组件库里的复合标签位（Figma J8ggVhfJYKHceGctw21hOo 509:46057「_复合标签位」）榜单标签仍是浅色 #F6EACE，疯抢页的同款榜单标签（3758:14198）也只有白天稿。与标签文字成套，暂按疯抢页夜间屏的金色营销标签（3777:76557）取深金底 #4D452D（色板对比 7768:8408「gold (yyy)」Opacity 005 同值，与 #F6EACE 色差 5.07） |
| 100 | `product-card.rank-tag-text` | #955931 | 待确认 | 推不出 | #CEA066 | {color.rank-gold.550} | 推不出：榜单标签没有夜间稿（见 product-card.rank-tag-bg）。底暂取 #4D452D 之后，对照表的「#955931 → #955931 彩色不变」在上面对比度只有 1.70:1；按疯抢页夜间屏的金色营销标签（Figma J8ggVhfJYKHceGctw21hOo 3777:76557「标签/营销」）暂取浅金字 #CEA066，对比度约 4.01:1。疯抢页另有白底榜单标签的夜间稿（3764:24828：底换成卡片底 #1F1F1F，描边 #E3CA9E 与字 #AF8049 不变），照它把底换成 #1F1F1F、字 #955931 不变只有 2.94:1，没采用（darkSpecOverride：#955931 → #955931） |
| 101 | `product-card.tag-blue-bg` | #F2FAFF | 改引用语义 | — | #1A2B36 | 浅色改为 {color.status.info-subtle} | 浅色改引用语义颜色（解析值不变），夜间跟着语义颜色的夜间值（semantic/color.dark.json） |
| 102 | `product-card.tag-blue-border` | #B3E1FF | 改引用语义 | — | #146498 | 浅色改为 {color.status.info-border} | 浅色改引用语义颜色（解析值不变），夜间跟着语义颜色的夜间值（semantic/color.dark.json） |
| 103 | `product-card.tag-blue-text` | #33AFFF | 夜间不变 | 按规则推出 | #33AFFF | {color.blue.400} | 按规则推出：蓝色标签文字 #33AFFF 是饱和蓝，与对照表里的蓝 #009BFF 同为彩色，彩色夜间不变 |
| 104 | `product-card.tag-orange-bg` | #FFF8F2 | 新增夜间取值 | 对照表 | #392A1C | {color.orange.900} | 对照表（Figma J8ggVhfJYKHceGctw21hOo 7256:28010「配色方案及规范」）：#FFF8F2 → #392A1C。夜间商卡组件库的「买过」标签同值 |
| 105 | `product-card.tag-orange-border` | #FFD7B3 | 新增夜间取值 | 对照表 | #975415 | {color.orange.800} | 对照表（Figma J8ggVhfJYKHceGctw21hOo 7256:28010「配色方案及规范」）：#FFD7B3 → #975415 |
| 106 | `product-card.tag-orange-text` | #FF7A00 | 夜间不变 | 对照表 | #FF7A00 | {color.orange.500} | 对照表（Figma J8ggVhfJYKHceGctw21hOo 7256:28010「配色方案及规范」）：#FF7A00 → #FF7A00（彩色夜间不变） |
| 107 | `product-gallery.pill-bg` | rgba(0,0,0,0.35) | 夜间不变 | 夜间设计稿 | rgba(0,0,0,0.35) | rgba(0,0,0,0.35) | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 2835:7886「主图导航」，商详主图的锚点胶囊）仍是黑色 35%，夜间不变 |
| 108 | `product-gallery.pill-selected-bg` | rgba(0,0,0,0.4) | 夜间不变 | 夜间设计稿 | rgba(0,0,0,0.4) | rgba(0,0,0,0.4) | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 2835:7888「选中」，选中锚点）仍是黑色 40%，夜间不变 |
| 109 | `product-gallery.scrim-bottom` | rgba(0,41,27,0.4) | 夜间不变 | 夜间设计稿 | rgba(0,41,27,0.4) | rgba(0,41,27,0.4) | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 2835:7878「主图」，商详夜间稿的主图）上下压暗仍是 #00291B 60%、40%，叠在主图上，夜间不变 |
| 110 | `product-gallery.scrim-top` | rgba(0,41,27,0.6) | 夜间不变 | 夜间设计稿 | rgba(0,41,27,0.6) | rgba(0,41,27,0.6) | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 2835:7878「主图」，商详夜间稿的主图）上下压暗仍是 #00291B 60%、40%，叠在主图上，夜间不变 |
| 111 | `product-image-tag.bg-green` | #52C41A | 夜间不变 | 夜间设计稿 | #52C41A | #52C41A | 夜间设计稿：商品图标签画在商品图上，商品图在夜间不压暗（Figma J8ggVhfJYKHceGctw21hOo 7768:8360「Rectangle」「商品图片蒙层」夜间 0%；夜间商卡组件库的「商品图标签-单」509:45918 与白天相同），夜间不变。白底变体的白底要用固定白，不能用会变深的卡片底（D4 核对） |
| 112 | `product-image-tag.bg-orange` | #FF6B35 | 夜间不变 | 夜间设计稿 | #FF6B35 | #FF6B35 | 夜间设计稿：商品图标签画在商品图上，商品图在夜间不压暗（Figma J8ggVhfJYKHceGctw21hOo 7768:8360「Rectangle」「商品图片蒙层」夜间 0%；夜间商卡组件库的「商品图标签-单」509:45918 与白天相同），夜间不变。白底变体的白底要用固定白，不能用会变深的卡片底（D4 核对） |
| 113 | `product-image-tag.bg-pink` | #FF4D7E | 夜间不变 | 夜间设计稿 | #FF4D7E | #FF4D7E | 夜间设计稿：商品图标签画在商品图上，商品图在夜间不压暗（Figma J8ggVhfJYKHceGctw21hOo 7768:8360「Rectangle」「商品图片蒙层」夜间 0%；夜间商卡组件库的「商品图标签-单」509:45918 与白天相同），夜间不变。白底变体的白底要用固定白，不能用会变深的卡片底（D4 核对） |
| 114 | `product-image-tag.bg-yellow` | #FFBB33 | 夜间不变 | 夜间设计稿 | #FFBB33 | #FFBB33 | 夜间设计稿：商品图标签画在商品图上，商品图在夜间不压暗（Figma J8ggVhfJYKHceGctw21hOo 7768:8360「Rectangle」「商品图片蒙层」夜间 0%；夜间商卡组件库的「商品图标签-单」509:45918 与白天相同），夜间不变。白底变体的白底要用固定白，不能用会变深的卡片底（D4 核对） |
| 115 | `product-image-tag.border-gray` | #D9D9D9 | 夜间不变 | 夜间设计稿 | #D9D9D9 | #D9D9D9 | 夜间设计稿：商品图标签画在商品图上，商品图在夜间不压暗（Figma J8ggVhfJYKHceGctw21hOo 7768:8360「Rectangle」「商品图片蒙层」夜间 0%；夜间商卡组件库的「商品图标签-单」509:45918 与白天相同），夜间不变。白底变体的白底要用固定白，不能用会变深的卡片底（D4 核对） |
| 116 | `product-image-tag.border-red` | #FF4D4F | 夜间不变 | 夜间设计稿 | #FF4D4F | #FF4D4F | 夜间设计稿：商品图标签画在商品图上，商品图在夜间不压暗（Figma J8ggVhfJYKHceGctw21hOo 7768:8360「Rectangle」「商品图片蒙层」夜间 0%；夜间商卡组件库的「商品图标签-单」509:45918 与白天相同），夜间不变。白底变体的白底要用固定白，不能用会变深的卡片底（D4 核对） |
| 117 | `product-image-tag.text-gray` | #8C8C8C | 夜间不变 | 夜间设计稿 | #8C8C8C | #8C8C8C | 夜间设计稿：商品图标签画在商品图上，商品图在夜间不压暗（Figma J8ggVhfJYKHceGctw21hOo 7768:8360「Rectangle」「商品图片蒙层」夜间 0%；夜间商卡组件库的「商品图标签-单」509:45918 与白天相同），夜间不变。白底变体的白底要用固定白，不能用会变深的卡片底（D4 核对） |
| 118 | `product-image-tag.text-red` | #FF4D4F | 夜间不变 | 夜间设计稿 | #FF4D4F | #FF4D4F | 夜间设计稿：商品图标签画在商品图上，商品图在夜间不压暗（Figma J8ggVhfJYKHceGctw21hOo 7768:8360「Rectangle」「商品图片蒙层」夜间 0%；夜间商卡组件库的「商品图标签-单」509:45918 与白天相同），夜间不变。白底变体的白底要用固定白，不能用会变深的卡片底（D4 核对） |
| 119 | `product-main-image.dim-gradient-bottom` | rgba(0,41,27,0.6) 13.12% → rgba(0,41,27,0) 33.97% | 夜间不变 | 夜间设计稿 | rgba(0,41,27,0.6) 13.12% → rgba(0,41,27,0) 33.97% | rgba(0,41,27,0.6) / rgba(0,41,27,0) | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 2835:7878「主图」，商详夜间稿的主图）上下压暗渐变与白天相同，叠在主图上，夜间不变 |
| 120 | `product-main-image.dim-gradient-top` | rgba(0,41,27,0) 69.41% → rgba(0,41,27,0.4) 84.12% | 夜间不变 | 夜间设计稿 | rgba(0,41,27,0) 69.41% → rgba(0,41,27,0.4) 84.12% | rgba(0,41,27,0) / rgba(0,41,27,0.4) | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 2835:7878「主图」，商详夜间稿的主图）上下压暗渐变与白天相同，叠在主图上，夜间不变 |
| 121 | `product-summary.attribute-value-text` | #000000 | 新增夜间取值 | 对照表 | #FFFFFF | {color.white.1000} | 对照表（Figma J8ggVhfJYKHceGctw21hOo 7256:28010「配色方案及规范」）：#000000 → #FFFFFF |
| 122 | `profile-ad-row.indicator-track` | #E8F9EE | 待确认 | 推不出 | #16301F | {color.green.900} | 推不出：夜间稿里没有「我的」页（我的页的设计稿都是浅色）。导航点未选中段 #E8F9EE 与对照表绿色浅底 #EBF8F0 色差 2.01，刚超过 2，不能直接归到这一行；暂取这一行的夜间值 #16301F |
| 123 | `profile-header.action-bg` | #FFECBE 0% → #F1CE7C 100% | 夜间不变 | 夜间设计稿 | #FFECBE 0% → #F1CE7C 100% | {color.member-gold.50} / #F1CE7C | 夜间设计稿：同一种金色按钮（Figma J8ggVhfJYKHceGctw21hOo 4755:14980「button」，优惠券「去使用」#FFECBE → #F1CE7C）夜间不变，与规则「按钮填充色不变」一致 |
| 124 | `profile-header.action-color` | #55331D | 新增夜间取值 | 夜间设计稿 | #77553A | {color.rank-gold.825} | 夜间设计稿：金色按钮上的深棕文字在夜间是 #77553A（Figma J8ggVhfJYKHceGctw21hOo 4755:14981「去使用」；色板对比 7768:8526「Brown1」#55331D → #77553A 与本变量的白天取值相同） |
| 125 | `profile-header.bg-glow-fade` | rgba(255,255,255,0) | 夜间不变 | 按规则推出 | rgba(255,255,255,0) | rgba(255,255,255,0) | 按规则推出：页头的光晕渐隐终点是背景氛围层；对照表的规则「背景图叠加60%的黑色」由 D3 的背景压暗层统一实现，光晕颜色本身不变——夜间稿里同样的页头光晕（Figma J8ggVhfJYKHceGctw21hOo 3767:43131「背景」，购物车页头的绿、粉光晕）颜色没改，上面另叠 3767:43134 黑色 54%。夜间不变（实现时页头要列进 D3 的背景压暗清单） |
| 126 | `profile-header.bg-glow-green` | #E1FCEC | 夜间不变 | 按规则推出 | #E1FCEC | #E1FCEC | 按规则推出：页头的左上绿色光晕是背景氛围层；对照表的规则「背景图叠加60%的黑色」由 D3 的背景压暗层统一实现，光晕颜色本身不变——夜间稿里同样的页头光晕（Figma J8ggVhfJYKHceGctw21hOo 3767:43131「背景」，购物车页头的绿、粉光晕）颜色没改，上面另叠 3767:43134 黑色 54%。夜间不变（实现时页头要列进 D3 的背景压暗清单） |
| 127 | `profile-header.bg-glow-pink` | #FFE4E9 | 夜间不变 | 按规则推出 | #FFE4E9 | #FFE4E9 | 按规则推出：页头的右上粉色光晕是背景氛围层；对照表的规则「背景图叠加60%的黑色」由 D3 的背景压暗层统一实现，光晕颜色本身不变——夜间稿里同样的页头光晕（Figma J8ggVhfJYKHceGctw21hOo 3767:43131「背景」，购物车页头的绿、粉光晕）颜色没改，上面另叠 3767:43134 黑色 54%。夜间不变（实现时页头要列进 D3 的背景压暗清单） |
| 128 | `profile-header.status-color` | #FFE3A0 | 夜间不变 | 按规则推出 | #FFE3A0 | {color.member-gold.200} | 按规则推出：会员状态文字写在深色会员卡面（会员绿渐变）上，卡面不变，文字夜间不变 |
| 129 | `profile-header.subcard-bg` | rgba(254,255,228,0) 82% → rgba(205,255,207,0.8) 100% | 待确认 | 推不出 | rgba(254,255,228,0) 82% → rgba(205,255,207,0.8) 100% | rgba(254,255,228,0) / rgba(205,255,207,0.8) | 推不出：夜间稿里没有「我的」页；子卡底部的浅绿渐变叠在卡片底上，卡片底夜间变深后要不要保留这层浅绿等设计负责人定。暂保留浅色取值 |
| 130 | `profile-header.subcard-tag-bg` | #FFF4CB | 待确认 | 推不出 | rgba(138,101,15,0.4) | {color.yellow.800-a40} | 推不出：夜间稿里没有「我的」页。白天取值 #FFF4CB 与色板对比优惠券一组（Figma J8ggVhfJYKHceGctw21hOo 7768:8512「Rectangle」「yellow-opacity02」）的白天取值相同，先取这一行的夜间值 #8A650F 40%（优惠券夜间稿 4755:15039 里「可叠加」标签底同值）；这一行属于优惠券组，用在低价爆品标签上是否适用待定 |
| 131 | `profile-header.subcard-tag-color` | #955931 | 待确认 | 推不出 | #DCD3B7 | {color.rank-gold.250} | 推不出：与标签底成套（见 profile-header.subcard-tag-bg）。底暂取 #8A650F 40% 之后，对照表的「#955931 → #955931 彩色不变」在上面只有约 1.94:1；按优惠券夜间稿同款标签的字（Figma J8ggVhfJYKHceGctw21hOo 4755:15039「coupon」「可叠加」字 #DCD3B7，色板对比 7768:8534「Brown2」#955931 → #DCD3B7）暂取 #DCD3B7，对比度约 7.27:1（darkSpecOverride：#955931 → #955931） |
| 132 | `profile-order-belt.tracking-bg` | #FAFAFC | 新增夜间取值 | 按规则推出 | #272727 | {color.neutral.825} | 按规则推出：订单跟踪卡底 #FAFAFC 是卡片里的浅灰块，夜间稿里同样的 #FAFAFC 浅灰块都是 #272727（Figma J8ggVhfJYKHceGctw21hOo 2835:8345「Frame 1312321598」，商详问答卡片；2835:8241 配料卡同值） |
| 133 | `promo-bar.discount-bg` | #FF5F5F | 新增夜间取值 | 夜间设计稿 | #FF3133 | {color.red.500} | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 1017:4635「标签/标题」，商详夜间稿 Dark2 促销栏的「满折」标签）是 #FF3133；成对的白天/夜间稿 3722:5814 → 3722:6269 也是同一标签换成 #FF3133 |
| 134 | `promo-bar.gold-chip-bg` | #FFF9E8 | 新增夜间取值 | 夜间设计稿 | #4D452D | {color.rank-gold.875} | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 7768:8408「Rectangle」，色板对比「gold (yyy)」Opacity 005 #FFF9E8 → #4D452D，与本变量白天取值相同）；提单页夜间稿 6105:6064 的金色气泡底同值。色板对比里另有「新品(cjx)」一组 7768:8574 把 #FFF9E8 给成 #3D362D，商详一组优先 |
| 135 | `promo-bar.gold-chip-border` | #E3CA9E | 新增夜间取值 | 对照表 | #735520 | {color.rank-gold.850} | 对照表（Figma J8ggVhfJYKHceGctw21hOo 7256:28010「配色方案及规范」）：#E3CA9E → #735520。色板对比 7768:8400「gold (yyy)」把 #E3CA9E 给成 #7B5A1F，与对照表不一致，按对照表取，列入报告疑虑。反向证据：夜间稿里 4 处深金标签（6105:6064、3777:76557、3777:66965、4953:44772）的描边都是 #7B5A1F，与色板对比 7768:8400「gold (yyy)」一致，与对照表的 #735520 色差 ΔE2000 2.38；按裁定先取对照表，交设计负责人定 |
| 136 | `promo-bar.gold-chip-text` | #955931 | 新增夜间取值 | 夜间设计稿 | #CEA066 | {color.rank-gold.550} | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 3777:76557「标签/营销」，疯抢页夜间屏的金色营销标签：底 #4D452D、描边 #7B5A1F、字 #CEA066；4953:44772 同值）取浅金字 #CEA066。白天同一类标签的底 #FFF9E8、描边 #E3CA9E 与本组件相同，字是 #B28E60（本组件 #955931）；按对照表「#955931 → #955931 彩色不变」，字放在变深的金底 #4D452D 上对比度只有 1.70:1，按夜间稿取 #CEA066 后约 4.01:1（darkSpecOverride：#955931 → #955931） |
| 137 | `promo-bar.red-chip-bg` | #FFF5F5 | 改引用语义 | — | #352020 | 浅色改为 {color.status.error-subtle} | 浅色改引用语义颜色（解析值不变），夜间跟着语义颜色的夜间值（semantic/color.dark.json） |
| 138 | `promo-bar.red-chip-border` | #FFC1C2 | 改引用语义 | — | #812425 | 浅色改为 {color.status.error-border} | 浅色改引用语义颜色（解析值不变），夜间跟着语义颜色的夜间值（semantic/color.dark.json） |
| 139 | `promo-bar.surge-bg` | #FFEFC8 0% → #FFE19E 100% | 待确认 | 推不出 | #4D452D 0% → #4D452D 100% | {color.rank-gold.875} / {color.rank-gold.875} | 推不出：商详夜间稿的膨胀券（Figma J8ggVhfJYKHceGctw21hOo 2835:11924「膨胀券」）仍是浅色，没有改。为了与同一栏的金色券（promo-bar.gold-chip-*）一致、底与字成套，两个色标暂取金色浅底的夜间值 #4D452D（色板对比 7768:8408「gold (yyy)」Opacity 005；疯抢页夜间稿 3777:76557 的金色标签底同值） |
| 140 | `promo-bar.surge-border` | #E3CA9E | 新增夜间取值 | 对照表 | #735520 | {color.rank-gold.850} | 对照表（Figma J8ggVhfJYKHceGctw21hOo 7256:28010「配色方案及规范」）：#E3CA9E → #735520。反向证据：夜间稿里 4 处深金标签（6105:6064、3777:76557、3777:66965、4953:44772）的描边都是 #7B5A1F，与色板对比 7768:8400「gold (yyy)」一致，与对照表的 #735520 色差 ΔE2000 2.38；按裁定先取对照表，交设计负责人定 |
| 141 | `promo-bar.surge-text` | #955931 | 待确认 | 推不出 | #CEA066 | {color.rank-gold.550} | 推不出：膨胀券没有夜间稿（见 promo-bar.surge-bg）。底暂取 #4D452D 之后，对照表的「#955931 → #955931 彩色不变」在上面对比度只有 1.70:1；按同一栏金色券的夜间稿（Figma J8ggVhfJYKHceGctw21hOo 3777:76557「标签/营销」）暂取浅金字 #CEA066，对比度约 4.01:1（darkSpecOverride：#955931 → #955931） |
| 142 | `promo-bar.top-tag-bg` | #ECDEC8 0% → #BD9C72 55% → #BD9C72 100% | 夜间不变 | 夜间设计稿 | #ECDEC8 0% → #BD9C72 55% → #BD9C72 100% | #ECDEC8 / #BD9C72 / #BD9C72 | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 2835:8159「TOP标签」，商详夜间稿促销栏的 TOP 标签）仍是金色渐变，夜间不变 |
| 143 | `promo-bar.top-tag-text` | #FFF9E8 | 待确认 | 推不出 | #FFF9E8 | {color.rank-gold.50} | 推不出：夜间稿（Figma J8ggVhfJYKHceGctw21hOo 2835:8159「TOP标签」，商详促销栏的 TOP 标签）与白天相同；TOP 字样 #FFF9E8 与金色渐变底的对比度只有 1.26–2.45:1（白天也是，夜间没有变差），低于 3:1，请设计负责人确认要不要调。暂保留浅色取值 |
| 144 | `quality-traceability.card-bg-gradient-1` | rgba(255,255,255,0.4) | 待确认 | 推不出 | rgba(255,255,255,0.4) | rgba(255,255,255,0.4) | 推不出：夜间稿里没有品控溯源楼层；卡片上叠的白色 40% 在夜间会把底色提亮，要不要保留等设计负责人定。暂保留浅色取值 |
| 145 | `quality-traceability.card-bg-gradient-2` | #ECFEF3 31.84% → #D9F9E5 101.68% | 待确认 | 推不出 | #16301F 31.84% → #16301F 101.68% | {color.green.900} / {color.green.900} | 推不出：夜间稿里没有品控溯源楼层。浅绿底 #ECFEF3 → #D9F9E5 暂按对照表绿色浅底一行（#EBF8F0 → #16301F，两个色标与它的色差 2.46、7.69）两个色标都取 #16301F |
| 146 | `quality-traceability.card-border-color` | #FFFFFF | 待确认 | 推不出 | #1F1F1F | {color.bg.card} | 推不出：夜间稿里没有品控溯源楼层。卡片的白色内描边在白天与卡片底同色，暂取商卡背景的夜间值 #1F1F1F |
| 147 | `quality-traceability.timeline-dot-color` | #21CC46 | 夜间不变 | 按规则推出 | #21CC46 | #21CC46 | 按规则推出：时间轴节点的饱和绿，彩色夜间不变（由整屏 16% 黑蒙层统一压暗） |
| 148 | `quality-traceability.title-gradient-base` | #007B40 0% → #00924C 100% | 夜间不变 | 按规则推出 | #007B40 0% → #00924C 100% | #007B40 / #00924C | 按规则推出：标题文字的深绿渐变，色标都是饱和深绿，彩色夜间不变 |
| 149 | `quality-traceability.title-gradient-overlay` | rgba(0,0,0,0.6) | 夜间不变 | 按规则推出 | rgba(0,0,0,0.6) | rgba(0,0,0,0.6) | 按规则推出：标题文字用「深绿渐变上叠黑色 60%」做出的深绿字，彩色夜间不变（底下的深绿渐变不变），叠加层夜间不变 |
| 150 | `quantity-control.disabled-fill` | #CCCCCC | 夜间不变 | 按规则推出 | #CCCCCC | {color.neutral.200} | 按规则推出：加号到达上限时的灰色实心填充，与购物车按钮「不可选中」同值同语义；对照表的规则「按钮填充色不变」，夜间稿里不可选中的加购按钮也仍是 #CCCCCC（Figma J8ggVhfJYKHceGctw21hOo 560:44862「Button/购物车」）。夜间不变（darkSpecOverride：#CCCCCC → #515151） |
| 151 | `review-area.green-tag-bg` | #E8F9EE | 待确认 | 推不出 | #16301F | {color.green.900} | 推不出：商详夜间稿的评价标签（Figma J8ggVhfJYKHceGctw21hOo 2835:8323「标签」）仍是浅绿 #E8F9EE，像是没有改。#E8F9EE 与对照表绿色浅底 #EBF8F0 色差 2.01，刚超过 2；暂取这一行的夜间值 #16301F |
| 152 | `review-area.orange-tag-bg` | #FEF2E5 | 待确认 | 推不出 | #392A1C | {color.orange.900} | 推不出：商详夜间稿的评价标签（Figma J8ggVhfJYKHceGctw21hOo 2835:8324「标签」）仍是浅橙 #FEF2E5，同一帧别的浅色块都改了，像是没有改。暂按对照表橙色浅底一行（#FFF8F2 → #392A1C，色差 3.41）取 #392A1C |
| 153 | `review-area.orange-tag-text` | #BE7022 | 夜间不变 | 按规则推出 | #BE7022 | #BE7022 | 按规则推出：橙色标签文字 #BE7022 是彩色，彩色夜间不变（商详夜间稿 2835:8324 的标签文字同值） |
| 154 | `review-area.review-card-fade-gradient` | #FAFAFC 20% → rgba(250,250,252,0) 100% | 新增夜间取值 | 夜间设计稿 | #272727 20% → rgba(39,39,39,0) 100% | {color.neutral.825} / {color.neutral.825-a0} | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 2835:8314「评价文案」，商详评价卡渐隐底）是 #272727 → #272727 透明（白天 #FAFAFC → #FAFAFC 透明）；色标位置沿用浅色 |
| 155 | `search-bar.btn-bg` | #2F2D30 | 夜间不变 | 夜间设计稿 | #2F2D30 | #2F2D30 | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 1119:29968「搜索按钮」，首页夜间稿的搜索按钮）仍是 #2F2D30，与规则「按钮填充色不变」一致，夜间不变 |
| 156 | `search-bar.divider-bg` | #CCCCCC | 新增夜间取值 | 按规则推出 | #2D2D2D | {color.border.default} | 按规则推出：扫码与输入区之间的分隔线，对照表的规则「所有分割线在暗黑模式下都替换为6号色」，取 #2D2D2D（与描边·默认的夜间值相同）。首页夜间稿（Figma J8ggVhfJYKHceGctw21hOo 1119:29967「Vector」）里这条线仍是 #CCCCCC 80%，与白天相同，像是没有改（darkSpecOverride：#CCCCCC → #515151） |
| 157 | `secondary-template.header-backdrop` | #00B740 62% → #F5F5F5 98% | 改引用语义 | — | #00B740 62% → #0C0C0C 98% | 浅色改为 {color.brand.default} / {color.bg.page} | 浅色改引用语义颜色（解析值不变），夜间跟着语义颜色的夜间值（semantic/color.dark.json） |
| 158 | `select-button.disabled-fill` | #F4F4F5 | 新增夜间取值 | 按规则推出 | #0C0C0C | {color.neutral.950} | 按规则推出：#F4F4F5 与对照表「页面背景」#F5F5F5 色差 0.57（小于 2）归到这一行，取它的夜间值 #0C0C0C（color.neutral.950）；分类页夜间稿的规格选择弹层里不可选的规格块也是 #0C0C0C（Figma J8ggVhfJYKHceGctw21hOo 2102:33453「底部弹框」） |
| 159 | `select-button.disabled-stroke` | #EAEAEB | 新增夜间取值 | 按规则推出 | #2D2D2D | {color.border.default} | 按规则推出：#EAEAEB 与对照表「分割线」#EDEDED 色差 0.83（小于 2）归到这一行，取它的夜间值 #2D2D2D（语义颜色 描边·默认 的夜间值） |
| 160 | `select-button.gold-fill` | #EFD573 | 夜间不变 | 按规则推出 | #EFD573 | #EFD573 | 按规则推出：绿卡类型的金色实心填充 #EFD573 是彩色，按钮填充色不变、彩色夜间不变 |
| 161 | `select-button.gold-unselected-fill` | #FFF1BF | 待确认 | 推不出 | #FFF1BF | #FFF1BF | 推不出：夜间稿里没有绿卡类型的选择按钮。浅金底 #FFF1BF 与色板对比优惠券一组 7768:8512「yellow-opacity02」#FFF4CB（→ #8A650F 40%）色差 2.41，是否适用待定；暂保留浅色取值 |
| 162 | `select-button.unselected-stroke` | #CCCCCC | 新增夜间取值 | 对照表 | #515151 | {color.neutral.675} | 对照表（Figma J8ggVhfJYKHceGctw21hOo 7256:28010「配色方案及规范」）：#CCCCCC → #515151 |
| 163 | `service-bar.delivery-badge-bg` | #F2FAFF | 改引用语义 | — | #1A2B36 | 浅色改为 {color.status.info-subtle} | 浅色改引用语义颜色（解析值不变），夜间跟着语义颜色的夜间值（semantic/color.dark.json） |
| 164 | `service-bar.delivery-badge-border` | #B3E1FF | 改引用语义 | — | #146498 | 浅色改为 {color.status.info-border} | 浅色改引用语义颜色（解析值不变），夜间跟着语义颜色的夜间值（semantic/color.dark.json） |
| 165 | `service-bar.delivery-badge-text` | #33AFFF | 夜间不变 | 按规则推出 | #33AFFF | {color.blue.400} | 按规则推出：蓝色标签文字 #33AFFF 是饱和蓝，与对照表里的蓝 #009BFF 同为彩色，彩色夜间不变 |
| 166 | `soul-recipe.chip-bg` | #FFDBB4 | 夜间不变 | 夜间设计稿 | #FFDBB4 | #FFDBB4 | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 2835:8355「推荐做法」，商详夜间稿的灵魂菜谱）：2835:8370「榜单横幅」灵魂食材芯片底仍是 #FFDBB4；这些都画在封面图上，夜间不变 |
| 167 | `soul-recipe.chip-label-text` | #763900 | 夜间不变 | 夜间设计稿 | #763900 | #763900 | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 2835:8355「推荐做法」，商详夜间稿的灵魂菜谱）：2835:8370 芯片文字仍是 #763900；这些都画在封面图上，夜间不变 |
| 168 | `soul-recipe.cover-dim-gradient` | rgba(0,0,0,0) 50% → rgba(0,0,0,0.3) 100% | 夜间不变 | 夜间设计稿 | rgba(0,0,0,0) 50% → rgba(0,0,0,0.3) 100% | rgba(0,0,0,0) / rgba(0,0,0,0.3) | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 2835:8355「推荐做法」，商详夜间稿的灵魂菜谱）：封面图上的压暗渐变不变；这些都画在封面图上，夜间不变 |
| 169 | `soul-recipe.cover-text-shadow` | #C14500（0px 2px 模糊 0px 扩展 0px） | 夜间不变 | 夜间设计稿 | #C14500（0px 2px 模糊 0px 扩展 0px） | #C14500 | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 2835:8355「推荐做法」，商详夜间稿的灵魂菜谱）：2835:8376 封面艺术字投影仍是 #C14500；这些都画在封面图上，夜间不变 |
| 170 | `soul-recipe.description-text` | #FFF4CB | 夜间不变 | 夜间设计稿 | #FFF4CB | #FFF4CB | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 2835:8355「推荐做法」，商详夜间稿的灵魂菜谱）：2835:8375 引语仍是 #FFF4CB；这些都画在封面图上，夜间不变 |
| 171 | `soul-recipe.image-stroke` | #FFEAD3 | 夜间不变 | 夜间设计稿 | #FFEAD3 | #FFEAD3 | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 2835:8355「推荐做法」，商详夜间稿的灵魂菜谱）：2835:8368 配图描边仍是 #FFEAD3 起；这些都画在封面图上，夜间不变 |
| 172 | `soul-recipe.ingredient-bar-gradient` | rgba(0,0,0,0.58) 0.24% → rgba(0,0,0,0.05) 99.6% | 夜间不变 | 夜间设计稿 | rgba(0,0,0,0.58) 0.24% → rgba(0,0,0,0.05) 99.6% | rgba(0,0,0,0.58) / rgba(0,0,0,0.05) | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 2835:8355「推荐做法」，商详夜间稿的灵魂菜谱）：2835:8367 灵魂食材条仍是黑色 58% → 5%；这些都画在封面图上，夜间不变 |
| 173 | `soul-recipe.quote-text-shadow` | rgba(0,0,0,0.3)（0px 0px 模糊 4px 扩展 0px） | 夜间不变 | 夜间设计稿 | rgba(0,0,0,0.3)（0px 0px 模糊 4px 扩展 0px） | rgba(0,0,0,0.3) | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 2835:8355「推荐做法」，商详夜间稿的灵魂菜谱）：2835:8375 引语投影仍是黑色 30%；这些都画在封面图上，夜间不变 |
| 174 | `status-bar.pill-bg` | #000000 | 夜间不变 | 按规则推出 | #000000 | {color.neutral.1000} | 按规则推出：灵动岛是硬件区域，固定纯黑，不随主题切换，夜间不变（darkSpecOverride：#000000 → #FFFFFF） |
| 175 | `stepper.box-bg` | #F7F7F7 | 新增夜间取值 | 夜间设计稿 | #0C0C0C | {color.neutral.950} | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 7768:8208「Rectangle」，色板对比「7 Black4%-回答气泡」#F7F7F7 → #0C0C0C，与本变量白天取值相同）；分类页夜间稿的步进器数字框（Figma J8ggVhfJYKHceGctw21hOo 2102:33453「底部弹框」 里的步进器）也是 #0C0C0C（color.neutral.950） |
| 176 | `stepper.cell-border` | #EBEBEB | 新增夜间取值 | 按规则推出 | #2D2D2D | {color.border.default} | 按规则推出：#EBEBEB 与对照表「分割线」#EDEDED 色差 0.42（小于 2）归到这一行，取它的夜间值 #2D2D2D（语义颜色 描边·默认 的夜间值） |
| 177 | `swiper.indicator-active-dot-color` | #FFFFFF | 夜间不变 | 按规则推出 | #FFFFFF | {color.white.1000} | 按规则推出：轮播选中点叠在照片上，同 swiper.indicator-dot-color，夜间不变（darkSpecOverride：#FFFFFF → #1F1F1F） |
| 178 | `swiper.indicator-dot-color` | rgba(255,255,255,0.35) | 夜间不变 | 按规则推出 | rgba(255,255,255,0.35) | {color.white.1000-a35} | 按规则推出：轮播指示点叠在照片上（首页头图、商品主图），照片在夜间不压暗（色板对比 7768:8360「商品图片蒙层」夜间 0%），白色半透明点夜间不变 |
| 179 | `switch.thumb-shadow` | 0px 2px 4px 0px rgba(0,0,0,0.08), 0px 4px 24px 0px rgba(0,0,0,0.08) | 夜间不变 | 按规则推出 | 0px 2px 4px 0px rgba(0,0,0,0.08), 0px 4px 24px 0px rgba(0,0,0,0.08) | 0px 2px 4px 0px rgba(0,0,0,0.08), 0px 4px 24px 0px rgba(0,0,0,0.08) | 按规则推出：滑块两层黑色投影叠在更深的夜间底上自然变淡，夜间稿里同类投影都保持原值（Figma J8ggVhfJYKHceGctw21hOo 2315:25794「Toggle」，深色模式开关页夜间屏的圆钮投影与白天相同）。夜间不变 |
| 180 | `switch.track-off` | #E8E8EA | 新增夜间取值 | 夜间设计稿 | #515151 | {color.neutral.675} | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 892:32296「开关」，提单页夜间稿里关闭状态的开关）轨道是 #515151、圆钮白色 |
| 181 | `tabs.vertical-inactive-bg` | #F3F3F3 | 新增夜间取值 | 夜间设计稿 | #0C0C0C | {color.bg.page} | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 514:43114「bg」，分类页夜间稿的二级导航底）是 #0C0C0C，选中项 514:43123 是 #1F1F1F；#F3F3F3 与对照表「页面背景」#F5F5F5 色差 0.41，夜间值也一致。取语义颜色 背景·页面 的夜间值 |
| 182 | `tag.bg-blue-subtle` | #F2FAFF | 改引用语义 | — | #1A2B36 | 浅色改为 {color.status.info-subtle} | 浅色改引用语义颜色（解析值不变），夜间跟着语义颜色的夜间值（semantic/color.dark.json） |
| 183 | `tag.bg-red-subtle` | #FFF5F5 | 改引用语义 | — | #352020 | 浅色改为 {color.status.error-subtle} | 浅色改引用语义颜色（解析值不变），夜间跟着语义颜色的夜间值（semantic/color.dark.json） |
| 184 | `title-tag.color.baby` | #FE6999 | 夜间不变 | 按规则推出 | #FE6999 | #FE6999 | 按规则推出：标题前标签的饱和粉底，彩色夜间不变（夜间稿里没有这一类型） |
| 185 | `title-tag.color.brand-darkred` | #EA333E | 夜间不变 | 夜间设计稿 | #EA333E | #EA333E | 夜间设计稿：购物车夜间稿的商卡「业务标签」（Figma J8ggVhfJYKHceGctw21hOo 3767:43130「全场景」里的美麒麟标签）仍是 #EA333E，彩色夜间不变 |
| 186 | `title-tag.color.frenzy` | #FC5455 | 新增夜间取值 | 夜间设计稿 | #FF3133 | {color.red.500} | 夜间设计稿（Figma J8ggVhfJYKHceGctw21hOo 3722:6269「标签/标题」，成对的商详白天/夜间稿：白天 3722:5814 是 #FC5455，夜间是 #FF3133）；夜间商卡组件 509:39724 的标题前标签同为 #FF3133 |
| 187 | `title-tag.color.select` | #C9A856 | 夜间不变 | 按规则推出 | #C9A856 | #C9A856 | 按规则推出：标题前标签的金色底，彩色夜间不变（夜间稿里没有这一类型） |
| 188 | `title-tag.color.trend` | #FF8A00 | 夜间不变 | 按规则推出 | #FF8A00 | #FF8A00 | 按规则推出：标题前标签的饱和橙底，彩色夜间不变（夜间稿里没有这一类型） |
| 189 | `title-tag.gradient.new` | #9DFF4C 0% → #CBF529 100% | 夜间不变 | 按规则推出 | #9DFF4C 0% → #CBF529 100% | #9DFF4C / #CBF529 | 按规则推出：新品标签的黄绿渐变，色标都是饱和色，彩色夜间不变（夜间稿里没有这一类型） |
| 190 | `toast.bg` | rgba(0, 0, 0, 0.8) | 待确认 | 推不出 | rgba(0, 0, 0, 0.8) | rgba(0, 0, 0, 0.8) | 推不出：夜间稿里没有轻提示；黑色 80% 本身是深色气泡，叠在夜间页面上与页面底对比变弱，要不要换成卡片底等设计负责人定。暂保留浅色取值 |
| 191 | `today-frenzy.brand-text-color` | #808080 | 改引用语义 | — | #999999 | 浅色改为 {color.text.tertiary} | 浅色改引用语义颜色（解析值不变），夜间跟着语义颜色的夜间值（semantic/color.dark.json） |
| 192 | `today-frenzy.countdown-digit-bg` | #FF7A7A 6% → #FF3133 100% | 夜间不变 | 按规则推出 | #FF7A7A 6% → #FF3133 100% | #FF7A7A / {color.red.500} | 按规则推出：倒计时数字框的红色渐变底，色标都是饱和红，彩色夜间不变 |
| 193 | `today-frenzy.module-bg-base` | #FFFFFF | 改引用语义 | — | #1F1F1F | 浅色改为 {color.bg.card} | 浅色改引用语义颜色（解析值不变），夜间跟着语义颜色的夜间值（semantic/color.dark.json） |
| 194 | `today-frenzy.module-bg-fade` | #FFD8D8 6% → rgba(255,255,255,0) 27% | 待确认 | 推不出 | #352020 6% → rgba(39,39,39,0) 27% | {color.red.950} / {color.neutral.825-a0} | 推不出：首页夜间稿的今日疯抢模块（Figma J8ggVhfJYKHceGctw21hOo 1119:29568「今日疯抢」）仍是白底加粉色渐隐，没有改。模块底已改引用卡片底（夜间 #1F1F1F），渐隐若保留浅粉会在深底上留一条粉带；与模块底成套，粉色 #FFD8D8 暂按用途取对照表红色浅底一行的夜间值 #352020（#FFD8D8 与 #FFF5F5 色差 10.96、与红色描边 #FFC1C2 6.87），渐隐终点取透明（#272727 透明度 0；CSS 渐变按预乘透明度插值，终点的颜色不影响效果） |
| 195 | `today-frenzy.original-price-text` | #C0C0C0 | 新增夜间取值 | 按规则推出 | #5C5C5C | {color.text.disabled} | 按规则推出：划线原价文字。色板对比把 #B3B3B3 叫「划线价文字」（7768:8176 一行），对照表 #B3B3B3 → #5C5C5C；#C0C0C0 与 #B3B3B3 色差 3.46、与 #CCCCCC 3.01，按用途归到划线价一行，取语义颜色 文字·禁用 的夜间值 #5C5C5C |
| 196 | `today-frenzy.separator-color` | #1A1A1A | 改引用语义 | — | #F9F9F9 | 浅色改为 {color.text.primary} | 浅色改引用语义颜色（解析值不变），夜间跟着语义颜色的夜间值（semantic/color.dark.json） |
| 197 | `today-frenzy.subtitle-text-color` | #808080 | 改引用语义 | — | #999999 | 浅色改为 {color.text.tertiary} | 浅色改引用语义颜色（解析值不变），夜间跟着语义颜色的夜间值（semantic/color.dark.json） |

## 4. 新登记的暗色原始色（15 个）

夜间设计稿里的新取值按原值登记（与 D1 同一规则：插在两档之间取中间档；带透明度的按 `<色相>.<色阶>-a<透明度>` 命名，底色另登一档）。
说明写 Figma 节点、与最近原始色的色差（`tools/figma/test/dark-palette.test.ts` 复算）、治理项 `tokens.darkPalette`、`provisional: true`。

| 原始色 | 取值 | 依据（夜间稿） | 最近的原始色与色差 |
|---|---|---|---|
| `color.neutral.825` | `#272727` | 商详卡片里的浅灰块 2835:8345 等（白天 `#FAFAFC`） | neutral.800，1.90（小于 2，按原值登记、不复用） |
| `color.neutral.825-a0` | `rgba(39,39,39,0)` | 商详渐隐终点 2835:8289、2835:8314 | — |
| `color.member-gold.250` | `#F3DB98` | 色板对比「会员金-2」7768:8380、优惠券印章 4755:15008 | member-gold.200，2.27 |
| `color.rank-gold.825` | `#77553A` | 色板对比 Brown1 7768:8526 / Brown4 7768:8550、金色按钮文字 4755:14981 | rank-gold.800，8.13 |
| `color.rank-gold.860` / `-a30` | `#5E4D25` / 30% | 会员券面额区 4755:14955 | rank-gold.865，1.65（小于 2，按原值登记） |
| `color.rank-gold.865` / `-a30` | `#5A4C28` / 30% | 同上 | rank-gold.860，1.65（同上） |
| `color.rank-gold.875` | `#4D452D` | 色板对比 gold (yyy) Opacity 005 7768:8408、提单页金色气泡 6105:6064 | rank-gold.865，5.10 |
| `color.red.350` / `-a8` | `#E89797` / 8% | 普通券面额区 4755:15485 | red.300，4.04 |
| `color.red.450` | `#FF3A27` | 「立即膨胀」按钮 4755:14977 | red.500，3.47 |
| `color.red.600` / `-a8` | `#BA5A5A` / 8% | 普通券面额区 4755:15485 | red.800，12.91 |
| `color.orange.350` | `#FFB95F` | 「立即膨胀」按钮 4755:14977 | orange.300，5.98 |

`rank-gold.860`、`865`、`red.350`、`600` 四档只作为带透明度原始色的底色登记，本身没有被引用（命名规范要求透明色挂在一个色阶上）。
新档位插进来之后，D1 的三个原始色的最近原始色变了，说明随之更新：`neutral.800`（→ neutral.825，1.90，小于 2，补写「按原值登记、不复用」）、
`blue.950`（→ neutral.825，8.56）、`rank-gold.850`（→ rank-gold.860，6.31）。各色相色阶仍由浅到深单调（`dark-mode.test.ts`）。

## 5. 构建与产物

`packages/tokens/scripts/build.ts` 没有改：D1 的模式机制已经能处理组件层的 `<组件>.dark.json`（取值与浅色比较，变了才记 `modes.dark`），
引用语义颜色的组件值在夜间解析成语义颜色的夜间值。

| 产物 | 结果 |
|---|---|
| tokens.css `:root` 块 | 与 D2 之前逐字节相同（40,860 字节） |
| tokens.css 组件与语义深色块 / 跟随系统块 / 显式浅色块 | 22 行 → 102 行（多出组件值 80 行）；文档站深色块不变 |
| theme.css、docs-cjk-fonts.css | 逐字节相同 |
| primitives.css | 只新增 15 行 |
| tokens.json / index.js / index.d.ts | 新增 15 个原始色；组件值多了 `modes`；改引用语义的 19 个说明各加一句 |
| Figma 回写 component.json / composite.json | 改引用语义的 `$value` 写成别名（解析值不变），夜间变了的带 `modes`；primitive.json 新增 15 个 |

结构性守卫（D1 的 `dark-mode.test.ts`）：把语义与组件层的全部 `*.dark.json` 去掉再构建，`:root` 块、文档站深色块、primitives.css、theme.css、
Figma 回写（去掉 `modes`）都与真实构建逐字节相同。286 张浅色截图基准一张没变（ui、biz、blocks 浏览器测试全部通过，`git status` 没有改动的 png，没有留下失败截图）。

**导出体积**（`export-bytes.md`）：同一份代码先换上 D2 之前的 `packages/tokens/dist` 跑一次 `pnpm export`、再换回本次产物跑一次，逐页比字节：
7 个页面每页都多 **10,539 字节**（tokens.css 多 11,908 字节，组件值 80 行各进三块）。

| 页面 | D2 之后 | 余量 |
|---|---|---|
| home.html | 2,277,885 字节（2224 KB） | 28,982 字节（28 KB，D2 之前 39 KB） |
| category.html | 1,586,330 字节（1549 KB） | 703 KB |
| product-detail.html | 1,146,986 字节（1120 KB） | 1132 KB |
| profile.html | 1,083,748 字节（1058 KB） | 1194 KB |
| order-detail.html | 932,122 字节（910 KB） | 1342 KB |
| cart.html | 893,074 字节（872 KB） | 1380 KB |
| checkout.html | 640,086 字节（625 KB） | 1627 KB |

首屏预算（`apps/docs/test/build-lazy.test.ts`）通过（只计首屏 JS，tokens.css 不在其中）。

## 6. 治理（阶段 6）

- `tools/governance/src/seeds-phase6.ts`：依据多一种 `design`（夜间设计稿）。`tokens.darkPalette` 的 detail 增加「按夜间设计稿取夜间值的组件值（77 个）」一节，
  按对照表的一节写明语义颜色 32、组件值 16；按夜间稿取、白天取值又在对照表里的，行尾写「（对照表有 X，按夜间稿没照它取）」。摘要写 31 个新原始色（D1 16、D2 15，
  带透明度 5 个）与按夜间稿取的 77 个。`tokens.darkDerived` 摘要分开写语义颜色（按规则推出 12、推不出 7）与组件值（按规则推出 48、推不出 35），
  单独点出按用途故意没照表取的语义颜色 3 条与组件值 8 条，并说明组件值推不出的处理。
- 用 CLI 写入：`pnpm governance seed --phase 6`（两项的 summary、detail、digest 变了）、`pnpm governance seed --phase 1`（新原始色都标暂定，
  `tokens.provisional` 名单 837 → 852，只有这一项变了）。`pnpm governance check --phase 0..6`：阶段 0–3 是原有的待确认项，4、5 没有，6 是 2 条，
  没有漂移提示（`governance-check.txt`）；`tools/governance/test/repo-drift.test.ts` 通过。

## 7. 测试

### 新增

| 文件 | 用例 | 内容 |
|---|---|---|
| `packages/tokens/test/dark-components.test.ts` | 13 | 195 个浅色解析值与 D2 之前逐条相同（`test/fixtures/component-colors-light.json`，取自 `50ee73bf` 的产物）；引用语义与写夜间取值二者只居其一；改引用的 19 个与夜间解析值；`.dark.json` 只写颜色类组件值、路径与类型对得上、渐变色标位置与阴影其余字段不变；夜间不变/暂保留浅色的说明，变了的不写死颜色；依据计数（16/77/48/35）与暂定；spec 逐色对照表；design 写节点、rule 写规则、unresolved 写推不出；`darkSpecOverride` 名单（9 条）；处理方式计数（19/50/91/35）；夜间变了的 80 个进深色块与显式浅色块；15 个新原始色的取值、标签、出处 |
| `packages/tokens/test/fixtures/component-colors-light.json` | — | D2 之前的浅色解析值（195 个） |
| `tools/governance/test/seeds-phase6.test.ts` | +1 | `tokens.darkPalette` 另列组件值 16 + 77 行、两节小标题与个数、两行取值示例、按夜间稿没照对照表取的那一行写出来 |

### 对既有断言的改动（都没有放宽：名单、个数仍是精确比较）

1. `packages/tokens/test/dark-mode.test.ts`
   - 「浅色产物与文档站外壳不受组件暗色影响」：比对用的源目录副本原来只删 `semantic/color.dark.json`，改为删语义与组件层的全部 `*.dark.json`
     （D2 起组件层也有模式文件，只删语义一个会留下组件的深色块，「没有深色块」的前提就不成立了）；标题随之改，断言本身不变。
   - 「暗色原始色只给夜间取值用」：暗黑模式原始色个数 `16` → `31`。
2. `tools/figma/test/dark-palette.test.ts`：「新登记的暗色原始色」名单 16 → 26 个不透明原始色（D2 的 10 个；带透明度的 5 个不比色差，原来就按 `#RRGGBB` 过滤）；
   色差小于合并阈值的名单 4 → 8（加 `neutral.800`、`neutral.825`、`rank-gold.860`、`rank-gold.865`）；标题随之改。
3. `tools/governance/test/seeds-phase6.test.ts`
   - 新原始色名单 16 → 31，摘要「16 个」→「31 个」；
   - `tokens.darkDerived` 的名单：原来按规则推出、推不出的行恰好是 12 + 7 个语义颜色；D2 起也有组件值，改为语义颜色的行仍恰好是那 12、7 个（按路径前缀挑出来比），
     组件值的行恰好 48、35 个；摘要的正则 `/按规则推出 12 个、推不出 7 个/` 改为 `/语义颜色按规则推出 12 个、推不出 7 个/` 与 `/组件值按规则推出 48 个、推不出 35 个/`；
   - 「按用途故意没照表取」：摘要「3 条」→「语义颜色 3 条」「组件值 8 条」，detail 里写出被偏离那一行的行数 3 → 11，并点名 3 个组件值；原来 3 条语义颜色的逐行断言保留。
4. `tools/structure/test/fixtures/figma-verified-nodes.json`（数据）：新增 111 个节点（15 个页面、96 个说明里写到的节点），`说明` 加一句 D2。

### RED → GREEN

先写测试、跑出失败，再实现。原始输出在 `red/`：

| 范围 | RED |
|---|---|
| tokens（dark-components + dark-mode） | 9 failed（新测试 8 条：没有 `.dark.json`、没有改引用、没有新原始色、深色块没有组件值；`dark-mode` 的原始色个数 16 ≠ 31） |
| tools/figma dark-palette | 1 failed（新原始色名单） |
| governance seeds-phase6 | 4 failed（31 个原始色、组件值的行、darkDerived 名单与摘要、11 条偏离） |
| structure figma-nodes | 1 failed（实现后、登记节点前：说明里写到的暗黑模式文件节点不在清单里；做法是临时换回提交里的清单跑一次，再换回） |

RED 时就通过的：「195 个浅色解析值与 D2 之前逐条相同」（守卫，D2 不许它变）、四条只对 `.dark.json` 逐条检查的用例（当时没有文件，空跑）、「每个 `.dark.json` 有同名浅色源文件」。

GREEN（`green-tests.txt`，`pnpm -r --workspace-concurrency=1 run test`）：tokens 356、ui 1691（含浏览器测试与截图基准）、governance 110、token-lint 125、biz 373、
figma 346（含覆盖率重算与提交的 coverage.json 一致）、blocks 1167、page 469、structure 1370 全部通过；apps/docs 1271/1272，失败的是文件监听用例
`manifest-fields-plugin.test.ts`（与设计变量无关，D1 时也是它），单独重跑 1 次失败、随后 5 次都通过（`docs-watcher-rerun.txt`）；pnpm 在 docs 后停下，
apps/export 81 单独跑通过（`green-export.txt`）。改完 README 与最后三处引用后重跑：structure 1370、figma 346、docs 1272/1272、`pnpm -r typecheck` 通过、
`pnpm lint:tokens` 537 个文件没有写死数值（`green-rerun.txt`）。现行内容不出现旧仓库名的守卫在 structure 里通过。

## 8. 交给 D3 / D4 的事项

- **背景压暗清单**（规则「背景图叠加60%的黑色」，色板对比 7768:8352「页面背景图蒙层」夜间 60%）：这些背景的取值本身夜间不变，要由 D3 的压暗层叠黑——
  `primary-template` 头图（`hero-mask` 不变）、`secondary-template.header-backdrop`（夜间稿 6105:5784 叠黑 54%）、`category-header.bg-gradient`（夜间稿 514:43092 叠黑 80%）、
  `profile-header` 的三个光晕（同类的购物车页头光晕在夜间稿 3767:43134 叠黑 54%）。夜间稿里的叠黑比例不一（54%、60%、80%），D3 统一用一个变量时要说明。
- **商品图区域不压暗**（色板对比 7768:8360「商品图片蒙层」夜间 0%）：商品图保留白底，图上的标签、角标、缺货遮罩夜间不变；`product-image-tag` 的白底变体、
  商品图底板要用固定白，不能用会变深的卡片底（D4 核对）。
- `home-indicator`、`status-bar`：两个横条颜色、灵动岛本身夜间不变，按页面主题切换用哪一个（D3）。
- `coupon-card.member-accent`：会员券面额文字与「去使用」按钮文字共用一个变量，夜间稿把两处分成 `#FFF4CB` 与 `#77553A`，要拆成两个组件值（D4）。
- `keyboard.*`：夜间稿里只有浅色系统键盘，暂保留浅色；要不要做深色键盘等设计负责人定。
- 整屏 16% 黑蒙层：色板对比 7768:8368「全局遮罩」夜间 16%，与对照表标题一致（D3）。

## 9. 待设计负责人确认 / 疑虑

1. 色板对比 7768:8135 与对照表 7256:28010 有三处冲突（`#E3CA9E`、`#955931`、`#FFF9E8`，见 §1），按「对照表优先、业务行看所属页面」取，都列在治理项里。
2. 夜间稿里与白天相同的取值，按 §1 的办法区分有意不变与没改；判断错的话，「没改」的那些（列为推不出）要按设计稿补夜间值。
3. `order-info-rows.divider` 照夜间稿取 `#515151`，与规则「所有分割线换 6 号色」不一致；其余分割线都按规则取 `#2D2D2D`。
4. 导出首页余量从 39 KB 降到 28 KB（每页 +10,539 字节）；D3–D5 再往 tokens.css 加内容时要盯住。
5. 推不出的 35 条里 22 条暂保留浅色取值（夜间稿里没有这个组件或这块明显没改），在夜间页面上可能是浅色块，D4 截图核对时会看到。
6. 新登记的 4 个底色档位（`rank-gold.860`、`865`、`red.350`、`600`）本身不被引用，只为透明色命名；如果设计负责人更想要别的命名方式，只改原始色层。

## 10. 评审修复（`.superpowers/sdd/dark-mode/review-D2.md`，主会话裁定；提交 `5a6df835`）

评审结论：Spec ❌（守卫漏了 `string` 类型、分割线的取舍顺序与裁定 2 相反），质量 Needs fixes（3 条 Important、9 条 Minor）。主会话裁定按评审第六节处理实现方的 6 个疑虑。
改动只在 `packages/tokens/src/component/*.dark.json`、原始色、测试、治理 seed、已核对节点清单与说明文档，没有碰组件实现。

### 10.1 逐条改动（第一版 → 评审修复后，26 条）

| 组件值 | 第一版（依据 / 夜间） | 评审修复后（依据 / 夜间） | 备注 |
|---|---|---|---|
| `cart-button.disabled-fill` | 夜间设计稿 / #CCCCCC | 按规则推出 / #CCCCCC |  |
| `checkout-address-delivery.remark-border` | 夜间设计稿 / #2D2D2D | 按规则推出 / #2D2D2D |  |
| `checkout-member-card.badge-bg` | 推不出 / #4D452D | 推不出 / #4D452D | 只改说明 |
| `checkout-member-card.badge-text` | 推不出 / #018751 | 推不出 / #00B740 |  |
| `checkout-price-detail.subtotal-border` | 夜间设计稿 / #2D2D2D | 按规则推出 / #2D2D2D |  |
| `coupon-card.divider` | 对照表 / #515151 | 按规则推出 / #2D2D2D |  |
| `coupon-card.member-accent` | 推不出 / #955931 | 推不出 / #955931 | 只改说明 |
| `coupon-card.member-divider` | 夜间设计稿 / #515151 | 按规则推出 / #2D2D2D |  |
| `coupon-card.regular-border` | 夜间设计稿 / #515151 | 按规则推出 / #2D2D2D |  |
| `keyboard.key-shadow` | （第一版没有分类） / 0px 1px 0px rgba(0,0,0,0.3) | 按规则推出 / 0px 1px 0px rgba(0,0,0,0.3) |  |
| `keyboard.key-text` | 推不出 / #000000 | 推不出 / #000000 | 只改说明 |
| `menu.divider` | 推不出 / rgba(255, 255, 255, 0.2) | 按规则推出 / #2D2D2D |  |
| `order-info-rows.divider` | 夜间设计稿 / #515151 | 按规则推出 / #2D2D2D |  |
| `order-item-corridor.more-shadow` | 夜间设计稿 / rgba(204, 204, 204, 0.6) | 推不出 / rgba(204, 204, 204, 0.6) |  |
| `product-card.rank-tag-bg` | 推不出 / #4D452D | 推不出 / #4D452D | 只改说明 |
| `product-card.rank-tag-text` | 对照表 / #955931 | 推不出 / #CEA066 |  |
| `profile-header.subcard-tag-bg` | 推不出 / #FFF4CB | 推不出 / rgba(138,101,15,0.4) |  |
| `profile-header.subcard-tag-color` | 对照表 / #955931 | 推不出 / #DCD3B7 |  |
| `promo-bar.gold-chip-border` | 对照表 / #735520 | 对照表 / #735520 | 加 `darkDesignOverride`（夜间稿 3777:76557 是 #7B5A1F）与反向证据 |
| `promo-bar.gold-chip-text` | 对照表 / #955931 | 夜间设计稿 / #CEA066 |  |
| `promo-bar.surge-bg` | 推不出 / #FFEFC8 → #FFE19E | 推不出 / #4D452D → #4D452D |  |
| `promo-bar.surge-border` | 对照表 / #735520 | 对照表 / #735520 | 同上 |
| `promo-bar.surge-text` | 对照表 / #955931 | 推不出 / #CEA066 |  |
| `promo-bar.top-tag-text` | 夜间设计稿 / #FFF9E8 | 推不出 / #FFF9E8 |  |
| `switch.thumb-shadow` | （第一版没有分类） / 0px 2px 4px 0px rgba(0,0,0,0.08), 0px 4px 24px 0px rgba(0,0,0,0.08) | 按规则推出 / 0px 2px 4px 0px rgba(0,0,0,0.08), 0px 4px 24px 0px rgba(0,0,0,0.08) |  |
| `today-frenzy.module-bg-fade` | 推不出 / #FFD8D8 → rgba(255,255,255,0) | 推不出 / #352020 → rgba(39,39,39,0) |  |

### 10.2 I1：深金底上的棕字，夜间对比度

第一版把金色、绿色标签的底换成深色，字却按对照表「彩色不变」留着，夜间对比度只有 1.7–2.5:1。按裁定：同一 Figma 文件的夜间稿里，这类深金底配的都是浅字，
找得到夜间节点的按节点取，找不到的列为推不出；同一组件的底与字成套取。

| 组 | 字 | 底 | 夜间对比度（第一版 → 现在） | 依据 |
|---|---|---|---|---|
| 促销栏金色券 | `#955931` → `#CEA066`（design，新原始色 `rank-gold.550`） | `#4D452D`（不变） | 1.70 → **4.01** | 疯抢页夜间屏的金色营销标签 3777:76557（底 `#4D452D`、描边 `#7B5A1F`、字 `#CEA066`；4953:44772 同值）；白天同一类标签底、描边与本组件相同，字是 `#B28E60` |
| 促销栏膨胀券 | `#955931` → `#CEA066`（unresolved） | 浅色 `#FFEFC8 → #FFE19E` → `#4D452D`（unresolved） | 浅底上 1.70 不成套 → **4.01** | 商详夜间稿的膨胀券没改（2835:11924），与同一栏的金色券成套暂取 |
| 商卡榜单标签 | `#955931` → `#CEA066`（unresolved） | `#4D452D`（不变） | 1.70 → **4.01** | 同上取金色营销标签；疯抢页白底榜单标签的夜间稿 3764:24828 是「底换卡片底、字不变」，照它 `#955931` 在 `#1F1F1F` 上只有 2.94:1，没采用 |
| 绿卡会员角条 | `#018751` → `#00B740`（unresolved，品牌绿） | `#4D452D`（不变） | 2.08 → **3.56** | 绿卡会员卡片没有夜间稿；取对照表里彩色不变的那一档绿 |
| 「我的」页低价爆品标签 | `#955931` → `#DCD3B7`（unresolved，新原始色 `rank-gold.250`） | `#FFF4CB`（暂保留浅色）→ `#8A650F` 40%（unresolved，新原始色 `yellow.800-a40`） | 浅底浅色成套 → 深底 **7.27** | 评审疑虑 3：白天取值正好等于色板对比 7768:8512「yellow-opacity02」，先取这一行；字取优惠券「可叠加」标签（4755:15039）的 `#DCD3B7`（7768:8534「Brown2」） |
| 会员券主色 | `#955931`（推不出，不变） | 面额区约 `#322D21` | **2.45–2.48**（未改） | 一个变量两种用途，拆分放 D4；说明里写了对比度与拆分后的取值 |

新测试「成对的『字 / 底』夜间对比度」（`dark-components.test.ts`）：

- 列了 19 组同一组件里成对登记的字与底（标签、角标、胶囊、按钮上的字与底），外加键盘字母键（底用的是语义颜色 卡片底）。
- 底带透明度的按叠在夜间卡片底上合成，底是渐变的取最差的色标。
- 底线 3:1：WCAG 2.x 1.4.11（非文字内容）与 1.4.3 大号文字的最低对比度；标签上的字很小，按正文 4.5:1 浅色稿里本来就有不少达不到，不强求。
- 达不到 3:1 的必须列为推不出、说明里写对比度，名单钉死为 3 组：会员券主色（2.45）、键盘字 / 字母键底（1.27，字母键底跟着卡片底变深，键盘其余部分是浅色）、
  促销栏 TOP 字样（1.26–2.45，白天也是这样，夜间稿 2835:8159 与白天相同；由「夜间设计稿·夜间不变」改为推不出，交设计负责人）。

### 10.3 I2：取舍顺序与分割线

- 取舍顺序改为「对照表与规则 → 对照表外的看夜间稿 → 推不出」（§1 已改）。
- 5 条分割线统一按规则取 `#2D2D2D`（`{color.border.default}`），标 `rule`：
  - `order-info-rows.divider`、`coupon-card.divider`、`coupon-card.member-divider`、`coupon-card.regular-border` 第一版取 `#515151`；
    夜间稿的取值用新字段 `darkDesignOverride`（「节点 取值」）记下，说明里写「反向证据」。
  - `coupon-card.divider` 白天 `#CCCCCC` 在对照表里，再写 `darkSpecOverride`。
  - `menu.divider` 第一版是推不出、暂保留白色 20%，现在也按规则取 `#2D2D2D`。
- 夜间稿与规则一致的两条（`checkout-address-delivery.remark-border`、`checkout-price-detail.subtotal-border`）依据由夜间稿改为规则，夜间稿作佐证。
  新测试里的分割线名单就是靠这一条找出来的：GREEN 前它们仍标 design，测试失败；改完后计数从预期的「夜间设计稿 72、按规则推出 56」更正为 70、58。
- 同理，`cart-button.disabled-fill` 依据由夜间稿改为规则「按钮填充色不变」，夜间稿作佐证。
- 依据为夜间稿、白天取值又逐值在对照表里、夜间值与对照表不同的，现在只剩 `promo-bar.gold-chip-text` 一条，是 I1 裁定指定按夜间稿取的，写了 `darkSpecOverride`。
- 色差小于 2「归到对照表那一行」是 D1 定的推导规则，只在这个组件没有夜间稿时用。组件自己有夜间稿、白天取值又不逐值在对照表里的，照夜间稿取：
  `switch.track-off`（`#E8E8EA`，夜间稿 892:32296 是 `#515151`）、商详卡片里 `#FAFAFC` 浅灰块（夜间稿是 `#272727`）、规格切换器 `#F8F8F9`（夜间稿是 `#515151`）。
  评审对这几条的取值没有异议。

### 10.4 I3：守卫按取值认颜色类组件值

- `isColorLike` 的判断：`$type` 是 `color`、`gradient`、`shadow`，或者取值里有颜色字面值（`#RGB…`、`rgb()`、`rgba()`、`hsl()`、`hsla()`），
  或者引用了颜色类设计变量。
- `keyboard.key-shadow`、`switch.thumb-shadow` 两个 `string` 投影因此补了分类：按规则「黑色投影夜间不变」，标 `rule`。
  佐证：夜间稿 895:38585 的按键投影、2315:25794 的圆钮投影都没变。
- fixture `component-colors-light.json` 补这两条在 D2 之前的浅色取值，共 197 条。
- 加了一条单元测试，判断几个合成的叶子：带浅色的 `string` 投影、引用卡片底的投影都算颜色类；纯 `cubic-bezier`、尺寸别名不算。
- 评审的变异反证重跑了一次：在副本里给 `keyboard.json` 加一个 `0px 0px 0px 1px #FFFFFF` 的 `string` 组件值、不写夜间取值，结果 7 条失败，
  守卫点名 `keyboard.mut-shadow（既没引用语义颜色也没写夜间取值）`。原始输出见 `fix1/guard-mutation.txt`，评审当时跑同一变异是 13/13 通过。

### 10.5 Minor

| # | 处理 |
|---|---|
| M1 | 补看疯抢、新品、绿卡会员、选择收货地址四页。疯抢页有两组用得上：金色营销标签（3777:76557、3777:66965、4953:44772）、榜单标签（3764:24828），已用进 I1。`figma/nodes.md` 里「五页没有找到夜间稿」的说法改正了。夜间稿里 4 处深金标签的描边都是 `#7B5A1F`：促销栏两条描边仍按对照表取 `#735520`，记 `darkDesignOverride`，`tokens.darkPalette` 摘要点名交设计负责人。 |
| M2 | `order-item-corridor.more-shadow` 改为推不出、暂保留浅色。夜间稿与白天相同、违背对照表、也没有规则支持，按 §1 的办法算「没改」；说明写了按对照表应是 `#515151` 60%。 |
| M3 | 同一组件里的推不出项改成成套取：膨胀券、今日疯抢、绿卡会员角条、低价爆品标签（见 10.1）。今日疯抢的粉色渐隐由保留浅粉改为 `#352020` → 透明，与已经变深的模块底成套。`profile-header.subcard-bg` 仍保留浅色（卡片底部的浅绿光晕，没有可借的行），列进 D4 截图核对。 |
| M4 | 新增 `figma/node-values.md`：说明里写到的 105 个节点各自的填充、描边、效果、不透明度、文字，以及三层以内的子图层（约 42 KB），不调 API 也能核对每条 design 取值。 |
| M5 | 记录、未改。`icon-grid.card-bg`、`notification.bg-default` 两条仍是推不出，取不透明的 `#1F1F1F`。按色板对比 7768:8228 的规律（保留透明度、只换底色）应是 `#1F1F1F` 97% / 80%，需要新增带透明度的原始色，留给设计负责人一起定；两条说明里本来就写了这个规律。 |
| M6 | `packages/tokens/README.md` 写明：色差超过 2 的，只有用途明确对得上色板对比里写了用途的那一行才按用途归行，用途优先于色差。`today-frenzy.original-price-text` 仍标 rule，依据是 7768:8176「划线价文字」。 |
| M7 | README 写明 9 个营销标签、角标改引用状态语义色带来的耦合：以后调整状态色，这些营销标签会跟着变。 |
| M8 | 新增反向断言：说明里写「夜间不变」或「暂保留浅色取值」的，夜间写法必须与浅色写法逐字相同。 |
| M9 | 四个只作透明色底色的档位（`rank-gold.860`、`865`、`red.350`、`600`），以及新的 `yellow.800`，说明里注明「仅作带透明度原始色的底色登记，不直接引用」。 |

对评审第六节疑虑裁定的落实：1（`#E3CA9E` 写成反向证据；`#FFF9E8` 维持 `#4D452D`）、2（分割线已统一）、3（低价爆品标签已取那一行；暂保留浅色的清单见 10.9）、
4（会员券主色拆分放 D4）、5（四个底色档位保留并注明）、6（导出体积接受当前做法）。

### 10.6 新登记的暗色原始色（4 个，D2 合计 19 个）

| 原始色 | 取值 | 依据（夜间稿） | 最近的原始色与色差 |
|---|---|---|---|
| `color.rank-gold.250` | `#DCD3B7` | 色板对比 7768:8534「Brown2」；优惠券「可叠加」标签字 4755:15039 | rank-gold.200，5.46 |
| `color.rank-gold.550` | `#CEA066` | 疯抢页金色营销标签字 3777:76557、4953:44772 | rank-gold.500，2.70 |
| `color.yellow.800` / `-a40` | `#8A650F` / 40% | 色板对比 7768:8512「yellow-opacity02」、优惠券「可叠加」标签底 4755:15039 | rank-gold.850，8.06（`yellow.800` 只作底色） |

各色相色阶仍单调。D1、D2 已有原始色的最近原始色都没有变，`tools/figma/test/dark-palette.test.ts` 已复算。

### 10.7 治理（阶段 6，经 CLI）

- `seeds-phase6.ts`：读 `darkDesignOverride`；detail 每行写出被偏离的取值，格式是「（对照表有 X，没照它取）」和「（夜间稿 节点 是 取值，没照它取）」。
  第一版写的是「按用途没照它取」「按夜间稿没照它取」，现在偏离的原因还有对比度，说明里分别写理由，行尾统一成「没照它取」。
- `tokens.darkPalette` 摘要：35 个新原始色；对照表 43（语义 32、组件值 11）、夜间设计稿 70；点名金色描边的反向证据 `#7B5A1F`。
- `tokens.darkDerived` 摘要：
  - 语义颜色按规则推出 12、推不出 7；组件值按规则推出 58、推不出 39；
  - 故意没照对照表取的：语义颜色 3 条、组件值 13 条；
  - 夜间稿另有取值的 4 条分割线，提出问题「分割线夜间是 #2D2D2D 还是 #515151」；
  - 夜间对比度低于 3:1 的 3 条。
- `pnpm governance seed --phase 6`、`pnpm governance seed --phase 1` 重新写入（4 个新原始色都标暂定，`tokens.provisional` 名单 852 → 856）。
  `pnpm governance check --phase 0..6`：阶段 0–3 是原有的待确认项，4、5 没有待确认项，6 是 2 条，都没有漂移提示（`fix1/governance-check.txt`）。

### 10.8 测试改动与 RED → GREEN

先改测试、跑出失败，再改实现。原始输出在 `red-fix1/`：

| 范围 | RED |
|---|---|
| tokens（dark-components + dark-mode） | 13 failed：两个 `string` 没有分类、计数与名单、`darkDesignOverride`、分割线、对比度、新原始色；dark-mode 的原始色个数 31 ≠ 35 |
| tools/figma dark-palette | 1 failed（不透明原始色名单 26 → 29） |
| governance seeds-phase6 | 5 failed |

RED 时就通过的：
- `isColorLike` 的单元测试（函数随测试一起写，判断本身没错）；
- M8 的反向断言（第一版的数据已经满足，作为守卫保留）。

新增与改动的断言（都是精确比较，没有放宽）：

1. `packages/tokens/test/dark-components.test.ts`
   - 颜色类组件值按取值认，计数 195 → 197，`.dark.json` 条数 176 → 178；
   - 依据计数 16/77/48/35 → 11/70/58/39，处理方式 19/50/91/35 → 19/52/87/39，夜间变了的 80 → 89；
   - `darkSpecOverride` 名单 9 → 14 条，新原始色 15 → 19 个；
   - 新增：`isColorLike` 单元测试、`darkDesignOverride` 名单（6 条）、分割线（9 条，中文标签带「分隔线、分割线、上边线」的必须在名单里）、
     成对字与底的对比度（19 组，低于 3:1 的名单 3 组）、评审点名四组改后达到 3:1、M8 反向断言。
2. `packages/tokens/test/fixtures/component-colors-light.json`：补两个 `string` 投影在 D2 之前的浅色取值（数据）。
3. `packages/tokens/test/dark-mode.test.ts`：暗黑模式原始色个数 31 → 35。
4. `tools/figma/test/dark-palette.test.ts`：不透明原始色名单 26 → 29；色差小于合并阈值的名单不变（8 个）。
5. `tools/governance/test/seeds-phase6.test.ts`
   - 新原始色 31 → 35；darkPalette 组件值 16 + 77 → 11 + 70，小标题个数随之改；
   - 示例行由 `cart-button.disabled-fill`（已改为规则）换成 `promo-bar.gold-chip-text`、`promo-bar.gold-chip-border` 两行；
   - darkDerived 组件值 48/35 → 58/39；故意没照对照表取的组件值 8 → 13 条；
   - 偏离那一行的写法由「对照表有 X，按用途没照它取」改为「对照表有 X，没照它取」（原有 3 条语义颜色的逐行断言保留，只改了措辞）；
   - 新增：4 条分割线的夜间稿反向证据、摘要里的分割线问题与对比度清单。
6. `tools/structure/test/fixtures/figma-verified-nodes.json`（数据）：补 9 个节点（3777:76557、3777:66965、4953:44772、3764:24828、3758:14198、4755:14969、4755:15039、7768:8534、2315:25794），D2 合计 120 个。

GREEN（`fix1/light-baselines.txt` 等）：
- tokens 362、governance 111、tools/figma 346（覆盖率重算与提交的 coverage.json 一致）、tools/structure 1370；
- ui 1691、biz 373、blocks 1167：浏览器测试与 286 张浅色截图基准全部通过，没有改动的 png，没有留下失败截图；
- 文档站 1272/1272（改 README 前后各跑一次），apps/export 81、page 469；
- `pnpm -r typecheck` 12 个包通过，`pnpm lint:tokens` 537 个文件没有写死数值；
- `pnpm tokens:coverage` 重算后只差生成时间一行（99.5%，1810/1819，例外 41，归属不变，`fix1/coverage.txt`）；
- tokens.css 的 `:root` 块与 D2 之前逐字节相同，theme.css、docs-cjk-fonts.css 不变。

**导出体积**（`fix1/export-bytes.md`）：评审修复让每页再多 **1,207 字节**（夜间变了的组件值多 9 个）；D2 合计每页 +11,746 字节。
首页 2,279,092 字节，余量 27,775 字节（27 KB）。按主会话裁定接受，不改覆盖块结构，D5 再看导出页按需内联变量。

### 10.9 待设计负责人确认 / 交给 D4 的清单（评审修复后）

1. 分割线夜间是 `#2D2D2D`（规则）还是 `#515151`（优惠券、订单详情夜间稿）：4 条记了 `darkDesignOverride`。
2. 金色标签描边是 `#735520`（对照表）还是 `#7B5A1F`（夜间稿 4 处、色板对比），色差 2.38。
3. 夜间对比度低于 3:1、列为推不出的 3 组：会员券主色（D4 拆分）、键盘字母键（整套保持浅色要把字母键底改用固定白，D4）、TOP 字样（白天也低）。
4. 推不出、暂保留浅色的 19 条，夜间可能是浅色块，D4 截图核对：
   - 键盘 3 条：整套浅色系统键盘；
   - 菜单底、轻提示底、深色通知条底 3 条：本身就是深色；
   - `profile-header.subcard-bg`、`quality-traceability.card-bg-gradient-1`、`select-button.gold-unselected-fill` 3 条：浅色块；
   - `promo-bar.top-tag-text`、`coupon-card.member-accent` 与 `member-border`、`checkout-member-card` 两条描边、`order-item.image-overlay`、
     `order-item-corridor.more-shadow`、`order-rider-panel.safety-text`、`cell.avatar-placeholder-bg`、`notice-bar.close-icon-inverse` 10 条：取值本身不显眼。
