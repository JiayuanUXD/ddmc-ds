import type { Demo } from '@ddmc-ds/ui'
import type { ReactNode } from 'react'
import { demoBlockContext } from '../../define.js'
import { bottomActionBarBlock } from '../../bottom-action-bar/index.js'
import { productGalleryBlock } from '../../product-gallery/index.js'
import { productSummaryBlock } from '../../product-summary/index.js'
import { promoBarBlock } from '../../promo-bar/index.js'
import radishMain from '../../product-gallery/radish-main.jpg'
import { serviceBarBlock } from '../../service-bar/index.js'
import { secondaryTemplate } from './index.js'
import { demos as addressDemos } from '../../checkout-address-delivery/checkout-address-delivery.demos.js'
import { demos as memberCardDemos } from '../../checkout-member-card/checkout-member-card.demos.js'
import { demos as payBarDemos } from '../../checkout-pay-bar/checkout-pay-bar.demos.js'
import { demos as noticeDemos } from '../../page-notice/page-notice.demos.js'

/** default/immersive/standard 三个示例共用同一套商详首屏内容——三者只是骨架自己的 header 参数不同 */
function pdpContent(): ReactNode {
  return (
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
  )
}

const footer = bottomActionBarBlock.render({ badge: { count: 2 } }, demoBlockContext('demo-bottom-bar'))

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（沉浸式商详预览）',
    render: () => secondaryTemplate.render({ header: 'immersive', showCart: true, badge: { count: 2 }, showShare: true }, { content: pdpContent(), footer }, {}),
  },
  {
    // 与契约的 immersive 变体同名：内容与上面的 default 一致（default 本身就是沉浸式的完整示例），
    // 这里单独挂一个同名示例满足"每个变体都有一个同名示例"
    name: 'immersive',
    label: '沉浸式（商详主图场景，默认）',
    render: () => secondaryTemplate.render({ header: 'immersive', showCart: true, badge: { count: 2 }, showShare: true }, { content: pdpContent(), footer }, {}),
  },
  {
    name: 'standard',
    label: '标准（白底标题栏）',
    render: () => secondaryTemplate.render({ header: 'standard', title: '商品详情', showCart: true, badge: { count: 2 }, showShare: true }, { content: pdpContent(), footer }, {}),
  },
  {
    name: 'none',
    label: '无标题栏（首页/一级页）',
    render: () => secondaryTemplate.render({ header: 'none' }, { content: pdpContent(), footer }, {}),
  },
  {
    // 接手 T12：提单页帧 25720:188895 的页头（渐变背景 + 白色标题栏，标题 18/22/600），内容取提单页几个楼层自己的示例
    name: 'immersive-backdrop',
    label: '渐变页头（提单页，Figma 25720:188895）',
    render: () =>
      secondaryTemplate.render(
        { header: 'immersive', title: '确认订单', headerBackdrop: true },
        {
          content: (
            <>
              {noticeDemos[0]!.render()}
              {addressDemos[0]!.render()}
              {memberCardDemos[0]!.render()}
            </>
          ),
          footer: payBarDemos[0]!.render(),
        },
        {},
      ),
  },
  {
    // 空态：内容区还没有楼层时骨架的样子（标准标题栏，无底部栏）
    name: 'empty-content',
    label: '内容区为空（空态）',
    render: () => secondaryTemplate.render({ header: 'standard', title: '商品详情' }, { content: [] }, {}),
  },
  {
    // 多状态：右侧三个入口（分享、购物车、客服）同时打开，购物车带角标
    name: 'all-entries',
    label: '右侧三个入口全开（分享 / 购物车 / 客服）',
    render: () =>
      secondaryTemplate.render(
        { header: 'standard', title: '商品详情', showCart: true, badge: { count: 12 }, showShare: true, showService: true },
        { content: pdpContent(), footer },
        {},
      ),
  },
  {
    // 多状态：header=none 时状态栏用深色自适应图标（statusBarTheme 只在 header=none 时生效）
    name: 'status-bar-dark',
    label: '无标题栏 + 深色状态栏图标',
    render: () => secondaryTemplate.render({ header: 'none', statusBarTheme: 'dark' }, { content: pdpContent(), footer }, {}),
  },
]
