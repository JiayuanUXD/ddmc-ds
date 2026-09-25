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

export const secondaryTemplate = defineTemplate({
  ...secondaryDef,
  render: (props, slots, ctx) => {
    const immersive = props.header === 'immersive'
    // 不传 onBack：阶段 1 的骨架契约（共享接口 C）没有给模板传 navigate/host 回调，页面配置也没有
    // "返回上一页"这个动作可挂（TemplateDef 本来就没有 events/ctx.emit，只有浮层骨架有
    // ctx.closeOverlay）。曾经用 window.history.back() 冒充一个真正接了线的返回按钮——单文件导出/
    // 预览环境里通常没有可退回的浏览历史，点了也不会有可见效果，是一个看起来能点、其实是空操作的
    // 假交互（P1-R11）。不传 onBack 后 NavBar 自己会把返回图标渲染成不可交互的 span（视觉不变），
    // 等后续阶段真的有"返回"这个页面级动作时再接上（见
    // packages/ui/src/pressable/rules.md 的规则 b）。
    const navBar = (
      <NavBar
        appearance={immersive ? 'immersive' : 'standard'}
        title={props.title}
        showCart={props.showCart}
        cartBadge={props.cartBadge}
        showShare={props.showShare}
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
