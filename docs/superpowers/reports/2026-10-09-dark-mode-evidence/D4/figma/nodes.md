# D4 用到、新登记的 Figma 节点（Figma API 逐个核对）

2026-10-13 用 Figma REST API 读（令牌只经环境变量从工作树 .env.local 读、只发往 api.figma.com，没有打印、记录、提交）。新登记 62 个：
「暗黑模式」J8ggVhfJYKHceGctw21hOo 61 个（第一个提交 7797777e 6 个，第二个提交 5ee8d99f 55 个），组件库 AJikPirZmrpaP59L6Gqhnn 1 个。
都写进 tools/structure/test/fixtures/figma-verified-nodes.json（basis=figma-api）。页面节点树用的是 D2 时从 API 读下来的 16 个页面的缓存，引用到的节点都重新逐个读过。

| 节点 | 文件 | 名称 | 核对结果与用途 |
|---|---|---|---|
| 3644:29752 | J8ggVh… | 弹层 | 「购物车」页的 RECTANGLE；夜间帧「赠品无法单独配送弹窗」里的弹框遮罩，黑色 60%；用在 color.overlay.mask 的夜间说明（遮罩各处不统一） |
| 5821:12000 | J8ggVh… | 抽屉 | 「订单页iOS、安卓、rn」页的 FRAME；夜间帧「绿卡省钱明细」里的弹框遮罩，黑色 60%；用在 color.overlay.mask 的夜间说明 |
| 4852:33245 | J8ggVh… | Rectangle 2839 | 「我的优惠券列表」页的 RECTANGLE；夜间帧「客户端」里的弹框遮罩，黑色 70%；用在 color.overlay.mask 的夜间说明 |
| 2018:4502 | J8ggVh… | 矩形 | 「深色模式开关」页的 RECTANGLE；夜间帧「搜索 - 选择国家或地区」里的遮罩，黑色 50%；用在 color.overlay.mask 的夜间说明 |
| 919:100025 | J8ggVh… | 弹窗 | 「订单页iOS、安卓、rn」页的 FRAME；夜间帧「常规订单列表」里的弹窗，底 #1F1F1F；用在 color.overlay.mask 的夜间说明（弹窗底与卡片底相同） |
| 3808:52476 | J8ggVh… | 弹窗 | 「疯抢」页的 FRAME；夜间屏弹窗，底 #1F1F1F；用在 color.overlay.mask 的夜间说明（弹窗底与卡片底相同） |
| 15974:24340 | AJikPi… | Frame 9152 | 「我的」页顶部通栏 12321:43156 账号行里的手机图标框（FRAME 13×13，里面的 phone 填充 #808080）；用在 profile-header.account-icon-size 的说明里 |
| 505:28790 | J8ggVh… | 全场景 | 「购物车」页的 FRAME；购物车夜间帧；用在 D4 测试（购物车商品行与结算栏） |
| 505:29009 | J8ggVh… | Frame 683 | 「购物车」页的 FRAME；购物车夜间帧的商品卡片，底 #1F1F1F；用在 D4 测试（CartItemGroup） |
| 505:29010 | J8ggVh… | 购物车商卡 | 「购物车」页的 FRAME；购物车夜间帧的商品行：标题 #F9F9F9、价格 #FF3133、未选中勾选描边 #999999；用在 D4 测试（CartItemGroup） |
| 505:29190 | J8ggVh… | Frame 1132 | 「购物车」页的 FRAME；购物车夜间帧的结算栏；用在 D4 测试（CartSettleBar） |
| 505:29191 | J8ggVh… | Frame 1120 | 「购物车」页的 FRAME；结算栏底 #1F1F1F；用在 D4 测试（CartSettleBar） |
| 505:29194 | J8ggVh… | 全选 | 「购物车」页的 TEXT；结算栏「全选」文字 #F9F9F9；用在 D4 测试（CartSettleBar） |
| 505:29216 | J8ggVh… | Atom/Button/Base | 「购物车」页的 FRAME；去结算按钮底，红色渐变 #FF5758 → #EF3D3E 与白天相同（按钮填充色不变）；用在 D4 测试（Button、CartSettleBar） |
| 510:29814 | J8ggVh… | 选择器 | 「购物车」页的 INSTANCE；结算栏未选中的全选勾选按钮，描边 #999999；用在 D4 测试（CartSettleBar） |
| 522:39268 | J8ggVh… | 底部导航 | 「分类」页的 GROUP；分类页另一夜间帧的底部导航，底板 #1F1F1F、描边 #2D2D2D；用在 tab-bar.bg 的夜间说明 |
| 2102:33436 | J8ggVh… | 底部导航 | 「分类」页的 GROUP；分类页夜间帧的底部导航：未选中图标线条与填充 #F9F9F9、选中绿色渐变块不变；用在 TabBar 切图着色（tab-bar/assets/layers.ts）与 D4 测试 |
| 2102:33437 | J8ggVh… | bg | 「分类」页的 INSTANCE；底部导航的底板（里面的矩形 #1F1F1F、描边 #2D2D2D）；用在 tab-bar.bg 的夜间说明与 D4 测试 |
| 2102:33440 | J8ggVh… | Hide/首页 | 「分类」页的 INSTANCE；底部导航「首页」未选中图标（#F9F9F9）；用在 D4 测试（TabBar） |
| 2102:33441 | J8ggVh… | 首页 | 「分类」页的 TEXT；底部导航「首页」文字 #999999；用在 D4 测试（TabBar） |
| 2102:33444 | J8ggVh… | Hide/分类 | 「分类」页的 INSTANCE；底部导航「分类」选中图标（绿色渐变块不变、线条 #F9F9F9）；用在 D4 测试（TabBar） |
| 2102:33445 | J8ggVh… | 分类 | 「分类」页的 TEXT；底部导航「分类」选中文字 #00B740；用在 D4 测试（TabBar） |
| 2102:33450 | J8ggVh… | 导航icon | 「分类」页的 INSTANCE；底部导航「购物车」未选中图标（#F9F9F9）；用在 D4 测试（TabBar） |
| 2102:33451 | J8ggVh… | 导航icon | 「分类」页的 INSTANCE；底部导航「我的」未选中图标（#F9F9F9）；用在 D4 测试（TabBar） |
| 2102:33463 | J8ggVh… | 标题 | 「分类」页的 TEXT；分类页夜间帧底部弹框里的标题「购买数量」#F9F9F9；用在 D4 测试（Sheet） |
| 3737:6444 | J8ggVh… | 1、会员栏新旧版本ui不一致 - ✅不改了，新版本已全量 2、新版本主图下方的渐 | 「商详（二期）」页的 TEXT；商详夜间稿的走查说明（第 8 条记真诚卡的文字没反色、效果不好；第 5 条记猜你喜欢标题的横线应是 515151）；用在治理项 tokens.darkDerived 保持原样切图的理由 |
| 4755:14943 | J8ggVh… | Top Navigation | 「我的优惠券列表」页的 INSTANCE；我的优惠券夜间帧的 Top Navigation：底 #1F1F1F、标题 #F9F9F9；用在 D4 测试（NavBar） |
| 4755:14956 | J8ggVh… | 会员-满减券 | 「我的优惠券列表」页的 INSTANCE；我的优惠券夜间帧会员券面额区：面额与门槛文字 #FFF4CB；用在 coupon-card.member-accent 的夜间说明与 D4 测试 |
| 6105:5789 | J8ggVh… | 通知条 | 「提单页」页的 INSTANCE；提单页夜间帧的通知条，底 #1F1F1F；用在 D4 测试（PageNotice） |
| 6105:5790 | J8ggVh… | Frame 1312321170 | 「提单页」页的 FRAME；提单页夜间帧收货地址卡片，底 #1F1F1F；用在 D4 测试（CheckoutAddressDelivery） |
| 6105:5791 | J8ggVh… | tab | 「提单页」页的 FRAME；提单页夜间帧收货地址模块的页签条，底 #0C0C0C；用在 D4 测试（CheckoutAddressDelivery） |
| 6105:5792 | J8ggVh… | 左 | 「提单页」页的 FRAME；页签条左侧选中块，底 #1F1F1F；用在 D4 测试（CheckoutAddressDelivery） |
| 6105:5870 | J8ggVh… | 价格明细模块 | 「提单页」页的 FRAME；提单页夜间帧价格明细卡片，底 #1F1F1F；用在 D4 测试（CheckoutPriceDetail） |
| 7256:27710 | J8ggVh… | 商卡 | 「我的-收藏（rn）」页的 INSTANCE；「我的-收藏」白天帧的商卡（白底），与夜间 7256:27749 成对；用在 D4 测试（ProductCard，计划里写的「夜间实例」实为白天实例） |
| 7256:27740 | J8ggVh… | 筛选 | 「我的-收藏（rn）」页的 INSTANCE；「我的-收藏」夜间帧的筛选标签，灰色标签填充 #2D2D2D（白天 #F5F5F5）；用在 tag.bg-neutral-subtle 的夜间说明与 D4 测试 |
| 7256:27743 | J8ggVh… | 商卡 | 「我的-收藏（rn）」页的 INSTANCE；「我的-收藏」夜间帧的商卡：营销标签绿底 #16301F、红底 #352020；用在 D4 测试（Tag） |
| 7256:27749 | J8ggVh… | 商卡 | 「我的-收藏（rn）」页的 FRAME；「我的-收藏」夜间帧的商卡：底 #1F1F1F、描边 #2D2D2D；用在 D4 测试（ProductCard） |
| 7256:27757 | J8ggVh… | 标题 | 「我的-收藏（rn）」页的 TEXT；夜间商卡标题 #F9F9F9；用在 D4 测试（ProductCard） |
| 7256:27762 | J8ggVh… | 03 利益点 | 「我的-收藏（rn）」页的 TEXT；夜间商卡利益点 #999999；用在 D4 测试（ProductCard） |
| 7256:27767 | J8ggVh… | 价格 | 「我的-收藏（rn）」页的 INSTANCE；夜间商卡价格 #FF3133；用在 D4 测试（ProductCard） |
| 7256:27768 | J8ggVh… | Button/购物车 | 「我的-收藏（rn）」页的 INSTANCE；夜间商卡加购按钮，品牌绿 #00B740；用在 D4 测试（ProductCard） |
| 7256:27809 | J8ggVh… | 标签-填充色替换为6号色#2D2D2D | 「我的-收藏（rn）」页的 TEXT；配色说明「标签-填充色替换为6号色#2D2D2D」；用在 tag.bg-neutral-subtle 的夜间说明与 D4 测试 |
| 7256:27825 | J8ggVh… | 选择按钮 | 「我的-收藏（rn）」页的 INSTANCE；夜间帧选中的勾选按钮（品牌绿 #00B740）；用在 D4 测试（checkbox） |
| 7256:27830 | J8ggVh… | 选择按钮 | 「我的-收藏（rn）」页的 INSTANCE；夜间帧未选中的勾选按钮，描边 #999999；用在 select-button.unselected-stroke 的夜间说明与 D4 测试 |
| 7256:27888 | J8ggVh… | 选择按钮 | 「我的-收藏（rn）」页的 INSTANCE；白天帧未选中的勾选按钮，描边 #CCCCCC；用在 select-button.unselected-stroke 的夜间说明 |
| 7256:27926 | J8ggVh… | checkbox-描边色替换为3号色#999999 | 「我的-收藏（rn）」页的 TEXT；配色说明「checkbox-描边色替换为3号色#999999」；用在 select-button.unselected-stroke 的夜间说明与 D4 测试 |
| 7256:27929 | J8ggVh… | 所有分割线在暗黑模式下都替换为6号色（即#2D2D2D） | 「我的-收藏（rn）」页的 TEXT；配色说明「所有分割线在暗黑模式下都替换为6号色（即#2D2D2D）」；用在 D4 测试（分割线） |
| 7256:27949 | J8ggVh… | 选择按钮 | 「我的-收藏（rn）」页的 INSTANCE；夜间帧不可选的勾选按钮，填充 #2D2D2D、描边 #5C5C5C；用在 select-button.disabled-fill、disabled-stroke 的夜间说明与 D4 测试 |
| 7256:27984 | J8ggVh… | 选择按钮 | 「我的-收藏（rn）」页的 INSTANCE；白天帧不可选的勾选按钮，填充 #F5F5F5、描边 #E6E6E6；用在 select-button.disabled-fill、disabled-stroke 的夜间说明 |
| 7256:28007 | J8ggVh… | checkbox-填充色替换为6号色#2D2D2D checkbox-描边色替换 | 「我的-收藏（rn）」页的 TEXT；配色说明「checkbox-填充色替换为6号色#2D2D2D、checkbox-描边色替换为4号色#5C5C5C」；用在 select-button.disabled-fill、disabled-stroke 的夜间说明与 D4 测试 |
| 7256:28062 | J8ggVh… | 菜谱收藏 | 「我的-收藏（rn）」页的 INSTANCE；夜间帧「菜谱收藏」，里面未选中的勾选按钮填充 #1F1F1F、描边 #999999；用在 D4 测试（checkbox） |
| 7256:28098 | J8ggVh… | checkbox-描边色替换为3号色#999999 checkbox-填充色反色 | 「我的-收藏（rn）」页的 TEXT；配色说明「checkbox-描边色替换为3号色#999999、checkbox-填充色反色」；用在 select-button.unselected-stroke 的夜间说明与 D4 测试 |
| 6887:1440 | J8ggVh… | 全局分割线均替换为5号色（即515151） | 「选择收货地址（ios、android）」页的 TEXT；夜间稿上的设计走查标注「全局分割线均替换为5号色（即515151）」；用在治理项 tokens.darkDerived 的摘要（分割线 #2D2D2D 还是 #515151） |
| 5862:21682 | J8ggVh… | 全局分割线均替换为5号色（即515151） 目前分割线太浅了，看不见✅ | 「订单页iOS、安卓、rn」页的 TEXT；订单页夜间稿的走查标注「全局分割线均替换为5号色（即515151）」；用在治理项 tokens.darkDerived 的摘要 |
| 5834:21113 | J8ggVh… | 次要按钮描边都改为5号色（即515151）✅ | 「订单页iOS、安卓、rn」页的 TEXT；订单页夜间稿的走查标注「次要按钮描边都改为5号色（即515151）」；用在治理项 tokens.darkDerived 的摘要 |
| 5834:21153 | J8ggVh… | 此类提示条的底色为5号色（即515151）✅ | 「订单页iOS、安卓、rn」页的 TEXT；订单页夜间稿的走查标注「此类提示条的底色为5号色（即515151）」；用在治理项 tokens.darkDerived 的摘要 |
| 2310:69916 | J8ggVh… | 所有背景色为#f5f5f5的弹窗，暗黑模式下背景色替换为6号色，即#2d2d2d | 「购物车」页的 TEXT；购物车夜间稿的标注「所有背景色为#f5f5f5的弹窗，暗黑模式下背景色替换为6号色」；用在治理项 tokens.darkDerived 的摘要 |
| 5834:23108 | J8ggVh… | 弹窗背景色应为6号色（即2D2D2D）✅ | 「订单页iOS、安卓、rn」页的 TEXT；订单页夜间稿的走查标注「弹窗背景色应为6号色（即2D2D2D）」；用在治理项 tokens.darkDerived 的摘要 |
| 5834:21941 | J8ggVh… | 弹窗背景色应为1F1F1F✅ | 「订单页iOS、安卓、rn」页的 TEXT；订单页夜间稿的走查标注「弹窗背景色应为1F1F1F」；用在治理项 tokens.darkDerived 的摘要 |
| 6887:86373 | J8ggVh… | 输入框底色替换为6号色（即 2D2D2D） | 「选择收货地址（ios、android）」页的 TEXT；选择收货地址夜间稿的标注「输入框底色替换为6号色（即 2D2D2D）」；用在治理项 tokens.darkDerived 的摘要 |
| 517:25910 | J8ggVh… | 背景图换切图，且暗黑模式下蒙54%的黑色蒙层 | 「购物车」页的 TEXT；购物车的标注「背景图换切图，且暗黑模式下蒙54%的黑色蒙层」；用在治理项 tokens.darkDerived 的摘要 |
| 2310:68625 | J8ggVh… | 背景图换切图👇，且暗黑模式下蒙54%的黑色蒙层 | 「提单页」页的 TEXT；提单页的标注「背景图换切图，且暗黑模式下蒙54%的黑色蒙层」；用在治理项 tokens.darkDerived 的摘要 |
