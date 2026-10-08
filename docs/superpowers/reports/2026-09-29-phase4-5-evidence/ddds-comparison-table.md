# 阶段 4–5 业务组件与楼层 ddds/Figma 逐项对照表（接手 T14 整篇重做）

> 归档路径：`docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md`（路径沿用，内容在接手 T14 整篇重写；旧版的错行见复验收 `2026-09-30-phase4-5-reacceptance.md` §3 C2、§4 严重-2）。
> 校验：`node docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/scripts/verify-table.mjs`，结果存 `…/t14-table/verify.txt`；不能自动核对的行在 `…/t14-table/manual-check.md` 逐行写人工结论。

## 0. 怎么读这张表

- **基准**：ddds（`~/App/ddds`，只读）写 `ddds:src/…/文件.tsx:行`（或 `:起-止`）；ddds 里没有、只在 Figma 里有的（提单页、订单详情页一族）写 `figma:<节点 id>`，节点在 Figma 文件 `AJikPirZmrpaP59L6Gqhnn`「DDMC APP UI Kits」，取自接手 T10 的取数结果 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/trees/`（库组件经 `--resolve-remote` 取回的在同目录 `remote/trees/`，库文件 `An7YbG0EWIpL2ha3r1Wd0B`）。本任务没有调用 Figma 接口。
- **六列**：`属性 | 出处 | 出处原文取值 | 实现（设计变量 / 组件） | 解析值 | 结论`。「出处原文取值」照抄源码或 Figma 树里的原文；「实现」写 `packages/tokens/dist/tokens.json` 里的设计变量路径（多个用「、」分隔），没有设计变量的写组件名或 `layers.ts`；「解析值」是这些设计变量在 `tokens.json` 里的取值；「结论」是「一致」或「偏差：<原因与处理>」。ddds 写色板名的（如 `text-dark-black70`、`dark.black50`）按 `ddds:src/tokens/colors.ts` 换算（black90 #1A1A1A、black70 #4D4D4D、black50 #808080、black20 #CCCCCC、black10 #E6E6E6、light.white #FFFFFF 等）。
- **每节一行「实现文件」**：校验脚本在这些文件里找设计变量的真实用法（vars 访问路径、CSS 变量、`theme.css` 里的工具类），表里写了而代码里没用的设计变量算失败。
- **屏宽（D-7）**：ddds 组件示例多按 375 宽实现（ddds `DESIGN.md:129` 的画布为 390），本仓库自设计负责人 2026-09-30 决定（D-7）起参考机型为 390×844；与屏宽有关的行（整宽元素、百分比布局）按 390 核对并在结论里注明，数值类取值不受影响。
- **本任务不改实现**：发现实现与出处不一致只在「结论」写偏差与现状，确属缺陷的另列在任务报告「建议修复」一节，由主会话决定是否处理。
- **接手整修 A（T16 之前，T14 报告「五、建议修复」第 1–7 条）**：实现按 ddds/Figma 改正后，§3.3、§3.9、§3.10、§4.1–§4.5、§5.13 的对应行改为「一致」并在结论里写明「接手整修 A 由…改正」；§4.4、§4.5 各新增一行（商品图叠色、结算按钮文字）。SoulRecipe 封面字族、CategoryView 侧栏底色（ΔE2000 1.02）仍是偏差；小偏差（ΔE < 2 或 ≤ 2px）按主会话裁定不处理。复核：`t15b-fixes/verify.txt`。
- **接手 T16**：按整修 A 评审 Minor-1，§4.2 新增一行「选中行阴影」（ddds `分类页.tsx:382`，组件值 `category-view.sidebar-active-shadow`），实现同步补上。复核：`t16-final/verify-table.txt`。
- **另一个 Figma 文件 key**：多份阶段 1–4 契约的 `figma.file` 写 `An7YbG0EWIpL2ha3r1Wd0B`（交接 §2 写明它是组件库「Design System - Mobile」，`tools/figma/census.config.json` 也登记为 library；T10 修复轮从这个文件取回过 7 个库组件，见 `t10-figma/remote/remote-map.json`）。但这些契约写的节点（如 SoulRecipe `25708:143149`、Faq `25708:143133`）不在 T10 的取数结果里，仓库里只有阶段 0 代理普查以 `fileKey: "proxy:dc"` 记过它们（`governance/census/2026-09-26-proxy-5/sources.json`），**这些节点属于哪个文件未核实**（节点号段 `25708:` 与 `AJikPirZmrpaP59L6Gqhnn` 的两帧相同）。本表不引用这些契约节点，契约也不改。

## 覆盖范围

| 节 | 内容 | 组件数 |
|---|---|---|
| §2 | 业务组件：SearchBar、IconGrid、TodayFrenzy、DingdongFeatures、ProductInfoList、ProductCard、IngredientBadge、MemberBadge、ModuleTitle、DividerTitle | 10 |
| §3 | 阶段 4 楼层：HomeHeader、HomeBanner、HomeIconGrid、HomeTodayFrenzy、HomeFeatures、ProductWaterfall、ReviewArea、Faq、QualityTraceability、SoulRecipe、IngredientNutrition、RichTextDetail | 12 |
| §4 | 阶段 5 楼层与骨架：CategoryHeader、CategoryView、CartHeader、CartItemGroup、CartSettleBar、ProfileHeader、ProfileOrderBelt、ProfileServiceGrid、CheckoutAddressDelivery、CheckoutPayBar、PrimaryTemplate | 11 |
| §5 | 接手新增/重做：ProfileBenefitBar、ProfileAdRow、PageNotice、CheckoutMemberCard、CheckoutPriceDetail、OrderStatusHeader、OrderRiderPanel、OrderInfoRows、OrderRewardEntry、AdSlot、OrderActionBar、OrderItem、OrderItemCorridor、NoticeBar（white-button 类型）、NavBar（showService） | 15 |
| §6 | 帧里可见、没有还原的元素（单列，交 T16 待设计负责人认可） | — |

与计划 T14 清单的差异（以仓库现存组件为准，`packages/*/src/contracts.ts`）：OrderTimeline 已按 Q8 取 A 删除，不进表；ProfileBenefitBar 已存在（接手 T9），进 §5；「我的」页黑金卡变体与 3 个变量已按 Q4 取 A 删除（接手 T9），旧表的两行黑金卡不再出现，§4.6 只写现存的会员态。阶段 1–3 的组件与楼层（如 AddToCartBar、ProductGallery、PriceEstimate）不在本表范围。

---

## 2. 业务组件

### 2.1 SearchBar 搜索栏
- **实现文件**：`packages/biz/src/search-bar/`
- 基准：`ddds:src/components/搜索栏/搜索栏.tsx`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 整体间距与左右留白 | `ddds:src/components/搜索栏/搜索栏.tsx:17` | `gap-[9px] px-[9px]` | `space.9` | 9px | 一致 |
| AI 入口尺寸 | `ddds:src/components/搜索栏/搜索栏.tsx:19` | `size-[32px]` | `size.32` | 32px | 一致 |
| 输入区圆角与底色 | `ddds:src/components/搜索栏/搜索栏.tsx:25` | `rounded-[16px] bg-light-white` | `radius.16`、`color.bg.card` | 16px、#FFFFFF | 一致 |
| 输入区内边距 | `ddds:src/components/搜索栏/搜索栏.tsx:25` | `py-[2px] pl-[9px] pr-[2px]` | `space.2`、`space.9` | 2px、9px | 一致 |
| 扫码图标 | `ddds:src/components/搜索栏/搜索栏.tsx:27` | `<Icon name="Scanner" size={16} />` | ui `Icon`「Scanner」16 | 16px 图标 | 一致 |
| 分隔线 | `ddds:src/components/搜索栏/搜索栏.tsx:29` | `h-[18px] w-px shrink-0 bg-dark-black20` | `search-bar.divider-height`、`size.1`、`search-bar.divider-bg` | 18px、1px、#CCCCCC | 一致 |
| 热词文字 | `ddds:src/components/搜索栏/搜索栏.tsx:30` | `text-[14px] leading-[16px] text-dark-black70` | `text.standard.14`、`color.text.secondary` | 14px/16px/400、#4D4D4D | 一致 |
| 搜索按钮尺寸与圆角 | `ddds:src/components/搜索栏/搜索栏.tsx:34` | `h-[28px] w-[52px] shrink-0 cursor-pointer items-center justify-center rounded-[31.2px]` | `search-bar.btn-height`、`search-bar.btn-width`、`search-bar.btn-radius` | 28px、52px、31.2px | 一致 |
| 搜索按钮底色 | `ddds:src/components/搜索栏/搜索栏.tsx:13` | `const SEARCH_BTN_BG = '#2F2D30'` | `search-bar.btn-bg` | #2F2D30 | 一致 |
| 搜索按钮文字 | `ddds:src/components/搜索栏/搜索栏.tsx:34` | `text-[14px] leading-[16px] text-light-white` | `text.standard.14`、`color.text.inverse` | 14px/16px/400、#FFFFFF | 一致 |

### 2.2 IconGrid 金刚位
- **实现文件**：`packages/biz/src/icon-grid/`
- 基准：`ddds:src/components/金刚位/金刚位.tsx`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 卡片底色与圆角 | `ddds:src/components/金刚位/金刚位.tsx:175-176` | `backgroundColor: 'rgba(255,255,255,0.97)', borderRadius: 12,` | `icon-grid.card-bg`、`radius.12` | rgba(255,255,255,0.97)、12px | 一致 |
| 卡片内边距 | `ddds:src/components/金刚位/金刚位.tsx:177-180` | `paddingTop: 12, paddingBottom: 12, paddingLeft: 9, paddingRight: 9,` | `space.12`、`space.9` | 12px、9px | 一致 |
| 行间距 | `ddds:src/components/金刚位/金刚位.tsx:183` | `gap: 9,` | `space.9` | 9px | 一致 |
| 图标尺寸（标准 / 第三行小图标） | `ddds:src/components/金刚位/金刚位.tsx:20-21` | `const size = item.iconSize ?? 48` `size === 38` | `icon-grid.standard-icon-size`、`icon-grid.small-icon-size` | 48px、38px | 一致 |
| 图标与文字间距 | `ddds:src/components/金刚位/金刚位.tsx:21` | `const gap = size === 38 ? 6 : 8` | `space.6`、`space.8` | 6px、8px | 一致 |
| 文字颜色（小图标 / 标准） | `ddds:src/components/金刚位/金刚位.tsx:23` | `const labelColor = size === 38 ? '#333333' : '#4D4D4D'` | `icon-grid.label-color-small`、`icon-grid.label-color-standard` | #333333、#4D4D4D | 一致 |
| 角标底色与圆角 | `ddds:src/components/金刚位/金刚位.tsx:55-57` | `backgroundColor: '#FF3133',` `borderRadius: '7.5px 7.5px 7.5px 2px',` | `icon-grid.badge-bg`、`icon-grid.badge-radius-round`、`icon-grid.badge-radius-sharp` | #FF3133、7.5px、2px | 一致 |
| 角标描边与内边距 | `ddds:src/components/金刚位/金刚位.tsx:58-59` | `border: '0.6px solid white',` `padding: '2.5px 3px',` | `size.0-6`、`color.text.inverse`、`icon-grid.badge-padding-y`、`icon-grid.badge-padding-x` | 0.6px、#FFFFFF、2.5px、3px | 一致 |
| 指示器上边距 | `ddds:src/components/金刚位/金刚位.tsx:121` | `paddingTop: 4,` | `space.4` | 4px | 一致 |
| 指示器轨道与滑块 | `ddds:src/components/金刚位/金刚位.tsx:140-143` | `width: pillWidth, height: 5, borderRadius: 2.5, backgroundColor: accentGreen.primary,` | `icon-grid.indicator-height`、`radius.full`、`color.brand.default` | 5px、9999px、#00B740 | 一致（高 5 的 2.5 圆角就是全圆角，按 G5 用 `radius.full`） |
| 指示器轨道底色 | `ddds:src/components/金刚位/金刚位.tsx:131` | `backgroundColor: dark.black10,` | `color.border.default` | #E6E6E6 | 一致 |

### 2.3 TodayFrenzy 今日疯抢
- **实现文件**：`packages/biz/src/today-frenzy/`
- 基准：`ddds:src/components/今日疯抢/今日疯抢.tsx`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 模块外边距与圆角 | `ddds:src/components/今日疯抢/今日疯抢.tsx:190-191` | `margin: '0 9px', borderRadius: 9,` | `space.9`、`radius.9` | 9px、9px | 一致 |
| 模块背景（两层渐变） | `ddds:src/components/今日疯抢/今日疯抢.tsx:193` | `linear-gradient(180deg, #FFD8D8 6%, rgba(255,255,255,0) 27%),linear-gradient(90deg, #FFFFFF 0%, #FFFFFF 100%)` | `today-frenzy.module-bg-fade`、`today-frenzy.module-bg-base` | #FFD8D8→rgba(255,255,255,0)、#FFFFFF | 一致 |
| 标题行内边距 | `ddds:src/components/今日疯抢/今日疯抢.tsx:202` | `padding: '6px 9px 8px',` | `space.6`、`space.9`、`space.8` | 6px、9px、8px | 一致 |
| 场次文字 | `ddds:src/components/今日疯抢/今日疯抢.tsx:207` | `fontSize: 12, fontWeight: 500, color: '#FF3133', fontFamily: FONT, lineHeight: 1` | `today-frenzy.session-text`、`color.price.default` | 12px/12px/500、#FF3133 | 一致 |
| 倒计时数字框 | `ddds:src/components/今日疯抢/今日疯抢.tsx:19-22` | `background: 'linear-gradient(90deg, #FF7A7A 6%, #FF3133 100%)',` `borderRadius: 3,` `width: 17,` `height: 15,` | `today-frenzy.countdown-digit-bg`、`today-frenzy.countdown-digit-radius`、`today-frenzy.countdown-digit-width`、`today-frenzy.countdown-digit-height` | #FF7A7A→#FF3133、3px、17px、15px | 一致 |
| 倒计时数字文字 | `ddds:src/components/今日疯抢/今日疯抢.tsx:29-33` | `fontSize: 11,` `fontWeight: 500,` `color: '#fff',` | `today-frenzy.countdown-digit-text`、`color.text.inverse` | 11px/12px/500、#FFFFFF | 一致（行高 12 见第 33 行 `lineHeight: '12px'`） |
| 倒计时冒号 | `ddds:src/components/今日疯抢/今日疯抢.tsx:213` | `fontSize: 11, fontWeight: 700, color: '#1A1A1A', lineHeight: 1` | `today-frenzy.countdown-separator-text`、`today-frenzy.separator-color` | 11px/11px/700、#1A1A1A | 一致 |
| 副标题文字 | `ddds:src/components/今日疯抢/今日疯抢.tsx:234` | `fontSize: 12, color: '#808080', fontFamily: FONT, lineHeight: 1` | `text.standard.12`、`today-frenzy.subtitle-text-color` | 12px/14px/400、#808080 | 偏差：行高 ddds 为 1（12px），实现用 `text.standard.12` 的 14px；单行文字，行盒高 2px 之差，标题行纵向居中，未处理 |
| 副标题箭头 | `ddds:src/components/今日疯抢/今日疯抢.tsx:237-238` | `<svg width="6" height="10" viewBox="0 0 6 10" fill="none">` `stroke="#999"` | ui `Icon`「Right 2」12 | 12px 图标（图形 6×10 居中） | 偏差：ddds 是内联 6×10、描边 #999 的 svg；实现按 G11 改用 ui Icon「Right 2」12，描边取图标默认色，未处理 |
| 翻牌卡与图片尺寸 | `ddds:src/components/今日疯抢/今日疯抢.tsx:53-55` | `width: 80,` `width: 68, height: 64, borderRadius: 8,` | `today-frenzy.flip-card-width`、`today-frenzy.flip-card-image-width`、`today-frenzy.flip-card-image-height`、`radius.8` | 80px、68px、64px、8px | 一致 |
| 商品图尺寸（带品牌 / 不带） | `ddds:src/components/今日疯抢/今日疯抢.tsx:94` | `const imgSize = hasBrand ? 52 : 64` | `today-frenzy.item-image-size-with-brand`、`today-frenzy.item-image-size` | 52px、64px | 一致 |
| 划线原价 | `ddds:src/components/今日疯抢/今日疯抢.tsx:160` | `fontSize: 10, color: '#C0C0C0', fontFamily: FONT, textDecoration: 'line-through', lineHeight: 1, marginTop: 3` | `text.strike.10`、`today-frenzy.original-price-text`、`space.3` | 10px/10px/400、#C0C0C0、3px | 一致（接手 T8 已从 #808080 改回 #C0C0C0；旧表把出处写成 `:133`，那是 `商品卡片.tsx:133`） |

### 2.4 DingdongFeatures 叮咚特色
- **实现文件**：`packages/biz/src/dingdong-features/`
- 基准：`ddds:src/components/叮咚特色/叮咚特色.tsx`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 标题行 | `ddds:src/components/叮咚特色/叮咚特色.tsx:18` | `padding: '0 9px', height: 24, gap: 6,` | `space.9`、`size.24`、`space.6` | 9px、24px、6px | 一致 |
| Logo 尺寸 | `ddds:src/components/叮咚特色/叮咚特色.tsx:24` | `width: 175, height: 26` | `dingdong-features.logo-width`、`dingdong-features.logo-height` | 175px、26px | 一致 |
| 活动入口底色 | `ddds:src/components/叮咚特色/叮咚特色.tsx:31` | `linear-gradient(90deg, rgba(255,49,51,0.9) 0%, rgba(236,18,18,0.9) 100%)` | `dingdong-features.activity-button-gradient` | rgba(255,49,51,0.9)→rgba(236,18,18,0.9) | 一致 |
| 活动入口尺寸、圆角与内边距 | `ddds:src/components/叮咚特色/叮咚特色.tsx:32-33` | `borderRadius: 10.22,` `height: 18, padding: '0 8px',` | `dingdong-features.activity-button-radius`、`dingdong-features.activity-button-height`、`space.8` | 10.22px、18px、8px | 一致 |
| 活动入口投影 | `ddds:src/components/叮咚特色/叮咚特色.tsx:34` | `boxShadow: '0 1px 4px rgba(0,0,0,0.3)',` | `dingdong-features.activity-button-shadow` | 0px 1px 4px 0px rgba(0,0,0,0.3) | 一致 |
| 活动入口文字 | `ddds:src/components/叮咚特色/叮咚特色.tsx:39` | `fontSize: 11, color: '#fff', lineHeight: 1,` | `dingdong-features.activity-button-text`、`color.text.inverse` | 11px/11px/400、#FFFFFF | 一致 |
| 瓷片尺寸、底色与圆角 | `ddds:src/components/叮咚特色/叮咚特色.tsx:58-60` | `width: 74, height: 85,` `linear-gradient(180deg, #F5F5F5 0%, #FDFDFD 100%)` `borderRadius: 9,` | `dingdong-features.tile-width`、`dingdong-features.tile-height`、`dingdong-features.card-gradient`、`dingdong-features.tile-radius` | 74px、85px、#F5F5F5→#FDFDFD、9px | 一致 |
| 瓷片文字 | `ddds:src/components/叮咚特色/叮咚特色.tsx:67-69` | `fontSize: 12, lineHeight: '14px', color: '#1A1A1A',` `fontWeight: 700, width: 60,` | `dingdong-features.tile-label-text`、`dingdong-features.tile-text-color`、`dingdong-features.tile-label-width` | 12px/14px/700、#1A1A1A、60px | 一致（字族 ddds 第 68 行为衬线体，组件值 `fontFamily` 同） |
| 瓷片图片 | `ddds:src/components/叮咚特色/叮咚特色.tsx:73` | `width: 50, height: 50, borderRadius: 4,` | `dingdong-features.tile-image-size`、`dingdong-features.tile-image-radius` | 50px、4px | 一致 |
| 瓷片区间距与内边距 | `ddds:src/components/叮咚特色/叮咚特色.tsx:49-50` | `gap: 6,` `padding: '9px 9px 0',` | `space.6`、`space.9` | 6px、9px | 一致 |

### 2.5 ProductInfoList 商品信息列表
- **实现文件**：`packages/biz/src/product-info-list/`
- 基准：`ddds:src/components/商品信息列表/商品信息列表.tsx`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 容器底色、圆角与内边距 | `ddds:src/components/商品信息列表/商品信息列表.tsx:11` | `rounded-t-[12px] bg-light-white px-[18px] pt-[18px]` | `radius.12`、`color.bg.card`、`space.18` | 12px、#FFFFFF、18px | 一致 |
| 标题下虚线与间距 | `ddds:src/components/商品信息列表/商品信息列表.tsx:12` | `border-b border-dashed border-dark-black10 pb-[11px]` | `size.1`、`color.border.default`、`product-info-list.header-padding-bottom` | 1px、#E6E6E6、11px | 一致 |
| 标题文字 | `ddds:src/components/商品信息列表/商品信息列表.tsx:13` | `text-[16px] font-medium leading-[18px] text-dark-black90` | `text.header.16`、`product-info-list.title-line-height`、`color.text.primary` | 16px/18px/500、18px、#1A1A1A | 一致 |
| 行内边距与行间虚线 | `ddds:src/components/商品信息列表/商品信息列表.tsx:18` | `py-[9px]` `border-b border-dashed border-dark-black10 pb-[8px]` | `product-info-list.row-padding-y`、`product-info-list.row-padding-bottom-with-border`、`color.border.default` | 9px、8px、#E6E6E6 | 一致 |
| 左列参数名 | `ddds:src/components/商品信息列表/商品信息列表.tsx:20` | `w-[90px] shrink-0 text-[14px] leading-[18px] text-dark-black70` | `product-info-list.label-width`、`text.standard.14`、`product-info-list.label-line-height`、`color.text.secondary` | 90px、14px/16px/400、18px、#4D4D4D | 一致（行高由组件值 18px 覆盖） |
| 右列值文字 | `ddds:src/components/商品信息列表/商品信息列表.tsx:24` | `text-[14px] leading-[16px] text-dark-black90` | `text.standard.14`、`size.16`、`color.text.primary` | 14px/16px/400、16px、#1A1A1A | 一致 |
| 右列备注 | `ddds:src/components/商品信息列表/商品信息列表.tsx:26` | `text-[12px] leading-[12px] text-dark-black50` | `text.standard.12`、`color.text.tertiary` | 12px/14px/400、#808080 | 偏差：行高 ddds 12、实现 14；备注是 16px 行里的行内 span，行盒由父行高 16 决定，视觉无差，未处理 |
| 右列说明 | `ddds:src/components/商品信息列表/商品信息列表.tsx:31` | `text-[12px] leading-[14px] text-dark-black50` | `text.standard.12`、`size.14`、`color.text.tertiary` | 12px/14px/400、14px、#808080 | 一致 |
| 值列内行间距 | `ddds:src/components/商品信息列表/商品信息列表.tsx:21` | `flex-col gap-[9px]` | `space.9` | 9px | 一致 |

### 2.6 ProductCard 商品卡片
- **实现文件**：`packages/biz/src/product-card/`
- 基准：`ddds:src/components/商品卡片/商品卡片.tsx`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 单列卡片内边距 | `ddds:src/components/商品卡片/商品卡片.tsx:395` | `padding: 9,` | `space.9` | 9px | 一致 |
| 单列主图尺寸 | `ddds:src/components/商品卡片/商品卡片.tsx:399` | `width: 90, height: 90, flexShrink: 0, borderRadius: 3` | `product-card.single-col-image-size`、`radius.3` | 90px、3px | 一致 |
| 双列卡片圆角 | `ddds:src/components/商品卡片/商品卡片.tsx:449` | `borderRadius: 12,` | `radius.12` | 12px | 一致 |
| 次要文字（规格、销量说明） | `ddds:src/components/商品卡片/商品卡片.tsx:411` | `fontSize: 11, lineHeight: '14px', color: dark.black50,` | `text.standard.11`、`color.text.tertiary` | 11px/14px/400、#808080 | 一致 |
| 原价删除线 | `ddds:src/components/商品卡片/商品卡片.tsx:133` | `fontSize: 10, lineHeight: '10px', color: '#808080',` | `text.strike.10`、`color.text.tertiary` | 10px/10px/400、#808080 | 一致 |
| 下单数金色 | `ddds:src/components/商品卡片/商品卡片.tsx:14` | `const ORDER_COUNT_GOLD = '#B28E60'` | `product-card.order-count-text` | #B28E60 | 一致 |
| 疯抢专享价渐变 | `ddds:src/components/商品卡片/商品卡片.tsx:16` | `#FF6031 15.98%, #FF2E2E 92.52%` | `product-card.frenzy-price-gradient` | #FF6031→#FF2E2E | 一致 |
| 绿卡返现左块渐变 | `ddds:src/components/商品卡片/商品卡片.tsx:15` | `#0C6C4E 0%, #179849 54.73%` | `product-card.green-cashback-gradient` | #0C6C4E→#179849 | 一致 |
| 绿卡返现右块描边 | `ddds:src/components/商品卡片/商品卡片.tsx:219` | `0.5px solid ${accentGold.primary2}` | `product-card.green-cashback-border` | #E3CA9E | 一致 |
| 绿卡返现文字 | `ddds:src/components/商品卡片/商品卡片.tsx:228` | `fontSize: 11, lineHeight: '14px', color: accentGold.brown2,` | `text.standard.11`、`product-card.green-cashback-text` | 11px/14px/400、#955931 | 一致 |
| 橙色底标签 | `ddds:src/components/商品卡片/商品卡片.tsx:150` | `'橙色底': { bg: accentOrange.opacity5, border: accentOrange.opacity30, text: accentOrange.primary },` | `product-card.tag-orange-bg`、`product-card.tag-orange-border`、`product-card.tag-orange-text` | #FFF8F2、#FFD7B3、#FF7A00 | 一致 |
| 蓝色底标签 | `ddds:src/components/商品卡片/商品卡片.tsx:151` | `'蓝色底': { bg: accentBlue.opacity5,  border: accentBlue.opacity30,  text: accentBlue.hover    },` | `product-card.tag-blue-bg`、`product-card.tag-blue-border`、`product-card.tag-blue-text` | #F2FAFF、#B3E1FF、#33AFFF | 一致 |
| 三列卡片尺寸 | `ddds:src/components/商品卡片/商品卡片.tsx:569` | `width: 120, minHeight: 209` | `product-card.three-col-width`、`product-card.three-col-min-height` | 120px、209px | 一致 |

### 2.7 IngredientBadge 配料标识
- **实现文件**：`packages/biz/src/ingredient-badge/`
- 基准：`ddds:src/components/配料标识/配料标识.tsx`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 高度 | `ddds:src/components/配料标识/配料标识.tsx:17` | `h-[18px]` | `ingredient-badge.height` | 18px | 一致 |
| 内边距 | `ddds:src/components/配料标识/配料标识.tsx:17` | `pl-[19px] pr-[2px] pt-[4px]` | `ingredient-badge.content-padding-left`、`space.2`、`space.4` | 19px、2px、4px | 一致 |
| 底图位置与高度 | `ddds:src/components/配料标识/配料标识.tsx:20` | `left-[9.24px] right-0 top-[3px] h-[15px]` | `ingredient-badge.bg-offset-left`、`space.3`、`ingredient-badge.bg-height` | 9.24px、3px、15px | 一致 |
| 文字 | `ddds:src/components/配料标识/配料标识.tsx:21-22` | `text-light-white` `text-[12px] font-semibold leading-[13px]` | `color.text.inverse`、`ingredient-badge.text` | #FFFFFF、12px/13px/600 | 一致 |
| 文字与箭头间距 | `ddds:src/components/配料标识/配料标识.tsx:21` | `gap-px` | `space.1` | 1px | 一致 |
| 盾牌图标 | `ddds:src/components/配料标识/配料标识.tsx:26` | `h-[17.06px] w-[14.5px]` | `ingredient-badge.shield-height`、`ingredient-badge.shield-width` | 17.06px、14.5px | 一致 |
| 箭头 | `ddds:src/components/配料标识/配料标识.tsx:24` | `<Icon name="Right 2" size={12} style={{ margin: -1, transform: 'scale(0.8333)' }} />` | ui `Icon`「Right 2」12 + `scale(0.8333)` | 显示约 10px | 一致 |

### 2.8 MemberBadge 会员标识
- **实现文件**：`packages/biz/src/member-badge/`
- 基准：`ddds:src/blocks/评价区/index.tsx` 的 `会员年限`（ddds 没有独立组件）

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 图标与胶囊间距 | `ddds:src/blocks/评价区/index.tsx:33` | `gap: 0.9` | `member-badge.icon-gap` | 0.9px | 一致 |
| 图标尺寸 | `ddds:src/blocks/评价区/index.tsx:34` | `width: 16, height: 16` | `size.icon.16` | 16px | 一致 |
| 胶囊高度与内边距 | `ddds:src/blocks/评价区/index.tsx:36` | `height: 9, padding: '0 1px 0 3px'` | `size.9`、`space.1`、`space.3` | 9px、1px、3px | 一致 |
| 文字颜色 | `ddds:src/blocks/评价区/index.tsx:37` | `color: accentGreen2.primary` | `color.member.default` | #218F47 | 一致 |
| 数字 | `ddds:src/blocks/评价区/index.tsx:38` | `fontWeight: 700, fontSize: 9, lineHeight: '8px', letterSpacing: 0.63` | `member-badge.number-text` | 9px/8px/700 | 一致 |
| 单位 | `ddds:src/blocks/评价区/index.tsx:39` | `fontSize: 8, fontWeight: 600, lineHeight: '8px', letterSpacing: 0.56` | `member-badge.unit-text` | 8px/8px/600 | 一致 |

### 2.9 ModuleTitle 模块标题
- **实现文件**：`packages/biz/src/module-title/`
- 基准：`ddds:src/components/模块标题/模块标题.tsx`（今日疯抢变体，4 个字形 + 火焰）

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 容器尺寸 | `ddds:src/components/模块标题/模块标题.tsx:21` | `width: 60, height: 22` | `module-title.frenzy-width`、`module-title.frenzy-height` | 60px、22px | 一致 |
| 「今」字形位置 | `ddds:src/components/模块标题/模块标题.tsx:28-31` | `left: 0,` `top: 4,` `width: 13.885,` `height: 13.931,` | `module-title/assets/layers.ts` `FRENZY_CHAR_LAYERS[0]` | inset 18.1818% 76.8583% 18.4955% 0% | 一致 |
| 「日」字形位置 | `ddds:src/components/模块标题/模块标题.tsx:40-43` | `left: 16.55,` `top: 4.31,` `width: 11.344,` `height: 13.625,` | `module-title/assets/layers.ts` `FRENZY_CHAR_LAYERS[1]` | inset 19.5909% 53.51% 18.4773% 27.5833% | 一致 |
| 「疯」字形位置 | `ddds:src/components/模块标题/模块标题.tsx:52-55` | `left: 30.56,` `top: 4,` `width: 13.901,` `height: 13.931,` | `module-title/assets/layers.ts` `FRENZY_CHAR_LAYERS[2]` | inset 18.1818% 25.8983% 18.4955% 50.9333% | 一致 |
| 「抢」字形位置 | `ddds:src/components/模块标题/模块标题.tsx:64-67` | `left: 45.87,` `top: 4,` `width: 13.962,` `height: 13.931,` | `module-title/assets/layers.ts` `FRENZY_CHAR_LAYERS[3]` | inset 18.1818% 0.28% 18.4955% 76.45% | 一致 |
| 火焰位置与旋转 | `ddds:src/components/模块标题/模块标题.tsx:76-80` | `left: 35.93,` `top: 8.53,` `width: 6.787,` `height: 9.032,` `transform: 'rotate(-11.31deg)',` | `module-title/assets/layers.ts` `FRENZY_FLAME`、`FRENZY_FLAME_TRANSFORM` | inset 38.7727% 28.805% 20.1727% 59.8833%，rotate(-11.31deg) | 一致 |

### 2.10 DividerTitle 分隔标题
- **实现文件**：`packages/biz/src/divider-title/`
- 基准：`ddds:src/components/分隔标题/分隔标题.tsx`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 整体高度 | `ddds:src/components/分隔标题/分隔标题.tsx:14` | `h-[36px]` | `divider-title.height` | 36px | 一致 |
| 细线位置、粗细与颜色 | `ddds:src/components/分隔标题/分隔标题.tsx:10` | `mt-[18.5px] h-[0.5px] min-w-0 flex-1 bg-dark-black10` | `divider-title.line-top`、`divider-title.line-thickness`、`color.border.default` | 18.5px、0.5px、#E6E6E6 | 一致 |
| 菱形尺寸、圆角与颜色 | `ddds:src/components/分隔标题/分隔标题.tsx:9` | `mt-[17px] size-[4px] shrink-0 rotate-45 rounded-[0.5px] bg-dark-black70` | `divider-title.diamond-top`、`divider-title.diamond-size`、`divider-title.diamond-radius`、`color.text.secondary` | 17px、4px、0.5px、#4D4D4D | 一致 |
| 左侧细线与菱形间距 | `ddds:src/components/分隔标题/分隔标题.tsx:16` | `ml-[10.83px]` | `divider-title.line-diamond-gap-left` | 10.83px | 一致 |
| 标题文字与左右间距 | `ddds:src/components/分隔标题/分隔标题.tsx:17` | `ml-[7.17px]` `px-px text-center text-[16px] leading-[22px] text-dark-black90` | `divider-title.diamond-text-gap-left`、`space.1`、`divider-title.title-text`、`color.text.primary` | 7.17px、1px、16px/22px/400、#1A1A1A | 一致 |
| 右侧间距 | `ddds:src/components/分隔标题/分隔标题.tsx:20-21` | `ml-[6.83px]` `ml-[10.17px]` | `divider-title.diamond-text-gap-right`、`divider-title.line-diamond-gap-right` | 6.83px、10.17px | 一致 |

---

## 3. 阶段 4 楼层

### 3.1 HomeHeader 首页顶部
- **实现文件**：`packages/blocks/src/home-header/`、`packages/blocks/src/templates/primary/`、`packages/ui/src/status-bar/`、`packages/ui/src/location-bar/`、`packages/biz/src/search-bar/`
- 基准：`ddds:src/dev/pages/首页.tsx:407-437`（头图、遮罩、状态栏、定位、搜索）；头图与遮罩由 PrimaryTemplate `heroImage` 承接（接手 T8）

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 头图高度 | `ddds:src/dev/pages/首页.tsx:412` | `width: '100%', height: 290,` | `primary-template.hero-height` | 290px | 一致（宽 100%：390 宽下铺满 390，按 D-7 核对；图片与 ddds `hero-bg.png` 逐字节相同，接手 T8） |
| 头图遮罩 | `ddds:src/dev/pages/首页.tsx:416` | `linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.12) 28%, rgba(0,0,0,0) 55%)` | `primary-template.hero-mask` | rgba(0,0,0,0.45)→rgba(0,0,0,0.12)→rgba(0,0,0,0) | 一致 |
| 状态栏高度 | `ddds:src/components/状态栏/状态栏.tsx:49` | `height: 59,` | `status-bar.height` | 59px | 一致（首页用浅色图标 `theme="light"`，`首页.tsx:420-421`） |
| 状态栏时间文字 | `ddds:src/components/状态栏/状态栏.tsx:59-63` | `fontSize: 17,` `fontWeight: 600,` `lineHeight: '22px',` | `status-bar.time-text` | 17px/22px/600 | 一致 |
| 状态栏灵动岛 | `ddds:src/components/状态栏/状态栏.tsx:77-79` | `width: 125,` `height: 37,` `backgroundColor: '#000',` | `status-bar.pill-width`、`status-bar.pill-height`、`status-bar.pill-bg` | 125px、37px、#000000 | 一致 |
| 定位地址文字 | `ddds:src/components/定位/定位.tsx:39` | `fontSize: 15, fontWeight: 500, lineHeight: '16px', color: '#fff',` | `location-bar.address-text`、`color.text.inverse` | 15px/16px/500、#FFFFFF | 一致 |
| 站点标签底色 | `ddds:src/components/定位/定位.tsx:45` | `backgroundColor: 'rgba(255,255,255,0.3)'` | `location-bar.station-badge-bg` | rgba(255,255,255,0.3) | 一致 |
| 搜索区留白 | `ddds:src/dev/pages/首页.tsx:425` | `padding: '0 9px', marginTop: 9, marginBottom: 9` | `space.9` | 9px | 一致（左右 9 由 SearchBar 自带，上下 9 是楼层的 gap 与 paddingBottom） |
| 搜索按钮宽 | `ddds:src/dev/pages/首页.tsx:432` | `width: 50, height: 28` | `search-bar.btn-width`、`search-bar.btn-height` | 52px、28px | 偏差：ddds 首页内联的「紧凑搜索框」按钮宽 50、扫码图标 20（`:429`）、间距 6（`:428`），ddds 组件「搜索栏」是 52/16/9（`搜索栏.tsx:34`、`:27`、`:25`）；实现复用组件版 SearchBar，宽差 2px，未处理 |

### 3.2 HomeBanner 首页横幅
- **实现文件**：`packages/blocks/src/home-banner/`、`packages/blocks/src/templates/primary/`
- 基准：`ddds:src/blocks/Banner/index.tsx`（首页内联版 `首页.tsx:310-318` 取值相同）

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 左右留白 | `ddds:src/blocks/Banner/index.tsx:9` | `padding: '0 9px'` | `space.9` | 9px | 一致 |
| 上间距 | `ddds:src/blocks/Banner/index.tsx:9` | `marginTop: 12` | `space.12` | 12px | 一致 |
| 圆角 | `ddds:src/blocks/Banner/index.tsx:10` | `borderRadius: 9, overflow: 'hidden'` | `radius.9` | 9px | 一致（裁切同为 `overflow: hidden`） |
| 图片铺满 | `ddds:src/blocks/Banner/index.tsx:11` | `width: '100%', display: 'block'` | 楼层内 `<img>` `width: '100%'`、`display: 'block'`、`objectFit: 'cover'` | 390 宽下图片宽 372 | 一致（D-7：390 − 9 × 2 = 372，按比例缩放） |
| 所在区域底色 | `ddds:src/dev/pages/首页.tsx:458` | `backgroundColor: '#F5F5F5'` | `color.bg.page` | #F5F5F5 | 一致（由 PrimaryTemplate 的 `bg-page` 提供） |

### 3.3 HomeIconGrid 首页金刚位
- **实现文件**：`packages/blocks/src/home-icon-grid/`、`packages/biz/src/icon-grid/`
- 基准：`ddds:src/blocks/金刚位区/index.tsx`（首页内联版 `首页.tsx:445-451` 同结构）

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 楼层背景渐变 | `ddds:src/blocks/金刚位区/index.tsx:24` | `linear-gradient(180deg, ${light.white} 0%, ${dark.black4} 100%)` | `icon-grid.block-bg-gradient` | #FFFFFF→#F5F5F5 | 一致（`dark.black4` #F5F5F5，`ddds:src/tokens/colors.ts:24`；`首页.tsx:445` 同为 `#F5F5F5`。接手整修 A 把组件值由 #FAFAFC 改为 #F5F5F5，描述改写为本行出处） |
| 楼层圆角 | `ddds:src/blocks/金刚位区/index.tsx:24` | `borderRadius: '12px 12px 0 0', marginTop: 9` | `radius.12`、`space.9` | 12px、9px | 一致（只有上两角） |
| 内部组件去底色、去圆角、去下内边距 | `ddds:src/blocks/金刚位区/index.tsx:34` | `style={{ backgroundColor: 'transparent', borderRadius: 0, paddingBottom: 0 }}` | `radius.0`、`space.0` | 0px、0px | 一致 |
| 图标尺寸 | `ddds:src/blocks/金刚位区/index.tsx:28` | `iconSize: i.小图标 ? 38 : 48,` | `icon-grid.small-icon-size`、`icon-grid.standard-icon-size` | 38px、48px | 一致 |
| 卡片上内边距与列间距 | `ddds:src/components/金刚位/金刚位.tsx:177-183` | `paddingTop: 12,` `paddingLeft: 9,` `gap: 9,` | `space.12`、`space.9` | 12px、9px | 一致 |
| 角标 | `ddds:src/components/金刚位/金刚位.tsx:55-57` | `backgroundColor: '#FF3133',` `borderRadius: '7.5px 7.5px 7.5px 2px',` | `icon-grid.badge-bg`、`icon-grid.badge-radius-round`、`icon-grid.badge-radius-sharp` | #FF3133、7.5px、2px | 一致 |

### 3.4 HomeTodayFrenzy 首页今日疯抢
- **实现文件**：`packages/blocks/src/home-today-frenzy/`、`packages/biz/src/today-frenzy/`
- 基准：`ddds:src/blocks/今日疯抢区/index.tsx` + 组件 `ddds:src/components/今日疯抢/今日疯抢.tsx`（组件取值另见 §2.3）

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 楼层上间距 | `ddds:src/blocks/今日疯抢区/index.tsx:13` | `marginTop: 9` | `space.9` | 9px | 一致 |
| 模块左右外边距与圆角 | `ddds:src/components/今日疯抢/今日疯抢.tsx:190-191` | `margin: '0 9px',` `borderRadius: 9,` | `space.9`、`radius.9` | 9px、9px | 一致（390 宽下模块宽 372） |
| 去翻牌按钮 | `ddds:src/components/今日疯抢/今日疯抢.tsx:63-66` | `marginTop: 5,` `width: 51,` `height: 16,` | `space.5`、`today-frenzy.flip-btn-width`、`today-frenzy.flip-btn-height` | 5px、51px、16px | 一致 |
| 去翻牌文字 | `ddds:src/components/今日疯抢/今日疯抢.tsx:77` | `fontSize: 11, color: '#fff', fontFamily: 'PingFang SC, sans-serif', lineHeight: '14px'` | `text.standard.11`、`color.text.inverse` | 11px/14px/400、#FFFFFF | 一致 |
| 今日翻牌次数文字 | `ddds:src/components/今日疯抢/今日疯抢.tsx:83` | `fontSize: 11, color: '#FF3133', fontFamily: FONT, marginTop: 3, lineHeight: '14px'` | `text.standard.11`、`color.price.default`、`space.3` | 11px/14px/400、#FF3133、3px | 一致 |
| 品牌行 | `ddds:src/components/今日疯抢/今日疯抢.tsx:112` | `height: 16,` `marginBottom: 2` | `today-frenzy.item-brand-height`、`space.2` | 16px、2px | 一致 |

### 3.5 HomeFeatures 首页叮咚特色
- **实现文件**：`packages/blocks/src/home-features/`、`packages/biz/src/dingdong-features/`
- 基准：`ddds:src/blocks/叮咚特色区/index.tsx` + 组件 `ddds:src/components/叮咚特色/叮咚特色.tsx`（组件取值另见 §2.4）

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 楼层上间距 | `ddds:src/blocks/叮咚特色区/index.tsx:13` | `marginTop: 9` | `space.9` | 9px | 一致（首页内联版 `首页.tsx:440` 同为 9） |
| 标题行 | `ddds:src/components/叮咚特色/叮咚特色.tsx:18` | `padding: '0 9px', height: 24, gap: 6,` | `space.9`、`size.24`、`space.6` | 9px、24px、6px | 一致 |
| 活动入口 | `ddds:src/components/叮咚特色/叮咚特色.tsx:32-33` | `borderRadius: 10.22,` `height: 18, padding: '0 8px',` | `dingdong-features.activity-button-radius`、`dingdong-features.activity-button-height`、`space.8` | 10.22px、18px、8px | 一致 |
| 瓷片尺寸与圆角 | `ddds:src/components/叮咚特色/叮咚特色.tsx:58-60` | `width: 74, height: 85,` `borderRadius: 9,` | `dingdong-features.tile-width`、`dingdong-features.tile-height`、`dingdong-features.tile-radius` | 74px、85px、9px | 一致 |
| 瓷片内间距 | `ddds:src/components/叮咚特色/叮咚特色.tsx:62` | `justifyContent: 'center', gap: 3, padding: '3px 0',` | `space.3` | 3px | 一致 |
| 瓷片图片 | `ddds:src/components/叮咚特色/叮咚特色.tsx:73` | `width: 50, height: 50, borderRadius: 4,` | `dingdong-features.tile-image-size`、`dingdong-features.tile-image-radius` | 50px、4px | 一致 |

### 3.6 ProductWaterfall 商品瀑布流
- **实现文件**：`packages/blocks/src/product-waterfall/`、`packages/biz/src/product-card/`、`packages/blocks/src/templates/primary/`
- 基准：`ddds:src/blocks/商品瀑布流/index.tsx`（首页内联版 `首页.tsx:466-478` 取值相同）

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 楼层内边距与两列间距 | `ddds:src/blocks/商品瀑布流/index.tsx:42` | `padding: '9px 9px 16px', display: 'flex', gap: 9,` | `space.9`、`space.16` | 9px、16px | 一致 |
| 列内卡片间距 | `ddds:src/blocks/商品瀑布流/index.tsx:44` | `flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 9` | `size.0`、`space.9` | 0px、9px | 一致（两列各 `flex: 1`：390 宽下每列 (390 − 27) ÷ 2 = 181.5） |
| 区域底色 | `ddds:src/dev/pages/首页.tsx:466` | `backgroundColor: '#F5F5F5', padding: '9px 9px 16px'` | `color.bg.page` | #F5F5F5 | 一致（由 PrimaryTemplate 的 `bg-page` 提供） |
| 双列卡片圆角与底色 | `ddds:src/components/商品卡片/商品卡片.tsx:446-449` | `backgroundColor: light.white,` `borderRadius: 12,` | `color.bg.card`、`radius.12` | #FFFFFF、12px | 一致 |
| 双列卡片信息区内边距 | `ddds:src/components/商品卡片/商品卡片.tsx:462-463` | `gap: 6,` `padding: '6px 9px 9px',` | `space.6`、`space.9` | 6px、9px | 一致 |

### 3.7 ReviewArea 评价区
- **实现文件**：`packages/blocks/src/review-area/`
- 基准：`ddds:src/blocks/评价区/index.tsx`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 卡片外边距、底色、圆角、内边距 | `ddds:src/blocks/评价区/index.tsx:63` | `margin: '9px 9px 0', background: light.white, borderRadius: 12, padding: '18px 9px 12px', display: 'flex', flexDirection: 'column', gap: 12` | `space.page.gutter`、`color.bg.card`、`radius.card`、`space.18`、`space.card.padding`、`space.12` | 9px、#FFFFFF、12px、18px、9px、12px | 一致 |
| 标题「评价」 | `ddds:src/blocks/评价区/index.tsx:67` | `fontSize: 16, lineHeight: '18px', fontWeight: 500, color: dark.black90` | `text.header.16`、`color.text.primary` | 16px/18px/500、#1A1A1A | 一致 |
| 评价总数 | `ddds:src/blocks/评价区/index.tsx:68` | `fontSize: 12, lineHeight: '14px', color: dark.black70` | `text.standard.12`、`color.text.secondary` | 12px/14px/400、#4D4D4D | 一致 |
| 好评率标签 | `ddds:src/blocks/评价区/index.tsx:70-71` | `color: accentGreen.primary` `fontSize: 12, lineHeight: '18px', fontWeight: 600` | `color.brand.default`、`review-area.rate-label-text` | #00B740、12px/18px/600 | 一致 |
| 好评率数值 | `ddds:src/blocks/评价区/index.tsx:72` | `marginLeft: 3, fontFamily: DDMC_SANS, fontSize: 13, lineHeight: '18px', fontWeight: 500` | `space.3`、`review-area.rate-value-text` | 3px、13px/18px/500 | 一致 |
| 评价卡底色渐变 | `ddds:src/blocks/评价区/index.tsx:14` | `linear-gradient(180deg, rgba(250,250,252,1) 20%, rgba(250,250,252,0) 100%)` | `review-area.review-card-fade-gradient` | #FAFAFC→rgba(250,250,252,0) | 一致 |
| 头像 | `ddds:src/blocks/评价区/index.tsx:96` | `width: 32, height: 32, borderRadius: '50%'` | `size.32`、`radius.full` | 32px、9999px | 一致 |
| 星级 | `ddds:src/blocks/评价区/index.tsx:103-106` | `gap: 4.5` `width: 10, height: 10` `opacity: 0.3` | `review-area.star-gap`、`size.10`、`review-area.star-empty-opacity` | 4.5px、10px、0.3 | 一致 |
| 评价正文 | `ddds:src/blocks/评价区/index.tsx:115` | `fontSize: 14, lineHeight: '22px', color: dark.black90` | `text.paragraph.14-loose`、`color.text.primary` | 14px/22px/400、#1A1A1A | 一致 |
| 评价图片圆角 | `ddds:src/blocks/评价区/index.tsx:118-120` | `gap: 6` `borderRadius: 6` | `space.6`、`radius.6` | 6px、6px | 一致 |
| 橙色小标签 | `ddds:src/blocks/评价区/index.tsx:47` | `Figma 底 #FEF2E5 / 字 #BE7022` | `review-area.orange-tag-bg`、`review-area.orange-tag-text` | #FEF2E5、#BE7022 | 一致（取 ddds 注释里的 Figma 原值；ddds 实际渲染用最接近的色板 `accentGold.hover2`/`accentGold.pressed`，见 `:48`） |

### 3.8 Faq 常见问题
- **实现文件**：`packages/blocks/src/faq/`
- 基准：`ddds:src/blocks/常见问题/index.tsx`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 卡片外边距、底色、圆角、内边距 | `ddds:src/blocks/常见问题/index.tsx:26` | `margin: '9px 9px 0', background: light.white, borderRadius: 12, overflow: 'hidden', padding: '18px 9px 12px'` | `space.page.gutter`、`color.bg.card`、`radius.card`、`space.18`、`space.card.padding`、`space.12` | 9px、#FFFFFF、12px、18px、9px、12px | 一致 |
| 标题与总数 | `ddds:src/blocks/常见问题/index.tsx:28-30` | `gap: 4` `fontSize: 16, lineHeight: '18px', fontWeight: 500, color: dark.black90` `fontSize: 12, lineHeight: '14px', color: dark.black70` | `space.4`、`text.header.16`、`color.text.primary`、`text.standard.12`、`color.text.secondary` | 4px、16px/18px/500、#1A1A1A、12px/14px/400、#4D4D4D | 一致 |
| 问答卡底色 | `ddds:src/blocks/常见问题/index.tsx:7` | `Figma 问答卡底色 #FAFAFC` | `faq.card-bg` | #FAFAFC | 一致（取 ddds 注释里的 Figma 原值；ddds 渲染用 `dark.black4`，`:8`） |
| 问答卡圆角与内边距 | `ddds:src/blocks/常见问题/index.tsx:34` | `borderRadius: 12, padding: '12px 9px', display: 'flex', flexDirection: 'column', gap: 3` | `radius.card`、`space.12`、`space.card.padding`、`space.3` | 12px、12px、9px、3px | 一致 |
| 「问」标签底色 | `ddds:src/blocks/常见问题/index.tsx:36` | `小标签('问', accentYellow.primary)` | `faq.question-tag-bg` | #FFB51C | 一致 |
| 「答」标签底色 | `ddds:src/blocks/常见问题/index.tsx:9` | `Figma「答」标签底色 #2EB057` | `faq.answer-tag-bg` | #2EB057 | 一致（取注释里的 Figma 原值；ddds 渲染用 `accentGreen2.hover`，`:10`） |
| 标签尺寸与文字 | `ddds:src/blocks/常见问题/index.tsx:13-14` | `width: 16, height: 16, flexShrink: 0, borderRadius: 4` `fontSize: 10, lineHeight: '12px', fontWeight: 500, color: light.white` | `size.16`、`radius.4`、`text.header.10`、`color.text.inverse` | 16px、4px、10px/12px/500、#FFFFFF | 一致 |
| 问题文字 | `ddds:src/blocks/常见问题/index.tsx:37` | `fontSize: 14, lineHeight: '16px', fontWeight: 500, color: dark.black90` | `text.header.14`、`color.text.primary` | 14px/16px/500、#1A1A1A | 一致 |
| 答案文字与标签内边距 | `ddds:src/blocks/常见问题/index.tsx:40-41` | `padding: '3.5px 0'` `fontSize: 14, lineHeight: '22px', color: dark.black70` | `faq.answer-tag-padding-y`、`text.paragraph.14-loose`、`color.text.secondary` | 3.5px、14px/22px/400、#4D4D4D | 一致 |

### 3.9 QualityTraceability 品控溯源
- **实现文件**：`packages/blocks/src/quality-traceability/`
- 基准：`ddds:src/blocks/品控溯源/index.tsx`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 卡片外边距、白色内描边、圆角 | `ddds:src/blocks/品控溯源/index.tsx:62` | `margin: '9px 9px 0'` `inset 0 0 0 0.5px ${light.white}` `borderRadius: 12` | `space.page.gutter`、`size.0-5`、`quality-traceability.card-border-color`、`radius.card` | 9px、0.5px、#FFFFFF、12px | 一致 |
| 卡片内边距与间距 | `ddds:src/blocks/品控溯源/index.tsx:63` | `padding: '14px 9px 12px', display: 'flex', flexDirection: 'column', gap: 10` | `space.14`、`space.card.padding`、`space.12`、`space.10` | 14px、9px、12px、10px | 一致 |
| 卡片底色（两层渐变） | `ddds:src/blocks/品控溯源/index.tsx:16` | `rgba(255,255,255,0.4) 0%, rgba(255,255,255,0.4) 100%), linear-gradient(-88.62deg, rgb(236,254,243) 31.842%, rgb(217,249,229) 101.68%)` | `quality-traceability.card-bg-gradient-1`、`quality-traceability.card-bg-gradient-2` | rgba(255,255,255,0.4)、#ECFEF3→#D9F9E5 | 一致（rgb(236,254,243)=#ECFEF3，rgb(217,249,229)=#D9F9E5） |
| 标题叠色渐变 | `ddds:src/blocks/品控溯源/index.tsx:19` | `rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.6) 100%), linear-gradient(90deg, rgb(0,123,64) 0%, rgb(0,146,76) 100%)` | `quality-traceability.title-gradient-overlay`、`quality-traceability.title-gradient-base` | rgba(0,0,0,0.6)、#007B40→#00924C | 一致（rgb(0,123,64)=#007B40，rgb(0,146,76)=#00924C） |
| 标题文字 | `ddds:src/blocks/品控溯源/index.tsx:67` | `fontSize: 13, lineHeight: '18px', letterSpacing: 0.6, fontWeight: 700` | `quality-traceability.title-text` | 13px/18px/700 | 一致 |
| 盾牌尺寸 | `ddds:src/blocks/品控溯源/index.tsx:39` | `width: 15.75, height: 18` | `quality-traceability.shield-width`、`quality-traceability.shield-height` | 15.75px、18px | 一致 |
| 时间轴虚线 | `ddds:src/blocks/品控溯源/index.tsx:24` | `height: 0.5, opacity: 0.6` `accentGreen.hover` | `quality-traceability.timeline-line-height`、`quality-traceability.timeline-line-opacity`、`quality-traceability.timeline-dot-color` | 0.5px、0.6、#21CC46 | 一致 |
| 时间轴圆点 | `ddds:src/blocks/品控溯源/index.tsx:79` | `width: 5, height: 5, borderRadius: '50%', flexShrink: 0, background: accentGreen.hover` | `quality-traceability.timeline-dot-size`、`radius.full`、`quality-traceability.timeline-dot-color` | 5px、9999px、#21CC46 | 一致 |
| 步骤文字 | `ddds:src/blocks/品控溯源/index.tsx:82` | `fontSize: 12, lineHeight: '16px', color: dark.black70` | `text.paragraph.12`、`color.text.secondary` | 12px/16px/400、#4D4D4D | 一致（接手整修 A 由 `text.standard.12` 的 12/14 改为 12/16） |

### 3.10 SoulRecipe 灵魂菜谱
- **实现文件**：`packages/blocks/src/soul-recipe/`
- 基准：`ddds:src/blocks/灵魂菜谱/index.tsx`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 卡片外框 | `ddds:src/blocks/灵魂菜谱/index.tsx:39` | `margin: '9px 9px 0', background: light.white, borderRadius: 12, padding: '18px 9px'` | `space.page.gutter`、`color.bg.card`、`radius.card`、`space.18`、`space.card.padding` | 9px、#FFFFFF、12px、18px、9px | 一致 |
| 标题 | `ddds:src/blocks/灵魂菜谱/index.tsx:40` | `fontSize: 16, lineHeight: '18px', fontWeight: 500, color: dark.black90` | `text.header.16`、`color.text.primary` | 16px/18px/500、#1A1A1A | 一致 |
| 菜谱卡宽与纵向间距 | `ddds:src/blocks/灵魂菜谱/index.tsx:45` | `width: 306, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 18` | `soul-recipe.card-width`、`space.18` | 306px、18px | 一致（旧表写成 140/180/9，已改正） |
| 封面高度与圆角 | `ddds:src/blocks/灵魂菜谱/index.tsx:46` | `height: 230, borderRadius: 12` | `soul-recipe.cover-height`、`radius.card` | 230px、12px | 一致 |
| 卡片横向间距 | `ddds:src/blocks/灵魂菜谱/index.tsx:42` | `display: 'flex', gap: 9` | `space.9` | 9px | 一致 |
| 封面压暗 | `ddds:src/blocks/灵魂菜谱/index.tsx:11` | `linear-gradient(180deg, rgba(0,0,0,0) 50%, rgba(0,0,0,0.3) 100%)` | `soul-recipe.cover-dim-gradient` | rgba(0,0,0,0)→rgba(0,0,0,0.3) | 一致 |
| 封面文字 | `ddds:src/blocks/灵魂菜谱/index.tsx:50` | `top: 98` `fontSize: 24, fontWeight: 600, color: light.white` | `soul-recipe.cover-text-top`、`soul-recipe.cover-text`、`color.text.inverse` | 98px、24px/28px/600、#FFFFFF | 偏差：字号、字重一致（接手整修 A 新增组件值 `soul-recipe.cover-text`，字重由 500 改为 600）；字族 ddds 是 `zihunbudingti`（同行；`:18` 注释「无该字体时回退系统字体」），ddds 与本仓库都没有这个字体文件，字族未还原（沿用基础字族），待设计负责人认可；ddds 没写行高，沿用 28 |
| 封面文字阴影 | `ddds:src/blocks/灵魂菜谱/index.tsx:14` | `0 2px 0 rgb(193,69,0)` | `soul-recipe.cover-text-shadow` | 0px 2px 0px 0px #C14500 | 一致（rgb(193,69,0)=#C14500） |
| 播放图标 | `ddds:src/blocks/灵魂菜谱/index.tsx:54` | `top: 10, right: 12, width: 28.5, height: 28.5` | `space.10`、`space.12`、`soul-recipe.play-icon-size` | 10px、12px、28.5px | 一致 |
| 灵魂食材条 | `ddds:src/blocks/灵魂菜谱/index.tsx:56` | `gap: 6, padding: '6px 4px 6px 6px', borderRadius: 12` | `space.6`、`space.4`、`radius.card` | 6px、4px、12px | 一致 |
| 食材图 | `ddds:src/blocks/灵魂菜谱/index.tsx:59` | `width: 36, height: 36` `borderRadius: 8` `0.6px solid` | `size.36`、`radius.8`、`soul-recipe.image-border-width` | 36px、8px、0.6px | 一致 |
| 食材图描边色 | `ddds:src/blocks/灵魂菜谱/index.tsx:58` | `Figma 描边 #FFEAD3` | `soul-recipe.image-stroke` | #FFEAD3 | 一致（取注释里的 Figma 原值；ddds 渲染用 `accentGold.hover`，`:59`） |
| 食材标签 | `ddds:src/blocks/灵魂菜谱/index.tsx:63` | `Figma 底 #FFDBB4 / 字 #763900` | `soul-recipe.chip-bg`、`soul-recipe.chip-label-text` | #FFDBB4、#763900 | 一致（同上，ddds 渲染用 `accentOrange.opacity30`/`accentGold.brown1`，`:64`） |
| 引语文字 | `ddds:src/blocks/灵魂菜谱/index.tsx:69` | `Figma 字色 #FFF4CB` | `soul-recipe.description-text` | #FFF4CB | 一致（同上） |
| 菜谱元信息 | `ddds:src/blocks/灵魂菜谱/index.tsx:32` | `gap: 3, flexShrink: 0, fontSize: 14, lineHeight: '16px', color: dark.black90` | `space.3`、`text.standard.14`、`color.text.primary` | 3px、14px/16px/400、#1A1A1A | 一致 |
| 作者 | `ddds:src/blocks/灵魂菜谱/index.tsx:87-88` | `width: 18, height: 18, borderRadius: '50%'` `fontSize: 12, lineHeight: '14px', color: dark.black70` | `size.18`、`radius.full`、`text.standard.12`、`color.text.secondary` | 18px、9999px、12px/14px/400、#4D4D4D | 一致 |

### 3.11 IngredientNutrition 配料营养
- **实现文件**：`packages/blocks/src/ingredient-nutrition/`
- 基准：`ddds:src/blocks/配料营养/index.tsx`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 卡片外框 | `ddds:src/blocks/配料营养/index.tsx:96` | `margin: '9px 9px 0', background: light.white, borderRadius: 12, overflow: 'hidden', padding: '18px 9px'` | `space.9`、`color.bg.card`、`radius.12`、`space.18` | 9px、#FFFFFF、12px、18px | 一致 |
| 「配料表」标题 | `ddds:src/blocks/配料营养/index.tsx:98` | `{ ...标题样式, fontWeight: 500 }` | `text.header.16`、`color.text.primary` | 16px/18px/500、#1A1A1A | 一致（标题样式 16/18/black90 见 `:43`） |
| 「营养成分表」标题 | `ddds:src/blocks/配料营养/index.tsx:65` | `{ ...标题样式, fontWeight: 600 }` | `ingredient-nutrition.title-text` | 16px/18px/600 | 一致 |
| 配料卡与营养表底色 | `ddds:src/blocks/配料营养/index.tsx:11` | `Figma 配料卡 / 营养表底色 #FAFAFC` | `ingredient-nutrition.card-bg` | #FAFAFC | 一致（取注释里的 Figma 原值；ddds 渲染用 `dark.black4`） |
| 规格切换器 | `ddds:src/blocks/配料营养/index.tsx:67` | `padding: 1, borderRadius: 13` | `space.1`、`ingredient-nutrition.switcher-radius` | 1px、13px | 一致 |
| 规格切换器底色 | `ddds:src/blocks/配料营养/index.tsx:13` | `Figma 规格切换器底色 #F8F8F9` | `ingredient-nutrition.switcher-bg` | #F8F8F9 | 一致（同上） |
| 规格切换项 | `ddds:src/blocks/配料营养/index.tsx:72` | `padding: '3px 9px', borderRadius: on ? 14 : 4, background: on ? light.white : undefined, fontSize: 12, lineHeight: '14px'` | `space.3`、`space.9`、`ingredient-nutrition.switcher-active-radius`、`radius.4`、`color.bg.card`、`text.standard.12` | 3px、9px、14px、4px、#FFFFFF、12px/14px/400 | 一致 |
| 营养表首列 | `ddds:src/blocks/配料营养/index.tsx:48-49` | `'0 11px 9px 10px'` `0.6px solid ${首列分隔}` | `ingredient-nutrition.table-first-col-padding-right`、`space.10`、`space.9`、`ingredient-nutrition.first-col-border-width`、`color.border.subtle` | 11px、10px、9px、0.6px、#F5F5F5 | 一致（首列分隔是 #F5F5F5，见 `:15`） |
| 营养表表头 | `ddds:src/blocks/配料营养/index.tsx:50` | `height: 36` `lineHeight: '18px', color: dark.black90` | `size.36`、`text.paragraph.14`、`color.text.primary` | 36px、14px/18px/400、#1A1A1A | 一致（字号 14 见 `:49`） |
| 营养表右侧渐隐 | `ddds:src/blocks/配料营养/index.tsx:85` | `width: 40` | `ingredient-nutrition.table-fade-width`、`ingredient-nutrition.right-fade-gradient` | 40px、#FAFAFC→rgba(250,250,252,0) | 一致 |

### 3.12 RichTextDetail 图文详情
- **实现文件**：`packages/blocks/src/rich-text-detail/`、`packages/biz/src/product-info-list/`
- 基准：`ddds:src/blocks/图文详情/index.tsx`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 楼层上间距、圆角、底色 | `ddds:src/blocks/图文详情/index.tsx:19` | `marginTop: 9, borderRadius: 12, overflow: 'hidden', background: light.white` | `space.9`、`radius.12`、`color.bg.card` | 9px、12px、#FFFFFF | 一致 |
| 通栏宽度 | `ddds:src/blocks/图文详情/index.tsx:1` | `整块通栏 x=0 w=375，圆角 12 裁切` | 楼层不加左右外边距，宽度随页面 | 390 宽下 390 | 一致（D-7：ddds 注释按 375 画布，参考机型改 390 后通栏随屏宽为 390） |
| 详情长图 | `ddds:src/blocks/图文详情/index.tsx:23` | `display: 'block', width: '100%', height: 'auto'` | 楼层内 `<img>` `display: 'block'`、`width: '100%'`、`height: 'auto'` | 宽 390、高按原图比例 | 一致 |
| 信息列表标题 | `ddds:src/components/商品信息列表/商品信息列表.tsx:13` | `text-[16px] font-medium leading-[18px] text-dark-black90` | `text.header.16`、`color.text.primary` | 16px/18px/500、#1A1A1A | 一致 |
| 信息列表内边距 | `ddds:src/components/商品信息列表/商品信息列表.tsx:11` | `px-[18px] pt-[18px]` | `space.18` | 18px | 一致 |
| 信息列表左列 | `ddds:src/components/商品信息列表/商品信息列表.tsx:20` | `w-[90px] shrink-0 text-[14px] leading-[18px] text-dark-black70` | `product-info-list.label-width`、`product-info-list.label-line-height`、`color.text.secondary` | 90px、18px、#4D4D4D | 一致 |

---

## 4. 阶段 5 楼层与骨架

### 4.1 CategoryHeader 分类页头部
- **实现文件**：`packages/blocks/src/category-header/`
- 基准：`ddds:src/dev/pages/分类页.tsx:229-361`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 头部背景渐变 | `ddds:src/dev/pages/分类页.tsx:250` | `background: 'linear-gradient(153deg, #E1FCEC 0%, #FFE9ED 102%)',` | `category-header.bg-gradient` | #E1FCEC→#FFE9ED | 一致（铺满屏宽，390 宽下按 390 核对） |
| 搜索区高与内边距 | `ddds:src/dev/pages/分类页.tsx:261` | `height: 42, padding: '5px 9px'` | `space.9`、`space.5` | 9px、5px | 一致（区高 42 = 上下 5 + 搜索框 32；接手整修 A 由上下 2 改为 5） |
| 搜索框 | `ddds:src/dev/pages/分类页.tsx:263-264` | `height: 32, background: '#fff', borderRadius: 32,` `gap: 6, padding: '0 9px',` | `size.32`、`color.bg.card`、`radius.full`、`space.6`、`space.9` | 32px、#FFFFFF、9999px、6px、9px | 一致（全圆角按 G5 用 `radius.full`；图标与文字间距接手整修 A 由 2 改为 6） |
| 搜索占位文字 | `ddds:src/dev/pages/分类页.tsx:267` | `fontSize: 14, color: '#808080', fontFamily: FONT, lineHeight: '16px'` | `text.standard.14`、`color.text.tertiary` | 14px/16px/400、#808080 | 一致（接手整修 A 由 `color.text.secondary` #4D4D4D 改为 #808080） |
| 一级分类行 | `ddds:src/dev/pages/分类页.tsx:280-281` | `paddingLeft: 7, paddingRight: 44, height: 70,` `paddingTop: 3` | `category-header.list-padding-left`、`category-header.list-padding-right`、`category-header.category-row-height`、`category-header.list-padding-top` | 7px、44px、70px、3px | 一致 |
| 分类项尺寸与间距 | `ddds:src/dev/pages/分类页.tsx:291-294` | `width: 61, height: 67,` `gap: 4` | `category-header.item-width`、`category-header.item-height`、`category-header.item-gap` | 61px、67px、4px | 一致 |
| 图标框 | `ddds:src/dev/pages/分类页.tsx:300` | `width: 61, height: 45, flexShrink: 0,` | `category-header.item-width`、`category-header.icon-box-height` | 61px、45px | 一致 |
| 图标尺寸（选中 / 未选中） | `ddds:src/dev/pages/分类页.tsx:307-308` | `width: isSelected ? 45 : 39,` | `category-header.icon-size-selected`、`category-header.icon-size` | 45px、39px | 一致 |
| 名称胶囊 | `ddds:src/dev/pages/分类页.tsx:317-320` | `height: 16, flexShrink: 0,` `padding: '0 4px', borderRadius: 30,` `background: isSelected ? '#00B740' : 'transparent',` | `category-header.label-height`、`category-header.label-padding-x`、`category-header.label-radius`、`color.bg.brand` | 16px、4px、30px、#00B740 | 一致 |
| 名称文字 | `ddds:src/dev/pages/分类页.tsx:323-325` | `fontSize: 11, fontWeight: 500, lineHeight: '14px',` `color: isSelected ? '#fff' : '#1A1A1A',` | `category-header.label-text`、`color.text.inverse`、`color.text.primary` | 11px/14px/500、#FFFFFF、#1A1A1A | 一致（接手整修 A 新增组件值 `category-header.label-text`，字重由 400 改为 500） |
| 「全部」按钮 | `ddds:src/dev/pages/分类页.tsx:336` | `height: 70, width: 33` | `category-header.category-row-height`、`category-header.all-button-width` | 70px、33px | 一致 |
| 「全部」文字 | `ddds:src/dev/pages/分类页.tsx:348` | `fontSize: 12, color: '#00B740', fontFamily: FONT, lineHeight: '14px', fontWeight: 500` | `category-header.all-text`、`color.brand.default` | 12px/14px/500、#00B740 | 一致（接手整修 A 新增组件值 `category-header.all-text`，字重由 400 改为 500） |
| 头部与内容之间 | `ddds:src/dev/pages/分类页.tsx:361` | `height: 9, flexShrink: 0` | `space.9` | 9px | 一致（头部下内边距 9，透明、露出渐变；接手整修 A 由 3 改为 9） |

### 4.2 CategoryView 分类页主视图
- **实现文件**：`packages/blocks/src/category-view/`、`packages/biz/src/product-card/`（接手整修 A 起侧栏在楼层里自己实现，不再用 ui 的 Tabs）
- 基准：`ddds:src/dev/pages/分类页.tsx:364-490`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 二级分类侧栏宽与底色 | `ddds:src/dev/pages/分类页.tsx:368` | `width: 85, flexShrink: 0, background: '#FAFAFA',` | `category-view.sidebar-width`、`color.bg.page` | 85px、#F5F5F5 | 偏差：宽一致（接手整修 A 新增组件值，侧栏由 ui Tabs 竖排的 124 改为楼层自己实现的 85，保持 `tablist`/`tab`、`aria-selected` 与方向键）；底色 #FAFAFA 按 G5 复用 `color.bg.page` #F5F5F5（ΔE2000 1.02），小偏差不处理。旧表写成「width: 85, bg: #F7F8FA（分类页.tsx:290）」，已改正 |
| 侧栏行高 | `ddds:src/dev/pages/分类页.tsx:378` | `width: '100%', height: 48,` | `category-view.sidebar-row-height` | 48px | 一致 |
| 选中行底色 | `ddds:src/dev/pages/分类页.tsx:380` | `background: isSel ? '#fff' : 'transparent',` | `color.bg.card` | #FFFFFF | 一致 |
| 选中行阴影 | `ddds:src/dev/pages/分类页.tsx:382` | `boxShadow: isSel ? '-1px 5px 14px -14px rgba(0,0,0,0.38)' : 'none',` | `category-view.sidebar-active-shadow` | -1px 5px 14px -14px rgba(0,0,0,0.38) | 一致（接手 T16 补：整修 A 评审 Minor-1 指出这层阴影既没还原也没进表；未选中行无阴影） |
| 选中标条 | `ddds:src/dev/pages/分类页.tsx:389-390` | `width: 3, height: 24, background: '#00B740',` `borderRadius: '0 2px 2px 0',` | `size.3`、`size.24`、`color.brand.default`、`radius.2` | 3px、24px、#00B740、2px | 一致（接手整修 A 新增：选中行左侧竖直居中，旧表写成 h16 w3，已改正） |
| 侧栏文字 | `ddds:src/dev/pages/分类页.tsx:394-397` | `fontSize: 12, lineHeight: '14px', fontFamily: FONT,` `color: isSel ? '#00B740' : '#1A1A1A',` `fontWeight: isSel ? 500 : 400,` | `text.standard.12`、`category-view.sidebar-active-text`、`color.brand.default`、`color.text.primary` | 12px/14px/400、12px/14px/500、#00B740、#1A1A1A | 一致（接手整修 A 由 14/16 改为 12/14；选中 500 用组件值 `category-view.sidebar-active-text`） |
| 三级标签栏 | `ddds:src/dev/pages/分类页.tsx:416-421` | `height: 40, display: 'flex', alignItems: 'center',` `flex: 1, display: 'flex', gap: 6,` `padding: '0 0 0 9px'` | `category-view.sub-tag-bar-height`、`space.6`、`space.9` | 40px、6px、9px | 一致（接手整修 A：栏高 40、标签间距由 2 改为 6） |
| 三级标签 | `ddds:src/dev/pages/分类页.tsx:431` | `height: 22, padding: '0 8px', borderRadius: 3` | `category-view.sub-tag-height`、`space.8`、`radius.3` | 22px、8px、3px | 一致（接手整修 A 由高 24、圆角 2 改正） |
| 三级标签底色 | `ddds:src/dev/pages/分类页.tsx:433` | `background: isActive ? '#F2FBF5' : '#F5F5F5',` | `color.bg.brand-subtle`、`color.bg.page` | #F2FBF5、#F5F5F5 | 一致 |
| 三级标签文字 | `ddds:src/dev/pages/分类页.tsx:437-438` | `fontSize: 11, lineHeight: '14px'` `color: isActive ? '#00B740' : '#1A1A1A',` | `text.standard.11`、`color.text.brand`、`color.text.primary` | 11px/14px/400、#00B740、#1A1A1A | 一致 |
| 排序栏 | `ddds:src/dev/pages/分类页.tsx:460-462` | `height: 32,` `padding: '0 9px',` `borderBottom: '0.5px solid #F5F5F5'` | `size.32`、`space.9`、`size.0-5`、`color.border.subtle` | 32px、9px、0.5px、#F5F5F5 | 一致（接手整修 A 由高 24 改为 32；0.5 分隔线用内侧阴影画——Chromium 在 1 倍屏上会把 0.5px 的 border 取整成 1px） |
| 排序项间距 | `ddds:src/dev/pages/分类页.tsx:467` | `display: 'flex', gap: 16` | `space.16` | 16px | 一致 |
| 排序文字 | `ddds:src/dev/pages/分类页.tsx:469` | `fontSize: 12, color: '#4D4D4D', fontFamily: FONT, lineHeight: '14px'` | `text.standard.12`、`color.text.secondary` | 12px/14px/400、#4D4D4D | 一致（接手整修 A 由 14 改为 12；ddds 排序项没有选中态，本楼层的选中项只换成 `color.text.brand`） |

### 4.3 CartHeader 购物车头部
- **实现文件**：`packages/blocks/src/cart-header/`
- 基准：`ddds:src/dev/pages/购物车.tsx`（头部 `:66-82`、配送地址 `:389`、满减条 `:399-411`）。实现是「站点名 + 时效 + 满减/免运费条」的组合，与 ddds 的版式不是一一对应，下面逐项写差异

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 左右留白 | `ddds:src/dev/pages/购物车.tsx:66` | `display: 'flex', alignItems: 'center', padding: '0 9px'` | `space.9` | 9px | 一致 |
| 配送地址文字 | `ddds:src/dev/pages/购物车.tsx:389` | `fontSize: 12, color: DARK2, fontFamily: F, lineHeight: '14px'` | `text.standard.12`、`color.text.secondary` | 12px/14px/400、#4D4D4D | 一致（站点名按 ddds「配送至：…」还原，DARK2 #4D4D4D 见 `:24`；接手整修 A 由 16/18/500 #1A1A1A 改正） |
| 满减条底与圆角 | `ddds:src/dev/pages/购物车.tsx:399` | `background: '#fff', borderRadius: 12` | `color.bg.brand-subtle`、`radius.card` | #F2FBF5、12px | 偏差：ddds 满减行在白色卡片里，实现是浅绿底的独立横条；圆角一致 |
| 满减文案 | `ddds:src/dev/pages/购物车.tsx:406` | `fontSize: 12, color: DARK, fontFamily: F, lineHeight: '14px'` | `text.standard.12`、`color.text.primary` | 12px/14px/400、#1A1A1A | 一致（接手整修 A 由 14/500 改为 12/400） |
| 「去凑单」 | `ddds:src/dev/pages/购物车.tsx:409` | `fontSize: 12, color: GREEN, fontFamily: F, lineHeight: '14px'` | `text.standard.12`、`color.brand.default` | 12px/14px/400、#00B740 | 一致（GREEN #00B740，`:21`；接手整修 A 由 14/500 改为 12/400） |
| 送达时效 | `ddds:src/dev/pages/购物车.tsx:187` | `fontSize: 11, color: GREEN, fontFamily: F, lineHeight: '14px'` | `text.standard.12`、`color.brand.default` | 12px/14px/400、#00B740 | 偏差：ddds「明日送达」在商品行里、11 号；实现放在头部、12 号 |

### 4.4 CartItemGroup 购物车商品组
- **实现文件**：`packages/blocks/src/cart-item-group/`
- 基准：`ddds:src/dev/pages/购物车.tsx`（商品行 `:170-200`、失效区 `:448-462`）

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 卡片间距与留白 | `ddds:src/dev/pages/购物车.tsx:381` | `display: 'flex', flexDirection: 'column', gap: 9, padding: '0 9px'` | `space.9` | 9px | 一致 |
| 卡片底色与圆角 | `ddds:src/dev/pages/购物车.tsx:422` | `background: '#fff', borderRadius: 12` | `color.bg.card`、`radius.card` | #FFFFFF、12px | 一致 |
| 商品行内边距与间距 | `ddds:src/dev/pages/购物车.tsx:170` | `display: 'flex', gap: 9, alignItems: 'flex-start', padding: 9` | `space.9`、`space.8` | 9px、8px | 偏差：元素间距 ddds 9、实现 8 |
| 商品图 | `ddds:src/dev/pages/购物车.tsx:175-176` | `width: 75, height: 75` `borderRadius: 9` | `cart-item-group.image-size`、`radius.9`、`color.bg.card` | 75px、9px、#FFFFFF | 一致（白底 `:176`；接手整修 A 由 72/r2 改正） |
| 商品图叠色 | `ddds:src/dev/pages/购物车.tsx:178` | `background: '#f8f8f8', mixBlendMode: 'multiply', borderRadius: 9` | `cart-item-group.image-overlay` | #F8F8F8 | 一致（接手整修 A 新增；图片按 contain 铺，`:177`） |
| 商品名 | `ddds:src/dev/pages/购物车.tsx:183` | `fontSize: 14, color: DARK, fontFamily: F, lineHeight: '16px'` | `text.standard.14`、`color.text.primary` | 14px/16px/400、#1A1A1A | 一致（接手整修 A 由 500 改为 400） |
| 划线价 | `ddds:src/dev/pages/购物车.tsx:194` | `fontSize: 12, color: GRAY, fontFamily: F, lineHeight: '14px', textDecoration: 'line-through'` | `text.strike.12`、`color.text.tertiary` | 12px/14px/400、#808080 | 一致（GRAY #808080，`:23`；接手整修 A 由 10 号 #B3B3B3 改正） |
| 失效区标题 | `ddds:src/dev/pages/购物车.tsx:451` | `fontSize: 14, color: DARK, fontFamily: F, lineHeight: '16px'` | `text.standard.14`、`color.text.primary` | 14px/16px/400、#1A1A1A | 一致（接手整修 A 由 500 #4D4D4D 改正；标题文案仍是「失效商品 (N)」） |
| 「清空失效商品」 | `ddds:src/dev/pages/购物车.tsx:452` | `fontSize: 14, color: RED, fontFamily: F, lineHeight: '16px'` | `text.standard.14`、`color.status.error` | 14px/16px/400、#FF3133 | 一致（RED #FF3133，`:20`；破坏性操作取 `color.status.error`。接手整修 A 由 12 号灰字改正） |

### 4.5 CartSettleBar 购物车结算栏
- **实现文件**：`packages/blocks/src/cart-settle-bar/`
- 基准：`ddds:src/dev/pages/购物车.tsx:511-540`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 栏底色与内边距 | `ddds:src/dev/pages/购物车.tsx:511` | `background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 9px 6px 18px'` | `color.bg.card`、`space.6`、`space.9`、`space.18` | #FFFFFF、6px、9px、18px | 一致（接手整修 A 左内边距由 9 改为 18） |
| 全选 | `ddds:src/dev/pages/购物车.tsx:512-514` | `onClick={toggleAll}` `fontSize: 12, color: DARK, fontFamily: F, lineHeight: '14px'` | `text.standard.12`、`color.text.primary` | 12px/14px/400、#1A1A1A | 一致（接手整修 A 由 14/16 #4D4D4D 改正）。行为：接手 T7 起全选是真实状态变化（绑定 `set cartCheckedIds`，`content/pages/cart/page.json`；测试 `packages/page/test/browser/cart-page.test.tsx:81`），旧表「全选联动状态」而实际只弹 toast 的情况已不存在 |
| 合计 | `ddds:src/dev/pages/购物车.tsx:519` | `fontSize: 12, color: DARK, fontFamily: F, lineHeight: '14px'` | `text.standard.12`、`color.text.primary` | 12px/14px/400、#1A1A1A | 一致 |
| 已减金额 | `ddds:src/dev/pages/购物车.tsx:522` | `fontSize: 12, color: RED, fontFamily: F, lineHeight: '14px'` | `text.standard.11`、`color.price.default` | 11px/14px/400、#FF3133 | 偏差：字号 ddds 12、实现 11 |
| 合计与按钮间距 | `ddds:src/dev/pages/购物车.tsx:516` | `display: 'flex', alignItems: 'center', gap: 6` | `space.6` | 6px | 一致（接手整修 A 由 12 改为 6） |
| 结算按钮 | `ddds:src/dev/pages/购物车.tsx:535-537` | `width: 105, background: 'linear-gradient(to right, #ff5758, #ef3d3e)',` `borderRadius: 100,` `padding: '12px 14px',` | `cart-settle-bar.button-width`、`gradient.promo-red`、`radius.full`、`space.12`、`space.14` | 105px、#FF5758→#EF3D3E、9999px、12px、14px | 一致（高 42 = 12 + 18 + 12；渐变复用 `gradient.promo-red`，ΔE2000 0，向右 90deg；全圆角按 G5 用 `radius.full`。接手整修 A 由 ui Button 绿色 Large 30 改为楼层里的 Pressable：ui Button 没有红色类型） |
| 结算按钮文字 | `ddds:src/dev/pages/购物车.tsx:539` | `fontSize: 16, color: '#fff', fontFamily: F, lineHeight: '18px'` | `text.standard.16`、`color.text.inverse` | 16px/18px/400、#FFFFFF | 一致（接手整修 A 新增） |

### 4.6 ProfileHeader「我的」头部与会员卡
- **实现文件**：`packages/blocks/src/profile-header/`
- 基准：`ddds:src/dev/pages/我的.tsx:180-370`（接手 T9 按 ddds 还原；黑金卡等无来源会员态已按 Q4 取 A 删除，旧表两行黑金卡不再出现）

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 背景层高度 | `ddds:src/dev/pages/我的.tsx:183` | `position: 'absolute', top: 0, left: 0, right: 0, height: 290,` | `profile-header.bg-height` | 290px | 一致（左右铺满，390 宽下按 390 核对） |
| 右上光晕 | `ddds:src/dev/pages/我的.tsx:186` | `radial-gradient(ellipse 300px 220px at 100% 0%, rgba(255,228,233,1) 0%, rgba(255,255,255,0) 60%),` | `profile-header.bg-glow-width`、`profile-header.bg-glow-height`、`profile-header.bg-glow-pink`、`profile-header.bg-glow-fade` | 300px、220px、#FFE4E9、rgba(255,255,255,0) | 一致（rgba(255,228,233,1)=#FFE4E9） |
| 左上光晕 | `ddds:src/dev/pages/我的.tsx:187` | `rgba(225,252,236,1) 0%, rgba(255,255,255,1) 60%` | `profile-header.bg-glow-green`、`color.bg.card` | #E1FCEC、#FFFFFF | 一致 |
| 头像 | `ddds:src/dev/pages/我的.tsx:205` | `width: 48, height: 48, borderRadius: '50%'` | `profile-header.avatar-size` | 48px | 一致 |
| 昵称 | `ddds:src/dev/pages/我的.tsx:217` | `fontSize: 18, fontWeight: 500, color: DARK, lineHeight: '22px'` | `text.header.18`、`color.text.primary` | 18px/22px/500、#1A1A1A | 一致 |
| 账号 | `ddds:src/dev/pages/我的.tsx:222` | `fontSize: 12, color: GRAY, lineHeight: '14px'` | `text.standard.12`、`color.text.tertiary` | 12px/14px/400、#808080 | 一致 |
| 右上设置与通知图标 | `ddds:src/dev/pages/我的.tsx:230` | `width: 22, height: 22, display: 'block', opacity: 0.9` | `profile-header.action-icon-size`、`profile-header.action-icon-opacity` | 22px、0.9 | 一致 |
| 会员卡高度 | `ddds:src/dev/pages/我的.tsx:261` | `height: 180, borderRadius: 12` | `profile-header.member-card-height` | 180px | 一致 |
| 会员状态文字 | `ddds:src/dev/pages/我的.tsx:274` | `fontSize: 12, fontWeight: 500, color: '#FFE3A0'` | `profile-header.status-text`、`profile-header.status-color` | 12px/17.39px/500、#FFE3A0 | 一致（ddds 没写行高，取 17.39，见变量描述） |
| 「立即开通」底 | `ddds:src/dev/pages/我的.tsx:279` | `linear-gradient(93deg, rgb(255,236,190) 0%, rgb(241,206,124) 100%)` | `profile-header.action-bg` | #FFECBE→#F1CE7C | 一致（rgb(255,236,190)=#FFECBE，rgb(241,206,124)=#F1CE7C） |
| 「立即开通」按钮 | `ddds:src/dev/pages/我的.tsx:278-281` | `height: 24, borderRadius: 15,` `paddingLeft: 9, paddingRight: 6, gap: 2,` | `size.24`、`radius.15`、`space.9`、`space.6`、`space.2` | 24px、15px、9px、6px、2px | 一致 |
| 「立即开通」文字 | `ddds:src/dev/pages/我的.tsx:284` | `fontSize: 12, fontWeight: 500, color: '#55331D'` | `profile-header.action-text`、`profile-header.action-color` | 12px/17.39px/500、#55331D | 一致 |
| 子卡容器位置 | `ddds:src/dev/pages/我的.tsx:294` | `top: 49, left: 9, right: 9, bottom: 9,` | `profile-header.subcards-top`、`space.9` | 49px、9px | 一致 |
| 子卡底 | `ddds:src/dev/pages/我的.tsx:300` | `linear-gradient(180deg, rgba(254,255,228,0) 82%, rgba(205,255,207,0.8) 100%), #fff` | `profile-header.subcard-bg`、`color.bg.card` | rgba(254,255,228,0)→rgba(205,255,207,0.8)、#FFFFFF | 一致 |
| 子卡标题 | `ddds:src/dev/pages/我的.tsx:305` | `fontSize: 14, fontWeight: 600, color: DARK` | `profile-header.subcard-title`、`color.text.primary` | 14px/20px/600、#1A1A1A | 一致 |
| 「低价爆品」标签 | `ddds:src/dev/pages/我的.tsx:306-307` | `background: '#FFF4CB', borderRadius: 3, height: 16` `fontSize: 11, color: '#955931', lineHeight: '16px'` | `profile-header.subcard-tag-bg`、`radius.3`、`size.16`、`profile-header.subcard-tag-color`、`text.paragraph.11` | #FFF4CB、3px、16px、#955931、11px/16px/400 | 一致 |
| 子卡商品图 | `ddds:src/dev/pages/我的.tsx:314` | `width: 60, height: 60, borderRadius: 12, overflow: 'hidden', background: '#f5f5f5'` | `profile-header.subcard-product-size`、`color.bg.page` | 60px、#F5F5F5 | 一致 |
| 气泡偏移 | `ddds:src/dev/pages/我的.tsx:251` | `position: 'absolute', top: -13, right: 0` | `profile-header.bubble-offset` | 13px | 一致（楼层取负值） |

### 4.7 ProfileOrderBelt「我的」订单栏
- **实现文件**：`packages/blocks/src/profile-order-belt/`
- 基准：`ddds:src/dev/pages/我的.tsx:407-444`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 卡片 | `ddds:src/dev/pages/我的.tsx:407` | `margin: '9px 9px 0', background: '#fff', borderRadius: 12, overflow: 'hidden'` | `space.page.gutter`、`color.bg.card`、`radius.card` | 9px、#FFFFFF、12px | 一致 |
| 入口行内边距 | `ddds:src/dev/pages/我的.tsx:409` | `display: 'flex', paddingTop: 9, paddingBottom: 3` | `space.9`、`space.3` | 9px、3px | 一致 |
| 图标触控区 | `ddds:src/dev/pages/我的.tsx:413` | `width: 40, height: 40` | `profile-order-belt.icon-box-size` | 40px | 一致 |
| 入口文字 | `ddds:src/dev/pages/我的.tsx:428` | `fontSize: 12, color: DARK, lineHeight: '16px'` | `text.paragraph.12`、`color.text.primary` | 12px/16px/400、#1A1A1A | 一致 |
| 订单跟踪卡 | `ddds:src/dev/pages/我的.tsx:434` | `margin: '0 3px 3px', background: '#fafafc', borderRadius: 9, display: 'flex', alignItems: 'center', gap: 6, padding: 6` | `space.3`、`profile-order-belt.tracking-bg`、`radius.9`、`space.6` | 3px、#FAFAFC、9px、6px | 一致 |
| 跟踪卡商品图 | `ddds:src/dev/pages/我的.tsx:436` | `width: 44, height: 44, borderRadius: 6` | `size.44`、`radius.6` | 44px、6px | 一致 |
| 跟踪状态 | `ddds:src/dev/pages/我的.tsx:438` | `fontSize: 12, fontWeight: 500, color: DARK, lineHeight: '14px'` | `profile-order-belt.tracking-status-text`、`color.text.primary` | 12px/14px/500、#1A1A1A | 一致 |
| 跟踪说明 | `ddds:src/dev/pages/我的.tsx:439` | `fontSize: 11, color: DARK2, lineHeight: '14px'` | `text.standard.11`、`color.text.secondary` | 11px/14px/400、#4D4D4D | 一致 |

### 4.8 ProfileServiceGrid「我的」服务栏
- **实现文件**：`packages/blocks/src/profile-service-grid/`
- 基准：`ddds:src/dev/pages/我的.tsx:470-486`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 卡片与内边距 | `ddds:src/dev/pages/我的.tsx:471` | `margin: '9px 9px 0', background: '#fff', borderRadius: 12, padding: '9px 1px 15px'` | `space.page.gutter`、`color.bg.card`、`radius.card`、`space.9`、`space.1`、`space.15` | 9px、#FFFFFF、12px、9px、1px、15px | 一致 |
| 行间距 | `ddds:src/dev/pages/我的.tsx:473` | `marginBottom: ri < svcRows.length - 1 ? 12 : 0` | `space.12` | 12px | 一致 |
| 图标容器 | `ddds:src/dev/pages/我的.tsx:476` | `width: 40, height: 40` | `profile-service-grid.icon-box-size` | 40px | 一致 |
| 图标图片 | `ddds:src/dev/pages/我的.tsx:478` | `width: item.w, height: item.h, objectFit: 'contain'` | 楼层内 `<img>` 按原尺寸、`maxWidth: '100%'`、`maxHeight: '100%'`，在 40×40 容器里居中 | 原尺寸居中 | 一致（ddds 给原宽高再加 `contain`，实现按原尺寸并限制不超出容器，结果相同） |
| 文字 | `ddds:src/dev/pages/我的.tsx:481-482` | `fontSize: 12, color: DARK,` `lineHeight: '16px', textAlign: 'center', width: 71,` | `text.paragraph.12`、`color.text.primary`、`profile-service-grid.label-width` | 12px/16px/400、#1A1A1A、71px | 一致 |

### 4.9 CheckoutAddressDelivery 提单页收货地址
- **实现文件**：`packages/blocks/src/checkout-address-delivery/`
- 基准：Figma 提单页帧 `25720:188895` 的「收货地址模块」`25720:188907`（ddds 没有提单页）

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 模块圆角、底色、间距 | `figma:25720:188907` | `r=12 fill=#FFFFFF layout=V pad=0/0/0/0 gap=12` | `radius.card`、`color.bg.card`、`space.12` | 12px、#FFFFFF、12px | 一致（帧宽 372 = 390 − 9 × 2，按 D-7 核对） |
| 页签条 | `figma:25720:188908` | `372x36` `radii=12/12/0/0 fill=#F5F5F5` | `size.36`、`radius.card`、`color.bg.page` | 36px、12px、#F5F5F5 | 一致 |
| 选中页签 | `figma:25720:188909` | `fill=#FFFFFF fx=DROP_SHADOW(0,0,28,0,` | `color.bg.card`、`checkout-address-delivery.tab-shadow` | #FFFFFF、0px 0px 28px 0px rgba(0,0,0,0.06) | 一致 |
| 「送货上门」 | `figma:25720:188910` | `fill=#1A1A1A font=16/18/500/0` | `text.header.16`、`color.text.primary` | 16px/18px/500、#1A1A1A | 一致 |
| 「站点自提」 | `figma:25720:188916` | `fill=#808080 font=14/16/400/0` | `text.standard.14`、`color.text.tertiary` | 14px/16px/400、#808080 | 一致 |
| 异形连接 | `figma:25720:188911` | `50x36` | `checkout-address-delivery.tab-connector-width`、`size.36` | 50px、36px | 一致 |
| 地址 | `figma:I25720:188922;946:13138` | `fill=#1A1A1A font=16/18/500/0` | `text.header.16`、`color.text.primary` | 16px/18px/500、#1A1A1A | 一致 |
| 联系人 | `figma:I25720:188922;946:13142` | `fill=#808080 font=14/16/400/0` | `text.standard.14`、`color.text.tertiary` | 14px/16px/400、#808080 | 一致 |
| 地址箭头 | `figma:I25720:188922;946:13140` | `7x16` | `checkout-address-delivery.arrow-width`、`size.16` | 7px、16px | 一致 |
| 距离提示条 | `figma:25720:188923` | `r=9 fill=#FFF7F9 layout=H pad=9/0/9/6 gap=6` | `radius.9`、`color.status.error-subtle`、`space.9`、`space.6` | 9px、#FFF5F5、9px、6px | 偏差：底色 #FFF7F9 对 #FFF5F5，ΔE2000 1.22，按 G5 复用已有变量，未处理 |
| 「温馨提示」标签 | `figma:I25720:188923;918:13183` | `r=3 fill=#FFE9EA layout=H pad=2/3/2/3` | `radius.3`、`checkout-address-delivery.tip-tag-bg`、`space.2`、`space.3` | 3px、#FFE9EA、2px、3px | 一致 |
| 「温馨提示」文字 | `figma:I25720:188923;918:13184` | `fill=#FF3133 font=11/14/400/0` | `text.standard.11`、`color.status.error` | 11px/14px/400、#FF3133 | 一致 |
| 提示文案 | `figma:I25720:188923;918:13185` | `fill=#333333 font=12/14/400/0` | `text.standard.12`、`checkout-address-delivery.tip-text` | 12px/14px/400、#333333 | 一致 |
| 收货备注行 | `figma:25720:188924` | `stroke=#EBEBEB sw=0.5/0/0/0 sa=INSIDE layout=H pad=12/0/12/0 gap=6` | `checkout-address-delivery.remark-border`、`size.0-5`、`space.12`、`space.6` | #EBEBEB、0.5px、12px、6px | 一致 |
| 「收货备注」 | `figma:25720:188925` | `fill=#1A1A1A font=14/16/500/0` | `text.header.14`、`color.text.primary` | 14px/16px/500、#1A1A1A | 一致 |

### 4.10 CheckoutPayBar 提单页支付栏
- **实现文件**：`packages/blocks/src/checkout-pay-bar/`
- 基准：Figma 提单页帧的「支付栏」`25720:189033`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 栏底色与内边距 | `figma:25720:189034` | `fill=#FFFFFF layout=H pad=6/15/6/9` | `color.bg.card`、`space.6`、`space.15`、`space.9` | #FFFFFF、6px、15px、9px | 一致（帧宽 390 = 屏宽） |
| 「待支付」 | `figma:25720:189037` | `fill=#1A1A1A font=14/16/400/0` | `text.standard.14`、`color.text.primary` | 14px/16px/400、#1A1A1A | 一致 |
| 金额 | `figma:25720:189038` | `"¥":12/14/700/0; "88":20/20/700/0 #FF3133` | `text.price.12`、`text.price.20`、`color.price.default` | 12px/14px/700、20px/20px/700、#FF3133 | 一致 |
| 已优惠 | `figma:25720:189039` | `"已优惠":11/14/400/0 #FF3133` | `text.standard.11`、`color.price.default` | 11px/14px/400、#FF3133 | 一致 |
| 金额两行间距 | `figma:25720:189035` | `layout=V pad=0/0/0/0 gap=3` | `space.3` | 3px | 一致 |
| 支付按钮 | `figma:I25720:189040;3036:23577` | `r=20 fill=GRADIENT_LINEAR(#FF5758→#EF3D3E)` | `radius.20`、`gradient.promo-red` | 20px、#FF5758→#EF3D3E | 一致（112×42、内边距 12/24 由 `h-42 px-24 py-12` 给出） |
| 按钮文字 | `figma:I25720:189040;3036:23580` | `fill=#FFFFFF font=16/18/500/0` | `text.header.16`、`color.text.inverse` | 16px/18px/500、#FFFFFF | 一致 |

### 4.11 PrimaryTemplate 一级页骨架
- **实现文件**：`packages/blocks/src/templates/primary/`、`packages/ui/src/tab-bar/`、`packages/ui/src/home-indicator/`
- 基准：ddds `DESIGN.md` 画布、`src/dev/pages/首页.tsx` 页面结构、`src/components/底部导航/底部导航.tsx`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 画布宽 | `ddds:DESIGN.md:129` | `width:            "390px"` | `layout.screen.width` | 390px | 一致（D-7：参考机型 390×844，高见 `layout.screen.height`） |
| 页面底色 | `ddds:src/dev/pages/首页.tsx:458` | `backgroundColor: '#F5F5F5'` | `color.bg.page` | #F5F5F5 | 一致 |
| 头图高度 | `ddds:src/dev/pages/首页.tsx:412` | `height: 290,` | `primary-template.hero-height` | 290px | 一致 |
| 底部导航高度 | `ddds:src/components/底部导航/底部导航.tsx:343` | `display: 'flex', height: 44` | `size.44` | 44px | 一致 |
| 底部导航底色 | `ddds:src/components/底部导航/底部导航.tsx:337` | `background: '#F7F7F7',` | `color.bg.page` | #F5F5F5 | 偏差：ddds #F7F7F7、实现 #F5F5F5（ΔE2000 0.41，G5 内），未处理 |
| 底部导航顶线 | `ddds:src/components/底部导航/底部导航.tsx:338` | `0.5px solid ${dark.black10}` | `size.0-5`、`color.border.default` | 0.5px、#E6E6E6 | 一致 |
| 导航文字 | `ddds:src/components/底部导航/底部导航.tsx:306` | `fontSize: 11,` | `text.standard.11` | 11px/14px/400 | 一致 |
| AI 圆形入口 | `ddds:src/components/底部导航/底部导航.tsx:179` | `width: 38, height: 38` | `tab-bar.ai-circle-size` | 38px | 一致 |
| Home Indicator | `ddds:src/components/底部导航/底部导航.tsx:364-365` | `width: 134,` `height: 5,` | `home-indicator.bar-width` | 134px | 一致 |

---

## 5. 接手新增与重做

### 5.1 ProfileBenefitBar「我的」权益栏（接手 T9）
- **实现文件**：`packages/blocks/src/profile-benefit-bar/`
- 基准：`ddds:src/dev/pages/我的.tsx:372-404`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 卡片 | `ddds:src/dev/pages/我的.tsx:373` | `margin: '9px 9px 0', background: '#fff', borderRadius: 12` | `space.page.gutter`、`color.bg.card`、`radius.card` | 9px、#FFFFFF、12px | 一致 |
| 内边距 | `ddds:src/dev/pages/我的.tsx:374` | `display: 'flex', paddingTop: 9, paddingBottom: 15` | `space.9`、`space.15` | 9px、15px | 一致 |
| 列内间距 | `ddds:src/dev/pages/我的.tsx:376` | `alignItems: 'center', gap: 6` | `space.6` | 6px | 一致 |
| 数字 | `ddds:src/dev/pages/我的.tsx:378` | `fontSize: 20, fontWeight: 700, color: DARK, lineHeight: '20px'` | `text.price.20`、`color.text.primary` | 20px/20px/700、#1A1A1A | 一致 |
| 文字 | `ddds:src/dev/pages/我的.tsx:383` | `fontSize: 12, color: DARK, lineHeight: '16px'` | `text.paragraph.12`、`color.text.primary` | 12px/16px/400、#1A1A1A | 一致 |

### 5.2 ProfileAdRow「我的」广告位（接手 T9）
- **实现文件**：`packages/blocks/src/profile-ad-row/`
- 基准：`ddds:src/dev/pages/我的.tsx:446-467`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 卡片 | `ddds:src/dev/pages/我的.tsx:447` | `margin: '9px 9px 0', background: '#fff', borderRadius: 12, paddingTop: 9` | `space.page.gutter`、`color.bg.card`、`radius.card`、`space.9` | 9px、#FFFFFF、12px、9px | 一致 |
| 图标容器 | `ddds:src/dev/pages/我的.tsx:452` | `width: 40, height: 40` | `profile-ad-row.icon-box-size` | 40px | 一致 |
| 文字 | `ddds:src/dev/pages/我的.tsx:456` | `fontSize: 12, color: DARK, lineHeight: '16px'` | `text.paragraph.12`、`color.text.primary` | 12px/16px/400、#1A1A1A | 一致 |
| 导航点区内边距 | `ddds:src/dev/pages/我的.tsx:461` | `paddingTop: 8, paddingBottom: 8` | `space.8` | 8px | 一致 |
| 导航点外形 | `ddds:src/dev/pages/我的.tsx:462` | `width: 18, height: 3, borderRadius: 1.5` | `size.18`、`size.3`、`radius.1-5` | 18px、3px、1.5px | 一致 |
| 导航点左半 | `ddds:src/dev/pages/我的.tsx:463` | `width: 9, background: GREEN` | `size.9`、`color.bg.brand` | 9px、#00B740 | 一致 |
| 导航点右半 | `ddds:src/dev/pages/我的.tsx:464` | `width: 9, background: '#E8F9EE'` | `size.9`、`profile-ad-row.indicator-track` | 9px、#E8F9EE | 一致 |

### 5.3 PageNotice 页面通知条（接手 T12，white 类型）
- **实现文件**：`packages/blocks/src/page-notice/`、`packages/ui/src/notice-bar/`
- 基准：Figma 提单页帧「通知条」`25720:188906`（组件 `10139:52293`「左边=icon+文字信息, 右边=关闭, 颜色=白色」）

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 外形与内边距 | `figma:25720:188906` | `372x34` `r=12 fill=#FFFFFF layout=H pad=9/9/9/9 gap=9` | `radius.card`、`color.bg.card`、`space.9` | 12px、#FFFFFF、9px | 一致（高 9 + 16 + 9 = 34，由内容撑出） |
| 页面边距 | `figma:25720:188897` | `layout=V pad=0/9/0/9 gap=9` | `space.page.gutter` | 9px | 一致（楼层外包 div 的左右与上方） |
| 图标与文字间距 | `figma:I25720:188906;4566:38519` | `layout=H pad=0/0/0/0 gap=3` | `space.3` | 3px | 一致 |
| 通知图标颜色 | `figma:I25720:188906;4566:38520;1041:23903` | `stroke=#00B740` | `color.text.brand` | #00B740 | 一致（图标随文字色） |
| 文字 | `figma:I25720:188906;4566:38521` | `fill=#00B740 font=12/14/400/0` | `text.standard.12`、`color.text.brand` | 12px/14px/400、#00B740 | 一致 |
| 关闭图标 | `figma:I25720:188906;4566:38517;1041:23656` | `stroke=#808080` | `color.text.tertiary` | #808080 | 一致 |

### 5.4 CheckoutMemberCard 提单页绿卡会员（接手 T12）
- **实现文件**：`packages/blocks/src/checkout-member-card/`
- 基准：Figma 提单页帧「绿卡会员」`25720:188930`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 卡片圆角与双层描边 | `figma:25720:188930` | `r=12` `stroke=#3CB963@0.1,#158237@0.75 sw=1` | `radius.card`、`checkout-member-card.stroke-bottom`、`checkout-member-card.stroke-top`、`size.1` | 12px、rgba(60,185,99,0.1)、rgba(21,130,55,0.75)、1px | 一致 |
| 卡片底渐变 | `figma:25720:188930` | `fill=GRADIENT_LINEAR(#FFFFFF 0.18→#EFFFF1)` | `checkout-member-card.bg` | #F9FFFA→#EFFFF1 | 偏差：Figma 起点 #FFFFFF 在 18% 处，按渐变把手换算到 CSS 0% 处是 #F9FFFA（换算写在变量描述里），视觉等价，不处理 |
| 左上角条 | `figma:25720:188932` | `152x20 at=0,0 radii=12/0/12/0 fill=#FFF2DB` | `size.20`、`radius.card`、`checkout-member-card.badge-bg` | 20px、12px、#FFF2DB | 一致 |
| 绿卡 logo | `figma:25720:188933` | `38x20` | `checkout-member-card.logo-width`、`size.20` | 38px、20px | 一致 |
| 角条文字 | `figma:25720:188936` | `fill=#018751 font=12/14/500/0` | `checkout-member-card.badge-text`、`checkout-member-card.badge-label` | #018751、12px/14px/500 | 一致 |
| 主文案 | `figma:25720:188939` | `fill=#1A1A1A font=14/18/400/0` | `text.paragraph.14`、`color.text.primary` | 14px/18px/400、#1A1A1A | 一致 |
| 年卡价格 | `figma:25720:188942` | `fill=#1A1A1A font=14/16/500/0` | `text.header.14`、`color.text.primary` | 14px/16px/500、#1A1A1A | 一致 |
| 划线价 | `figma:25720:188943` | `fill=#889A8E font=12/14/400/0` | `checkout-member-card.muted-text`、`text.standard.12` | #889A8E、12px/14px/400 | 一致 |
| 正文区内边距与行距 | `figma:25720:188937` | `layout=V pad=0/0/0/8 gap=3` | `space.8`、`space.3` | 8px、3px | 一致 |

### 5.5 CheckoutPriceDetail 提单页价格明细（接手 T12）
- **实现文件**：`packages/blocks/src/checkout-price-detail/`
- 基准：Figma 提单页帧「价格明细模块」`25720:188948`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 模块 | `figma:25720:188948` | `r=12 fill=#FFFFFF layout=V pad=9/0/0/0` | `radius.card`、`color.bg.card`、`space.9` | 12px、#FFFFFF、9px | 一致 |
| 行标题 | `figma:I25720:188950;3981:60329` | `fill=#1A1A1A font=14/16/400/0` | `text.standard.14`、`color.text.primary` | 14px/16px/400、#1A1A1A | 一致 |
| 行副标题 | `figma:I25720:188950;3981:60331` | `fill=#999999 font=12/14/400/0` | `checkout-price-detail.subtitle-text`、`text.standard.12` | #999999、12px/14px/400 | 一致 |
| 划线金额 | `figma:I25720:188950;3981:60334` | `fill=#808080 font=14/16/400/0` | `color.text.tertiary`、`text.standard.14` | #808080、14px/16px/400 | 一致 |
| 金额 | `figma:I25720:188950;3981:60336` | `fill=#1A1A1A font=14/16/500/0` | `text.header.14`、`color.text.primary` | 14px/16px/500、#1A1A1A | 一致 |
| 配送费标签 | `figma:25720:188956` | `r=3 stroke=#CCCCCC sw=0.5` | `checkout-price-detail.tag-border`、`size.0-5` | #CCCCCC、0.5px | 一致 |
| 优惠券金额 | `figma:25720:189010` | `fill=#FF3133 font=14/16/500/0` | `color.status.error`、`text.header.14` | #FF3133、14px/16px/500 | 一致 |
| 小计行分隔线与内边距 | `figma:25720:189013` | `INNER_SHADOW(0,0.5,0,0,#EBEBEB)` `pad=12/9/12/9 gap=6` | `checkout-price-detail.subtotal-border`、`size.0-5`、`space.12`、`space.9`、`space.6` | #EBEBEB、0.5px、12px、9px、6px | 一致（两端各缩进 9 的做法见变量描述） |
| 小计金额 | `figma:25720:189029` | `fill=#1A1A1A font=22/20/700/0` | `checkout-price-detail.subtotal-amount`、`color.text.primary` | 22px/20px/700、#1A1A1A | 一致 |
| 小计「¥」 | `figma:25720:189028` | `fill=#1A1A1A font=14/16/700/0` | `text.price.14`、`color.text.primary` | 14px/16px/700、#1A1A1A | 一致 |
| 箭头 | `figma:25720:188973` | `7x16` | `checkout-price-detail.arrow-width`、`size.16` | 7px、16px | 一致 |

### 5.6 OrderStatusHeader 订单状态行（接手 T13）
- **实现文件**：`packages/blocks/src/order-status-header/`
- 基准：Figma 订单详情帧 `25708:175995` 的「订单详情/状态栏」`25708:175997`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 行底色与内边距 | `figma:25708:175997` | `372x24` `fill=#F5F5F5 layout=H pad=0/0/0/6 gap=15` | `color.bg.page`、`space.6`、`space.15` | #F5F5F5、6px、15px | 一致 |
| 页面边距 | `figma:25708:175996` | `layout=V pad=9/9/9/9 gap=9` | `space.page.gutter` | 9px | 一致 |
| 状态文字 | `figma:25708:175998` | `fill=#1A1A1A font=20/24/500/0` | `text.header.20`、`color.text.primary` | 20px/24px/500、#1A1A1A | 一致 |
| 「详细信息」 | `figma:25708:176000` | `fill=#1A1A1A font=14/16/400/0` | `text.standard.14`、`color.text.primary` | 14px/16px/400、#1A1A1A | 一致 |
| 文字与箭头间距 | `figma:25708:175999` | `layout=H pad=0/0/0/0 gap=3` | `space.3` | 3px | 一致 |
| 箭头颜色 | `figma:I25708:176001;1041:24122` | `stroke=#1A1A1A sw=1` | `color.icon.primary` | #1A1A1A | 一致（图形用 ui Icon「Right 2」16，组件 12431:52144 旋转 180°） |

### 5.7 OrderRiderPanel 小哥面板（接手 T13）
- **实现文件**：`packages/blocks/src/order-rider-panel/`
- 基准：Figma 帧实例 `25708:176004`（组件 `10204:53878`；防疫头部与检测标签在帧里隐藏，取母版，Q9 取 B）

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 外框 | `figma:25708:176004` | `r=12 layout=V pad=0/0/0/0 gap=-6 clip` | `radius.card`、`space.6` | 12px、6px | 一致（有防疫头部时 `marginTop` 取 −space.6） |
| 内容区 | `figma:I25708:176004;10204:53722` | `r=6 fill=#FFFFFF layout=V pad=9/15/9/15 gap=12` | `radius.6`、`color.bg.card`、`space.9`、`space.15`、`space.12` | 6px、#FFFFFF、9px、15px、12px | 一致 |
| 头像 | `figma:I25708:176004;10204:53724` | `40x40` | `order-rider-panel.avatar-size` | 40px | 一致 |
| 骑手名 | `figma:I25708:176004;10204:53725` | `fill=#1A1A1A font=14/16/400/0` | `text.standard.14`、`color.text.primary` | 14px/16px/400、#1A1A1A | 一致 |
| 联系方式两列 | `figma:I25708:176004;10204:53726` | `layout=H pad=0/0/0/0 gap=18` | `space.18` | 18px | 一致（每列 44×41，`I25708:176004;10204:53727`，实现 `size.44`） |
| 联系文字 | `figma:I25708:176004;10204:53730` | `fill=#1A1A1A font=11/14/400/0` | `text.standard.11`、`color.text.primary` | 11px/14px/400、#1A1A1A | 一致 |
| 未读角标 | `figma:I25708:176004;10204:53731` | `15x15 at=27,0` | ui `Badge` 数字小号 | 16px、#FF3133 | 偏差：帧里角标 15、#FF4D4D（组件 1985:17900），实现用 ui Badge 是 16、#FF3133（ΔE2000 4.62）；已写进 `order-rider-panel/rules.md`，未处理 |
| 防疫头部 | `figma:10204:53704` | `fill=#F2FFF4 layout=H pad=9/12/15/12 gap=6` | `order-rider-panel.safety-bg`、`space.9`、`space.12`、`space.15`、`space.6` | #F2FFF4、9px、12px、15px、6px | 一致 |
| 头部竖线 | `figma:10204:53720` | `0.5x10` `fill=#B3E0B6` | `size.0-5`、`size.10`、`order-rider-panel.safety-divider` | 0.5px、10px、#B3E0B6 | 一致 |
| 头部说明 | `figma:10204:53721` | `fill=#7DAD85 font=13/18.2/400/0` | `order-rider-panel.safety-text`、`order-rider-panel.safety-text-font` | #7DAD85、13px/18px/400 | 一致（行高 18.2 按 G5 取 18） |
| 检测标签 | `figma:10204:53737` | `r=3 fill=#F2FFF4 layout=H pad=1.5/3/1.5/3 gap=1` | `radius.3`、`order-rider-panel.safety-bg`、`space.1-5`、`space.3`、`space.1` | 3px、#F2FFF4、1.5px、3px、1px | 一致 |
| 检测标签文字 | `figma:10204:53739` | `fill=#2FB157 font=12/16.8/400/0` | `order-rider-panel.check-text`、`text.paragraph.12` | #2FB157、12px/16px/400 | 一致（行高 16.8 按 G5 取 16） |
| 检测标签圆点 | `figma:I10204:53738;449:14370` | `9x9` `fill=#00BF30` | `size.9`、`order-rider-panel.check-dot` | 9px、#00BF30 | 一致（圆点里的白色勾线没有切图，未还原，见 rules.md） |
| 安心配送切图 | `figma:10204:53707` | `82x22` | `order-rider-panel.safety-badge-height` | 22px | 一致 |

### 5.8 OrderInfoRows 预约时间与收货地址（接手 T13）
- **实现文件**：`packages/blocks/src/order-info-rows/`
- 基准：Figma 帧「预约时间/收货地址」`25708:176005`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 卡片 | `figma:25708:176005` | `r=12 fill=#FFFFFF layout=V pad=0/0/0/0 gap=0` | `radius.card`、`color.bg.card` | 12px、#FFFFFF | 一致 |
| 第一行与分隔线 | `figma:25708:176006` | `stroke=#EEEEEE sw=0/0/0.5/0 sa=INSIDE layout=H pad=15/15/15/15 gap=9` | `order-info-rows.divider`、`size.0-5`、`space.15`、`space.9` | #EEEEEE、0.5px、15px、9px | 一致 |
| 第二行 | `figma:25708:176007` | `357x62` `layout=H pad=15/15/15/15 gap=9` | `space.15`、`space.9` | 15px、9px | 一致（末行没有分隔线） |
| 行标题 | `figma:I25708:176006;3981:58506` | `fill=#808080 font=14/16/400/0` | `text.standard.14`、`color.text.tertiary` | 14px/16px/400、#808080 | 一致 |
| 行内容 | `figma:I25708:176006;3981:58511` | `fill=#333333 font=14/16/400/0 ff=PingFang SC ta=RIGHT` | `text.standard.14`、`order-info-rows.value-text` | 14px/16px/400、#333333 | 一致 |
| 页面边距 | `figma:25708:175996` | `layout=V pad=9/9/9/9 gap=9` | `space.page.gutter` | 9px | 一致 |

### 5.9 OrderRewardEntry 鱼塘入口（接手 T13）
- **实现文件**：`packages/blocks/src/order-reward-entry/`
- 基准：Figma 帧「鱼塘」`25708:176008`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 卡片 | `figma:25708:176008` | `r=12 fill=#FFFFFF layout=H pad=9/15/9/15 gap=15` | `radius.card`、`color.bg.card`、`space.9`、`space.15` | 12px、#FFFFFF、9px、15px | 一致 |
| 左组间距 | `figma:25708:176009` | `layout=H pad=0/0/0/0 gap=6` | `space.6` | 6px | 一致 |
| 图标 | `figma:25708:176010` | `27x27` | `order-reward-entry.icon-size` | 27px | 一致（切图由 T10 导出，逐字节搬运） |
| 标题 | `figma:25708:176016` | `fill=#1A1A1A font=14/16/400/0` | `text.standard.14`、`color.text.primary` | 14px/16px/400、#1A1A1A | 一致 |
| 奖励文字 | `figma:25708:176018` | `"20g":14/16/400/0 #FF3133; "饲料待领取":14/16/400/0 #1A1A1A` | `text.standard.14`、`color.price.default`、`color.text.primary` | 14px/16px/400、#FF3133、#1A1A1A | 一致 |
| 右组间距 | `figma:25708:176017` | `layout=H pad=0/0/0/0 gap=3` | `space.3` | 3px | 一致 |
| 箭头 | `figma:25708:176019` | `16x16` `comp=12431:52144` | ui `Icon`「Right 2」16 | 16px | 一致（组件「Left 2」旋转 180° 即向右；测试 `order-detail-blocks.test.tsx` 断言同一图形、宽 16、间距 3） |

### 5.10 AdSlot 广告位（接手 T13）
- **实现文件**：`packages/blocks/src/ad-slot/`
- 基准：Figma 帧「广告位」`25708:176020`（组件 `10079:53892`）

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 尺寸、圆角、底色 | `figma:25708:176020` | `372x75` `r=12 fill=#FFFFFF` | `ad-slot.height`、`radius.card`、`color.bg.card` | 75px、12px、#FFFFFF | 一致 |
| 组件母版尺寸 | `figma:10079:53892` | `357x90 r=12 fill=#FFFFFF` | `ad-slot.height` | 75px | 偏差：母版 357×90，帧实例 372×75；按 D-2 以帧为准，不处理 |
| 页面边距 | `figma:25708:175996` | `layout=V pad=9/9/9/9 gap=9` | `space.page.gutter` | 9px | 一致（宽 390 − 18 = 372） |
| 默认图 | `figma:25708:176020` | `INSTANCE "广告位"` | 楼层默认图 `ad-slot/assets/`（T10 导出的整块切图） | 只有浅灰字标的占位 | 一致（广告图层 `I25708:176020;1:19787` 在帧里隐藏，Figma 不给导出地址） |
| 图片铺满 | `figma:25708:176020` | `372x75` | 楼层内 `<img>` `objectFit: 'cover'` | 按 75 高裁切铺满 | 一致 |

### 5.11 OrderActionBar 订单操作（接手 T11 重做、T13 页面状态）
- **实现文件**：`packages/blocks/src/order-action-bar/`
- 基准：Figma 帧实例 `25708:176003`（配送中）与组件母版 `10204:23480`（待支付）

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 卡片 | `figma:25708:176003` | `r=12 fill=#FFFFFF layout=V pad=15/15/15/15 gap=15` | `radius.card`、`color.bg.card`、`space.15` | 12px、#FFFFFF、15px | 一致 |
| 状态标题 | `figma:I25708:176003;10204:23440` | `fill=#1A1A1A font=16/18/500/0` | `text.header.16`、`color.text.primary` | 16px/18px/500、#1A1A1A | 一致 |
| 上半区行距 | `figma:I25708:176003;10204:23439` | `layout=V pad=0/0/0/0 gap=6` | `space.6` | 6px | 一致 |
| 「超时补偿」 | `figma:I25708:176003;10204:23443` | `fill=#1A1A1A font=14/16/400/0` | `text.standard.14`、`color.text.primary` | 14px/16px/400、#1A1A1A | 一致 |
| 补偿说明 | `figma:I25708:176003;10204:23446` | `fill=#808080 font=14/16/400/0` | `text.standard.14`、`color.text.tertiary` | 14px/16px/400、#808080 | 一致 |
| 「更多」 | `figma:I25708:176003;10204:23448` | `fill=#1A1A1A font=14/16/400/0` | `text.standard.14`、`color.text.primary` | 14px/16px/400、#1A1A1A | 一致 |
| 按钮组间距 | `figma:I25708:176003;10204:23449` | `layout=H pad=0/0/0/0 gap=6` | `space.6` | 6px | 一致 |
| 描边按钮 | `figma:I25708:176003;10204:23451;3036:23571` | `80x30` `r=100 stroke=#CCCCCC sw=0.5 sa=INSIDE layout=H pad=6/12/6/12` | `radius.full`、`order-action-bar.button-border`、`size.0-5`、`space.12`、`size.30` | 9999px、#CCCCCC、0.5px、12px、30px | 一致 |
| 按钮文字 | `figma:I25708:176003;10204:23451;3036:23574` | `fill=#1A1A1A font=14/16/400/0` | `text.standard.14`、`color.text.primary` | 14px/16px/400、#1A1A1A | 一致 |
| 待支付「去支付」实心按钮 | `figma:I10204:23454;3036:23571` | `r=100 fill=GRADIENT_LINEAR(#24D64E→#2DBA59)` | `radius.full`、`gradient.brand` | 9999px、#24D64E→#2DBA59 | 一致 |
| 待支付提示条 | `figma:10204:23441` | `r=9 fill=#F5F5F5 layout=H pad=9/0/9/6 gap=6` | `radius.9`、`color.bg.page`、`space.9`、`space.6` | 9px、#F5F5F5、9px、6px | 一致 |
| 提示条图标 | `figma:I10204:23441;1017:47507;1041:23903` | `stroke=#2FB157` | `order-action-bar.tip-icon` | #2EB057 | 偏差：取值写成 #2EB057（ΔE2000 0.32，G5 可归并，变量描述写明），不处理 |
| 提示文案 | `figma:I10204:23441;918:13207` | `fill=#1A1A1A font=12/14/400/0` | `text.standard.12`、`color.text.primary` | 12px/14px/400、#1A1A1A | 一致 |

### 5.12 OrderItem 订单商品信息（接手 T11 重做）
- **实现文件**：`packages/blocks/src/order-item/`
- 基准：Figma 帧「商品信息」`25708:176021`（商品卡片组件 `10204:25180`）

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 外框 | `figma:25708:176021` | `r=12 fill=#FFFFFF layout=V pad=0/0/7.5/0 gap=0 clip` | `radius.card`、`color.bg.card`、`order-item.fee-row-padding-y` | 12px、#FFFFFF、7.5px | 一致 |
| 商品卡片行 | `figma:25708:176022` | `stroke=#E6E6E6 sw=0/0/0.5/0 sa=INSIDE layout=V pad=12/15/12/15 gap=9` | `color.border.default`、`size.0-5`、`space.12`、`space.15`、`space.9` | #E6E6E6、0.5px、12px、15px、9px | 一致 |
| 商品图 | `figma:I25708:176022;25929:18724` | `75x75 at=0,0 r=9 clip` | `order-item.image-size`、`radius.9` | 75px、9px | 一致 |
| 商品图压色 | `figma:I25708:176022;25929:18726` | `r=9 fill=#000000@0.03` | `order-item.image-overlay` | rgba(0, 0, 0, 0.03) | 一致 |
| 商品名 | `figma:I25708:176022;10204:24219` | `fill=#1A1A1A font=14/16/400/0` | `text.standard.14`、`color.text.primary` | 14px/16px/400、#1A1A1A | 一致 |
| 单价与数量 | `figma:I25708:176022;10204:25983` | `fill=#808080 font=11/14/400/0` | `text.standard.11`、`color.text.tertiary` | 11px/14px/400、#808080 | 一致 |
| 提示条 | `figma:10204:24274` | `r=9 fill=#F5F5F5 layout=H pad=9/6/9/6 gap=6` | `radius.9`、`color.bg.page`、`space.9`、`space.6` | 9px、#F5F5F5、9px、6px | 一致 |
| 小贴士左块 | `figma:I25708:176024;10204:24284` | `60.37x28` `GRADIENT_LINEAR(#FFE9C9→#F8D1B6)` | `order-item.tip-label-bg`、`size.28` | #FFF4E4→#FCE8DB、28px | 偏差：Figma 是渐变上叠 #FFFFFF@0.5，变量按叠加后的颜色登记（换算写在描述里），视觉等价，不处理 |
| 「还有N种商品」 | `figma:25708:176028` | `stroke=#E6E6E6 sw=0/0/0.5/0 sa=INSIDE layout=H pad=12/15/12/15 gap=3` | `color.border.default`、`size.0-5`、`space.12`、`space.15`、`space.3` | #E6E6E6、0.5px、12px、15px、3px | 一致 |
| 费用行 | `figma:25708:176031` | `fill=#FFFFFF layout=H pad=7.5/15/7.5/15` | `color.bg.card`、`order-item.fee-row-padding-y`、`space.15` | #FFFFFF、7.5px、15px | 一致（白底由外框 `bg-card` 提供） |
| 费用标题 | `figma:I25708:176031;3981:58506` | `fill=#808080 font=14/16/400/0` | `text.standard.14`、`color.text.tertiary` | 14px/16px/400、#808080 | 一致 |
| 费用金额 | `figma:I25708:176031;3981:58511` | `fill=#1A1A1A font=14/16/400/0` | `text.standard.14`、`color.text.primary` | 14px/16px/400、#1A1A1A | 一致 |

### 5.13 OrderItemCorridor 提单页商品甬道（接手 T11 重做）
- **实现文件**：`packages/blocks/src/order-item-corridor/`
- 基准：Figma 提单页帧实例「甬道商卡」`25720:188929`（组件集 `4470:134364`）

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 卡片 | `figma:25720:188929` | `r=12 fill=#FFFFFF layout=V pad=0/0/12/0 gap=0` | `radius.card`、`color.bg.card`、`space.12` | 12px、#FFFFFF、12px | 一致 |
| 标题区 | `figma:I25720:188929;4470:134366` | `372x28` `layout=H pad=12/0/0/9` | `space.12`、`space.9` | 12px、9px | 一致 |
| 「送达时间」 | `figma:I25720:188929;4470:134368` | `fill=#1A1A1A font=14/16/500/0` | `text.header.14`、`color.text.primary` | 14px/16px/500、#1A1A1A | 一致（帧实例覆盖成 500；组件母版 `4470:134368` 是 400） |
| 送达时效 | `figma:I25720:188929;4470:134371` | `fill=#00B740 font=14/16/500/0` | `text.header.14`、`color.brand.default` | 14px/16px/500、#00B740 | 一致 |
| 商品甬道 | `figma:I25720:188929;4470:134374` | `layout=H pad=12/0/0/9 gap=9 clip` | `space.12`、`space.9` | 12px、9px | 一致 |
| 商品图 | `figma:I25720:188929;4470:134375;2760:5087` | `54x54 at=0,0 r=9 fill=#FFFFFF` | `order-item-corridor.item-size`、`radius.9`、`color.bg.card` | 54px、9px、#FFFFFF | 一致 |
| 商品图叠色 | `figma:I25720:188929;4470:134375;2760:5089` | `fill=#F8F8F8 blend=MULTIPLY` | `order-item-corridor.image-overlay` | #F8F8F8 | 一致（接手整修 A 登记自己的组件值，不再借用 `stepper.box-bg` #F7F7F7） |
| 温层标签 | `figma:I25720:188929;4470:134379;2861:6352` | `23x13 at=0,0 r=9 fill=GRADIENT_LINEAR(#3F72F2→#265BE1)` | `order-item-corridor.temperature-tag-gradient`、`radius.9` | #3F72F2→#265BE1、9px | 一致 |
| 「查看更多」阴影 | `figma:I25720:188929;10232:95916;2977:11736` | `op=0.6 fill=#CCCCCC fx=LAYER_BLUR(0,0,14,0)` | `order-item-corridor.more-shadow`、`order-item-corridor.more-shadow-blur` | rgba(204, 204, 204, 0.6)、7px | 偏差：数值经过换算——Figma 图层模糊 14 是半径，CSS `blur()` 取标准差，按 Figma 开发模式「复制为 CSS」换算为 7（见变量描述），视觉等价，不处理 |
| 「共10件」 | `figma:I25720:188929;10232:95919` | `fill=#808080 font=12/14/400/0` | `text.standard.12`、`color.text.tertiary` | 12px/14px/400、#808080 | 一致 |

### 5.14 NoticeBar white-button 类型（ui，接手 T13 新增）
- **实现文件**：`packages/ui/src/notice-bar/`
- 基准：Figma 订单详情帧「通知条」`25708:176002`（组件 `10079:54927`「左边=关闭+文字信息, 右边=按钮, 颜色=白色」）；其余类型的 ddds 出处见 `packages/ui/src/notice-bar/rules.md`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 外形与内边距 | `figma:25708:176002` | `372x36` `r=12 fill=#FFFFFF layout=H pad=6/9/6/9 gap=9` | `radius.card`、`color.bg.card`、`space.6`、`space.9` | 12px、#FFFFFF、6px、9px | 一致 |
| 左组与按钮间距 | `figma:I25708:176002;4566:38492` | `layout=H pad=0/0/0/0 gap=9` | `space.9` | 9px | 一致 |
| 关闭与文字间距 | `figma:I25708:176002;4566:38506` | `layout=H pad=0/0/0/0 gap=3` | `space.3` | 3px | 一致 |
| 关闭图标 | `figma:I25708:176002;4566:38500;1041:23656` | `stroke=#999999` | `notice-bar.close-icon-muted` | #999999 | 一致 |
| 文字 | `figma:I25708:176002;4566:38493` | `fill=#333333 font=14/16/400/0` | `notice-bar.white-button-text`、`text.standard.14` | #333333、14px/16px/400 | 一致 |
| 「去开启」按钮 | `figma:I25708:176002;4566:38494;3175:13729` | `54x24` `fill=GRADIENT_LINEAR(#24D64E→#2DBA59)` `pad=5/9/5/9` | `size.24`、`gradient.brand`、`space.9` | 24px、#24D64E→#2DBA59、9px | 一致（r=100 用全圆角） |
| 按钮文字 | `figma:I25708:176002;4566:38494;3175:13732` | `fill=#FFFFFF font=12/14/400/0` | `color.text.inverse`、`text.standard.12` | #FFFFFF、12px/14px/400 | 一致 |

### 5.15 NavBar 客服图标与大标题（ui，接手 T12/T13）
- **实现文件**：`packages/ui/src/nav-bar/`
- 基准：Figma 订单详情帧 TitleBar `25708:176038`、提单页帧标题行 `25720:188900`；其余属性的 ddds 出处见 `packages/ui/src/nav-bar/rules.md`

| 属性 | 出处 | 出处原文取值 | 实现 | 解析值 | 结论 |
|---|---|---|---|---|---|
| 左右栏宽 | `figma:25708:176039` | `125x42` | `nav-bar.side-width` | 125px | 一致（ddds `标题栏.tsx:4` 也写左右各 125） |
| 右栏宽 | `figma:25708:176043` | `125x48` | `nav-bar.side-width` | 125px | 一致 |
| 标题 | `figma:25708:176042` | `fill=#1A1A1A font=16/18/500/0` | `text.header.16`、`color.text.primary` | 16px/18px/500、#1A1A1A | 一致（帧里是 op=0 的占位，页面标题用「订单详情」） |
| 客服图标 | `figma:25708:176044` | `INSTANCE "Headphones" (25708:176044) 24x24` | ui `Icon`「Headphones」24、`icon-primary` | 24px、#1A1A1A | 偏差：帧里图标的弧线 `I25708:176044;994:21744` 描边是 #333333，实现整枚图标用 #1A1A1A（图标库图形）；不处理 |
| 提单页大标题 | `figma:25720:188904` | `fill=#FFFFFF font=18/22/600/0` | `nav-bar.title-large`、`color.text.inverse` | 18px/22px/600、#FFFFFF | 一致 |
| 标题栏高 | `figma:25708:176038` | `390x42` | ui NavBar 三栏布局（高 42 由 2 × 9 + 24 撑出） | 42px | 一致（提单页标题行 `25720:188900` 是 44，按 Q10 取 A 保持 42，偏差 2px 写在提单页 rules.md） |

---

## 6. 帧里可见、没有还原的元素（交 T16，待设计负责人认可）

这些不是「状态与去向」（Q7 管的范围），是帧里看得见、实现里没有或不同的视觉元素，按 T13 评审 Minor-1 单列。

| 元素 | 出处 | 帧里 | 实现 | 说明 |
|---|---|---|---|---|
| 订单详情标题栏红包 | `figma:25708:176045`（`GROUP "Group 876" 30x30 at=86,9`） | 标题栏右侧客服图标后面一个 30×30 的红包图形 | 没有；客服图标因此从帧里的 x≈309 挪到右边缘 x≈357 | T10 导出过切图（`t10-figma/images/`）。如果要补，按 G11 用 `layers.ts` 百分比 inset 放带投影的切图、不绑定事件 |
| 订单详情页头部背景 | `figma:25708:176037`、`figma:25708:176038` | 状态栏与标题栏透明，透出页面的 #F5F5F5（顶部 86px），帧里有模糊 | SecondaryTemplate `standard` 白色标题栏 | 计划 T13 Step 3 写明用 standard；现有 `immersive` 是透明底配反白图标，不适合浅灰页面，没有「透明 + 深色图标」的写法（已记在 Q7 的 detail 里，但它不属于 Q7） |
| 订单详情状态栏机型 | `figma:25708:176037`（`Status Bar / iPhone X (or newer)` 390×44） | 刘海屏 44 高的状态栏 | `status-bar.height` 59（灵动岛） | 按 Q1 取 A（59）统一，帧不一致处已登记 `rules.statusBarModel` |
