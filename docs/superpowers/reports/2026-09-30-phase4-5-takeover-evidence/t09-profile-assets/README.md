# 接手 T9 证据：「我的」页按 ddds 还原、资产清理与图文对应、黑金卡等无来源会员态删除

本目录是接手 T9（计划 `docs/superpowers/plans/2026-09-30-phase4-5-takeover.md` 的 `### Task 9`，补充说明 `.superpowers/sdd/2026-09-30-phase4-5-takeover/task-T9-notes.md`）的证据。资产的「用上 / 删除 + 依据」、mock 的图文对应、删除的设计变量、截图基准变化原因都写在这里；P1 门禁（干净检出）的原始输出在 `gates/`。ddds 行号均指只读仓库 `~/App/ddds`。

## 文件

- `t8-minor3-mutation.log`、`t8-minor3-green.log`：先做的 T8 遗留小项 3（真实首页头图接线测试）的变异与通过日志（提交 `eddda06`）；
- `tdd/red-*.log`：实现前的失败日志（content-assets 未引用/缺出处、profile-blocks 新断言、事件载荷新用例、no-toast-only、provenance）；`tdd/red-content-assets-mismatch.log`：PROVENANCE 写好后把 checkout、order-detail、product 三个 mock 换回旧版的变异日志（图不对题被报出）；`tdd/green-*.log`：实现后的通过日志；`tdd/all-tests-worktree.log`：工作树里 `pnpm -r --no-bail run test` 的汇总；
- `governance/`：`seed --phase 1`、`seed --phase 5`、两条 `resolve`、`check --phase 5` 的输出；
- `deleted-assets-md5.txt`：删除前每件资产的 MD5（可与 ddds 逐字节核对）；`export-worktree.log`：工作树里的全部导出（profile 1040 KB）；
- `baselines.md`：截图基准逐张原因；`gates/`：干净检出上的 P1 原始输出与汇总；`commit.txt`：被验证的提交号；
- 生成 PROVENANCE 候选的脚本：`../scripts/t09-provenance-candidates.mjs`（按 MD5 在 ddds 的 src/ 与 mocks/ 找逐字节相同的文件与渲染行，人工核对后写进 `content/assets/PROVENANCE.json`）。

## 一、资产处理（复验收 `ra-logs/asset-unref.txt` 的 101 件 + 现状核对）

处理前 `content/assets` 有 154 件图片，处理后 79 件，全部被页面引用、全部在 `content/assets/PROVENANCE.json` 里有出处（守卫 `packages/page/test/content-assets.test.ts`）。共删除 75 件（`git rm`）：ddds 自己的归档 29 件、搬进楼层目录的固定装饰 11 件、其余 35 件。

### 1.1 用上（原来未引用，现在由页面引用）

