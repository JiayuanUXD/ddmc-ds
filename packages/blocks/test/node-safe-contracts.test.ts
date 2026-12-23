import { execFileSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

// 这两个用例验证 node 安全入口真的不经过 Vite：用 `pnpm exec tsx` 在纯 node 环境里动态 import，
// 而不是在 Vitest 里 import——Vitest 的 "unit" project 展开了 `uiVitestPreset`，会把 antd-mobile
// 内联处理掉，这会掩盖"没有 Vite 的转换管线时到底会不会崩"这个问题，等于没测。
// `@ddmc-ds/blocks` 的主入口经楼层 render（`Icon`/`Pressable`/`AddToCartBar`）间接引入 antd-mobile，
// 其 CJS 版本内部逐组件 `require(".css")`，在没有 Vite/Vitest 处理的纯 node 环境下会直接抛
// SyntaxError（CSS 不是合法 JS）。`contracts` 入口只从各楼层/骨架的 `*.contract.ts`、zod、
// `@ddmc-ds/ui/contracts` 导入，从源头避免碰到它（见 packages/blocks/README.md）。

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

function importContractNames(specifier: string): string[] {
  const script = `import('${specifier}').then((m) => { console.log(JSON.stringify(m.contracts.map((c) => c.name))) })`
  const output = execFileSync('pnpm', ['exec', 'tsx', '-e', script], { cwd: packageRoot, encoding: 'utf8' })
  return JSON.parse(output.trim()) as string[]
}

describe('node 安全入口（不经过 Vite/Vitest，直接用 tsx 跑）', () => {
  it(
    '@ddmc-ds/blocks/contracts 可在纯 node 环境加载，列出全部 100 个楼层与 5 个骨架',
    () => {
      const names = importContractNames('@ddmc-ds/blocks/contracts')
      expect(names).toHaveLength(105)
      expect(names, 'OrderTimeline 已按 Q8 A 删除（接手 T13）').not.toContain('OrderTimeline')
      expect(names).toEqual(
        expect.arrayContaining([
          'PaymentResultContent',
          'SearchHeader',
          'SearchContent',
          'SearchTemplate',
          'ProductGallery',
          'ProductSummary',
          'PromoBar',
          'ServiceBar',
          'BottomActionBar',
          'PriceEstimate',
          'PromoActivities',
          'CouponList',
          'ReviewArea',
          'Faq',
          'QualityTraceability',
          'SoulRecipe',
          'IngredientNutrition',
          'RichTextDetail',
          'HomeHeader',
          'HomeBanner',
          'HomeIconGrid',
          'FrenzyFlashSale', 'FrenzyMindPrice',
  'HomeTodayFrenzy',
          'HomeFeatures',
          'ProductWaterfall',
          'CategoryHeader',
          'CategoryView',
          'CartHeader',
          'CartItemGroup',
  'CartFrequentPurchase',
  'CartExchange',
          'CartSettleBar',
          'ProfileHeader', 'ProfileBenefitBar', 'ProfileAdRow', // 接手 T9 新建
          'ProfileOrderBelt',
          'ProfileServiceGrid',
          'CheckoutAddressDelivery', 'PageNotice', 'CheckoutMemberCard', 'CheckoutPriceDetail', // 接手 T12 新建
          'CheckoutPayBar',
          'OrderStatusHeader', 'OrderRiderPanel', 'OrderInfoRows', 'OrderRewardEntry', 'AdSlot', // 接手 T13 新建（OrderTimeline 按 Q8 A 删除）
          'MessageCenterHeader', 'MessageList',
          'AddressHeader', 'AddressSectionList',
          'OrderListHeader', 'OrderCardList',
          'PaySuccessHeader', 'PaySuccessBenefits',
          'CouponCenterHeader', 'CouponCenterList', 'CouponCenterFooter',
          'ReviewFilterHeader', 'ReviewFeedList',
          'ServiceCenterHeader', 'ServiceCenterBody', 'ServiceCenterFooter',
          'GreenCardHeader', 'GreenCardBenefits', 'GreenCardTabBar',
          'QualityChannelHeader', 'QualityChannelFeed',
          'AiButlerChat', 'AiButlerInputBar',
          'FrenzyHeroHeader', 'FrenzyDealList',
          'NewArrivalsHeader',
          'PromoGatherHeader', 'PromoGatherFooter',
          'HomeModalCard',
          'CategoryAllPanel', 'CategoryL3Expanded', 'RecommendMatchGrid',
          'OrderAppendCard', 'OrderMapBanner', 'ProfileMemberHeader',
          'SkuSelectPanel', 'ProductComboSection', 'MiniProductFeed',
          'CartAmountDetail', 'CartGatherPanel',
          'AddressSelectSheet', 'DeliveryTimeSheet', 'OrderRemarkSheet', 'CheckoutItemsSheet',
          'SupermarketHeader', 'SupermarketHero', 'SupermarketCategories', 'SupermarketFeed', 'SupermarketFloating',
          'DraftBlock',
          'PrimaryTemplate',
          'SecondaryTemplate',
          'SheetTemplate',
          'DialogTemplate',
        ]),
      )
    },
    20000,
  )
})
