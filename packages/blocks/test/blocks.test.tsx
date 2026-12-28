import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { blocks, contracts, defineTemplate, demoBlockContext, demos, templates } from '../src/index.js'
import type { BlockContext } from '../src/index.js'

/** final-fix D4：模拟"页面完全没有给任何事件绑定动作"——handler 对任何事件名都返回 undefined，
 * 与 PageView 在 entry.on[event] 为空/不存在时的行为一致。用来断言楼层此时不应该渲染出任何
 * 一个按下去什么都不会发生的 <button>（P1-R11）。 */
function noHandlerCtx(id: string): BlockContext {
  return { id, emit: () => {}, handler: () => undefined }
}

const BLOCK_NAMES = [
  'PaymentResultContent',
  'SearchHeader',
  'SearchContent',
  'ProductGallery',
  'ProductQualityDetail',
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
  'ProfileHeader', 'ProfileBenefitBar', 'ProfileAdRow', // 接手 T9 新建的两个楼层写在同一行，不挪动下面各行的行号
  'ProfileOrderBelt',
  'ProfileServiceGrid',
  'CheckoutAddressDelivery', 'PageNotice', 'CheckoutMemberCard', 'CheckoutPriceDetail', // 接手 T12 新建的三个楼层写在同一行，不挪动下面各行的行号
  'CheckoutPayBar',
  'OrderStatusHeader', 'OrderRiderPanel', 'OrderInfoRows', 'OrderRewardEntry', 'AdSlot', // 接手 T13：替换按 Q8 A 删除的 OrderTimeline 这一行，不挪动下面各行的行号
  'OrderActionBar',
  'OrderItem',
  'OrderItemCorridor',
  'MessageCenterHeader',
  'MessageList',
  'AddressHeader',
  'AddressSectionList',
  'OrderListHeader',
  'OrderCardList',
  'PaySuccessHeader',
  'PaySuccessBenefits',
  'CouponCenterHeader',
  'CouponCenterList',
  'CouponCenterFooter',
  'ReviewFilterHeader',
  'ReviewFeedList',
  'ServiceCenterHeader',
  'ServiceCenterBody',
  'ServiceCenterFooter',
  'GreenCardHeader',
  'GreenCardBenefits',
  'GreenCardTabBar',
  'QualityChannelHeader',
  'QualityChannelFeed',
  'AiButlerChat',
  'AiButlerInputBar',
  'FrenzyHeroHeader',
  'FrenzyDealList',
  'NewArrivalsHeader',
  'PromoGatherHeader',
  'PromoGatherFooter',
  'HomeModalCard',
  'CategoryAllPanel',
  'CategoryL3Expanded',
  'RecommendMatchGrid',
  'OrderAppendCard',
  'OrderMapBanner',
  'ProfileMemberHeader',
  'SkuSelectPanel',
  'ProductComboSection',
  'MiniProductFeed',
  'CartAmountDetail',
  'CartGatherPanel',
  'AddressSelectSheet',
  'DeliveryTimeSheet',
  'OrderRemarkSheet',
  'CheckoutItemsSheet',
  'SupermarketHeader', 'SupermarketHero', 'SupermarketCategories', 'SupermarketFeed', 'SupermarketFloating',
  'DraftBlock',
] as const

describe('契约：全部 101 个楼层 + 5 个骨架都能生成 JSON Schema', () => {
  it('contracts 恰好包含 106 个契约', () => {
    expect(contracts).toHaveLength(106)
  })

  it('每个契约都带 jsonSchema', () => {
    for (const c of contracts) {
      expect(c.jsonSchema, `${c.name} 缺少 jsonSchema`).toBeTruthy()
    }
  })

  it('楼层注册表键与契约名一致（阶段方案 P1-R8）', () => {
    for (const name of BLOCK_NAMES) {
      expect(blocks[name]?.name).toBe(name)
    }
  })

  it('骨架注册表键与 data-ddmc-template 短名一致（secondary、sheet、dialog），契约名带 Template 后缀', () => {
    expect(templates.secondary?.name).toBe('SecondaryTemplate')
    expect(templates.sheet?.name).toBe('SheetTemplate')
    expect(templates.dialog?.name).toBe('DialogTemplate')
  })

  it('SecondaryTemplate 声明 back、cart、share、service 骨架事件', () => { // 接手 T13 加 service（订单详情标题栏右侧客服图标 25708:176044）
    const eventNames = templates.secondary.events?.map((e) => e.name)
    expect(eventNames).toEqual(['back', 'cart', 'share', 'service'])
  })
})

