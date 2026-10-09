# D2 用到的 Figma 节点（文件「暗黑模式」，Figma API 逐个核对）

2026-10-09 用 Figma REST API 读了下面 15 个页面（CANVAS）的完整节点树（令牌只经环境变量使用、只发往 api.figma.com），在里面找夜间稿。
我的页只有浅色稿；选择收货地址（6 个夜间屏）、新品（4 个）、绿卡会员（13 个，会员中心本来就是深色卡面）有夜间屏，但没有与组件值对应的图层；
疯抢（18 个夜间屏）里有两组用得上——金色营销标签（3777:76557 等，底 #4D452D、描边 #7B5A1F、字 #CEA066）与榜单标签（3764:24828 等，底 #1F1F1F、描边 #E3CA9E、字 #AF8049），
第一版漏看了，评审 M1 指出后补上（评审修复）。
另外 105 个节点是组件值夜间取值的说明里写到的，都在读到的节点树里、可见（visible），各自的原始取值见 node-values.md。全部 120 个已登记进 tools/structure/test/fixtures/figma-verified-nodes.json（文件 J8ggVhfJYKHceGctw21hOo，basis=figma-api）。

## 页面

| 节点 | 名称 |
|---|---|
| 474:32406 | 首页+商卡 |
| 474:32407 | 分类 |
| 474:32408 | 商详（二期） |
| 504:36240 | 购物车 |
| 3766:2 | 购物车ios、rn |
| 814:22170 | 提单页 |
| 895:69140 | 订单页iOS、安卓、rn |
| 512:43293 | 我的页 |
| 4696:97247 | 我的优惠券列表 |
| 68:14325 | 模版-验收参考 |
| 578:52684 | 深色模式开关 |
| 6884:4900 | 选择收货地址（ios、android） |
| 832:19164 | 新品 |
| 3756:3 | 疯抢 |
| 4344:2604 | 绿卡会员 |

## 说明里写到的节点