| 资产 | ddds 出处 | ddds 渲染位置 | 用在 |
|---|---|---|---|
| `profile/ad/免费领绿卡.svg` | `src/dev/pages/我的/assets/ad/免费领绿卡.svg` | `src/dev/pages/我的.tsx:170` | 「我的」页 ProfileAdRow（`content/mocks/profile.json` adRow） |
| `profile/ad/叮咚果园.svg` | `src/dev/pages/我的/assets/ad/叮咚果园.svg` | `src/dev/pages/我的.tsx:172` | 「我的」页 ProfileAdRow（`content/mocks/profile.json` adRow） |
| `profile/ad/叮咚鱼塘.svg` | `src/dev/pages/我的/assets/ad/叮咚鱼塘.svg` | `src/dev/pages/我的.tsx:168` | 「我的」页 ProfileAdRow（`content/mocks/profile.json` adRow） |
| `profile/ad/福利中心.png` | `src/dev/pages/我的/assets/ad/福利中心.png` | `src/dev/pages/我的.tsx:169` | 「我的」页 ProfileAdRow（`content/mocks/profile.json` adRow） |
| `profile/ad/邀友领好礼.png` | `src/dev/pages/我的/assets/ad/邀友领好礼.png` | `src/dev/pages/我的.tsx:171` | 「我的」页 ProfileAdRow（`content/mocks/profile.json` adRow） |
| `profile/order/product-thumb.png` | `src/dev/pages/我的/assets/order/product-thumb.png` | `src/dev/pages/我的.tsx:435` | 「我的」页 ProfileOrderBelt（profile.json orderBelt） |
| `profile/order/售后退款.svg` | `src/dev/pages/我的/assets/order/售后退款.svg` | `src/dev/pages/我的.tsx:146` | 「我的」页 ProfileOrderBelt（profile.json orderBelt） |
| `profile/order/待发货.svg` | `src/dev/pages/我的/assets/order/待发货.svg` | `src/dev/pages/我的.tsx:144` | 「我的」页 ProfileOrderBelt（profile.json orderBelt） |
| `profile/order/待支付.svg` | `src/dev/pages/我的/assets/order/待支付.svg` | `src/dev/pages/我的.tsx:143` | 「我的」页 ProfileOrderBelt（profile.json orderBelt） |
| `profile/order/待评价.svg` | `src/dev/pages/我的/assets/order/待评价.svg` | `src/dev/pages/我的.tsx:145` | 「我的」页 ProfileOrderBelt（profile.json orderBelt） |
| `profile/order/我的订单.svg` | `src/dev/pages/我的/assets/order/我的订单.svg` | `src/dev/pages/我的.tsx:147` | 「我的」页 ProfileOrderBelt（profile.json orderBelt） |
| `profile/service/人才招募.svg` | `src/dev/pages/我的/assets/service/人才招募.svg` | `src/dev/pages/我的.tsx:162` | 「我的」页 ProfileServiceGrid（profile.json serviceGrid） |
| `profile/service/企业采购.svg` | `src/dev/pages/我的/assets/service/企业采购.svg` | `src/dev/pages/我的.tsx:160` | 「我的」页 ProfileServiceGrid（profile.json serviceGrid） |
| `profile/service/商品收藏.svg` | `src/dev/pages/我的/assets/service/商品收藏.svg` | `src/dev/pages/我的.tsx:152` | 「我的」页 ProfileServiceGrid（profile.json serviceGrid） |
| `profile/service/客服与帮助.svg` | `src/dev/pages/我的/assets/service/客服与帮助.svg` | `src/dev/pages/我的.tsx:155` | 「我的」页 ProfileServiceGrid（profile.json serviceGrid） |
| `profile/service/开具发票.svg` | `src/dev/pages/我的/assets/service/开具发票.svg` | `src/dev/pages/我的.tsx:156` | 「我的」页 ProfileServiceGrid（profile.json serviceGrid） |
| `profile/service/微信公众号.svg` | `src/dev/pages/我的/assets/service/微信公众号.svg` | `src/dev/pages/我的.tsx:161` | 「我的」页 ProfileServiceGrid（profile.json serviceGrid） |
| `profile/service/意见反馈.svg` | `src/dev/pages/我的/assets/service/意见反馈.svg` | `src/dev/pages/我的.tsx:159` | 「我的」页 ProfileServiceGrid（profile.json serviceGrid） |
| `profile/service/扫一扫.svg` | `src/dev/pages/我的/assets/service/扫一扫.svg` | `src/dev/pages/我的.tsx:163` | 「我的」页 ProfileServiceGrid（profile.json serviceGrid） |
| `profile/service/收货地址.svg` | `src/dev/pages/我的/assets/service/收货地址.svg` | `src/dev/pages/我的.tsx:154` | 「我的」页 ProfileServiceGrid（profile.json serviceGrid） |
| `profile/service/菜谱.svg` | `src/dev/pages/我的/assets/service/菜谱.svg` | `src/dev/pages/我的.tsx:153` | 「我的」页 ProfileServiceGrid（profile.json serviceGrid） |
| `product/菜谱封面-法式萝卜.jpg` | `mocks/assets/商品详情/菜谱封面-法式萝卜.jpg` | `mocks/菜谱.json:20` | 商详 SoulRecipe 第 2 道菜谱「法式萝卜」（`content/mocks/product.json` soulRecipe.recipes[1]，文字按 ddds mocks/菜谱.json:19-29） |
| `product/评价图2.jpg` | `mocks/assets/商品详情/评价图2.jpg` | `mocks/评价.json:22` | 商详 ReviewArea 精选评价图片（product.json review.review.images，ddds mocks/评价.json:20-25 是 4 张） |
| `product/评价图3.jpg` | `mocks/assets/商品详情/评价图3.jpg` | `mocks/评价.json:23` | 商详 ReviewArea 精选评价图片（product.json review.review.images，ddds mocks/评价.json:20-25 是 4 张） |
| `product/评价图4.jpg` | `mocks/assets/商品详情/评价图4.jpg` | `mocks/评价.json:24` | 商详 ReviewArea 精选评价图片（product.json review.review.images，ddds mocks/评价.json:20-25 是 4 张） |