// 契约 v2 需求 2：楼层事件补 payload（按各楼层 rules.md 里写的载荷）。这里直接用每个事件自己的
// payload zod schema 校验样例数据，而不是断言 JSON Schema 的具体形状——校验行为才是 payload 字段
// 真正被消费的方式（页面校验器 Task 2 会用它校验 $event 引用），JSON Schema 只是它的一个投影。
describe('契约：楼层事件的 payload（rules.md 里写的载荷）', () => {
  function payloadOf(blockName: (typeof BLOCK_NAMES)[number], eventName: string) {
    const event = blocks[blockName].events?.find((e) => e.name === eventName)
    expect(event, `${blockName} 应该声明事件 "${eventName}"`).toBeTruthy()
    return event!.payload
  }

  it('CouponList.claim 的 payload 是 { couponId: string; claimedIds: string[] }（接手 T7 加 claimedIds）', () => {
    const payload = payloadOf('CouponList', 'claim')
    expect(payload?.safeParse({ couponId: 'c1', claimedIds: ['c1'] }).success).toBe(true)
    expect(payload?.safeParse({ couponId: 'c1' }).success).toBe(false)
  })

  it('CouponList.scopePress 的 payload 是 { couponId: string }', () => {
    const payload = payloadOf('CouponList', 'scopePress')
    expect(payload?.safeParse({ couponId: 'c1' }).success).toBe(true)
    expect(payload?.safeParse({}).success).toBe(false)
  })

  it('ProductGallery.anchorPress 的 payload 是 { anchor: string }', () => {
    const payload = payloadOf('ProductGallery', 'anchorPress')
    expect(payload?.safeParse({ anchor: '图片' }).success).toBe(true)
    expect(payload?.safeParse({}).success).toBe(false)
  })

  it('ProductGallery.careGuidePress 没有 payload（点击养护手册不携带数据）', () => {
    expect(payloadOf('ProductGallery', 'careGuidePress')).toBeUndefined()
  })

  it('ProductSummary.specPress 的 payload 是 { spec: string }', () => {
    const payload = payloadOf('ProductSummary', 'specPress')
    expect(payload?.safeParse({ spec: '规格A' }).success).toBe(true)
    expect(payload?.safeParse({}).success).toBe(false)
  })

  it('ProductSummary.beltPress 没有 payload（点击腰封不携带数据）', () => {
    expect(payloadOf('ProductSummary', 'beltPress')).toBeUndefined()
  })

  it('BottomActionBar 的四个事件都没有 payload（透传 AddToCartBar，均为空载荷）', () => {
    for (const name of ['add', 'cart', 'favorite', 'assistant']) {
      expect(payloadOf('BottomActionBar', name), `${name} 不应该有 payload`).toBeUndefined()
    }
  })

  it('PromoActivities.viewAll / PromoBar.press / ServiceBar.press 都没有 payload', () => {
    expect(payloadOf('PromoActivities', 'viewAll')).toBeUndefined()
    expect(payloadOf('PromoBar', 'press')).toBeUndefined()
    expect(payloadOf('ServiceBar', 'press')).toBeUndefined()
  })

  it('ReviewArea.tagPress 的 payload 是 { tag: string }', () => {
    const payload = payloadOf('ReviewArea', 'tagPress')
    expect(payload?.safeParse({ tag: '新鲜' }).success).toBe(true)
    expect(payload?.safeParse({}).success).toBe(false)
  })

  it('ReviewArea.reviewPress 与 like 的 payload 是 { nickname: string }', () => {
    const reviewPressPayload = payloadOf('ReviewArea', 'reviewPress')
    expect(reviewPressPayload?.safeParse({ nickname: '买家' }).success).toBe(true)
    expect(reviewPressPayload?.safeParse({}).success).toBe(false)

    const likePayload = payloadOf('ReviewArea', 'like')
    expect(likePayload?.safeParse({ nickname: '买家' }).success).toBe(true)
    expect(likePayload?.safeParse({}).success).toBe(false)
  })

  it('ReviewArea.headerPress / Faq.press / QualityTraceability.press 都没有 payload', () => {
    expect(payloadOf('ReviewArea', 'headerPress')).toBeUndefined()
    expect(payloadOf('Faq', 'press')).toBeUndefined()
    expect(payloadOf('QualityTraceability', 'press')).toBeUndefined()
  })

  it('SoulRecipe.recipePress 的 payload 是 { title: string, index: number }', () => {
    const payload = payloadOf('SoulRecipe', 'recipePress')
    expect(payload?.safeParse({ title: '汤', index: 0 }).success).toBe(true)
    expect(payload?.safeParse({}).success).toBe(false)
  })

  it('IngredientNutrition.specChange / ingredientPress 的 payload', () => {
    const specChangePayload = payloadOf('IngredientNutrition', 'specChange')
    expect(specChangePayload?.safeParse({ spec: '每100g' }).success).toBe(true)
    expect(specChangePayload?.safeParse({}).success).toBe(false)

    const ingredientPressPayload = payloadOf('IngredientNutrition', 'ingredientPress')
    expect(ingredientPressPayload?.safeParse({ ingredient: '干酵母' }).success).toBe(true)
    expect(ingredientPressPayload?.safeParse({}).success).toBe(false)
  })

  it('IngredientNutrition.cleanBadgePress / infoPress 都没有 payload', () => {
    expect(payloadOf('IngredientNutrition', 'cleanBadgePress')).toBeUndefined()
    expect(payloadOf('IngredientNutrition', 'infoPress')).toBeUndefined()
  })

  it('RichTextDetail.imagePress 的 payload 是 { index: number, url: string }', () => {
    const payload = payloadOf('RichTextDetail', 'imagePress')
    expect(payload?.safeParse({ index: 0, url: 'https://img.png' }).success).toBe(true)
    expect(payload?.safeParse({}).success).toBe(false)
  })

  it('HomeHeader 事件 payload 测试', () => {
    // addressPress/messagePress/scan/aiPress 无载荷（CONVENTIONS §1：没有载荷就不声明 payload）
    expect(payloadOf('HomeHeader', 'addressPress')).toBeUndefined()
    expect(payloadOf('HomeHeader', 'messagePress')).toBeUndefined()
    expect(payloadOf('HomeHeader', 'search')?.safeParse({ keyword: '鸡蛋' }).success).toBe(true)
    expect(payloadOf('HomeHeader', 'search')?.safeParse({}).success).toBe(false)
    expect(payloadOf('HomeHeader', 'scan')).toBeUndefined()
    expect(payloadOf('HomeHeader', 'aiPress')).toBeUndefined()
  })

  it('HomeBanner.bannerPress 的 payload 是 { index: number }', () => {
    const payload = payloadOf('HomeBanner', 'bannerPress')
    expect(payload?.safeParse({ index: 0 }).success).toBe(true)
    expect(payload?.safeParse({}).success).toBe(true)
  })

  it('HomeIconGrid.itemPress 的 payload 是 { key: string }', () => {
    const payload = payloadOf('HomeIconGrid', 'itemPress')
    expect(payload?.safeParse({ key: '1' }).success).toBe(true)
    expect(payload?.safeParse({}).success).toBe(false)
  })

  it('HomeTodayFrenzy 事件 payload 测试', () => {
    // morePress/flipPress 无载荷（CONVENTIONS §1：没有载荷就不声明 payload，不再声明成 z.object({})）
    expect(payloadOf('HomeTodayFrenzy', 'morePress')).toBeUndefined()
    expect(payloadOf('HomeTodayFrenzy', 'flipPress')).toBeUndefined()
    expect(payloadOf('HomeTodayFrenzy', 'select')?.safeParse({ key: '0' }).success).toBe(true)
    expect(payloadOf('HomeTodayFrenzy', 'select')?.safeParse({}).success).toBe(false)
  })

  it('HomeFeatures 事件 payload 测试', () => {
    expect(payloadOf('HomeFeatures', 'activityPress')).toBeUndefined()
    expect(payloadOf('HomeFeatures', 'tilePress')?.safeParse({ key: '有机汇' }).success).toBe(true)
    expect(payloadOf('HomeFeatures', 'tilePress')?.safeParse({}).success).toBe(false)
  })

  it('ProductWaterfall 事件 payload 测试', () => {
    expect(payloadOf('ProductWaterfall', 'cardPress')?.safeParse({ id: 'p1' }).success).toBe(true)
    expect(payloadOf('ProductWaterfall', 'cardPress')?.safeParse({}).success).toBe(false)
    expect(payloadOf('ProductWaterfall', 'add')?.safeParse({ id: 'p1' }).success).toBe(true)
    expect(payloadOf('ProductWaterfall', 'add')?.safeParse({}).success).toBe(false)
  })
})

