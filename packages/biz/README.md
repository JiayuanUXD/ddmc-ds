# @ddmc-ds/biz

DDMC 设计系统的业务组件包，共 33 个业务组件，完整清单以 `src/contracts.ts` 为准。两个入口：

- `@ddmc-ds/biz`（`src/index.ts`）：主入口，导出全部组件、契约（`contracts`）与示例（`demos`）。本包自身不依赖 antd-mobile，但主入口经由 `@ddmc-ds/ui` 间接引入它，浏览器/Vite 环境（应用代码、`*.demos.tsx`、Vitest 浏览器模式测试）用这个入口。
- `@ddmc-ds/biz/contracts`（`src/contracts.ts`）：不依赖 antd-mobile/CSS 的 node 安全入口，只导出组件契约（`contracts`）；只从各组件的 `*.contract.ts`、`zod`、`@ddmc-ds/ui/contracts` 导入。纯 node/tsx 脚本（清单生成脚本 `pnpm manifest`、页面校验器 `pnpm check:pages` 等，没有 Vite 的转换管线）必须用这个入口而不是主入口，原理见 `packages/ui/README.md`。
- Vitest 的 "unit" project 展开 `@ddmc-ds/ui/vitest-preset`（原理同上，`packages/ui/README.md` 有完整说明），否则 node 环境下 import 主入口会在 antd-mobile 的 CJS CSS `require` 上抛 `SyntaxError`。

疯抢频道内部零件 `FrenzyHeader`（标题栏）、`FrenzyFlipEntry`（翻牌入口）、`FrenzyCategoryTabs`（可展开分类）按 2026-12-05 规则收拢至对应楼层目录 `parts/`，区块标题与倒计时继续作为共享业务组件在文档站「其他组件与楼层」查看。

## 业务组件的归属（优化清单 3.8）

33 个业务组件按「谁直接用它」分三种。**只是标注，没有搬动任何文件，也没有改任何组件的接口**：

- **共享**：被 2 个或更多楼层直接用。改它会影响多个楼层，改之前先看下面「谁在用」那一列。
- **楼层专用**：只被 1 个楼层直接用。它实际是那个楼层的私有零件，放在业务组件层是历史原因；改它只影响那一个楼层。
- **内部零件**：没有楼层直接用，只被别的业务组件用。页面和楼层不应该直接引用它。

统计口径：楼层源码里 `import … from '@ddmc-ds/biz'` 到的组件；`packages/blocks/src` 根目录的公共代码（目前只有 `cart-session.tsx`，用到 `cart-product-card`、`cart-gift-card`）算到引入它的那些楼层头上；示例、测试、契约不算。
`tools/structure/test/biz-ownership.test.ts` 会拿这张表和代码核对，谁用谁变了、归属跟着变，测试会指出哪一行要改。

