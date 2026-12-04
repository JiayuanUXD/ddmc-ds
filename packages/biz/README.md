# @ddmc-ds/biz

DDMC 设计系统的业务组件包（`PriceTextTag`、`LocationBar`、`FrenzyPriceTag`、`Price`、`MindBelt`、`CouponCard`、`AddToCartBar`）。两个入口：

- `@ddmc-ds/biz`（`src/index.ts`）：主入口，导出全部组件、契约（`contracts`）与示例（`demos`）。本包自身不依赖 antd-mobile，但主入口经由 `@ddmc-ds/ui` 间接引入它，浏览器/Vite 环境（应用代码、`*.demos.tsx`、Vitest 浏览器模式测试）用这个入口。
- `@ddmc-ds/biz/contracts`（`src/contracts.ts`）：不依赖 antd-mobile/CSS 的 node 安全入口，只导出组件契约（`contracts`）；只从各组件的 `*.contract.ts`、`zod`、`@ddmc-ds/ui/contracts` 导入。纯 node/tsx 脚本（清单生成脚本 `pnpm manifest`、页面校验器 `pnpm check:pages` 等，没有 Vite 的转换管线）必须用这个入口而不是主入口，原理见 `packages/ui/README.md`。
- Vitest 的 "unit" project 展开 `@ddmc-ds/ui/vitest-preset`（原理同上，`packages/ui/README.md` 有完整说明），否则 node 环境下 import 主入口会在 antd-mobile 的 CJS CSS `require` 上抛 `SyntaxError`。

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

## 支付结果组件草稿

按场景背景、支付成功头部、按钮区域、绿卡权益、惊喜翻翻乐、N单有礼、植愈世界专题、入群资源位拆分为八类。按钮区仅提供领积分＋追加、订单＋追加、仅积分、仅追加、仅订单五种组合；含会员返白共10种。
专题完整复用 SearchProductCard；其余文字、颜色、按钮、图标引用设计系统已有实现。猜你喜欢信息流继续使用现有能力，本轮不新增。
业务组件总览可用 collection=payment 筛选，点卡片查看同名独立示例及规则。组合审查位于支付成功头部的 composition 示例。正式切图待提供清单；本轮仅本地审查。