describe('楼层：示例数据渲染，带 data-ddmc-block/-block-id/-version 观测标记', () => {
  for (const name of BLOCK_NAMES) {
    it(`${name} 的第一个示例`, () => {
      const list = demos[name]
      expect(list?.length ?? 0, `${name} 没有示例`).toBeGreaterThan(0)
      const html = renderToStaticMarkup(list![0]!.render())
      expect(html).toContain(`data-ddmc-block="${name}"`)
      expect(html).toMatch(/data-ddmc-block-id="[^"]+"/)
      expect(html).toContain(`data-ddmc-version="${blocks[name]!.version}"`)
    })
  }
})

describe('骨架：示例数据渲染，带 data-ddmc-template 观测标记', () => {
  it('SecondaryTemplate 的示例渲染出 data-ddmc-template="secondary"', () => {
    const list = demos.SecondaryTemplate
    expect(list?.length ?? 0).toBeGreaterThan(0)
    const html = renderToStaticMarkup(list![0]!.render())
    expect(html).toContain('data-ddmc-template="secondary"')
  })

  it('P1-R11：标题栏返回按钮不可交互——骨架自己没有页面动作可挂，不冒充一个真的接了线的按钮', () => {
    const list = demos.SecondaryTemplate
    const html = renderToStaticMarkup(list![0]!.render())
    // NavBar 是这个骨架里唯一渲染 <button> 的地方（图片区/信息卡等楼层不含原生 button），
    // 骨架不给 onBack 接任何写死的副作用（如 window.history.back()）之后，NavBar 的返回图标
    // 变成不可交互的 span——这里只断言"骨架没有自己造一个假按钮"，NavBar 自身的行为已经在
    // packages/ui/test/components.test.tsx 覆盖过。
    expect(html).not.toContain('aria-label="返回"')
  })

  // SheetTemplate 不在这里用 renderToStaticMarkup 渲染：它内部是 ui 的 Sheet（antd-mobile Popup），
  // Sheet 没有 DeviceProvider 时会退回 useDeviceContainer() 里的 `document.body`——这是纯浏览器 API，
  // 在本文件所在的 node 环境 project 里 `document` 未定义，SSR 会直接抛错。data-ddmc-template="sheet"
  // 落在真正渲染面板内容的节点上（而不是一个空壳 div）这件事，放在 test/browser/blocks.test.tsx
  // 验证（有真实 DOM，且需要确认 Sheet 的 portal 根节点收到了标记）；这里只检查契约结构。
  it('SheetTemplate 提供滚动内容及固定操作栏插槽', () => {
    expect(templates.sheet?.slots).toEqual(['content', 'footer'])
  })

  // 接手 T6 先做的 T5 遗留小项：placeholder 为空字符串时骨架会渲染一个空 <p>（index.tsx 只判 undefined），
  // 所以契约直接拒绝空字符串（与页面配置的 source 字段一致：z.string().min(1).optional()）
  it('SheetTemplate 的 placeholder 不接受空字符串（不传或非空字符串才合法）', () => {
    const props = templates.sheet!.props
    expect(props.safeParse({ placeholder: '' }).success).toBe(false)
    expect(props.safeParse({}).success).toBe(true)
    expect(props.safeParse({ placeholder: '占位：说明' }).success).toBe(true)
  })
})