| 节点 | 名称 | 核对结果（所在页、类型、用途） |
|---|---|---|
| 1017:4635 | 标签/标题 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「商详（二期）」页的 INSTANCE；用在 promo-bar.discount-bg 的夜间取值说明里 |
| 1119:29244 | 首页-新版 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「首页+商卡」页的 FRAME；用在 icon-grid.card-bg 的夜间取值说明里 |
| 1119:29254 | Frame 1312321285 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「首页+商卡」页的 FRAME；用在 dingdong-features.card-gradient 的夜间取值说明里 |
| 1119:29305 | 标题 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「首页+商卡」页的 TEXT；用在 icon-grid.label-color-small 的夜间取值说明里 |
| 1119:29568 | 今日疯抢 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「首页+商卡」页的 FRAME；用在 today-frenzy.module-bg-fade 的夜间取值说明里 |
| 1119:29925 | 站点 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「首页+商卡」页的 FRAME；用在 location-bar.station-badge-bg 的夜间取值说明里 |
| 1119:29951 | Rectangle 3155 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「首页+商卡」页的 RECTANGLE；用在 product-card.green-cashback-gradient 的夜间取值说明里 |
| 1119:29954 | 免费菜 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「首页+商卡」页的 TEXT；用在 location-bar.badge-text 的夜间取值说明里 |
| 1119:29967 | Vector  | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「首页+商卡」页的 VECTOR；用在 search-bar.divider-bg 的夜间取值说明里 |
| 1119:29968 | 搜索按钮 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「首页+商卡」页的 FRAME；用在 search-bar.btn-bg 的夜间取值说明里 |
| 2102:33453 | 底部弹框 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「分类」页的 FRAME；用在 select-button.disabled-fill、stepper.box-bg 的夜间取值说明里 |
| 2315:25779 | 通用设置（深色模式） | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「深色模式开关」页的 FRAME；用在 home-indicator.bar-color-light 的夜间取值说明里 |
| 2835:11924 | 膨胀券 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「商详（二期）」页的 FRAME；用在 promo-bar.surge-bg 的夜间取值说明里 |
| 2835:7878 | 主图 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「商详（二期）」页的 RECTANGLE；用在 product-gallery.scrim-bottom、product-gallery.scrim-top、product-main-image.dim-gradient-bottom、product-main-image.dim-gradient-top 的夜间取值说明里 |
| 2835:7886 | 主图导航 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「商详（二期）」页的 FRAME；用在 product-gallery.pill-bg 的夜间取值说明里 |
| 2835:7888 | 选中 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「商详（二期）」页的 FRAME；用在 product-gallery.pill-selected-bg 的夜间取值说明里 |
| 2835:8159 | TOP标签 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「商详（二期）」页的 FRAME；用在 promo-bar.top-tag-bg、promo-bar.top-tag-text 的夜间取值说明里 |
| 2835:8241 | 清洁标签 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「商详（二期）」页的 FRAME；用在 color.neutral.825、ingredient-nutrition.card-bg、profile-order-belt.tracking-bg 的夜间取值说明里 |
| 2835:8250 | Frame 1312321635 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「商详（二期）」页的 FRAME；用在 ingredient-nutrition.switcher-bg 的夜间取值说明里 |
| 2835:8257 | Frame 1312321642 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「商详（二期）」页的 FRAME；用在 ingredient-nutrition.card-bg 的夜间取值说明里 |
| 2835:8289 | Rectangle 34624289 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「商详（二期）」页的 RECTANGLE；用在 color.neutral.825、color.neutral.825-a0、ingredient-nutrition.right-fade-gradient 的夜间取值说明里 |
| 2835:8314 | 评价文案 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「商详（二期）」页的 FRAME；用在 color.neutral.825、color.neutral.825-a0、review-area.review-card-fade-gradient 的夜间取值说明里 |
| 2835:8323 | 标签 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「商详（二期）」页的 INSTANCE；用在 review-area.green-tag-bg 的夜间取值说明里 |
| 2835:8324 | 标签 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「商详（二期）」页的 INSTANCE；用在 review-area.orange-tag-bg、review-area.orange-tag-text 的夜间取值说明里 |
| 2835:8345 | Frame 1312321598 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「商详（二期）」页的 FRAME；用在 color.neutral.825、faq.card-bg、profile-order-belt.tracking-bg 的夜间取值说明里 |
| 2835:8352 | 标签/02 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「商详（二期）」页的 FRAME；用在 faq.answer-tag-bg 的夜间取值说明里 |
| 2835:8355 | 推荐做法 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「商详（二期）」页的 FRAME；用在 soul-recipe.chip-bg、soul-recipe.chip-label-text、soul-recipe.cover-dim-gradient、soul-recipe.cover-text-shadow、soul-recipe.description-text、soul-recipe.image-stroke、soul-recipe.ingredient-bar-gradient、soul-recipe.quote-text-shadow 的夜间取值说明里 |
| 2835:8367 | Frame 1312321513 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「商详（二期）」页的 FRAME；用在 soul-recipe.ingredient-bar-gradient 的夜间取值说明里 |
| 2835:8368 | image 203 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「商详（二期）」页的 RECTANGLE；用在 soul-recipe.image-stroke 的夜间取值说明里 |
| 2835:8370 | 榜单横幅 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「商详（二期）」页的 FRAME；用在 soul-recipe.chip-bg、soul-recipe.chip-label-text 的夜间取值说明里 |
| 2835:8375 | 芦笋洗净后切小段，口蘑撕去外皮洗净切片， | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「商详（二期）」页的 TEXT；用在 soul-recipe.description-text、soul-recipe.quote-text-shadow 的夜间取值说明里 |
| 2835:8376 | 原汁原味 超鲜！ | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「商详（二期）」页的 TEXT；用在 soul-recipe.cover-text-shadow 的夜间取值说明里 |
| 3128:27878 | 榜单背景色改为：#FFC745 10%（不区分白天、暗夜模式） | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「首页+商卡」页的 TEXT；用在 product-card.rank-banner-bg 的夜间取值说明里 |
| 3722:5814 | 标签/标题 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「商详（二期）」页的 INSTANCE；用在 promo-bar.discount-bg、title-tag.color.frenzy 的夜间取值说明里 |
| 3722:6269 | 标签/标题 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「商详（二期）」页的 INSTANCE；用在 promo-bar.discount-bg、title-tag.color.frenzy 的夜间取值说明里 |
| 3767:43130 | 全场景 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「购物车ios、rn」页的 FRAME；用在 title-tag.color.brand-darkred 的夜间取值说明里 |
| 3767:43131 | 背景 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「购物车ios、rn」页的 GROUP；用在 profile-header.bg-glow-fade、profile-header.bg-glow-green、profile-header.bg-glow-pink 的夜间取值说明里 |
| 3767:43134 | 矩形 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「购物车ios、rn」页的 RECTANGLE；用在 profile-header.bg-glow-fade、profile-header.bg-glow-green、profile-header.bg-glow-pink 的夜间取值说明里 |
| 4698:134930 | 客户端 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「我的优惠券列表」页的 FRAME；用在 coupon-card.cta-bg、coupon-card.member-bg 的夜间取值说明里 |
| 4755:14942 | 客户端 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「我的优惠券列表」页的 FRAME；用在 coupon-card.divider、coupon-card.member-accent、coupon-card.member-border 的夜间取值说明里 |
| 4755:14955 | 金额 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「我的优惠券列表」页的 FRAME；用在 color.rank-gold.860、color.rank-gold.860-a30、color.rank-gold.865、color.rank-gold.865-a30、coupon-card.member-bg 的夜间取值说明里 |
| 4755:14957 | Line 64 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「我的优惠券列表」页的 LINE；用在 coupon-card.member-divider 的夜间取值说明里 |
| 4755:14977 | button | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「我的优惠券列表」页的 FRAME；用在 color.orange.350、color.red.450、coupon-card.cta-bg 的夜间取值说明里 |
| 4755:14980 | button | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「我的优惠券列表」页的 FRAME；用在 coupon-card.member-button-bg、profile-header.action-bg 的夜间取值说明里 |
| 4755:14981 | 去使用 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「我的优惠券列表」页的 TEXT；用在 color.rank-gold.825、coupon-card.member-accent、profile-header.action-color 的夜间取值说明里 |
| 4755:15008 | 已过期 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「我的优惠券列表」页的 TEXT；用在 color.member-gold.250、coupon-card.stamp-color 的夜间取值说明里 |
| 4755:15485 | 金额 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「我的优惠券列表」页的 FRAME；用在 color.red.350、color.red.350-a8、color.red.600、color.red.600-a8、coupon-card.regular-bg 的夜间取值说明里 |
| 4755:15487 | Line 64 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「我的优惠券列表」页的 LINE；用在 coupon-card.regular-border 的夜间取值说明里 |
| 509:39724 | 布局方式=双列商卡 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「模版-验收参考」页的 COMPONENT；用在 product-card.order-count-text、product-card.promo-text-border、title-tag.color.frenzy 的夜间取值说明里 |
| 509:39734 | _下单促销位 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「模版-验收参考」页的 INSTANCE；用在 product-card.order-count-text 的夜间取值说明里 |
| 509:45909 | Frame 42418 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「模版-验收参考」页的 FRAME；用在 product-card.light-green-badge-bg 的夜间取值说明里 |
| 509:45918 | 商品图标签-单 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「模版-验收参考」页的 INSTANCE；用在 product-image-tag.bg-green、product-image-tag.bg-orange、product-image-tag.bg-pink、product-image-tag.bg-yellow、product-image-tag.border-gray、product-image-tag.border-red、product-image-tag.text-gray、product-image-tag.text-red 的夜间取值说明里 |
| 509:45919 | 商品图-三 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「模版-验收参考」页的 INSTANCE；用在 product-card.image-badge-gradient-blue、product-card.image-badge-gradient-green、product-card.image-badge-shadow、product-card.image-badge-text、product-card.image-badge-text-dark 的夜间取值说明里 |
| 509:45924 | 缺货商品-双 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「模版-验收参考」页的 COMPONENT_SET；用在 product-card.out-of-stock-dark-bg、product-card.out-of-stock-mask 的夜间取值说明里 |
| 509:45943 | 到货提醒=无 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「模版-验收参考」页的 COMPONENT；用在 product-card.out-of-stock-overlay-bg 的夜间取值说明里 |
| 509:46057 | _复合标签位 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「模版-验收参考」页的 COMPONENT_SET；用在 product-card.rank-tag-bg 的夜间取值说明里 |
| 514:32389 | Button/购物车 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「模版-验收参考」页的 COMPONENT_SET；用在 cart-button.oos-stroke 的夜间取值说明里 |
| 514:35435 | _横幅标签位 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「模版-验收参考」页的 INSTANCE；用在 product-card.rank-banner-bg 的夜间取值说明里 |
| 514:43092 | bg | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「分类」页的 RECTANGLE；用在 category-header.bg-gradient 的夜间取值说明里 |
| 514:43114 | bg | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「分类」页的 RECTANGLE；用在 tabs.vertical-inactive-bg 的夜间取值说明里 |
| 514:43123 | 矩形 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「分类」页的 RECTANGLE；用在 category-view.sidebar-active-shadow、tabs.vertical-inactive-bg 的夜间取值说明里 |
| 560:44862 | Button/购物车 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「购物车」页的 INSTANCE；用在 cart-button.disabled-fill、quantity-control.disabled-fill 的夜间取值说明里 |
| 6009:20795 | 通知条 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「订单页iOS、安卓、rn」页的 INSTANCE；用在 notice-bar.close-icon-muted、notice-bar.white-button-text 的夜间取值说明里 |
| 6009:20796 | 状态 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「订单页iOS、安卓、rn」页的 FRAME；用在 order-action-bar.button-border 的夜间取值说明里 |
| 6009:20832 | 单元格 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「订单页iOS、安卓、rn」页的 INSTANCE；用在 checkout-address-delivery.tip-text、order-info-rows.divider、order-info-rows.value-text 的夜间取值说明里 |
| 6009:20904 | image 8 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「订单页iOS、安卓、rn」页的 RECTANGLE；用在 order-item.image-overlay 的夜间取值说明里 |
| 6009:21012 | Rectangle 2198 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「订单页iOS、安卓、rn」页的 VECTOR；用在 order-item.tip-label-bg 的夜间取值说明里 |
| 6105:5779 | 提单 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「提单页」页的 FRAME；用在 cart-item-group.image-overlay、checkout-price-detail.tag-border、order-item-corridor.image-overlay 的夜间取值说明里 |
| 6105:5797 | Rectangle 2889 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「提单页」页的 VECTOR；用在 category-view.sidebar-active-shadow、checkout-address-delivery.tab-shadow、dingdong-features.activity-button-shadow 的夜间取值说明里 |
| 6105:5813 | Frame 42504 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「提单页」页的 FRAME；用在 checkout-address-delivery.remark-border 的夜间取值说明里 |
| 6105:5846 | 透明渐变 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「提单页」页的 INSTANCE；用在 order-item-corridor.more-shadow 的夜间取值说明里 |
| 6105:5871 | 列表 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「提单页」页的 INSTANCE；用在 checkout-price-detail.subtitle-text 的夜间取值说明里 |
| 6105:5912 | 开通绿卡 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「提单页」页的 INSTANCE；用在 checkout-address-delivery.tip-text、checkout-price-detail.value-dark 的夜间取值说明里 |
| 6105:5929 | 列表 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「提单页」页的 FRAME；用在 checkout-price-detail.subtotal-border 的夜间取值说明里 |
| 6105:6064 | Frame 1312321457 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「提单页」页的 FRAME；用在 color.rank-gold.875、promo-bar.gold-chip-bg 的夜间取值说明里 |
| 7768:8135 | 暗夜模式配色方案 — Light / Dark 色板对比 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「模版-验收参考」页的 FRAME；用在 checkout-member-card.badge-bg 的夜间取值说明里 |
| 7768:8176 | Rectangle | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「模版-验收参考」页的 RECTANGLE，色板对比 7768:8135 里「4 Black30%-划线价文字」一行的夜间色块；用在 today-frenzy.original-price-text 的夜间取值说明里 |
| 7768:8208 | Rectangle | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「模版-验收参考」页的 RECTANGLE，色板对比 7768:8135 里「7 Black4%-回答气泡」一行的夜间色块；用在 stepper.box-bg 的夜间取值说明里 |
| 7768:8228 | Rectangle | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「模版-验收参考」页的 RECTANGLE，色板对比 7768:8135 里「0-white-透明bg」一行的夜间色块；用在 icon-grid.card-bg、notification.bg-default、product-card.out-of-stock-mask 的夜间取值说明里 |
| 7768:8360 | Rectangle | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「模版-验收参考」页的 RECTANGLE，色板对比 7768:8135 里「商品图片蒙层」一行的夜间色块；用在 cart-item-group.image-overlay、order-item-corridor.image-overlay、order-item-corridor.temperature-tag-gradient、order-item.image-overlay、product-card.image-badge-gradient-blue、product-card.image-badge-gradient-green、product-card.image-badge-shadow、product-card.image-badge-text、product-card.image-badge-text-dark、product-card.out-of-stock-dark-bg、product-image-tag.bg-green、product-image-tag.bg-orange、product-image-tag.bg-pink、product-image-tag.bg-yellow、product-image-tag.border-gray、product-image-tag.border-red、product-image-tag.text-gray、product-image-tag.text-red、swiper.indicator-dot-color 的夜间取值说明里 |
| 7768:8380 | Rectangle | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「模版-验收参考」页的 RECTANGLE，色板对比 7768:8135 里「会员金-2」一行的夜间色块；用在 color.member-gold.250、coupon-card.stamp-color 的夜间取值说明里 |
| 7768:8392 | Rectangle | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「模版-验收参考」页的 RECTANGLE，色板对比 7768:8135 里「gold (yyy)」Primary一行的夜间色块；用在 product-card.order-count-text 的夜间取值说明里 |
| 7768:8400 | Rectangle | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「模版-验收参考」页的 RECTANGLE，色板对比 7768:8135 里「gold (yyy)」Opacity 03一行的夜间色块；用在 promo-bar.gold-chip-border 的夜间取值说明里 |
| 7768:8408 | Rectangle | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「模版-验收参考」页的 RECTANGLE，色板对比 7768:8135 里「gold (yyy)」Opacity 005一行的夜间色块；用在 color.rank-gold.875、product-card.rank-tag-bg、promo-bar.gold-chip-bg 的夜间取值说明里 |
| 7768:8512 | Rectangle | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「模版-验收参考」页的 RECTANGLE，色板对比 7768:8135 里「优惠券（wh）」yellow-opacity02一行的夜间色块；用在 profile-header.subcard-tag-bg、select-button.gold-unselected-fill 的夜间取值说明里 |
| 7768:8526 | Rectangle | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「模版-验收参考」页的 RECTANGLE，色板对比 7768:8135 里「Brown1」一行的夜间色块；用在 color.rank-gold.825、profile-header.action-color 的夜间取值说明里 |
| 7768:8542 | Rectangle | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「模版-验收参考」页的 RECTANGLE，色板对比 7768:8135 里「Brown3」一行的夜间色块；用在 coupon-card.member-accent 的夜间取值说明里 |
| 7768:8550 | Rectangle | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「模版-验收参考」页的 RECTANGLE，色板对比 7768:8135 里「Brown4」一行的夜间色块；用在 color.rank-gold.825、coupon-card.member-accent 的夜间取值说明里 |
| 7768:8574 | Rectangle | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「模版-验收参考」页的 RECTANGLE，色板对比 7768:8135 里「新品(cjx)」gold1一行的夜间色块；用在 promo-bar.gold-chip-bg 的夜间取值说明里 |
| 825:40687 | 送货上门全页面 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「提单页」页的 FRAME；用在 checkout-member-card.bg 的夜间取值说明里 |
| 833:14801 | 绿卡会员 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「提单页」页的 FRAME；用在 checkout-member-card.bg 的夜间取值说明里 |
| 845:15655 | 温馨提示标签 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「提单页」页的 FRAME；用在 checkout-address-delivery.tip-tag-bg、notification.tag-bg-important 的夜间取值说明里 |
| 892:32296 | 开关 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「提单页」页的 INSTANCE；用在 switch.track-off 的夜间取值说明里 |
| 895:38057 | System/Keyboards/iPhone/Light/Alphabetic | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「提单页」页的 INSTANCE；用在 keyboard.bg 的夜间取值说明里 |
| 895:38510 | 后4位重复 | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「提单页」页的 FRAME；用在 keyboard.bg 的夜间取值说明里 |
| 895:38585 | Numeric Keyboard | 2026-10-09 组件暗黑模式 D2 用 Figma API 核对：「提单页」页的 INSTANCE；用在 keyboard.bg 的夜间取值说明里 |
| 2315:25794 | Toggle | 2026-10-09 组件暗黑模式 D2 评审修复用 Figma API 核对：「深色模式开关」页的 INSTANCE；用在 switch.thumb-shadow 的夜间取值说明里 |
| 3758:14198 | 营销标签 | 2026-10-09 组件暗黑模式 D2 评审修复用 Figma API 核对：「疯抢」页的 FRAME；用在 product-card.rank-tag-bg 的夜间取值说明里 |
| 3764:24828 | 营销标签 | 2026-10-09 组件暗黑模式 D2 评审修复用 Figma API 核对：「疯抢」页的 FRAME；用在 product-card.rank-tag-text 的夜间取值说明里 |
| 3777:66965 | 标签/营销 | 2026-10-09 组件暗黑模式 D2 评审修复用 Figma API 核对：「疯抢」页的 INSTANCE；用在 promo-bar.gold-chip-border、promo-bar.surge-border 的夜间取值说明里 |
| 3777:76557 | 标签/营销 | 2026-10-09 组件暗黑模式 D2 评审修复用 Figma API 核对：「疯抢」页的 INSTANCE；用在 color.rank-gold.550、product-card.rank-tag-bg、product-card.rank-tag-text、promo-bar.gold-chip-border、promo-bar.gold-chip-text、promo-bar.surge-bg、promo-bar.surge-border、promo-bar.surge-text 的夜间取值说明里 |
| 4755:14969 | 详细信息 | 2026-10-09 组件暗黑模式 D2 评审修复用 Figma API 核对：「我的优惠券列表」页的 FRAME；用在 coupon-card.divider 的夜间取值说明里 |
| 4755:15039 | coupon | 2026-10-09 组件暗黑模式 D2 评审修复用 Figma API 核对：「我的优惠券列表」页的 INSTANCE；用在 color.rank-gold.250、color.yellow.800、color.yellow.800-a40、profile-header.subcard-tag-bg、profile-header.subcard-tag-color 的夜间取值说明里 |
| 4953:44772 | 标签/营销 | 2026-10-09 组件暗黑模式 D2 评审修复用 Figma API 核对：「疯抢」页的 INSTANCE；用在 color.rank-gold.550、promo-bar.gold-chip-border、promo-bar.gold-chip-text、promo-bar.surge-border 的夜间取值说明里 |
| 7768:8534 | Rectangle | 2026-10-09 组件暗黑模式 D2 评审修复用 Figma API 核对：「模版-验收参考」页的 RECTANGLE，色板对比 7768:8135 里「Brown2」一行的夜间色块；用在 color.rank-gold.250、profile-header.subcard-tag-color 的夜间取值说明里 |
