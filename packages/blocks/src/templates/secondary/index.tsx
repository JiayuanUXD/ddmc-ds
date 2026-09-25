import { vars } from '@ddmc-ds/tokens'
import { HomeIndicator, NavBar, StatusBar } from '@ddmc-ds/ui'
import type { Demo } from '@ddmc-ds/ui'
import { defineTemplate, demoBlockContext } from '../../define.js'
import { bottomActionBarBlock } from '../../bottom-action-bar/index.js'
import { productGalleryBlock } from '../../product-gallery/index.js'
import { productSummaryBlock } from '../../product-summary/index.js'
import { promoBarBlock } from '../../promo-bar/index.js'
import radishMain from '../../product-gallery/radish-main.jpg'
import { serviceBarBlock } from '../../service-bar/index.js'
import { secondaryDef } from './secondary.contract.js'

/**
 * 返回上一页：阶段 1 的骨架契约（共享接口 C）没有给模板传 navigate/host 回调，只有浮层骨架有
 * `ctx.closeOverlay`。用浏览器原生返回作为安全默认；SSR/无 window 环境下不执行（点击事件本来就
 * 不会在服务端渲染阶段触发，这里的判断只是防御性写法）。
 */
function goBack(): void {
  if (typeof window !== 'undefined') window.history.back()
}

export const secondaryTemplate = defineTemplate({
  ...secondaryDef,
  render: (props, slots, ctx) => {
    const immersive = props.header === 'immersive'
    const navBar = (
      <NavBar
        appearance={immersive ? 'immersive' : 'standard'}
        title={props.title}
        showCart={props.showCart}
        cartBadge={props.cartBadge}
        showShare={props.showShare}
        onBack={goBack}
      />
    )
    return (
      <div
        {...ctx.markers}
        className="relative flex flex-col overflow-hidden bg-page"
        style={{ width: vars.layout.screen.width, height: vars.layout.screen.height }}
      >
        {!immersive && (
          <div className="shrink-0 bg-card">
            <StatusBar theme="dark" />
            {navBar}
          </div>
        )}
        <div className="flex-1 overflow-x-hidden overflow-y-auto" style={{ scrollbarWidth: 'none' }}>
          {slots.content}
        </div>
        {immersive && (
          <div className="absolute inset-x-0 top-0 z-sticky">
            <StatusBar theme="light" />
            {navBar}
          </div>
        )}
        {slots.footer && <div className="shrink-0 bg-card">{slots.footer}</div>}
        <HomeIndicator />
      </div>
    )
  },
})

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（沉浸式商详预览）',
    render: () =>
      secondaryTemplate.render(
        { header: 'immersive', showCart: true, cartBadge: 2, showShare: true },
        {
          content: (
            <>
              {productGalleryBlock.render(
                {
                  images: [radishMain],
                  totalCount: 6,
                  anchors: [{ label: '图片', active: true }, { label: '视频' }],
                  careGuide: '养护手册',
                },
                demoBlockContext('demo-gallery'),
              )}
              {productSummaryBlock.render(
                {
                  beltLabel: '有机汇',
                  relatedSpecs: [{ name: '元气绿洲0蔗糖茯苓薏米水 680g/杯', selected: true }],
                  price: '38.76',
                  unit: '/份',
                  extraPrice: '约¥33.5/500g',
                  badge: '清仓',
                  seasonalTag: '时令',
                  title: '有机白萝卜 500g/份',
                  sellingPoint: '个头饱满，水分充足沉甸甸，鲜嫩脆爽带点甜',
                  harvestDate: '采摘：2025.06.22 23时',
                  expiryDate: '保质期至：2025.06.22',
                  attributes: [
                    { value: '云南省剑川县', name: '原料产地' },
                    { value: '水润脆嫩', name: '推荐理由' },
                  ],
                  sincerityCard: '萝卜自然生长，个别果实会有轻微花皮',
                  sincerityCardHighlight: '轻微花皮',
                },
                demoBlockContext('demo-summary'),
              )}
              {promoBarBlock.render(
                {
                  rows: [
                    { title: '活动', badge: { label: '满折', style: 'discount' }, text: '第2件立享7.5折', coupons: [] },
                    {
                      title: '领券',
                      badge: { label: '膨胀 最高至8元', style: 'surge' },
                      coupons: [
                        { label: '满55减4', style: 'gold' },
                        { label: '满30减2', style: 'red' },
                      ],
                    },
                  ],
                },
                demoBlockContext('demo-promo'),
              )}
              {serviceBarBlock.render(
                {
                  deliveryLabel: '明日送达',
                  deliveryText: '最快明日13:00-13:30送达',
                  qualifications: ['食品安全检测报告', '质检报告'],
                  services: [
                    { label: '称重退差价', icon: 'scale' },
                    { label: '坏果必退', icon: 'shield' },
                  ],
                },
                demoBlockContext('demo-service'),
              )}
            </>
          ),
          footer: bottomActionBarBlock.render({ cartCount: 2 }, demoBlockContext('demo-bottom-bar')),
        },
        {},
      ),
  },
]