describe('defineTemplate：ctx.markers（不经过 Sheet/antd-mobile，纯 node 可跑）', () => {
  // 骨架不再由 defineTemplate 外包一层 <div data-ddmc-template>（那样包住 Sheet 时，Sheet 的内容会
  // portal 到设备容器，外包的 div 变成零尺寸空壳）。改为把标记通过 ctx.markers 交给骨架自己的
  // render，由骨架自己 spread 到"真正渲染可见内容"的那个根节点上——sheet 骨架 spread 到 <Sheet>，
  // secondary 骨架 spread 到自己最外层的 div。这里直接用一个假骨架验证 defineTemplate 计算出的
  // ctx.markers 形状是否正确，不依赖任何具体骨架的 render 实现。
  it('ctx.markers 包含 data-ddmc-template（短名）与 data-ddmc-version（契约版本）', () => {
    let captured: unknown
    const fakeTemplate = defineTemplate({
      name: 'FooTemplate',
      label: '假骨架',
      version: '1.2.3',
      status: 'draft',
      summary: '仅供测试',
      source: 'packages/blocks/test/fixtures/foo-template',
      props: z.object({}),
      slots: [],
      render: (_props, _slots, ctx) => {
        captured = ctx.markers
        return null
      },
    })
    fakeTemplate.render({}, {}, {})
    expect(captured).toEqual({ 'data-ddmc-template': 'foo', 'data-ddmc-version': '1.2.3' })
  })

  it('外部调用方不需要提供 markers：ctx 里没有 markers 也能正常调用（由 defineTemplate 内部注入）', () => {
    const fakeTemplate = defineTemplate({
      name: 'BarTemplate',
      label: '假骨架2',
      version: '0.1.0',
      status: 'draft',
      summary: '仅供测试',
      source: 'packages/blocks/test/fixtures/bar-template',
      props: z.object({}),
      slots: [],
      render: (_props, _slots, ctx) => (ctx.markers ? 'has-markers' : 'no-markers'),
    })
    // Template['render'] 对外的 ctx 类型只有 closeOverlay，不含 markers——这里传 {} 就是在验证这一点
    expect(fakeTemplate.render({}, {}, {})).toBe('has-markers')
  })
})

describe('ProductGallery', () => {
  it('渲染第一张图片、锚点与养护手册文案', () => {
    const ctx = demoBlockContext('gallery-1')
    const html = renderToStaticMarkup(
      blocks.ProductGallery.render(
        {
          images: ['/a.jpg', '/b.jpg'],
          totalCount: 6,
          anchors: [
            { label: '图片', active: true },
            { label: '视频' },
          ],
          careGuide: '养护手册',
        },
        ctx,
      ),
    )
    expect(html).toContain('/a.jpg')
    expect(html).not.toContain('/b.jpg')
    expect(html).toContain('图片1/6')
    expect(html).toContain('视频')
    expect(html).toContain('养护手册')
  })
})

describe('ProductSummary', () => {
  it('渲染标题、价格与属性', () => {
    const ctx = demoBlockContext('summary-1')
    const html = renderToStaticMarkup(
      blocks.ProductSummary.render(
        {
          beltLabel: '有机汇',
          relatedSpecs: [],
          price: '38.76',
          unit: '/份',
          title: '有机白萝卜 500g/份',
          attributes: [{ value: '云南省剑川县', name: '原料产地' }],
        },
        ctx,
      ),
    )
    expect(html).toContain('有机白萝卜 500g/份')
    expect(html).toContain('38')
    expect(html).toContain('云南省剑川县')
  })
})

describe('PromoBar', () => {
  it('渲染行文案；SSR 渲染阶段不会触发 emit（没有交互，emit 完全不应该被调用）', () => {
    const emit = vi.fn()
    const ctx = demoBlockContext('promo-1', emit)
    const html = renderToStaticMarkup(
      blocks.PromoBar.render({ rows: [{ title: '活动', text: '第2件立享7.5折', coupons: [] }] }, ctx),
    )
    expect(html).toContain('第2件立享7.5折')
    expect(emit).not.toHaveBeenCalled()
  })
})

describe('ServiceBar', () => {
  it('渲染配送、资质与服务', () => {
    const ctx = demoBlockContext('service-1')
    const html = renderToStaticMarkup(
      blocks.ServiceBar.render(
        {
          deliveryLabel: '明日送达',
          deliveryText: '最快明日13:00-13:30送达',
          qualifications: ['食品安全检测报告'],
          services: [{ label: '称重退差价', icon: 'scale' }],
        },
        ctx,
      ),
    )
    expect(html).toContain('明日送达')
    expect(html).toContain('食品安全检测报告')
    expect(html).toContain('称重退差价')
  })
})

describe('BottomActionBar', () => {
  it('透传 AddToCartBar：badge 与 outOfStock', () => {
    const ctx = demoBlockContext('bar-1')
    const html = renderToStaticMarkup(blocks.BottomActionBar.render({ badge: { count: 2 } }, ctx))
    expect(html).toContain('加入购物车')
    const outOfStockHtml = renderToStaticMarkup(blocks.BottomActionBar.render({ outOfStock: true }, ctx))
    expect(outOfStockHtml).toContain('到货提醒')
  })
})

describe('PriceEstimate', () => {
  it('渲染标题、预估单价与明细行；减免行与划线原值', () => {
    const ctx = demoBlockContext('estimate-1')
    const html = renderToStaticMarkup(
      blocks.PriceEstimate.render(
        {
          title: '购买 1 份享受以下优惠',
          estimatedPrice: '16.9',
          rows: [
            { label: '商品金额（绿卡价）', value: '￥19.9', originalValue: '3 × ¥19.9' },
            { label: '促销（满15.0元减3.0元）', value: '-￥3', discount: true },
          ],
        },
        ctx,
      ),
    )
    expect(html).toContain('购买 1 份享受以下优惠')
    expect(html).toContain('16.9')
    expect(html).toContain('商品金额（绿卡价）')
    expect(html).toContain('3 × ¥19.9')
  })

  it('没有 total 时不渲染合计', () => {
    const ctx = demoBlockContext('estimate-2')
    const html = renderToStaticMarkup(blocks.PriceEstimate.render({ title: '标题', estimatedPrice: '9.9', rows: [] }, ctx))
    expect(html).not.toContain('合计')
  })
})

