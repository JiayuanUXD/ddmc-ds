# 改写清单（main 5cb234b → 本分支）

按文件列出：改动类别、出处换成了哪个 Figma 节点（「文件 key 节点 id（名称）×次数」）、删去的出处次数。
「Figma 次数」统计的是改写时写入的「Figma <文件 key> <节点 id>」出处；「删去」统计的是对不上 Figma 节点、整条删去的旧仓库出处
（含 PROVENANCE.json 里 source 改 null 的 22 件）。同一段文字里指向同一个旧文件的多个行号合并成一处 Figma 出处的，不另计删除；
对照表里逐行的旧行号注记在表头写一次 Figma 节点后去掉，也不另计。PROVENANCE.json 的 renderedAt（旧仓库渲染位置）78 件改 null，单独说明，不计入下表。

合计：改动文件 372 个；写入 Figma 节点 537 处；删去出处 86 处。

| 文件 | 状态 | 类别 | Figma 次数 | Figma 节点 | 删去 |
|---|---|---|---|---|---|
| `README.md` | 改 | 说明文档 | 0 |  | 0 |
| `apps/docs/src/pages/tokens/CoveragePage.tsx` | 改 | 实现注释 | 0 |  | 0 |
| `apps/export/scripts/export.ts` | 改 | 实现注释 | 0 |  | 0 |
| `apps/export/scripts/icon-subset.ts` | 改 | 实现注释 | 0 |  | 0 |
| `apps/export/scripts/images.ts` | 改 | 实现注释 | 0 |  | 0 |
| `apps/export/scripts/page-plugin.ts` | 改 | 实现注释 | 0 |  | 0 |
| `apps/export/src/viewer/Viewer.tsx` | 改 | 实现注释 | 0 |  | 0 |
| `apps/export/src/viewer/viewer.css` | 改 | 实现注释 | 0 |  | 0 |
| `apps/export/test/export.test.ts` | 改 | 测试（注释、用例名、夹具） | 0 |  | 0 |
| `census/proxy/README.md` | 改 | 说明文档 | 0 |  | 0 |
| `census/proxy/config.json` | 改 | 代理普查工具与配置（第一部分） | 0 |  | 0 |
| `content/assets/PROVENANCE.json` | 改 | 页面配置/素材出处 | 57 | AJikPirZmrpaP59L6Gqhnn 19364:84030×24；AJikPirZmrpaP59L6Gqhnn 12321:43156×22；AJikPirZmrpaP59L6Gqhnn 19356:26329×7；AJikPirZmrpaP59L6Gqhnn 21895:86322×4 | 22 |
| `content/pages/cart/page.json` | 改 | 页面配置/素材出处 | 1 | AJikPirZmrpaP59L6Gqhnn 21895:86322（购物车）×1 | 0 |
| `content/pages/category/page.json` | 改 | 页面配置/素材出处 | 1 | AJikPirZmrpaP59L6Gqhnn 19364:84030（分类页）×1 | 0 |
| `content/pages/home/page.json` | 改 | 页面配置/素材出处 | 1 | AJikPirZmrpaP59L6Gqhnn 19356:26329（首页）×1 | 0 |
| `content/pages/product-detail/page.json` | 改 | 页面配置/素材出处 | 1 | AJikPirZmrpaP59L6Gqhnn 25708:142879（商品详情主页）×1 | 0 |
| `content/pages/profile/page.json` | 改 | 页面配置/素材出处 | 1 | AJikPirZmrpaP59L6Gqhnn 12321:43156（我的）×1 | 0 |
| `docs/guides/figma-writeback.md` | 改 | 说明文档 | 1 | An7YbG0EWIpL2ha3r1Wd0B 10:30648（色板）×1 | 0 |
| `docs/guides/getting-started.mdx` | 改 | 说明文档 | 0 |  | 0 |
| `governance/census/2026-09-26-proxy-5/coverage.json` | 改 | CLI 重写的覆盖率报告 | 0 |  | 0 |
| `governance/census/2026-09-26-proxy-5/coverage.md` | 改 | CLI 重写的覆盖率报告 | 0 |  | 0 |
| `packages/biz/src/add-to-cart-bar/AddToCartBar.tsx` | 改 | 实现注释 | 0 |  | 0 |
| `packages/biz/src/add-to-cart-bar/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 0 |
| `packages/biz/src/coupon-card/CouponCard.tsx` | 改 | 实现注释 | 0 |  | 0 |
| `packages/biz/src/coupon-card/coupon-card.demos.tsx` | 改 | 契约/示例（描述与标签） | 0 |  | 1 |
| `packages/biz/src/coupon-card/rules.md` | 改 | 组件/楼层使用规则 | 1 | AJikPirZmrpaP59L6Gqhnn 25708:144224（优惠券卡片）×1 | 0 |
| `packages/biz/src/dingdong-features/rules.md` | 改 | 组件/楼层使用规则 | 1 | An7YbG0EWIpL2ha3r1Wd0B 22716:25478（叮咚特色）×1 | 0 |
| `packages/biz/src/divider-title/rules.md` | 改 | 组件/楼层使用规则 | 1 | AJikPirZmrpaP59L6Gqhnn 25708:143278（分隔标题）×1 | 0 |
| `packages/biz/src/icon-grid/IconGrid.tsx` | 改 | 实现注释 | 0 |  | 0 |
| `packages/biz/src/icon-grid/rules.md` | 改 | 组件/楼层使用规则 | 1 | An7YbG0EWIpL2ha3r1Wd0B 1826:3646（金刚位）×1 | 0 |
| `packages/biz/src/ingredient-badge/rules.md` | 改 | 组件/楼层使用规则 | 1 | AJikPirZmrpaP59L6Gqhnn 25708:143037（配料标识）×1 | 0 |
| `packages/biz/src/member-badge/rules.md` | 改 | 组件/楼层使用规则 | 2 | AJikPirZmrpaP59L6Gqhnn 25708:143098（评价区）×2 | 0 |
| `packages/biz/src/mind-belt/mind-belt.demos.tsx` | 改 | 契约/示例（描述与标签） | 0 |  | 1 |
| `packages/biz/src/mind-belt/rules.md` | 改 | 组件/楼层使用规则 | 1 | AJikPirZmrpaP59L6Gqhnn 25708:142905（心智腰封）×1 | 0 |
| `packages/biz/src/module-title/ModuleTitle.tsx` | 改 | 实现注释 | 1 | An7YbG0EWIpL2ha3r1Wd0B 10145:19273（模块标题）×1 | 0 |
| `packages/biz/src/module-title/assets/layers.ts` | 改 | 实现注释 | 1 | An7YbG0EWIpL2ha3r1Wd0B 10145:19273（模块标题）×1 | 0 |
| `packages/biz/src/module-title/rules.md` | 改 | 组件/楼层使用规则 | 2 | An7YbG0EWIpL2ha3r1Wd0B 10145:19273（模块标题）×2 | 0 |
| `packages/biz/src/price/Price.tsx` | 改 | 实现注释 | 0 |  | 0 |
| `packages/biz/src/price/rules.md` | 改 | 组件/楼层使用规则 | 1 | AJikPirZmrpaP59L6Gqhnn 25708:142915（价格）×1 | 0 |
| `packages/biz/src/product-card/ProductCard.tsx` | 改 | 实现注释 | 1 | An7YbG0EWIpL2ha3r1Wd0B 4079:54295（商品卡片）×1 | 0 |
| `packages/biz/src/product-card/product-card.contract.ts` | 改 | 契约/示例（描述与标签） | 1 | An7YbG0EWIpL2ha3r1Wd0B 4079:54295（商品卡片）×1 | 0 |
| `packages/biz/src/product-card/product-card.demos.tsx` | 改 | 契约/示例（描述与标签） | 0 |  | 1 |
| `packages/biz/src/product-card/rules.md` | 改 | 组件/楼层使用规则 | 1 | An7YbG0EWIpL2ha3r1Wd0B 4079:54295（商品卡片）×1 | 0 |
| `packages/biz/src/product-info-list/rules.md` | 改 | 组件/楼层使用规则 | 1 | AJikPirZmrpaP59L6Gqhnn 25708:143257（商品信息列表）×1 | 0 |
| `packages/biz/src/search-bar/assets/layers.ts` | 改 | 实现注释 | 1 | AJikPirZmrpaP59L6Gqhnn 25699:17908（搜索栏）×1 | 0 |
| `packages/biz/src/search-bar/rules.md` | 改 | 组件/楼层使用规则 | 1 | AJikPirZmrpaP59L6Gqhnn 25699:17908（搜索栏）×1 | 0 |
| `packages/biz/src/today-frenzy/TodayFrenzy.tsx` | 改 | 实现注释 | 0 |  | 1 |
| `packages/biz/src/today-frenzy/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 1 |
| `packages/biz/test/browser/titles.test.tsx` | 改 | 测试（注释、用例名、夹具） | 1 | An7YbG0EWIpL2ha3r1Wd0B 10145:19273（模块标题）×1 | 0 |
| `packages/biz/test/browser/today-frenzy.test.tsx` | 改 | 测试（注释、用例名、夹具） | 0 |  | 1 |
| `packages/biz/test/components.test.tsx` | 改 | 测试（注释、用例名、夹具） | 0 |  | 0 |
| `packages/blocks/src/ad-slot/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 0 |
| `packages/blocks/src/bottom-action-bar/bottom-action-bar.contract.ts` | 改 | 契约/示例（描述与标签） | 1 | AJikPirZmrpaP59L6Gqhnn 25708:143283（底部加购栏）×1 | 0 |
| `packages/blocks/src/bottom-action-bar/rules.md` | 改 | 组件/楼层使用规则 | 1 | AJikPirZmrpaP59L6Gqhnn 25708:143283（加购栏）×1 | 0 |
| `packages/blocks/src/cart-header/index.tsx` | 改 | 实现注释 | 2 | AJikPirZmrpaP59L6Gqhnn 21895:86322（购物车）×2 | 0 |
| `packages/blocks/src/cart-header/rules.md` | 改 | 组件/楼层使用规则 | 1 | AJikPirZmrpaP59L6Gqhnn 21895:86322（购物车）×1 | 0 |
| `packages/blocks/src/cart-item-group/index.tsx` | 改 | 实现注释 | 6 | AJikPirZmrpaP59L6Gqhnn 21895:86322（购物车）×6 | 0 |
| `packages/blocks/src/cart-item-group/rules.md` | 改 | 组件/楼层使用规则 | 1 | AJikPirZmrpaP59L6Gqhnn 21895:86322（购物车）×1 | 0 |
| `packages/blocks/src/cart-settle-bar/index.tsx` | 改 | 实现注释 | 3 | AJikPirZmrpaP59L6Gqhnn 21895:86322（购物车）×3 | 0 |
| `packages/blocks/src/cart-settle-bar/rules.md` | 改 | 组件/楼层使用规则 | 1 | AJikPirZmrpaP59L6Gqhnn 21895:86322（购物车）×1 | 0 |
| `packages/blocks/src/category-header/index.tsx` | 改 | 实现注释 | 3 | AJikPirZmrpaP59L6Gqhnn 19364:84030（分类页）×3 | 0 |
| `packages/blocks/src/category-header/rules.md` | 改 | 组件/楼层使用规则 | 2 | AJikPirZmrpaP59L6Gqhnn 19364:84030（分类页）×2 | 0 |
| `packages/blocks/src/category-view/index.tsx` | 改 | 实现注释 | 5 | AJikPirZmrpaP59L6Gqhnn 19364:84030（分类页）×5 | 0 |
| `packages/blocks/src/category-view/rules.md` | 改 | 组件/楼层使用规则 | 1 | AJikPirZmrpaP59L6Gqhnn 19364:84030（分类页）×1 | 0 |
| `packages/blocks/src/checkout-address-delivery/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 0 |
| `packages/blocks/src/checkout-member-card/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 0 |
| `packages/blocks/src/checkout-pay-bar/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 0 |
| `packages/blocks/src/checkout-price-detail/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 0 |
| `packages/blocks/src/coupon-list/coupon-list.contract.ts` | 改 | 契约/示例（描述与标签） | 1 | AJikPirZmrpaP59L6Gqhnn 25708:144209（优惠券列表区）×1 | 0 |
| `packages/blocks/src/coupon-list/rules.md` | 改 | 组件/楼层使用规则 | 1 | AJikPirZmrpaP59L6Gqhnn 25708:144209（优惠券列表区）×1 | 0 |
| `packages/blocks/src/faq/faq.contract.ts` | 改 | 契约/示例（描述与标签） | 1 | AJikPirZmrpaP59L6Gqhnn 25708:143133（常见问题）×1 | 0 |
| `packages/blocks/src/faq/index.tsx` | 改 | 实现注释 | 0 |  | 0 |
| `packages/blocks/src/faq/rules.md` | 改 | 组件/楼层使用规则 | 1 | AJikPirZmrpaP59L6Gqhnn 25708:143133（常见问题）×1 | 0 |
| `packages/blocks/src/home-banner/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 0 |
| `packages/blocks/src/home-features/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 0 |
| `packages/blocks/src/home-header/home-header.contract.ts` | 改 | 契约/示例（描述与标签） | 1 | AJikPirZmrpaP59L6Gqhnn 19356:26329（定位栏）×1 | 0 |
| `packages/blocks/src/home-header/index.tsx` | 改 | 实现注释 | 1 | AJikPirZmrpaP59L6Gqhnn 19356:26329（首页）×1 | 0 |
| `packages/blocks/src/home-header/rules.md` | 改 | 组件/楼层使用规则 | 1 | AJikPirZmrpaP59L6Gqhnn 19356:26329（首页）×1 | 1 |
| `packages/blocks/src/home-icon-grid/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 0 |
| `packages/blocks/src/home-today-frenzy/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 0 |
| `packages/blocks/src/ingredient-nutrition/index.tsx` | 改 | 实现注释 | 0 |  | 0 |
| `packages/blocks/src/ingredient-nutrition/ingredient-nutrition.contract.ts` | 改 | 契约/示例（描述与标签） | 1 | AJikPirZmrpaP59L6Gqhnn 25708:143034（配料营养）×1 | 0 |
| `packages/blocks/src/ingredient-nutrition/rules.md` | 改 | 组件/楼层使用规则 | 2 | AJikPirZmrpaP59L6Gqhnn 25708:143034（配料营养）×2 | 0 |
| `packages/blocks/src/order-action-bar/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 0 |
| `packages/blocks/src/order-info-rows/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 0 |
| `packages/blocks/src/order-item-corridor/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 0 |
| `packages/blocks/src/order-item/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 0 |
| `packages/blocks/src/order-reward-entry/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 0 |
| `packages/blocks/src/order-rider-panel/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 0 |
| `packages/blocks/src/order-status-header/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 0 |
| `packages/blocks/src/page-notice/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 0 |
| `packages/blocks/src/price-estimate/price-estimate.contract.ts` | 改 | 契约/示例（描述与标签） | 1 | AJikPirZmrpaP59L6Gqhnn 25708:144104（预估价明细）×1 | 0 |
| `packages/blocks/src/price-estimate/rules.md` | 改 | 组件/楼层使用规则 | 1 | AJikPirZmrpaP59L6Gqhnn 25708:144104（预估价明细）×1 | 0 |
| `packages/blocks/src/product-gallery/index.tsx` | 改 | 实现注释 | 0 |  | 0 |
| `packages/blocks/src/product-gallery/product-gallery.contract.ts` | 改 | 契约/示例（描述与标签） | 1 | AJikPirZmrpaP59L6Gqhnn 25708:142881（商品主图区）×1 | 0 |
| `packages/blocks/src/product-gallery/rules.md` | 改 | 组件/楼层使用规则 | 2 | AJikPirZmrpaP59L6Gqhnn 25708:142881（商品主图区）×2 | 0 |
| `packages/blocks/src/product-summary/index.tsx` | 改 | 实现注释 | 0 |  | 0 |
| `packages/blocks/src/product-summary/product-summary.contract.ts` | 改 | 契约/示例（描述与标签） | 1 | AJikPirZmrpaP59L6Gqhnn 25708:142904（首屏信息区）×1 | 0 |
| `packages/blocks/src/product-summary/rules.md` | 改 | 组件/楼层使用规则 | 2 | AJikPirZmrpaP59L6Gqhnn 25708:142904（首屏信息区）×2 | 0 |
| `packages/blocks/src/product-waterfall/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 0 |
| `packages/blocks/src/profile-ad-row/index.tsx` | 改 | 实现注释 | 1 | AJikPirZmrpaP59L6Gqhnn 12321:43156（我的）×1 | 0 |
| `packages/blocks/src/profile-ad-row/profile-ad-row.contract.ts` | 改 | 契约/示例（描述与标签） | 1 | AJikPirZmrpaP59L6Gqhnn 12321:43156（我的）×1 | 0 |
| `packages/blocks/src/profile-ad-row/profile-ad-row.demos.tsx` | 改 | 契约/示例（描述与标签） | 0 |  | 0 |
| `packages/blocks/src/profile-ad-row/rules.md` | 改 | 组件/楼层使用规则 | 2 | AJikPirZmrpaP59L6Gqhnn 12321:43156（我的）×2 | 0 |
| `packages/blocks/src/profile-benefit-bar/index.tsx` | 改 | 实现注释 | 1 | AJikPirZmrpaP59L6Gqhnn 12321:43156（我的）×1 | 0 |
| `packages/blocks/src/profile-benefit-bar/profile-benefit-bar.contract.ts` | 改 | 契约/示例（描述与标签） | 1 | AJikPirZmrpaP59L6Gqhnn 12321:43156（我的）×1 | 0 |
| `packages/blocks/src/profile-benefit-bar/profile-benefit-bar.demos.tsx` | 改 | 契约/示例（描述与标签） | 0 |  | 0 |
| `packages/blocks/src/profile-benefit-bar/rules.md` | 改 | 组件/楼层使用规则 | 2 | AJikPirZmrpaP59L6Gqhnn 12321:43156（我的）×2 | 0 |
| `packages/blocks/src/profile-header/assets/layers.ts` | 改 | 实现注释 | 0 |  | 0 |
| `packages/blocks/src/profile-header/assets/member-years-badge.svg` | 改 | 实现注释 | 1 | AJikPirZmrpaP59L6Gqhnn 12321:43156（我的）×1 | 0 |
| `packages/blocks/src/profile-header/index.tsx` | 改 | 实现注释 | 1 | AJikPirZmrpaP59L6Gqhnn 12321:43156（我的）×1 | 0 |
| `packages/blocks/src/profile-header/profile-header.contract.ts` | 改 | 契约/示例（描述与标签） | 1 | AJikPirZmrpaP59L6Gqhnn 12321:43156（我的）×1 | 0 |
| `packages/blocks/src/profile-header/profile-header.demos.tsx` | 改 | 契约/示例（描述与标签） | 0 |  | 0 |
| `packages/blocks/src/profile-header/rules.md` | 改 | 组件/楼层使用规则 | 2 | AJikPirZmrpaP59L6Gqhnn 12321:43156（我的）×2 | 0 |
| `packages/blocks/src/profile-order-belt/index.tsx` | 改 | 实现注释 | 1 | AJikPirZmrpaP59L6Gqhnn 12321:43156（我的）×1 | 0 |
| `packages/blocks/src/profile-order-belt/profile-order-belt.contract.ts` | 改 | 契约/示例（描述与标签） | 1 | AJikPirZmrpaP59L6Gqhnn 12321:43156（我的）×1 | 0 |
| `packages/blocks/src/profile-order-belt/profile-order-belt.demos.tsx` | 改 | 契约/示例（描述与标签） | 0 |  | 0 |
| `packages/blocks/src/profile-order-belt/rules.md` | 改 | 组件/楼层使用规则 | 2 | AJikPirZmrpaP59L6Gqhnn 12321:43156（我的）×2 | 0 |
| `packages/blocks/src/profile-service-grid/index.tsx` | 改 | 实现注释 | 1 | AJikPirZmrpaP59L6Gqhnn 12321:43156（我的）×1 | 0 |
| `packages/blocks/src/profile-service-grid/profile-service-grid.contract.ts` | 改 | 契约/示例（描述与标签） | 1 | AJikPirZmrpaP59L6Gqhnn 12321:43156（我的）×1 | 0 |
| `packages/blocks/src/profile-service-grid/profile-service-grid.demos.tsx` | 改 | 契约/示例（描述与标签） | 0 |  | 0 |
| `packages/blocks/src/profile-service-grid/rules.md` | 改 | 组件/楼层使用规则 | 2 | AJikPirZmrpaP59L6Gqhnn 12321:43156（我的）×2 | 0 |
| `packages/blocks/src/promo-activities/promo-activities.contract.ts` | 改 | 契约/示例（描述与标签） | 1 | AJikPirZmrpaP59L6Gqhnn 25708:144137（优惠活动）×1 | 0 |
| `packages/blocks/src/promo-activities/rules.md` | 改 | 组件/楼层使用规则 | 2 | AJikPirZmrpaP59L6Gqhnn 25708:144137（优惠活动）×2 | 0 |
| `packages/blocks/src/promo-bar/promo-bar.contract.ts` | 改 | 契约/示例（描述与标签） | 1 | AJikPirZmrpaP59L6Gqhnn 25708:142974（促销栏）×1 | 0 |
| `packages/blocks/src/promo-bar/rules.md` | 改 | 组件/楼层使用规则 | 1 | AJikPirZmrpaP59L6Gqhnn 25708:142974（促销栏）×1 | 0 |
| `packages/blocks/src/quality-traceability/assets/layers.ts` | 改 | 实现注释 | 1 | AJikPirZmrpaP59L6Gqhnn 25708:142952（品控溯源）×1 | 0 |
| `packages/blocks/src/quality-traceability/index.tsx` | 改 | 实现注释 | 0 |  | 0 |
| `packages/blocks/src/quality-traceability/quality-traceability.contract.ts` | 改 | 契约/示例（描述与标签） | 1 | AJikPirZmrpaP59L6Gqhnn 25708:142952（品控溯源）×1 | 0 |
| `packages/blocks/src/quality-traceability/rules.md` | 改 | 组件/楼层使用规则 | 1 | AJikPirZmrpaP59L6Gqhnn 25708:142952（品控溯源）×1 | 0 |
| `packages/blocks/src/review-area/rules.md` | 改 | 组件/楼层使用规则 | 1 | AJikPirZmrpaP59L6Gqhnn 25708:143098（评价区）×1 | 0 |
| `packages/blocks/src/rich-text-detail/rules.md` | 改 | 组件/楼层使用规则 | 1 | AJikPirZmrpaP59L6Gqhnn 25708:143256（图文详情）×1 | 0 |
| `packages/blocks/src/service-bar/rules.md` | 改 | 组件/楼层使用规则 | 1 | AJikPirZmrpaP59L6Gqhnn 25708:143012（服务栏）×1 | 0 |
| `packages/blocks/src/service-bar/service-bar.contract.ts` | 改 | 契约/示例（描述与标签） | 1 | AJikPirZmrpaP59L6Gqhnn 25708:143012（服务栏）×1 | 0 |
| `packages/blocks/src/soul-recipe/index.tsx` | 改 | 实现注释 | 0 |  | 0 |
| `packages/blocks/src/soul-recipe/rules.md` | 改 | 组件/楼层使用规则 | 1 | AJikPirZmrpaP59L6Gqhnn 25708:143149（灵魂菜谱）×1 | 0 |
| `packages/blocks/src/soul-recipe/soul-recipe.contract.ts` | 改 | 契约/示例（描述与标签） | 1 | AJikPirZmrpaP59L6Gqhnn 25708:143149（灵魂菜谱）×1 | 0 |
| `packages/blocks/src/templates/primary/index.tsx` | 改 | 实现注释 | 1 | AJikPirZmrpaP59L6Gqhnn 19356:26329（首页）×1 | 0 |
| `packages/blocks/src/templates/primary/primary.contract.ts` | 改 | 契约/示例（描述与标签） | 0 |  | 1 |
| `packages/blocks/src/templates/primary/rules.md` | 改 | 组件/楼层使用规则 | 1 | AJikPirZmrpaP59L6Gqhnn 19356:26329（首页）×1 | 0 |
| `packages/blocks/src/templates/secondary/rules.md` | 改 | 组件/楼层使用规则 | 2 | AJikPirZmrpaP59L6Gqhnn 25708:142893（二级页）×2 | 0 |
| `packages/blocks/src/templates/secondary/secondary.contract.ts` | 改 | 契约/示例（描述与标签） | 1 | AJikPirZmrpaP59L6Gqhnn 25708:142893（二级页）×1 | 0 |
| `packages/blocks/src/templates/sheet/rules.md` | 改 | 组件/楼层使用规则 | 1 | AJikPirZmrpaP59L6Gqhnn 25708:144098（半屏面板）×1 | 0 |
| `packages/blocks/src/templates/sheet/sheet.contract.ts` | 改 | 契约/示例（描述与标签） | 1 | AJikPirZmrpaP59L6Gqhnn 25708:144098（半屏面板）×1 | 0 |
| `packages/blocks/test/blocks.test.tsx` | 改 | 测试（注释、用例名、夹具） | 0 |  | 0 |
| `packages/blocks/test/browser/blocks.test.tsx` | 改 | 测试（注释、用例名、夹具） | 0 |  | 0 |
| `packages/blocks/test/browser/event-payloads.test.tsx` | 改 | 测试（注释、用例名、夹具） | 0 |  | 0 |
| `packages/blocks/test/browser/home-header.test.tsx` | 改 | 测试（注释、用例名、夹具） | 1 | AJikPirZmrpaP59L6Gqhnn 19356:26329（首页）×1 | 0 |
| `packages/blocks/test/browser/profile-blocks.test.tsx` | 改 | 测试（注释、用例名、夹具） | 1 | AJikPirZmrpaP59L6Gqhnn 12321:43156（我的）×1 | 0 |
| `packages/blocks/test/browser/restore.test.tsx` | 改名（原 packages/blocks/test/browser/ddds-restore.test.tsx） | 测试（注释、用例名、夹具） | 0 |  | 0 |
| `packages/blocks/test/browser/touch-targets.test.tsx` | 改 | 测试（注释、用例名、夹具） | 0 |  | 0 |
| `packages/page/README.md` | 改 | 说明文档 | 0 |  | 0 |
| `packages/page/schema/page.schema.json` | 改 | 页面配置/素材出处 | 0 |  | 0 |
| `packages/page/src/PageView.tsx` | 改 | 实现注释 | 0 |  | 0 |
| `packages/page/src/ai/context.ts` | 改 | 实现注释 | 0 |  | 0 |
| `packages/page/src/ai/generator.ts` | 改 | 实现注释 | 0 |  | 0 |
| `packages/page/src/refs.ts` | 改 | 实现注释 | 0 |  | 0 |
| `packages/page/src/schema.ts` | 改 | 实现注释 | 0 |  | 0 |
| `packages/page/src/validate.ts` | 改 | 实现注释 | 0 |  | 0 |
| `packages/page/test/ai-generate.test.ts` | 改 | 测试（注释、用例名、夹具） | 0 |  | 0 |
| `packages/page/test/browser/cart-page.test.tsx` | 改 | 测试（注释、用例名、夹具） | 0 |  | 0 |
| `packages/page/test/browser/home-page.test.tsx` | 改 | 测试（注释、用例名、夹具） | 0 |  | 0 |
| `packages/page/test/browser/profile-page.test.tsx` | 改 | 测试（注释、用例名、夹具） | 1 | AJikPirZmrpaP59L6Gqhnn 12321:43156（我的）×1 | 0 |
| `packages/page/test/content-assets.test.ts` | 改 | 测试（注释、用例名、夹具） | 0 |  | 0 |
| `packages/page/test/overlay-placeholders.test.ts` | 改 | 测试（注释、用例名、夹具） | 0 |  | 0 |
| `packages/page/test/refs.test.ts` | 改 | 测试（注释、用例名、夹具） | 0 |  | 0 |
| `packages/page/test/schema.test.ts` | 改 | 测试（注释、用例名、夹具） | 0 |  | 0 |
| `packages/tokens/README.md` | 改 | 说明文档 | 1 | An7YbG0EWIpL2ha3r1Wd0B 10:30648（色板）×1 | 0 |
| `packages/tokens/dist/figma/component.json` | 改 | 构建产物（pnpm tokens:build） | 0 |  | 0 |
| `packages/tokens/dist/figma/composite.json` | 改 | 构建产物（pnpm tokens:build） | 0 |  | 0 |
| `packages/tokens/dist/figma/primitive.json` | 改 | 构建产物（pnpm tokens:build） | 0 |  | 0 |
| `packages/tokens/dist/figma/semantic.json` | 改 | 构建产物（pnpm tokens:build） | 0 |  | 0 |
| `packages/tokens/dist/tokens-lite.json` | 改 | 构建产物（pnpm tokens:build） | 0 |  | 0 |
| `packages/tokens/dist/tokens.json` | 改 | 构建产物（pnpm tokens:build） | 0 |  | 0 |
| `packages/tokens/src/app/viewer.json` | 改 | 设计变量描述（$description） | 0 |  | 1 |
| `packages/tokens/src/component/add-to-cart-bar.json` | 改 | 设计变量描述（$description） | 0 |  | 0 |
| `packages/tokens/src/component/badge.json` | 改 | 设计变量描述（$description） | 10 | An7YbG0EWIpL2ha3r1Wd0B 3787:17741（徽标）×10 | 0 |
| `packages/tokens/src/component/button.json` | 改 | 设计变量描述（$description） | 0 |  | 0 |
| `packages/tokens/src/component/cart-button.json` | 改 | 设计变量描述（$description） | 5 | An7YbG0EWIpL2ha3r1Wd0B 4553:38967（购物车按钮）×5 | 0 |
| `packages/tokens/src/component/cart-item-group.json` | 改 | 设计变量描述（$description） | 2 | AJikPirZmrpaP59L6Gqhnn 21895:86322（购物车）×2 | 0 |
| `packages/tokens/src/component/cart-settle-bar.json` | 改 | 设计变量描述（$description） | 1 | AJikPirZmrpaP59L6Gqhnn 21895:86322（购物车）×1 | 0 |
| `packages/tokens/src/component/category-header.json` | 改 | 设计变量描述（$description） | 17 | AJikPirZmrpaP59L6Gqhnn 19364:84030（分类页）×17 | 0 |
| `packages/tokens/src/component/category-view.json` | 改 | 设计变量描述（$description） | 6 | AJikPirZmrpaP59L6Gqhnn 19364:84030（分类页）×6 | 0 |
| `packages/tokens/src/component/cell.json` | 改 | 设计变量描述（$description） | 0 |  | 0 |
| `packages/tokens/src/component/coupon-card.json` | 改 | 设计变量描述（$description） | 0 |  | 0 |
| `packages/tokens/src/component/dialog.json` | 改 | 设计变量描述（$description） | 6 | An7YbG0EWIpL2ha3r1Wd0B 3873:17915（弹窗）×6 | 0 |
| `packages/tokens/src/component/dingdong-features.json` | 改 | 设计变量描述（$description） | 16 | An7YbG0EWIpL2ha3r1Wd0B 22716:25478（叮咚特色）×16 | 0 |
| `packages/tokens/src/component/divider-title.json` | 改 | 设计变量描述（$description） | 11 | AJikPirZmrpaP59L6Gqhnn 25708:143278（分隔标题）×11 | 0 |
| `packages/tokens/src/component/faq.json` | 改 | 设计变量描述（$description） | 3 | AJikPirZmrpaP59L6Gqhnn 25708:143133（常见问题）×3 | 0 |
| `packages/tokens/src/component/frenzy-price-tag.json` | 改 | 设计变量描述（$description） | 3 | An7YbG0EWIpL2ha3r1Wd0B 10145:21485（疯抢价标签）×3 | 0 |
| `packages/tokens/src/component/home-hero-info.json` | 改 | 设计变量描述（$description） | 1 | AJikPirZmrpaP59L6Gqhnn 25708:142904（首屏信息区）×1 | 0 |
| `packages/tokens/src/component/home-indicator.json` | 改 | 设计变量描述（$description） | 0 |  | 0 |
| `packages/tokens/src/component/icon-grid.json` | 改 | 设计变量描述（$description） | 15 | An7YbG0EWIpL2ha3r1Wd0B 1826:3646（金刚位）×12；AJikPirZmrpaP59L6Gqhnn 19356:26329（金刚位区）×3 | 0 |
| `packages/tokens/src/component/ingredient-badge.json` | 改 | 设计变量描述（$description） | 6 | AJikPirZmrpaP59L6Gqhnn 25708:143037（配料标识）×6 | 0 |
| `packages/tokens/src/component/ingredient-nutrition.json` | 改 | 设计变量描述（$description） | 8 | AJikPirZmrpaP59L6Gqhnn 25708:143034（配料营养）×8 | 1 |
| `packages/tokens/src/component/keyboard.json` | 改 | 设计变量描述（$description） | 12 | An7YbG0EWIpL2ha3r1Wd0B 248:72583（键盘）×12 | 0 |
| `packages/tokens/src/component/location-bar.json` | 改 | 设计变量描述（$description） | 5 | An7YbG0EWIpL2ha3r1Wd0B 22716:7743（定位）×5 | 0 |
| `packages/tokens/src/component/member-badge.json` | 改 | 设计变量描述（$description） | 2 | AJikPirZmrpaP59L6Gqhnn 25708:143098（评价区）×2 | 0 |
| `packages/tokens/src/component/menu.json` | 改 | 设计变量描述（$description） | 6 | An7YbG0EWIpL2ha3r1Wd0B 10479:16891（Menu）×6 | 0 |
| `packages/tokens/src/component/mind-belt.json` | 改 | 设计变量描述（$description） | 1 | AJikPirZmrpaP59L6Gqhnn 25708:142905（心智腰封）×1 | 0 |
| `packages/tokens/src/component/module-title.json` | 改 | 设计变量描述（$description） | 2 | An7YbG0EWIpL2ha3r1Wd0B 10145:19273（模块标题）×2 | 0 |
| `packages/tokens/src/component/nav-bar.json` | 改 | 设计变量描述（$description） | 2 | An7YbG0EWIpL2ha3r1Wd0B 4030:60946（标题栏）×2 | 0 |
| `packages/tokens/src/component/notice-bar.json` | 改 | 设计变量描述（$description） | 5 | An7YbG0EWIpL2ha3r1Wd0B 8284:16421（NoticeBar）×5 | 0 |
| `packages/tokens/src/component/notification.json` | 改 | 设计变量描述（$description） | 4 | An7YbG0EWIpL2ha3r1Wd0B 4131:63108（Notification）×4 | 0 |
| `packages/tokens/src/component/price-estimate.json` | 改 | 设计变量描述（$description） | 0 |  | 0 |
| `packages/tokens/src/component/price-text-tag.json` | 改 | 设计变量描述（$description） | 1 | An7YbG0EWIpL2ha3r1Wd0B 10145:67460（价格文字标签）×1 | 0 |
| `packages/tokens/src/component/primary-template.json` | 改 | 设计变量描述（$description） | 2 | AJikPirZmrpaP59L6Gqhnn 19356:26329（首页）×2 | 0 |
| `packages/tokens/src/component/product-card.json` | 改 | 设计变量描述（$description） | 27 | An7YbG0EWIpL2ha3r1Wd0B 4079:54295（商品卡片）×25；An7YbG0EWIpL2ha3r1Wd0B 4079:55465（商品卡片-三列）×2 | 5 |
| `packages/tokens/src/component/product-gallery.json` | 改 | 设计变量描述（$description） | 0 |  | 0 |
| `packages/tokens/src/component/product-image-tag.json` | 改 | 设计变量描述（$description） | 0 |  | 3 |
| `packages/tokens/src/component/product-info-list.json` | 改 | 设计变量描述（$description） | 6 | AJikPirZmrpaP59L6Gqhnn 25708:143257（商品信息列表）×6 | 0 |
| `packages/tokens/src/component/product-main-image.json` | 改 | 设计变量描述（$description） | 1 | AJikPirZmrpaP59L6Gqhnn 25708:142881（商品主图区）×1 | 0 |
| `packages/tokens/src/component/product-summary.json` | 改 | 设计变量描述（$description） | 0 |  | 0 |
| `packages/tokens/src/component/profile-ad-row.json` | 改 | 设计变量描述（$description） | 2 | AJikPirZmrpaP59L6Gqhnn 12321:43156（我的）×2 | 0 |
| `packages/tokens/src/component/profile-header.json` | 改 | 设计变量描述（$description） | 26 | AJikPirZmrpaP59L6Gqhnn 12321:43156（我的）×26 | 0 |
| `packages/tokens/src/component/profile-order-belt.json` | 改 | 设计变量描述（$description） | 3 | AJikPirZmrpaP59L6Gqhnn 12321:43156（我的）×3 | 0 |
| `packages/tokens/src/component/profile-service-grid.json` | 改 | 设计变量描述（$description） | 2 | AJikPirZmrpaP59L6Gqhnn 12321:43156（我的）×2 | 0 |
| `packages/tokens/src/component/promo-activities.json` | 改 | 设计变量描述（$description） | 1 | AJikPirZmrpaP59L6Gqhnn 25708:144137（优惠活动）×1 | 0 |
| `packages/tokens/src/component/promo-bar.json` | 改 | 设计变量描述（$description） | 0 |  | 0 |
| `packages/tokens/src/component/quality-traceability.json` | 改 | 设计变量描述（$description） | 10 | AJikPirZmrpaP59L6Gqhnn 25708:142952（品控溯源）×10 | 0 |
| `packages/tokens/src/component/quantity-control.json` | 改 | 设计变量描述（$description） | 3 | An7YbG0EWIpL2ha3r1Wd0B 14475:13875（加减号）×3 | 0 |
| `packages/tokens/src/component/review-area.json` | 改 | 设计变量描述（$description） | 6 | AJikPirZmrpaP59L6Gqhnn 25708:143098（评价区）×6 | 0 |
| `packages/tokens/src/component/search-bar.json` | 改 | 设计变量描述（$description） | 7 | AJikPirZmrpaP59L6Gqhnn 25699:17908（搜索栏）×7 | 0 |
| `packages/tokens/src/component/select-button.json` | 改 | 设计变量描述（$description） | 5 | An7YbG0EWIpL2ha3r1Wd0B 3460:14424（选择按钮）×5 | 0 |
| `packages/tokens/src/component/service-bar.json` | 改 | 设计变量描述（$description） | 0 |  | 0 |
| `packages/tokens/src/component/sheet.json` | 改 | 设计变量描述（$description） | 2 | AJikPirZmrpaP59L6Gqhnn 25708:144098（半屏面板）×2 | 0 |
| `packages/tokens/src/component/soul-recipe.json` | 改 | 设计变量描述（$description） | 14 | AJikPirZmrpaP59L6Gqhnn 25708:143149（灵魂菜谱）×14 | 0 |
| `packages/tokens/src/component/status-bar.json` | 改 | 设计变量描述（$description） | 1 | An7YbG0EWIpL2ha3r1Wd0B 19359:28308（状态栏）×1 | 0 |
| `packages/tokens/src/component/stepper.json` | 改 | 设计变量描述（$description） | 5 | An7YbG0EWIpL2ha3r1Wd0B 10:56427（步进器）×5 | 0 |
| `packages/tokens/src/component/swiper.json` | 改 | 设计变量描述（$description） | 7 | AJikPirZmrpaP59L6Gqhnn 25708:143259（关联推荐）×4；AJikPirZmrpaP59L6Gqhnn 25708:142881（商品主图区）×2；An7YbG0EWIpL2ha3r1Wd0B 10:30648（色板）×1 | 2 |
| `packages/tokens/src/component/switch.json` | 改 | 设计变量描述（$description） | 4 | An7YbG0EWIpL2ha3r1Wd0B 3815:17862（开关）×4 | 0 |
| `packages/tokens/src/component/tab-bar.json` | 改 | 设计变量描述（$description） | 1 | An7YbG0EWIpL2ha3r1Wd0B 3908:19561（底部导航）×1 | 0 |
| `packages/tokens/src/component/tabs.json` | 改 | 设计变量描述（$description） | 4 | An7YbG0EWIpL2ha3r1Wd0B 8284:16424（选项卡）×4 | 0 |
| `packages/tokens/src/component/tag.json` | 改 | 设计变量描述（$description） | 0 |  | 0 |
| `packages/tokens/src/component/title-tag.json` | 改 | 设计变量描述（$description） | 0 |  | 0 |
| `packages/tokens/src/component/toast.json` | 改 | 设计变量描述（$description） | 1 | An7YbG0EWIpL2ha3r1Wd0B 8783:9938（Toast）×1 | 0 |
| `packages/tokens/src/component/today-frenzy.json` | 改 | 设计变量描述（$description） | 0 |  | 17 |
| `packages/tokens/src/primitive/color.json` | 改 | 设计变量描述（$description） | 0 |  | 0 |
| `packages/tokens/src/primitive/dimension.json` | 改 | 设计变量描述（$description） | 0 |  | 0 |
| `packages/tokens/src/primitive/typography.json` | 改 | 设计变量描述（$description） | 3 | AJikPirZmrpaP59L6Gqhnn 25708:143098（评价区）×2；An7YbG0EWIpL2ha3r1Wd0B 22716:7743（定位）×1 | 0 |
| `packages/tokens/src/semantic/blur.json` | 改 | 设计变量描述（$description） | 1 | AJikPirZmrpaP59L6Gqhnn 25708:142881（商品主图区）×1 | 0 |
| `packages/tokens/src/semantic/color.light.json` | 改 | 设计变量描述（$description） | 4 | An7YbG0EWIpL2ha3r1Wd0B 10:30648（色板）×2；An7YbG0EWIpL2ha3r1Wd0B 3873:17915（弹窗）×1；AJikPirZmrpaP59L6Gqhnn 25708:142915（价格）×1 | 0 |
| `packages/tokens/src/semantic/layout.json` | 改 | 设计变量描述（$description） | 1 | An7YbG0EWIpL2ha3r1Wd0B 248:73392（HomeIndicator）×1 | 3 |
| `packages/tokens/src/semantic/motion.json` | 改 | 设计变量描述（$description） | 0 |  | 8 |
| `packages/tokens/src/semantic/opacity.json` | 改 | 设计变量描述（$description） | 2 | An7YbG0EWIpL2ha3r1Wd0B 3873:17915（弹窗）×1；An7YbG0EWIpL2ha3r1Wd0B 8284:16216（按钮）×1 | 0 |
| `packages/tokens/src/semantic/radius.json` | 改 | 设计变量描述（$description） | 0 |  | 1 |
| `packages/tokens/src/semantic/shadow.json` | 改 | 设计变量描述（$description） | 0 |  | 0 |
| `packages/tokens/src/semantic/size.json` | 改 | 设计变量描述（$description） | 2 | AJikPirZmrpaP59L6Gqhnn 25708:143250（关联分类）×1；AJikPirZmrpaP59L6Gqhnn 25708:143149（灵魂菜谱）×1 | 0 |
| `packages/tokens/src/semantic/space.json` | 改 | 设计变量描述（$description） | 1 | An7YbG0EWIpL2ha3r1Wd0B 248:72583（键盘）×1 | 0 |
| `packages/tokens/src/semantic/typography.json` | 改 | 设计变量描述（$description） | 0 |  | 0 |
| `packages/tokens/src/semantic/z.json` | 改 | 设计变量描述（$description） | 0 |  | 1 |
| `packages/tokens/test/build.test.ts` | 改 | 测试（注释、用例名、夹具） | 0 |  | 0 |
| `packages/tokens/test/provenance.test.ts` | 改 | 测试（注释、用例名、夹具） | 0 |  | 0 |
| `packages/ui/CONVENTIONS.md` | 改 | 说明文档 | 1 | An7YbG0EWIpL2ha3r1Wd0B 3908:19561（底部导航）×1 | 0 |
| `packages/ui/src/badge/Badge.tsx` | 改 | 实现注释 | 0 |  | 0 |
| `packages/ui/src/badge/badge.contract.ts` | 改 | 契约/示例（描述与标签） | 0 |  | 0 |
| `packages/ui/src/badge/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 0 |
| `packages/ui/src/button/rules.md` | 改 | 组件/楼层使用规则 | 1 | An7YbG0EWIpL2ha3r1Wd0B 8284:16216（按钮）×1 | 0 |
| `packages/ui/src/cart-button/CartButton.tsx` | 改 | 实现注释 | 0 |  | 0 |
| `packages/ui/src/cart-button/cart-button.contract.ts` | 改 | 契约/示例（描述与标签） | 0 |  | 0 |
| `packages/ui/src/cart-button/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 0 |
| `packages/ui/src/cell/Cell.tsx` | 改 | 实现注释 | 0 |  | 3 |
| `packages/ui/src/cell/cell.contract.ts` | 改 | 契约/示例（描述与标签） | 0 |  | 0 |
| `packages/ui/src/cell/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 2 |
| `packages/ui/src/dialog/Dialog.tsx` | 改 | 实现注释 | 2 | An7YbG0EWIpL2ha3r1Wd0B 3873:17915（弹窗）×2 | 0 |
| `packages/ui/src/dialog/rules.md` | 改 | 组件/楼层使用规则 | 2 | An7YbG0EWIpL2ha3r1Wd0B 3873:17915（弹窗）×2 | 1 |
| `packages/ui/src/frenzy-price-tag/FrenzyPriceTag.tsx` | 改 | 实现注释 | 0 |  | 0 |
| `packages/ui/src/frenzy-price-tag/rules.md` | 改 | 组件/楼层使用规则 | 2 | An7YbG0EWIpL2ha3r1Wd0B 10145:21485（疯抢价标签）×2 | 0 |
| `packages/ui/src/home-indicator/rules.md` | 改 | 组件/楼层使用规则 | 1 | An7YbG0EWIpL2ha3r1Wd0B 248:73392（HomeIndicator）×1 | 0 |
| `packages/ui/src/icon/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 1 |
| `packages/ui/src/image-viewer/ImageViewer.tsx` | 改 | 实现注释 | 0 |  | 0 |
| `packages/ui/src/image-viewer/image-viewer.css` | 改 | 实现注释 | 0 |  | 0 |
| `packages/ui/src/image-viewer/rules.md` | 改 | 组件/楼层使用规则 | 2 | AJikPirZmrpaP59L6Gqhnn 19356:26329（首页）×1；AJikPirZmrpaP59L6Gqhnn 25708:142881（商品主图区）×1 | 0 |
| `packages/ui/src/infinite-scroll/InfiniteScroll.tsx` | 改 | 实现注释 | 0 |  | 0 |
| `packages/ui/src/infinite-scroll/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 0 |
| `packages/ui/src/input/Input.tsx` | 改 | 实现注释 | 1 | AJikPirZmrpaP59L6Gqhnn 25699:17908（搜索栏）×1 | 0 |
| `packages/ui/src/input/input.contract.ts` | 改 | 契约/示例（描述与标签） | 1 | AJikPirZmrpaP59L6Gqhnn 25699:17908（搜索栏）×1 | 0 |
| `packages/ui/src/input/input.demos.tsx` | 改 | 契约/示例（描述与标签） | 0 |  | 0 |
| `packages/ui/src/input/rules.md` | 改 | 组件/楼层使用规则 | 3 | AJikPirZmrpaP59L6Gqhnn 25699:17908（搜索栏）×2；An7YbG0EWIpL2ha3r1Wd0B 3873:17915（弹窗）×1 | 0 |
| `packages/ui/src/keyboard/Keyboard.tsx` | 改 | 实现注释 | 1 | An7YbG0EWIpL2ha3r1Wd0B 248:72583（键盘）×1 | 0 |
| `packages/ui/src/keyboard/keyboard.contract.ts` | 改 | 契约/示例（描述与标签） | 1 | An7YbG0EWIpL2ha3r1Wd0B 248:72583（键盘）×1 | 0 |
| `packages/ui/src/keyboard/rules.md` | 改 | 组件/楼层使用规则 | 2 | An7YbG0EWIpL2ha3r1Wd0B 248:72583（键盘）×2 | 0 |
| `packages/ui/src/layered-image.tsx` | 改 | 实现注释 | 0 |  | 0 |
| `packages/ui/src/location-bar/LocationBar.tsx` | 改 | 实现注释 | 1 | An7YbG0EWIpL2ha3r1Wd0B 22716:7743（定位）×1 | 0 |
| `packages/ui/src/location-bar/assets/layers.ts` | 改 | 实现注释 | 2 | An7YbG0EWIpL2ha3r1Wd0B 22716:7743（定位）×1；An7YbG0EWIpL2ha3r1Wd0B 3908:19561（底部导航）×1 | 0 |
| `packages/ui/src/location-bar/location-bar.contract.ts` | 改 | 契约/示例（描述与标签） | 0 |  | 0 |
| `packages/ui/src/location-bar/location-bar.demos.tsx` | 改 | 契约/示例（描述与标签） | 0 |  | 0 |
| `packages/ui/src/location-bar/rules.md` | 改 | 组件/楼层使用规则 | 1 | An7YbG0EWIpL2ha3r1Wd0B 22716:7743（定位）×1 | 0 |
| `packages/ui/src/menu/Menu.tsx` | 改 | 实现注释 | 1 | An7YbG0EWIpL2ha3r1Wd0B 10479:16891（Menu）×1 | 0 |
| `packages/ui/src/menu/rules.md` | 改 | 组件/楼层使用规则 | 2 | An7YbG0EWIpL2ha3r1Wd0B 10479:16891（Menu）×1；An7YbG0EWIpL2ha3r1Wd0B 4030:60946（标题栏）×1 | 0 |
| `packages/ui/src/nav-bar/NavBar.tsx` | 改 | 实现注释 | 0 |  | 0 |
| `packages/ui/src/nav-bar/rules.md` | 改 | 组件/楼层使用规则 | 1 | An7YbG0EWIpL2ha3r1Wd0B 4030:60946（标题栏）×1 | 0 |
| `packages/ui/src/notice-bar/NoticeBar.tsx` | 改 | 实现注释 | 1 | An7YbG0EWIpL2ha3r1Wd0B 8284:16421（NoticeBar）×1 | 0 |
| `packages/ui/src/notice-bar/notice-bar.contract.ts` | 改 | 契约/示例（描述与标签） | 0 |  | 0 |
| `packages/ui/src/notice-bar/rules.md` | 改 | 组件/楼层使用规则 | 1 | An7YbG0EWIpL2ha3r1Wd0B 8284:16421（NoticeBar）×1 | 0 |
| `packages/ui/src/notification/Notification.tsx` | 改 | 实现注释 | 1 | An7YbG0EWIpL2ha3r1Wd0B 4131:63108（Notification）×1 | 0 |
| `packages/ui/src/notification/notification.contract.ts` | 改 | 契约/示例（描述与标签） | 0 |  | 0 |
| `packages/ui/src/notification/rules.md` | 改 | 组件/楼层使用规则 | 1 | An7YbG0EWIpL2ha3r1Wd0B 4131:63108（Notification）×1 | 0 |
| `packages/ui/src/pressable/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 0 |
| `packages/ui/src/price-text-tag/rules.md` | 改 | 组件/楼层使用规则 | 2 | An7YbG0EWIpL2ha3r1Wd0B 10145:67460（价格文字标签）×2 | 0 |
| `packages/ui/src/product-image-tag/ProductImageTag.tsx` | 改 | 实现注释 | 0 |  | 0 |
| `packages/ui/src/product-image-tag/product-image-tag.contract.ts` | 改 | 契约/示例（描述与标签） | 0 |  | 0 |
| `packages/ui/src/product-image-tag/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 1 |
| `packages/ui/src/quantity-control/QuantityControl.tsx` | 改 | 实现注释 | 0 |  | 0 |
| `packages/ui/src/quantity-control/quantity-control.contract.ts` | 改 | 契约/示例（描述与标签） | 0 |  | 0 |
| `packages/ui/src/quantity-control/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 1 |
| `packages/ui/src/segmented-filter/SegmentedFilter.tsx` | 改 | 实现注释 | 0 |  | 1 |
| `packages/ui/src/segmented-filter/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 1 |
| `packages/ui/src/segmented-filter/segmented-filter.contract.ts` | 改 | 契约/示例（描述与标签） | 0 |  | 0 |
| `packages/ui/src/select-button/SelectButton.tsx` | 改 | 实现注释 | 0 |  | 0 |
| `packages/ui/src/select-button/SelectButtonOption.tsx` | 改 | 实现注释 | 0 |  | 0 |
| `packages/ui/src/select-button/rules.md` | 改 | 组件/楼层使用规则 | 1 | An7YbG0EWIpL2ha3r1Wd0B 3460:14424（选择按钮）×1 | 0 |
| `packages/ui/src/select-button/select-button.contract.ts` | 改 | 契约/示例（描述与标签） | 0 |  | 0 |
| `packages/ui/src/sheet/Sheet.tsx` | 改 | 实现注释 | 1 | AJikPirZmrpaP59L6Gqhnn 25708:144098（半屏面板）×1 | 0 |
| `packages/ui/src/sheet/rules.md` | 改 | 组件/楼层使用规则 | 2 | AJikPirZmrpaP59L6Gqhnn 25708:144098（半屏面板）×1；An7YbG0EWIpL2ha3r1Wd0B 3873:17915（弹窗）×1 | 0 |
| `packages/ui/src/sheet/sheet.css` | 改 | 实现注释 | 0 |  | 0 |
| `packages/ui/src/squircle/rules.md` | 改 | 组件/楼层使用规则 | 0 |  | 0 |
| `packages/ui/src/status-bar/StatusBar.tsx` | 改 | 实现注释 | 0 |  | 0 |
| `packages/ui/src/status-bar/rules.md` | 改 | 组件/楼层使用规则 | 1 | An7YbG0EWIpL2ha3r1Wd0B 19359:28308（状态栏）×1 | 0 |
| `packages/ui/src/stepper/Stepper.tsx` | 改 | 实现注释 | 0 |  | 0 |
| `packages/ui/src/stepper/rules.md` | 改 | 组件/楼层使用规则 | 1 | An7YbG0EWIpL2ha3r1Wd0B 10:56427（步进器）×1 | 0 |
| `packages/ui/src/stepper/stepper.contract.ts` | 改 | 契约/示例（描述与标签） | 0 |  | 0 |
| `packages/ui/src/styles.css` | 改 | 实现注释 | 0 |  | 1 |
| `packages/ui/src/swiper/Swiper.tsx` | 改 | 实现注释 | 2 | AJikPirZmrpaP59L6Gqhnn 19356:26329（首页）×1；AJikPirZmrpaP59L6Gqhnn 25708:142881（商品主图区）×1 | 0 |
| `packages/ui/src/swiper/rules.md` | 改 | 组件/楼层使用规则 | 4 | AJikPirZmrpaP59L6Gqhnn 19356:26329（首页）×1；AJikPirZmrpaP59L6Gqhnn 25708:142881（商品主图区）×1；AJikPirZmrpaP59L6Gqhnn 25708:143259（关联推荐）×1；An7YbG0EWIpL2ha3r1Wd0B 10:30648（色板）×1 | 0 |
| `packages/ui/src/swiper/swiper.contract.ts` | 改 | 契约/示例（描述与标签） | 0 |  | 0 |
| `packages/ui/src/swiper/swiper.css` | 改 | 实现注释 | 0 |  | 0 |
| `packages/ui/src/swiper/swiper.demos.tsx` | 改 | 契约/示例（描述与标签） | 0 |  | 0 |
| `packages/ui/src/switch/Switch.tsx` | 改 | 实现注释 | 1 | An7YbG0EWIpL2ha3r1Wd0B 3815:17862（开关）×1 | 0 |
| `packages/ui/src/switch/rules.md` | 改 | 组件/楼层使用规则 | 1 | An7YbG0EWIpL2ha3r1Wd0B 3815:17862（开关）×1 | 0 |
| `packages/ui/src/tab-bar/TabBar.tsx` | 改 | 实现注释 | 0 |  | 0 |
| `packages/ui/src/tab-bar/assets/icon-asset-keys.ts` | 改 | 实现注释 | 0 |  | 0 |
| `packages/ui/src/tab-bar/assets/layers.ts` | 改 | 实现注释 | 1 | An7YbG0EWIpL2ha3r1Wd0B 3908:19561（底部导航）×1 | 0 |
| `packages/ui/src/tab-bar/rules.md` | 改 | 组件/楼层使用规则 | 1 | An7YbG0EWIpL2ha3r1Wd0B 3908:19561（底部导航）×1 | 0 |
| `packages/ui/src/tab-bar/tab-bar.contract.ts` | 改 | 契约/示例（描述与标签） | 0 |  | 0 |
| `packages/ui/src/tab-bar/tab-bar.demos.tsx` | 改 | 契约/示例（描述与标签） | 0 |  | 0 |
| `packages/ui/src/tabs/Tabs.tsx` | 改 | 实现注释 | 1 | An7YbG0EWIpL2ha3r1Wd0B 8284:16424（选项卡）×1 | 0 |
| `packages/ui/src/tabs/rules.md` | 改 | 组件/楼层使用规则 | 1 | An7YbG0EWIpL2ha3r1Wd0B 8284:16424（选项卡）×1 | 0 |
| `packages/ui/src/text-area/rules.md` | 改 | 组件/楼层使用规则 | 1 | An7YbG0EWIpL2ha3r1Wd0B 3873:17915（弹窗）×1 | 0 |
| `packages/ui/src/text-area/text-area.contract.ts` | 改 | 契约/示例（描述与标签） | 0 |  | 0 |
| `packages/ui/src/title-tag/rules.md` | 改 | 组件/楼层使用规则 | 1 | An7YbG0EWIpL2ha3r1Wd0B 2190:4487（标题前标签）×1 | 0 |
| `packages/ui/src/toast/rules.md` | 改 | 组件/楼层使用规则 | 2 | An7YbG0EWIpL2ha3r1Wd0B 8783:9938（Toast）×2 | 0 |
| `packages/ui/src/toast/toast.css` | 改 | 实现注释 | 1 | An7YbG0EWIpL2ha3r1Wd0B 8783:9938（Toast）×1 | 0 |
| `packages/ui/test/browser/__screenshots__/components.test.tsx/tab-bar-six-tab-chromium-darwin.png` | 改名（原 packages/ui/test/browser/__screenshots__/components.test.tsx/tab-bar-ddds-six-tab-chromium-darwin.png） | 截图基准改名（像素不变） | 0 |  | 0 |
| `packages/ui/test/browser/__screenshots__/components.test.tsx/tab-bar-with-ai-slot-chromium-darwin.png` | 改名（原 packages/ui/test/browser/__screenshots__/components.test.tsx/tab-bar-ddds-with-ai-slot-chromium-darwin.png） | 截图基准改名（像素不变） | 0 |  | 0 |
| `packages/ui/test/browser/components.test.tsx` | 改 | 测试（注释、用例名、夹具） | 0 |  | 0 |
| `packages/ui/test/card-buttons.ts` | 改 | 测试（注释、用例名、夹具） | 0 |  | 1 |
| `packages/ui/test/frenzy-price-tag.test.tsx` | 改 | 测试（注释、用例名、夹具） | 1 | An7YbG0EWIpL2ha3r1Wd0B 10145:21485（疯抢价标签）×1 | 0 |
| `packages/ui/test/location-bar.test.tsx` | 改 | 测试（注释、用例名、夹具） | 0 |  | 0 |
| `packages/ui/test/notice-bar.test.tsx` | 改 | 测试（注释、用例名、夹具） | 0 |  | 0 |
| `packages/ui/test/notification.test.tsx` | 改 | 测试（注释、用例名、夹具） | 0 |  | 0 |
| `packages/ui/test/price-text-tag.test.tsx` | 改 | 测试（注释、用例名、夹具） | 1 | An7YbG0EWIpL2ha3r1Wd0B 10145:67460（价格文字标签）×1 | 0 |
| `packages/ui/test/product-image-tag.test.tsx` | 改 | 测试（注释、用例名、夹具） | 0 |  | 1 |
| `packages/ui/test/quantity-control.test.tsx` | 改 | 测试（注释、用例名、夹具） | 0 |  | 0 |
| `packages/ui/test/segmented-filter.test.tsx` | 改 | 测试（注释、用例名、夹具） | 0 |  | 0 |
| `packages/ui/test/stepper.test.tsx` | 改 | 测试（注释、用例名、夹具） | 0 |  | 0 |
| `packages/ui/test/tab-bar.test.tsx` | 改 | 测试（注释、用例名、夹具） | 0 |  | 0 |
| `tools/figma/src/analyze.ts` | 改 | 代理普查工具与配置（第一部分） | 0 |  | 0 |
| `tools/figma/src/color.ts` | 改 | 代理普查工具与配置（第一部分） | 0 |  | 0 |
| `tools/figma/src/coverage.ts` | 改 | 代理普查工具与配置（第一部分） | 0 |  | 0 |
| `tools/figma/src/proxy/ddds-source.ts` | 删除 | 代理普查工具与配置（第一部分） | 0 |  | 0 |
| `tools/figma/src/proxy/design-context.ts` | 改 | 代理普查工具与配置（第一部分） | 0 |  | 0 |
| `tools/figma/src/proxy/load.ts` | 改 | 代理普查工具与配置（第一部分） | 0 |  | 0 |
| `tools/figma/src/report-coverage.ts` | 改 | 代理普查工具与配置（第一部分） | 0 |  | 0 |
| `tools/figma/src/run.ts` | 改 | 代理普查工具与配置（第一部分） | 0 |  | 0 |
| `tools/figma/src/types.ts` | 改 | 代理普查工具与配置（第一部分） | 0 |  | 0 |
| `tools/figma/test/coverage.test.ts` | 改 | 测试（注释、用例名、夹具） | 0 |  | 0 |
| `tools/figma/test/proxy-ddds-source.test.ts` | 删除 | 测试（注释、用例名、夹具） | 0 |  | 0 |
| `tools/figma/test/proxy-design-context.test.ts` | 改 | 测试（注释、用例名、夹具） | 0 |  | 0 |
| `tools/figma/test/proxy-run.test.ts` | 改 | 测试（注释、用例名、夹具） | 0 |  | 0 |
| `tools/governance/test/pending.test.ts` | 改 | 测试（注释、用例名、夹具） | 0 |  | 0 |
| `tools/structure/test/independent-repo.test.ts` | 新增 | 测试（注释、用例名、夹具） | 0 |  | 0 |