| 组件目录 | 归属 | 谁在用 |
|---|---|---|
| `frenzy-countdown` | 共享 | 楼层 `frenzy-flash-sale`、`frenzy-mind-price`、`frenzy-hero-header`（经公共布局 `frenzy-floor.tsx`） |
| `frenzy-product-card` | 共享 | 楼层 `frenzy-deal-list`、`frenzy-flash-sale`、`frenzy-mind-price`、`frenzy-hero-header`（经公共布局 `frenzy-floor.tsx`） |
| `frenzy-section-title` | 共享 | 楼层 `frenzy-flash-sale`、`frenzy-mind-price`、`frenzy-hero-header`（经公共布局 `frenzy-floor.tsx`） |
| `cart-gift-card` | 共享 | 楼层 `cart-exchange`、`cart-frequent-purchase`、`cart-item-group`、`cart-settle-bar` |
| `cart-product-card` | 共享 | 楼层 `cart-exchange`、`cart-frequent-purchase`、`cart-item-group`、`cart-settle-bar`；业务组件 `cart-benefit-card`、`cart-gift-card` |
| `cart-recommendations` | 共享 | 楼层 `cart-frequent-purchase`、`cart-item-group` |
| `coupon-card` | 共享 | 楼层 `coupon-center-list`、`coupon-list`、`promo-gather-header` |
| `divider-title` | 共享 | 楼层 `pay-success-benefits`、`search-content` |
| `location-bar` | 共享 | 楼层 `cart-header`、`home-header`；业务组件 `cart-navigation` |
| `price` | 共享 | 楼层 `cart-exchange`、`cart-item-group`、`cart-settle-bar`、`product-summary`、`search-content`；业务组件 `cart-gift-card`、`cart-product-card`、`product-card`、`search-product-card`、`quality-product-card` |
| `product-card` | 共享 | 楼层 `cart-frequent-purchase`、`category-view`、`product-waterfall`、`search-content`；业务组件 `cart-recommendations` |
| `add-to-cart-bar` | 楼层专用 | 楼层 `bottom-action-bar` |
| `cart-benefit-card` | 楼层专用 | 楼层 `cart-header` |
| `cart-floating-actions` | 楼层专用 | 楼层 `cart-settle-bar` |
| `cart-gift-bar` | 楼层专用 | 楼层 `cart-settle-bar` |
| `cart-navigation` | 楼层专用 | 楼层 `cart-header` |
| `dingdong-features` | 楼层专用 | 楼层 `home-features` |
| `icon-grid` | 楼层专用 | 楼层 `home-icon-grid` |
| `ingredient-badge` | 楼层专用 | 楼层 `ingredient-nutrition` |
| `member-badge` | 楼层专用 | 楼层 `review-area` |
| `mind-belt` | 楼层专用 | 楼层 `product-summary` |
| `product-info-list` | 楼层专用 | 楼层 `rich-text-detail` |
| `search-bar` | 楼层专用 | 楼层 `home-header` |
| `search-field` | 楼层专用 | 楼层 `search-header` |
| `search-promotion-card` | 楼层专用 | 楼层 `search-content` |
| `search-quick-filter` | 楼层专用 | 楼层 `search-header` |
| `search-ranking-card` | 楼层专用 | 楼层 `search-content` |
| `search-suggestion-item` | 楼层专用 | 楼层 `search-content` |
| `today-frenzy` | 楼层专用 | 楼层 `home-today-frenzy` |
| `frenzy-price-tag` | 内部零件 | 业务组件 `today-frenzy` |
| `module-title` | 内部零件 | 业务组件 `today-frenzy` |
| `quality-product-card` | 楼层专用 | 楼层 `quality-channel-feed`（用户指定暂列业务组件） |
| `price-text-tag` | 内部零件 | 业务组件 `today-frenzy` |
| `search-product-card` | 楼层专用 | 楼层 `payment-result-content`；业务组件 `search-promotion-card` |

合计：共享 10、楼层专用 21、内部零件 3。

疯抢标题栏与翻牌入口作为 `frenzy-hero-header` 内部零件、分类组件作为 `frenzy-deal-list` 内部零件接入会场，复用已确认样式，订阅操作保留在标题栏“更多”菜单内。

**新增业务组件的规则**（设计负责人 2026-12-05 定，同写在 AGENTS.md）：只有一个楼层要用的零件，放在那个楼层的目录里，不放进业务组件层；等第二个楼层要用它，再搬进业务组件层，并在上表加一行。这样业务组件层里的组件都是真正被共享的。已有的「楼层专用」组件不搬：搬动会改包的导出路径、截图基准和 museai 的引用，收益很小，等有明确需要再说。


## 购物车顶部导航（CartNavigation）

草稿业务组件，组合定位与操作入口，由CartHeader楼层引用；配送信息保留在购物车商品行内部。

## 购物车权益卡（CartBenefitCard）

草稿，普通/会员/新人/新人已用权益展示，CartHeader可选benefit参数引用；视觉差异见组件rules.md。

## 购物车商品卡片（CartProductCard）

普通商品行草稿，CartItemGroup嵌套引用；配送等信息作为内部区域，不独立注册。组合装/赠品/清仓扩展待后续。

## 购物车赠品卡片（CartGiftCard）

草稿，先覆盖限量赠品的未选、选中和补货状态；完整活动赠品款待补。

## 购物车2026新版同步

CartNavigation、CartBenefitCard、CartProductCard、CartGiftCard与新增CartRecommendations按fucM4mOhsEJgHxHLEqcnhd 8259:98462更新；商卡引用基础ProductImage，推荐复用ProductCard。Price的settle尺寸用于新结算金额。组件保持draft，不在展示层推算资格或促销报价。

购物车新增CartGiftBar（葱蒜提示条，draft），复用Button、Icon，提供六个2026-11-12源稿状态。

CartFloatingActions：复用FloatingAction，监听本设备购物车滚动、回顶与关闭反馈，draft。
## 搜索2026新增草稿

SearchSuggestionItem（query/category）、SearchQuickFilter、SearchField（idle/editing/results）、SearchProductCard（compact-row/search-tile）、SearchPromotionCard、SearchRankingCard。均为draft，可以先提交草稿供审阅，合并前完成外观审核、Apple芯片Mac截图与完整门禁。

SearchField与SearchProductCard独立组合Input、Button、Tag、Price、CartButton，原有SearchBar保持原样；ProductCard可选textSize扩展不改变默认字号。Tabs/SegmentedFilter提供可选search外观，默认样式不变。

SearchField夜间输入底#2D2D2D与结果词底#515151分别引用库已有color.neutral.800、color.neutral.675。