### 1.2 搬进楼层目录（ProfileHeader 的固定装饰，逐字节复制，content 下的副本删除）

| 原 content 资产 | 依据 |
|---|---|
| `profile/member-card/bg.png` | ddds src/dev/pages/我的.tsx:264 渲染（会员卡底图，:19 导入）；按计划 Step 3 属于固定装饰，逐字节复制到 packages/blocks/src/profile-header/assets/member-card-bg.png，content 下这份不再有引用 |
| `profile/member-card/speech-bubble.svg` | ddds 我的.tsx:252 渲染（:20 导入）；固定装饰，复制到 profile-header/assets/speech-bubble.svg |
| `profile/member-card/绿卡会员logo.svg` | ddds 我的.tsx:272 渲染（:21 导入）；固定装饰，复制到 profile-header/assets/greencard-logo.svg |
| `profile/member-card/product-lettuce.png` | ddds 我的.tsx:315 渲染（:24 导入），会员卡「绿卡会员日」子卡的固定内容，复制到 profile-header/assets/product-lettuce.png |
| `profile/member-card/product-eggs.png` | ddds 我的.tsx:325 渲染（:25 导入），同上，复制到 profile-header/assets/product-eggs.png |
| `profile/member-card/product-free-veg.png` | ddds 我的.tsx:347 渲染（:26 导入），「免费领菜」子卡固定内容，复制到 profile-header/assets/product-free-veg.png |
| `profile/member-card/subcard-delivery.png` | ddds 我的.tsx:360 渲染（:23 导入），「免配送费」子卡底图，复制到 profile-header/assets/subcard-delivery.png |
| `profile/profile/icon-gender.svg` | ddds 我的.tsx:206 渲染（:13 导入），头像性别角标，复制到 profile-header/assets/icon-gender.svg |
| `profile/profile/icon-account.svg` | ddds 我的.tsx:221 渲染（:17 导入），复制到 profile-header/assets/icon-account.svg |
| `profile/profile/icon-settings.svg` | ddds 我的.tsx:229 渲染（:15 导入），复制到 profile-header/assets/icon-settings.svg |
| `profile/profile/icon-bell.svg` | ddds 我的.tsx:232 渲染（:16 导入），复制到 profile-header/assets/icon-bell.svg |

另有 `packages/blocks/src/profile-header/assets/member-years-badge.svg`：会员年限灰色角标底图，路径与渐变逐字取自 ddds `src/dev/pages/我的.tsx:92-134` 的内联 SVG（去掉 :130-133 的文字层），不是 Figma 导出资产（ddds 没有导出这张图）；逐字核对见下面「三」。

### 1.3 删除

