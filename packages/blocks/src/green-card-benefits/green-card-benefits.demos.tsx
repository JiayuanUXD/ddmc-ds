import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { demoBlockContext } from '../define.js'
import { greenCardBenefitsBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认',
    render: () =>
      greenCardBenefitsBlock.render(
        greenCardBenefitsBlock.props.parse({
          featured: {
            id: 'vp0',
            image: placeholderImage('耙耙柑', 200, 200),
            title: '四川耙耙柑（单果180g+）约900g',
            tag: '鲜摘口感 | 无药残 | 酸甜多汁',
            memberPrice: '36.76',
            originPrice: '38.76',
          },
          vipProducts: [
            { id: 'vp1', image: placeholderImage('生菜', 160, 160), title: '生菜 约500g', tag: '鲜摘口感', memberPrice: '6.90', originPrice: '8.90' },
            { id: 'vp2', image: placeholderImage('肥牛卷', 160, 160), title: '澳洲安格斯肥牛卷 200g', tag: '无药残', memberPrice: '29.90', originPrice: '36.80' },
            { id: 'vp3', image: placeholderImage('彩椒', 160, 160), title: '红黄彩椒 400g/份', tag: '酸甜多汁', memberPrice: '9.90', originPrice: '12.90' },
          ],
          freePicks: [],
          coupons: [
            { id: 'gc1', amount: '4.6', threshold: '满55元可用', scope: '全场通用', expandable: false, claimed: false },
            { id: 'gc2', amount: '6', threshold: '满55元可用', scope: '全场通用', expandable: true, claimed: false },
            { id: 'gc3', amount: '7', threshold: '满109元可用', scope: '全场通用', expandable: true, claimed: false },
            { id: 'gc4', amount: '9', threshold: '满55元可用', scope: '全场通用', expandable: false, claimed: true },
          ],
          privileges: [
            { id: 'member-day', sectionTitle: '绿卡会员日', sectionSub: '每周二、周五提供更多低价爆品', headline: '大额神券 绿卡会员日专享', desc: '半价爆款 超多精选热卖爆款', icon: 'Calendar' },
          ],
        }),
        demoBlockContext('green-card-benefits-default'),
      ),
  },
  {
    // 空态：除主推商品外四个列表都为空（都允许为空数组）
    name: 'empty-lists',
    label: '四个列表都为空（空态）',
    render: () =>
      greenCardBenefitsBlock.render(
        greenCardBenefitsBlock.props.parse({
          featured: {
            id: 'gc-vp0',
            image: placeholderImage('耙耙柑', 200, 200),
            title: '四川耙耙柑（单果180g+）约900g',
            tag: '鲜摘口感 | 无药残 | 酸甜多汁',
            memberPrice: '36.76',
            originPrice: '38.76',
          },
          vipProducts: [],
          freePicks: [],
          coupons: [],
          privileges: [],
        }),
        demoBlockContext('green-card-benefits-empty-lists'),
      ),
  },
  {
    // 边界：只有一个专享商品（真实数据 `green-card.vipProducts` 的第一项）
    name: 'single-vip',
    label: '单个专享商品',
    render: () =>
      greenCardBenefitsBlock.render(
        greenCardBenefitsBlock.props.parse({
          featured: {
            id: 'gc-vp0',
            image: placeholderImage('耙耙柑', 200, 200),
            title: '四川耙耙柑（单果180g+）约900g',
            tag: '鲜摘口感 | 无药残 | 酸甜多汁',
            memberPrice: '36.76',
            originPrice: '38.76',
          },
          vipProducts: [
            { id: 'gc-vp1', image: placeholderImage('沙拉菜', 160, 160), title: '有机轻食沙拉菜 约500g', tag: '鲜摘口感', memberPrice: '9.90', originPrice: '12.90' },
          ],
          freePicks: [],
          coupons: [],
          privileges: [],
        }),
        demoBlockContext('green-card-benefits-single-vip'),
      ),
  },
  {
    // 多状态：没有优惠券（`coupons` 允许为空数组）
    name: 'no-coupons',
    label: '无优惠券',
    render: () =>
      greenCardBenefitsBlock.render(
        greenCardBenefitsBlock.props.parse({
          featured: {
            id: 'gc-vp0',
            image: placeholderImage('耙耙柑', 200, 200),
            title: '四川耙耙柑（单果180g+）约900g',
            tag: '鲜摘口感 | 无药残 | 酸甜多汁',
            memberPrice: '36.76',
            originPrice: '38.76',
          },
          vipProducts: [
            { id: 'gc-vp1', image: placeholderImage('沙拉菜', 160, 160), title: '有机轻食沙拉菜 约500g', tag: '鲜摘口感', memberPrice: '9.90', originPrice: '12.90' },
          ],
          freePicks: [],
          coupons: [],
          privileges: [
            { id: 'member-day', sectionTitle: '绿卡会员日', sectionSub: '每周二、周五提供更多低价爆品', headline: '大额神券 绿卡会员日专享', desc: '半价爆款 超多精选热卖爆款', icon: 'Calendar' },
          ],
        }),
        demoBlockContext('green-card-benefits-no-coupons'),
      ),
  },
]