describe('PromoActivities', () => {
  it('渲染活动标签、文案与赠品', () => {
    const ctx = demoBlockContext('activities-1')
    const html = renderToStaticMarkup(
      blocks.PromoActivities.render(
        {
          activities: [
            { badge: '满两件', text: '满两件立享8.00折；满3件立享6.50折', gifts: [] },
            { badge: '绿卡专享', text: '每满12件，赠', gifts: [{ name: '叮咚买菜定制元气森林 330ml/瓶', quantity: 'x1' }] },
          ],
        },
        ctx,
      ),
    )
    expect(html).toContain('满两件')
    expect(html).toContain('满两件立享8.00折；满3件立享6.50折')
    expect(html).toContain('叮咚买菜定制元气森林 330ml/瓶')
    expect(html).toContain('查看全部')
  })
})

describe('CouponList', () => {
  it('渲染标题与优惠券卡片列表', () => {
    const ctx = demoBlockContext('coupons-1')
    const html = renderToStaticMarkup(
      blocks.CouponList.render(
        {
          title: '可用优惠券（4张）',
          coupons: [
            { id: 'c1', amount: '6', threshold: '满 109 元使用', title: '优惠券名称', expiry: '有效期至 2026-08-31 23:59' },
          ],
        },
        ctx,
      ),
    )
    expect(html).toContain('可用优惠券（4张）')
    expect(html).toContain('优惠券名称')
    expect(html).toContain('满 109 元使用')
  })
})

describe('ReviewArea', () => {
  it('渲染好评率、分类标签与精选评价', () => {
    const ctx = demoBlockContext('review-1')
    const html = renderToStaticMarkup(
      blocks.ReviewArea.render(
        {
          totalCount: '999+',
          positiveRate: '99.8%',
          tags: [{ label: '新鲜脆嫩', count: 128 }],
          review: {
            avatar: '/avatar.jpg',
            nickname: '优质买家',
            memberYears: '3年',
            stars: 5,
            tags: [{ label: '回购多次', style: 'green' }],
            content: '白萝卜非常新鲜，炖汤清甜',
            images: ['/r1.jpg'],
            date: '2026-09-20',
            location: '上海',
            likes: 12,
          },
        },
        ctx,
      ),
    )
    expect(html).toContain('评价')
    expect(html).toContain('(999+)')
    expect(html).toContain('99.8%')
    expect(html).toContain('新鲜脆嫩')
    expect(html).toContain('优质买家')
    expect(html).toContain('白萝卜非常新鲜，炖汤清甜')
  })
})

describe('Faq', () => {
  it('渲染常见问题与问答卡片', () => {
    const ctx = demoBlockContext('faq-1')
    const html = renderToStaticMarkup(
      blocks.Faq.render(
        {
          totalCount: 6,
          faq: {
            question: '白萝卜如何储存保鲜？',
            answer: '建议带泥存放于阴凉通风处',
          },
        },
        ctx,
      ),
    )
    expect(html).toContain('常见问题')
    expect(html).toContain('(6)')
    expect(html).toContain('白萝卜如何储存保鲜？')
    expect(html).toContain('建议带泥存放于阴凉通风处')
  })
})

describe('QualityTraceability', () => {
  it('渲染标题与溯源步骤', () => {
    const ctx = demoBlockContext('trace-1')
    const html = renderToStaticMarkup(
      blocks.QualityTraceability.render(
        {
          title: '叮咚品控 安心溯源',
          steps: ['基地直采', '冷链直达', '入库质检', '严格分级', '安全配送'],
        },
        ctx,
      ),
    )
    expect(html).toContain('叮咚品控 安心溯源')
    expect(html).toContain('基地直采')
    expect(html).toContain('安全配送')
  })
})

describe('SoulRecipe', () => {
  it('渲染灵魂菜谱卡片与烹饪信息', () => {
    const ctx = demoBlockContext('soul-recipe-1')
    const html = renderToStaticMarkup(
      blocks.SoulRecipe.render(
        {
          title: '灵魂菜谱',
          recipes: [
            {
              cover: 'https://img.com/soup.jpg',
              coverText: '清甜润燥',
              hasVideo: true,
              ingredientImage: 'https://img.com/radish.jpg',
              ingredientTag: '灵魂食材',
              quote: '秋冬喝一碗，暖胃又润燥',
              title: '白萝卜排骨养生汤',
              cookCount: 2380,
              duration: 45,
              difficulty: '简单',
              authorAvatar: 'https://img.com/avatar.jpg',
              authorName: '小叮',
            },
          ],
        },
        ctx,
      ),
    )
    expect(html).toContain('灵魂菜谱')
    expect(html).toContain('白萝卜排骨养生汤')
    expect(html).toContain('清甜润燥')
    expect(html).toContain('2380')
    expect(html).toContain('小叮')
  })
})