| 资产 | 依据 |
|---|---|
| `profile/member-card/subcard-free-delivery.png` | ddds 我的.tsx:22 只导入、全文件没有渲染（G11：ddds 没渲染过的资产不搬） |
| `profile/profile/icon-greencard.svg` | ddds 我的.tsx:14 只导入、没有渲染 |
| `profile/ad/banner.png` | ddds 全仓库（src、mocks、pages）没有引用 |
| `profile/ad/免费领绿卡.png` | ddds 我的.tsx:37 导入并渲染的是同名 .svg（:170 adIcons），这张 .png 没有引用 |
| `profile/ad/叮咚果园.png` | ddds 我的.tsx:39 用的是同名 .svg（:172），这张 .png 没有引用 |
| `profile/ad/叮咚鱼塘.png` | ddds 我的.tsx:35 用的是同名 .svg（:168），这张 .png 没有引用 |
| `cart/greencard-tag.svg` | ddds src/dev/pages/购物车.tsx:105 渲染（会员价旁的绿卡小标），是页面固定装饰不是 mock 内容；ddmc 购物车由 CartItemGroup 楼层实现，content 下这份没有任何楼层或页面引用 |
| `cart/vip-badge.svg` | ddds 购物车.tsx:98 渲染（会员标底图），同上：页面固定装饰，ddmc 没有对应引用位置 |
| `cart/凑单助手-text.png` | ddds 购物车.tsx:495 渲染（凑单助手标题字图），ddmc 购物车页没有凑单助手楼层 |
| `cart/radio-selected-check.svg` | ddds 全仓库没有引用（购物车.tsx 用的是自绘 RadioCircle） |
| `cart/radio-selected-oval.svg` | ddds 全仓库没有引用 |
| `cart/radio-unselected.svg` | ddds 全仓库没有引用 |
| `category/all-btn-overlay.svg` | ddds src/dev/pages/分类页.tsx:338 渲染（「全部」按钮叠层），页面固定装饰；ddmc 分类头由 CategoryHeader 楼层实现（content 下这份没有引用） |
| `category/arrow-selected.svg` | ddds 分类页.tsx:233 渲染（选中箭头），同上 |
| `category/icon-search.svg` | ddds 分类页.tsx:266 渲染；ddmc CategoryHeader 用 <Icon name="Search">（packages/blocks/src/category-header/index.tsx:44） |
| `category/icon-spread-dot.svg` | ddds 分类页.tsx:352 渲染（展开按钮图标），页面固定装饰，ddmc 没有对应引用位置 |
| `category/icon-spread-lines.svg` | ddds 分类页.tsx:351 渲染，同上 |
| `home/icon-chevron.svg` | ddds 全仓库没有引用 |
| `home/icon-delivery.svg` | ddds src/dev/pages/首页.tsx:273 渲染，页面固定装饰；ddmc 首页没有引用这份 |
| `home/icon-map-pin.svg` | ddds 首页.tsx:27 只导入未渲染，定位组件 src/components/定位/定位.tsx:37 渲染自己的副本；ddmc 定位栏用 <Icon name="Location">（packages/ui/src/location-bar/LocationBar.tsx:72） |
| `home/icon-message.svg` | ddds src/components/定位/定位.tsx:101 渲染；ddmc 定位栏用 <Icon name="Bell">（LocationBar.tsx:106） |
| `home/icon-scanner.svg` | ddds 首页.tsx:429 渲染；ddmc 搜索栏用 <Icon name="Scanner">（packages/biz/src/search-bar/SearchBar.tsx:103） |
| `home/search-bg.svg` | ddds 首页.tsx:427 渲染（搜索框底图），页面固定装饰；ddmc 搜索栏由 SearchBar 组件实现，content 下这份没有引用 |
| `goods/紫/山竹.png` | ddds 只在 mocks/猜你喜欢.json:11 引用（pages/商品详情.page.json:28 的「猜你喜欢」楼层）；ddmc 商品详情页没有猜你喜欢楼层（content/pages/product-detail/page.json），没有对应页面位置 |
| `goods/绿/西兰花.png` | ddds mocks/猜你喜欢.json:26（同上）与组件文档页 src/dev/component-docs/商品卡片.tsx:9；ddmc 没有对应页面位置 |
| `goods/黄/桃子.png` | ddds mocks/猜你喜欢.json:41（同上），ddmc 没有对应页面位置 |
| `goods/黄/橘子.png` | ddds mocks/猜你喜欢.json:56（同上），ddmc 没有对应页面位置 |
| `goods/黄/南瓜.png` | ddds mocks/猜你喜欢.json:71（同上），ddmc 没有对应页面位置 |
| `goods/紫/甘蓝.png` | ddds mocks/猜你喜欢.json:80（同上），ddmc 没有对应页面位置 |
| `goods/紫/洋葱.png` | ddds 全仓库没有引用 |
| `goods/紫/洋葱-1.png` | ddds 全仓库没有引用 |
| `goods/紫/车厘子01-1.png` | ddds 全仓库没有引用（首页用的是 车厘子01.png） |
| `goods/绿/苦瓜.png` | ddds 全仓库没有引用 |
| `goods/自有品牌/良芯匠人/03.png` | ddds 全仓库没有引用 |
| `product/白萝卜主图.jpg` | ddds pages/商品详情.page.json:11 主图区渲染这张（1290×1733，971 KB）；ddmc 商品详情主图区已用同一画面的缩小版 product/radish-main.jpg（446×600，70 KB），不重复放两张 |
| `profile/_archive/**`（29 件：avatar.svg、badge-left-shape.png、badge-member-years.png、badge-overlay2.svg、badge-pill-bg.svg、badge-rect-bg.png、badge-shield.svg、badge-vmark.svg、gc-card1.svg、gc-card2.svg、gc-card3.svg、icon-ad-invite.png、icon-ad-welfare.png、icon-order-comment.png、icon-order-comment.svg、icon-order-delivery.svg、icon-order-list.png、icon-order-list.svg、icon-order-refund.svg、icon-points-md.svg、icon-points-sm.svg、icon-points.svg、icon-scanner.svg、icon-settings2.svg、icon-wallet.svg、icon-welfare.svg、member-card-bottom.png、product-thumb.png、product-thumb2.svg） | ddds `src/dev/pages/我的/assets/_archive/` 的归档，ddds 全仓库没有任何导入或渲染（计划 Task 9 Step 4：一律删） |