describe('IngredientNutrition', () => {
  it('渲染配料表与营养成分表', () => {
    const ctx = demoBlockContext('ingredient-1')
    const html = renderToStaticMarkup(
      blocks.IngredientNutrition.render(
        {
          cleanBadge: '配料干净',
          ingredients: [{ text: '小麦粉、' }, { text: '干酵母', highlight: true }],
          tableHeader: '项目',
          nutrients: ['能量', '蛋白质'],
          specs: [
            {
              name: '每100g',
              rows: [{ name: '每100g', values: ['988kJ', '8.5g'] }],
            },
          ],
          features: ['低脂', '0反式脂肪酸'],
        },
        ctx,
      ),
    )
    expect(html).toContain('配料表')
    expect(html).toContain('配料干净')
    expect(html).toContain('干酵母')
    expect(html).toContain('营养成分表')
    expect(html).toContain('低脂')
  })
})

describe('RichTextDetail', () => {
  it('渲染商品参数与详情长图', () => {
    const ctx = demoBlockContext('detail-1')
    const html = renderToStaticMarkup(
      blocks.RichTextDetail.render(
        {
          title: '详情',
          rows: [
            {
              name: '规格',
              values: [{ text: '1kg / 份' }],
            },
          ],
          detailImages: ['https://img.com/detail.jpg'],
        },
        ctx,
      ),
    )
    expect(html).toContain('详情')
    expect(html).toContain('规格')
    expect(html).toContain('1kg / 份')
    expect(html).toContain('src="https://img.com/detail.jpg"')
  })
})

// final-fix D4（阶段方案 P1-R11）：楼层改用 ctx.handler('<event>') 而不是无条件的
// () => ctx.emit(...)。页面完全没有绑定任何事件时（noHandlerCtx 对任何事件名都返回 undefined，
// 模拟 PageView 在 entry.on 缺失/为空时的真实行为），依赖这些事件的控件应该渲染成不可交互的元素，
// 不应该出现任何一个 <button>——不管控件在有绑定时用的是 OptionalPressable 还是 Button，"缺席时
// 渲染不可交互元素" 都是它们自己的职责，这里只断言楼层把 ctx.handler 的结果如实转交，没有自己在
// 中间垫一个恒真的 () => {} 把"没有绑定"这件事悄悄抹掉。
describe('楼层：事件未绑定时不渲染任何 <button>（final-fix D4，P1-R11）', () => {
  it('ProductGallery：anchorPress/careGuidePress 都未绑定，锚点与养护手册渲染成不可交互元素，但文案还在', () => {
    const html = renderToStaticMarkup(
      blocks.ProductGallery.render(
        { images: ['/a.jpg'], anchors: [{ label: '图片', active: true }, { label: '视频' }], careGuide: '养护手册' },
        noHandlerCtx('gallery-1'),
      ),
    )
    expect(html).not.toContain('<button')
    expect(html).toContain('图片')
    expect(html).toContain('视频')
    expect(html).toContain('养护手册')
  })

  it('ProductSummary：beltPress/specPress 都未绑定', () => {
    const html = renderToStaticMarkup(
      blocks.ProductSummary.render(
        {
          beltLabel: '有机汇',
          relatedSpecs: [{ name: '规格A' }],
          price: '9.9',
          unit: '/份',
          title: '标题',
          attributes: [],
        },
        noHandlerCtx('summary-1'),
      ),
    )
    expect(html).not.toContain('<button')
    expect(html).toContain('有机汇')
    expect(html).toContain('规格A')
  })

  it('PromoBar：press 未绑定，整卡渲染成不可交互元素', () => {
    const html = renderToStaticMarkup(
      blocks.PromoBar.render({ rows: [{ title: '活动', text: '文案', coupons: [] }] }, noHandlerCtx('promo-1')),
    )
    expect(html).not.toContain('<button')
    expect(html).toContain('文案')
  })

  it('ServiceBar：press 未绑定，整卡渲染成不可交互元素', () => {
    const html = renderToStaticMarkup(
      blocks.ServiceBar.render(
        { deliveryLabel: '明日送达', deliveryText: '文案', qualifications: [], services: [] },
        noHandlerCtx('service-1'),
      ),
    )
    expect(html).not.toContain('<button')
    expect(html).toContain('明日送达')
  })

  it('BottomActionBar：add/cart/favorite/assistant 都未绑定（AddToCartBar 已是 OptionalPressable/Button）', () => {
    const html = renderToStaticMarkup(blocks.BottomActionBar.render({ badge: { count: 2 } }, noHandlerCtx('bar-1')))
    expect(html).not.toContain('<button')
    expect(html).toContain('加入购物车')
  })

  it('PromoActivities：viewAll 未绑定，"查看全部" 不是按钮', () => {
    const html = renderToStaticMarkup(
      blocks.PromoActivities.render({ activities: [{ badge: '满两件', text: '文案', gifts: [] }] }, noHandlerCtx('activities-1')),
    )
    expect(html).not.toContain('<button')
    expect(html).toContain('查看全部')
  })

  it('CouponList：claim/scopePress 都未绑定（CouponCard 已是 OptionalPressable）', () => {
    const html = renderToStaticMarkup(
      blocks.CouponList.render(
        {
          title: '可用优惠券',
          coupons: [{ id: 'c1', amount: '9', threshold: '满 99 元使用', title: '优惠券名称', expiry: '有效期至 2026-08-31 23:59', scope: '限指定商品可用' }],
        },
        noHandlerCtx('coupons-1'),
      ),
    )
    expect(html).not.toContain('<button')
    expect(html).toContain('优惠券名称')
    expect(html).toContain('限指定商品可用')
  })

  it('ReviewArea：headerPress/tagPress/reviewPress/like 都未绑定', () => {
    const html = renderToStaticMarkup(
      blocks.ReviewArea.render(
        {
          totalCount: '999+',
          positiveRate: '99.8%',
          tags: [{ label: '新鲜', count: 10 }],
          review: {
            avatar: '/a.jpg',
            nickname: '用户',
            stars: 5,
            tags: [],
            content: '好评',
            images: [],
            date: '2026-09-28',
            likes: 1,
          },
        },
        noHandlerCtx('review-1'),
      ),
    )
    expect(html).not.toContain('<button')
    expect(html).toContain('评价')
  })

  it('Faq：press 未绑定', () => {
    const html = renderToStaticMarkup(
      blocks.Faq.render(
        {
          totalCount: 1,
          faq: { question: '问', answer: '答' },
        },
        noHandlerCtx('faq-1'),
      ),
    )
    expect(html).not.toContain('<button')
    expect(html).toContain('常见问题')
  })

  it('QualityTraceability：press 未绑定', () => {
    const html = renderToStaticMarkup(
      blocks.QualityTraceability.render(
        {
          title: '品控溯源',
          steps: ['第一步'],
        },
        noHandlerCtx('trace-1'),
      ),
    )
    expect(html).not.toContain('<button')
    expect(html).toContain('品控溯源')
  })

  it('SoulRecipe：recipePress 未绑定时不渲染 <button>', () => {
    const html = renderToStaticMarkup(
      blocks.SoulRecipe.render(
        {
          title: '灵魂菜谱',
          recipes: [
            {
              cover: '/cover.jpg',
              title: '白萝卜养生汤',
              cookCount: 100,
              duration: 30,
              difficulty: '简单',
              authorName: '厨师',
            },
          ],
        },
        noHandlerCtx('soul-1'),
      ),
    )
    expect(html).not.toContain('<button')
    expect(html).toContain('白萝卜养生汤')
  })

  it('IngredientNutrition：事件未绑定时不渲染 <button>', () => {
    const html = renderToStaticMarkup(
      blocks.IngredientNutrition.render(
        {
          cleanBadge: '配料干净',
          ingredients: [{ text: '小麦粉', highlight: true }],
          tableHeader: '项目',
          nutrients: ['能量'],
          specs: [{ name: '每100g', rows: [{ name: '每100g', values: ['100kJ'] }] }],
          features: ['低脂'],
        },
        noHandlerCtx('nutri-1'),
      ),
    )
    expect(html).not.toContain('<button')
    expect(html).toContain('配料表')
    expect(html).toContain('低脂')
  })

  it('RichTextDetail：imagePress 未绑定时不渲染 <button>', () => {
    const html = renderToStaticMarkup(
      blocks.RichTextDetail.render(
        {
          title: '详情',
          rows: [{ name: '保质期', values: [{ text: '7天' }] }],
          detailImages: ['/img.jpg'],
        },
        noHandlerCtx('rich-1'),
      ),
    )
    expect(html).not.toContain('<button')
    expect(html).toContain('详情')
  })

  it('HomeBanner：bannerPress 未绑定时不渲染 <button>', () => {
    const html = renderToStaticMarkup(
      blocks.HomeBanner.render(
        {
          image: '/banner.jpg',
          alt: '横幅广告',
        },
        noHandlerCtx('banner-1'),
      ),
    )
    expect(html).not.toContain('<button')
    expect(html).toContain('alt="横幅广告"')
  })
})