## 二、图文对应（mock 里 `{ image | cover: { $asset }, title }` 的全部条目：图 → ddds 文件:行 → 标题）

守卫：`packages/page/test/content-assets.test.ts` 第 3 条（PROVENANCE 写了 subject 的，标题必须包含它）。本任务改过的条目：checkout、order-detail 的 `cart/product-yuanqi.png` 原配「崇明生态草莓 500g 精装盒」、`cart/product-haoxian.png` 原配「日日鲜冷藏鲜牛奶 950ml」——改为 ddds 购物车同图的标题（`src/dev/pages/购物车.tsx:184`「元气森林气泡水乳酸菌味 1瓶」、`:146`「海鲜捞汁（升级版本）500ml」），order-detail 的规格与价格同步改为 ddds 原文（¥8.9/￥12.8 `:192-194`、¥19.9/￥20.89 `:150-151`）；商详灵魂菜谱封面「萝卜炖牛腩」原配「白萝卜排骨养生汤」——文字整体改回 ddds `mocks/菜谱.json:6-17`。`cart/product-expired.png` 是红洋葱：ddds 自己在失效行把它和「元气森林」标题配在一起（`购物车.tsx:296`、`:315`），没照抄，保留 mock 原标题「红洋葱」。

| mock 条目 | 图 | ddds 出处与渲染行 | 图片内容（subject） | 标题 |
|---|---|---|---|---|
| `cart.itemGroup.items[0].image` | `cart/product-yuanqi.png` | `src/dev/pages/购物车.tsx:177` | 元气森林 | 元气森林气泡水乳酸菌味 1瓶 |
| `cart.itemGroup.items[1].image` | `cart/product-haoxian.png` | `src/dev/pages/购物车.tsx:129` | 海鲜捞汁 | 海鲜捞汁（升级版本）500ml |
| `cart.itemGroupExpired.items[0].image` | `cart/product-yuanqi.png` | `src/dev/pages/购物车.tsx:177` | 元气森林 | 元气森林气泡水乳酸菌味 1瓶 |
| `cart.itemGroupExpired.expiredItems[0].image` | `cart/product-expired.png` | `src/dev/pages/购物车.tsx:244` | 洋葱 | 红洋葱 |
| `category.view.products[0].image` | `goods/信息流商品图/1.png` | `src/dev/pages/首页.tsx:90；src/dev/pages/分类页.tsx:97` | 茼蒿 | 上海崇明本地茼蒿 200g |
| `category.view.products[1].image` | `goods/信息流商品图/4.png` | `src/dev/pages/首页.tsx:91；src/dev/pages/分类页.tsx:105` | 生蚝 | 大连鲜活生蚝 6颗/盒 |
| `category.view.products[2].image` | `goods/自有品牌/良芯匠人/01.png` | `src/dev/pages/首页.tsx:92；src/dev/pages/分类页.tsx:114` | 白馒头 | 良芯匠人鲜嫩白馒头 4个装 |
| `category.view.products[3].image` | `goods/自有品牌/良芯匠人/02.png` | `src/dev/pages/首页.tsx:99；src/dev/pages/分类页.tsx:123` | 花卷 | 良芯匠人菠菜花卷 4个装 |
| `category.view.products[4].image` | `goods/自有品牌/叮咚好食光/01.png` | `src/dev/pages/首页.tsx:100；src/dev/pages/分类页.tsx:131` | 沙拉 | 叮咚好食光轻食沙拉 350g |
| `category.view.products[5].image` | `goods/自有品牌/叮咚好食光/02.png` | `src/dev/pages/首页.tsx:93；src/dev/pages/分类页.tsx:140` | 麻酱凉皮 | 叮咚好食光麻酱凉皮 250g |
| `category.view.products[6].image` | `goods/自有品牌/蔡长青/01.png` | `src/dev/pages/首页.tsx:103；src/dev/pages/分类页.tsx:157` | 蛋饺 | 蔡长青手工蛋饺 约500g |
| `checkout.items.items[0].image` | `cart/product-yuanqi.png` | `src/dev/pages/购物车.tsx:177` | 元气森林 | 元气森林气泡水乳酸菌味 1瓶 |
| `checkout.items.items[1].image` | `cart/product-haoxian.png` | `src/dev/pages/购物车.tsx:129` | 海鲜捞汁 | 海鲜捞汁（升级版本）500ml |
| `checkout.items.items[2].image` | `cart/product-xiaocong.png` | `src/dev/pages/购物车.tsx:217` | 小葱 | 崇明小葱 200g 现摘 |
| `home.waterfall.products[0].image` | `goods/信息流商品图/1.png` | `src/dev/pages/首页.tsx:90；src/dev/pages/分类页.tsx:97` | 茼蒿 | 叮咚自产 鲜嫩茼蒿 300g |
| `home.waterfall.products[1].image` | `goods/信息流商品图/4.png` | `src/dev/pages/首页.tsx:91；src/dev/pages/分类页.tsx:105` | 生蚝 | 乳山 鲜活带壳生蚝 6只 |
| `home.waterfall.products[2].image` | `goods/自有品牌/良芯匠人/01.png` | `src/dev/pages/首页.tsx:92；src/dev/pages/分类页.tsx:114` | 白馒头 | 良芯匠人 软糯白馒头 6只 |
| `home.waterfall.products[3].image` | `goods/自有品牌/叮咚好食光/02.png` | `src/dev/pages/首页.tsx:93；src/dev/pages/分类页.tsx:140` | 麻酱凉皮 | 好食光 手工麻酱凉皮 280g |
| `home.waterfall.products[4].image` | `goods/宝妈严选/01.png` | `src/dev/pages/首页.tsx:94` | 奶酪条 | 和润 手撕鲜制奶酪条 5支 |
| `home.waterfall.products[5].image` | `goods/紫/车厘子01.png` | `src/dev/pages/首页.tsx:95` | 车厘子 | 智利进口 特大车厘子 500g |
| `order-detail.items.items[0].image` | `cart/product-yuanqi.png` | `src/dev/pages/购物车.tsx:177` | 元气森林 | 元气森林气泡水乳酸菌味 1瓶 |
| `order-detail.items.items[1].image` | `cart/product-haoxian.png` | `src/dev/pages/购物车.tsx:129` | 海鲜捞汁 | 海鲜捞汁（升级版本）500ml |
| `order-detail.items.items[2].image` | `cart/product-xiaocong.png` | `src/dev/pages/购物车.tsx:217` | 小葱 | 崇明小葱 200g 现摘 |
| `product.soulRecipe.recipes[0].cover` | `product/菜谱封面-萝卜炖牛腩.jpg` | `mocks/菜谱.json:6` | 萝卜炖牛腩 | 超鲜！萝卜炖牛腩 |
| `product.soulRecipe.recipes[1].cover` | `product/菜谱封面-法式萝卜.jpg` | `mocks/菜谱.json:20` | 法式萝卜 | 法式萝卜 |

## 三、ProfileHeader 会员年限角标底图与 ddds 内联 SVG 逐字核对

`diff <(sed -n 92,134p ~/App/ddds/src/dev/pages/我的.tsx | grep -o ' d="[^"]*"') <(grep -o ' d="[^"]*"' member-years-badge.svg)` 无差异（3 条路径）；渐变坐标、stopColor、transform 同样逐项一致（实现时的命令输出：PATHS-IDENTICAL、GRADIENTS-IDENTICAL）。

## 四、删除的设计变量（P3⑤：阶段 4–5 新增、provisional、删除后全仓库没有消费者）

- `profile-header.black-gold-bg`（#262320 → #181614，135deg）、`profile-header.black-gold-text`（{color.member-gold.200}）、`profile-header.black-gold-tag-bg`（#1E1C1A）。删除后 `grep -rn "blackGold\|black-gold" packages apps content tools`（不含 dist、node_modules）只剩注释与测试里的说明文字；`packages/tokens/dist/tokens.css` 里 0 处。治理项 `component.profileMemberStatesWithoutSource` 已按 Q4 A 改写 detail、重新 seed 并以「Claude Code（设计负责人授权）」入账（`governance/resolve-q4.log`）。

## 五、新登记的组件值

`profile-header.*` 26 个（原 3 个黑金变量删除）、`profile-order-belt.*` 3 个、`profile-ad-row.*` 2 个、`profile-service-grid.*` 2 个，描述都写 ddds `src/dev/pages/我的.tsx:行` 与原始取值；四个组名加进 `packages/tokens/test/provenance.test.ts` 的 `CHECKED_GROUPS`。暂定变量数 748 → 778（+33 −3，`governance/seed-phase1.log`）。ddds 没写行高的 6 个文字样式按参考机型视口 Chromium 实测的 normal 行高取已有行高变量（12px→17，取 17.39，差 0.39；14px→20、13px→18、DdmcSans 11px→16、10px→14 相同），描述里写明。覆盖率不变：99.5%（1810/1819）。


## 六、P1 门禁（干净检出，P2）

被验证的提交 `9346c72`（主体 `435a2af` + rules.md 补提交号）。g0–g9 exit 0；g3 205 个测试文件、6541 条用例全部通过；g8 profile.html 1040 KB、home.html 2206 KB（余量 47 KB，比 T8 多 3 KB，JS 随楼层增多 +2 KB）；g10 没有「内容已经漂移」「尚未写入阶段」，阶段 5 没有待确认项；g11 99.5%（1810/1819，不变）；g12 为空；没有失败截图。原始输出与汇总见 `gates/`。