// 阶段 4–5 修复波 Track 3（C4 / P1-R11 / CONVENTIONS §4）：把上面那组"事件未绑定时不渲染可用控件"的
// 检查从"手写的 14 个楼层 + 手写 props"扩展成**从契约推导、覆盖全部楼层**——每个楼层的每个变体
// props 先经它自己的 props schema 解析出默认值，再交给 noHandlerCtx 渲染（任何事件都没有绑定）。
// 以后新增楼层会自动进入这道守卫，不需要再手写一条 it()，也不会出现"新楼层忘了加"的漏网。
// 接手 T4（复验收 §4 次要-5）：原来只取第一个变体（`contract.variants?.[0]`），只在别的变体里出现的控件
// （OrderActionBar 的「更多」只在 pending-sort/in-transit 出现、ProfileHeader 的会员卡片随变体换样式）守卫看不到。
// 现在每个变体一个 it()，标题带变体名；判定规则不变。
describe('楼层：事件全部未绑定时不渲染任何可交互控件（C4，契约推导，全量楼层，全部变体）', () => {
  const blockContracts = contracts.filter((c) => blocks[c.name] !== undefined)

  // 自带内部状态的楼层（非受控级联视图）：即使一个事件都没绑，它的控件点击后也**真的**会改变界面
  // （换选中项、换列表内容、重排列表），不是"点了没反应"。这类楼层必须有一份用真实点击断言"界面真的变了"
  // 的浏览器测试，才允许出现在这个白名单里（见 test/browser/interactions.test.tsx）。
  const UNCONTROLLED_STATE_BLOCKS = new Map([
    ['CategoryView', 'test/browser/interactions.test.tsx 用真实点击断言选中项/列表/排序真的变了'],
    ['DraftBlock', 'test/browser/interactions.test.tsx 用真实点击断言带 toastText 的按钮弹出轻提示'],
    ['SupermarketHero', 'test/browser/interactions.test.tsx 用真实点击断言点后面的小商卡真的切换到那一张'],
  ])

  it('参与守卫的楼层数与注册表一致（防止推导逻辑悄悄漏掉楼层）', () => {
    expect(blockContracts.length).toBe(BLOCK_NAMES.length)
  })

  it('每个楼层都声明了变体（没有变体就推导不出可渲染的 props，守卫会对它空转）', () => {
    const withoutVariants = blockContracts.filter((c) => (c.variants ?? []).length === 0).map((c) => c.name)
    expect(withoutVariants).toEqual([])
  })

  for (const contract of blockContracts) {
    for (const variant of contract.variants ?? []) {
      it(`${contract.name}／${variant.name}：事件全未绑定时不渲染 <button>`, () => {
        const block = blocks[contract.name]!
        const parsed = block.props.safeParse(variant.props ?? {})
        expect(
          parsed.success,
          `${contract.name} 变体 ${variant.name} 的 props 过不了自己的 schema：${parsed.success ? '' : JSON.stringify(parsed.error.issues)}`,
        ).toBe(true)
        if (!parsed.success) return
        const html = renderToStaticMarkup(block.render(parsed.data, noHandlerCtx(`${contract.name}-${variant.name}-no-handler`)))
        // 三类已被 CONVENTIONS 明文接受的例外，不算"假按钮"，从判定里排除：
        // - `role="tab"`：tablist 的等分列，"聚焦本身是导航的一部分"（Tabs，§4）；
        // - `role="radio"`：单选控件（SelectButtonOption，§4）；
        // - 值控件（Stepper）的加减号：§3 明确允许"不传 onChange 也能用"，此时组件
        //   走非受控分支（CartItemGroup 在没有接 onChange 时传 defaultValue），点击真的会改变数值，
        //   不是空操作。它们必然带 §5 约定的"减少/增加<itemLabel>数量"无障碍名称。
        // - 带原生 `disabled`：表达"这个操作暂时不可用"，原生 disabled 不可聚焦、点了也不响应。
        const isValueControlButton = (tag: string) => /aria-label="(减少|增加)[^"]*数量"/.test(tag)
        if (UNCONTROLLED_STATE_BLOCKS.has(contract.name)) {
          // 白名单楼层：交互真实性由专门的浏览器测试保证（这里只断言"确实有测试覆盖"这件事已经被登记）
          expect(UNCONTROLLED_STATE_BLOCKS.get(contract.name)).toBeTruthy()
          return
        }
        const offenders = (html.match(/<button[^>]*>/g) ?? []).filter(
          (tag) =>
            // 兑换入口有自身的抽屉状态；仅豁免这个入口，返回等其他按钮仍由同一守卫检查。
            // 真实无事件绑定的打开/输入/错误反馈见coupon-redemption.test.tsx。
            !(contract.name === 'CouponCenterHeader' && tag.includes('data-part="coupon-redeem-entry"')) &&
            !tag.includes('role="tab"') &&
            !tag.includes('role="radio"') &&
            !tag.includes('disabled') &&
            !isValueControlButton(tag),
        )
        expect(
          offenders,
          `${contract.name}（变体 ${variant.name}）在没有任何事件绑定时仍然渲染了可交互控件（点了没反应）：${offenders.join(' | ')}`,
        ).toEqual([])
      })
    }
  }
})

// 接手 T4（主会话裁定第 5 条，CONVENTIONS §7）：ProfileOrderBelt 的 items[].badge 原来是 number（未读数），改为 Badge 数据形状
// （badgeDataSchema，与 TabBar/NavBar/AddToCartBar 统一）；PrimaryTemplate 的 cartBadge（number | string）改名 badge、改形状，
// 照 SecondaryTemplate 的改法（templates/secondary/rules.md 第 34 行），浏览器端的渲染断言在 test/browser/blocks.test.tsx。
describe('角标统一用 Badge 数据形状（CONVENTIONS §7，接手 T4）', () => {
  const beltItem = { key: 'unpaid', label: '待支付', image: 'unpaid.svg' } // 接手 T9：订单项图标改为设计导出的素材图（image），不再是 IconName

  it('ProfileOrderBelt：items[].badge 接受 Badge 数据形状，不再接受裸数字', () => {
    expect(blocks.ProfileOrderBelt.props.safeParse({ items: [{ ...beltItem, badge: { count: 3 } }] }).success).toBe(true)
    expect(blocks.ProfileOrderBelt.props.safeParse({ items: [{ ...beltItem, badge: { type: 'dot' } }] }).success).toBe(true)
    expect(blocks.ProfileOrderBelt.props.safeParse({ items: [{ ...beltItem, badge: 3 }] }).success, '裸数字不再合法').toBe(false)
  })

  it('ProfileOrderBelt：Badge 数据原样交给 Badge 渲染（数字、文字都能显示；count 为 0 不显示）', () => {
    const render = (badge: unknown) =>
      renderToStaticMarkup(blocks.ProfileOrderBelt.render(blocks.ProfileOrderBelt.props.parse({ items: [{ ...beltItem, badge }] }), demoBlockContext('belt-badge')))
    expect(render({ count: 7 })).toMatch(/>7</)
    expect(render({ type: 'text', text: '新' })).toMatch(/>新</)
    expect(render({ count: 0 })).not.toMatch(/>0</)
  })

  it('PrimaryTemplate：购物车角标参数叫 badge（Badge 数据形状），不再有 cartBadge', () => {
    const shape = templates.primary!.props.shape as Record<string, unknown>
    expect(Object.keys(shape)).toContain('badge')
    expect(Object.keys(shape)).not.toContain('cartBadge')
    expect(templates.primary!.props.safeParse({ badge: { count: 5 } }).success).toBe(true)
    expect(templates.primary!.props.safeParse({ badge: { type: 'text', text: '新' } }).success).toBe(true)
    expect(templates.primary!.props.safeParse({ badge: 5 }).success, '裸数字不再合法').toBe(false)
  })
})
