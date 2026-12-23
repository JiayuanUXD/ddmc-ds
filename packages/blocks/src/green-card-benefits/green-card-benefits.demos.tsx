import gcAsset0 from '../../../../content/assets/green-card/orange.png'
import gcAsset1 from '../../../../content/assets/green-card/lettuce.png'
import gcAsset2 from '../../../../content/assets/green-card/beef.png'
import gcAsset3 from '../../../../content/assets/green-card/peppers.png'
import gcAsset4 from '../../../../content/assets/green-card/card.png'
import gcAsset5 from '../../../../content/assets/green-card/juice.png'
import gcAsset6 from '../../../../content/assets/green-card/oil.png'
import gcAsset7 from '../../../../content/assets/green-card/cod.png'
import gcAsset8 from '../../../../content/assets/green-card/calendar.png'
import gcAsset9 from '../../../../content/assets/green-card/delivery.png'
import gcAsset10 from '../../../../content/assets/green-card/support.png'
import gcAsset11 from '../../../../content/assets/green-card/coffee.png'
import gcAsset12 from '../../../../content/assets/green-card/berry.png'
import gcAsset13 from '../../../../content/assets/green-card/wine.png'
import gcAsset14 from '../../../../content/assets/green-card/tasting.png'
import gcAsset15 from '../../../../content/assets/green-card/study.png'
import gcAsset16 from '../../../../content/assets/green-card/goods.png'
import gcAsset17 from '../../../../content/assets/green-card/packet.png'
import gcAsset18 from '../../../../content/assets/product-reviews/avatar-strawberry.jpg'
import gcAsset19 from '../../../../content/assets/green-card/avatar.png'
import gcAsset20 from '../../../../content/assets/profile/profile/avatar.png'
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
            id: 'gc-vp0',
            count: 1,
            image: gcAsset0,
            title: '四川耙耙柑（单果180g+）约900g',
            tag: '鲜摘口感 | 无药残 | 酸甜多汁',
            memberPrice: '36.76',
            originPrice: '38.76',
            chilled: true,
          },
          vipProducts: [
            {
              id: 'gc-vp1',
              image: gcAsset1,
              title: '生菜 约500g',
              tag: '鲜摘口感',
              memberPrice: '36.76',
              originPrice: '38.76',
              chilled: false,
              count: 0,
            },
            {
              id: 'gc-vp2',
              image: gcAsset2,
              title: '澳洲安格斯肥牛卷200g',
              tag: '无药残',
              memberPrice: '36.76',
              originPrice: '38.76',
              chilled: true,
              count: 1,
            },
            {
              id: 'gc-vp3',
              image: gcAsset3,
              title: '红黄彩椒 400g/份',
              tag: '酸甜多汁',
              memberPrice: '36.76',
              originPrice: '38.76',
              chilled: true,
              count: 100,
            },
          ],
          freePicks: [
            {
              id: 'card',
              title: '商品标题商品标题商品标题',
              image: gcAsset4,
              originPrice: '9.90',
            },
            {
              id: 'beef',
              title: '澳洲安格斯肥牛卷200g',
              image: gcAsset2,
              originPrice: '9.90',
            },
            {
              id: 'peppers',
              title: '红黄彩椒 400g/份',
              image: gcAsset3,
              originPrice: '9.90',
            },
            {
              id: 'lettuce',
              title: '生菜 约500g',
              image: gcAsset1,
              originPrice: '9.90',
            },
            {
              id: 'juice',
              title: '控时控味小青柠复合果汁 500ml',
              image: gcAsset5,
              originPrice: '9.90',
            },
            {
              id: 'oil',
              title: '有机山茶花油 500ml',
              image: gcAsset6,
              originPrice: '9.90',
            },
            {
              id: 'cod',
              title: '北极鳕颈肉200g',
              image: gcAsset7,
              originPrice: '9.90',
              soldOut: true,
            },
            {
              id: 'orange',
              title: '四川耙耙柑约900g',
              image: gcAsset0,
              originPrice: '9.90',
            },
          ],
          coupons: [
            {
              id: 'gc-c1',
              amount: '4',
              threshold: '满55元可用',
              scope: '全场通用',
              expandable: true,
            },
            {
              id: 'gc-c2',
              amount: '6',
              threshold: '满89元可用',
              scope: '全场通用',
              expandable: false,
            },
            {
              id: 'gc-c3',
              amount: '7',
              threshold: '满109元可用',
              scope: '全场通用',
              expandable: true,
            },
            {
              id: 'gc-c4',
              amount: '9',
              threshold: '满109元可用',
              scope: '限思念品牌指定',
              expandable: false,
            },
            {
              id: 'gc-c5',
              amount: '5',
              threshold: '满69元可用',
              scope: '全场通用',
              expandable: false,
            },
            {
              id: 'gc-c6',
              amount: '8',
              threshold: '满99元可用',
              scope: '全场通用',
              expandable: false,
            },
            {
              id: 'gc-c7',
              amount: '10',
              threshold: '满129元可用',
              scope: '全场通用',
              expandable: false,
            },
          ],
          privileges: [
            {
              id: 'member-day',
              sectionTitle: '绿卡会员日',
              sectionSub: '每周二、周五提供更多低价爆品',
              headline: '大额神券 绿卡会员日专享',
              desc: '半价爆款 超多精选热卖爆款',
              icon: 'Calendar',
              art: gcAsset8,
            },
            {
              id: 'free-delivery',
              sectionTitle: '免配送费',
              sectionSub: '5元基础配送券×6，每日可使用1次',
              headline: '本月已享受 4次（共6次）',
              desc: '下单自动抵扣，无需领取',
              icon: 'Delivery',
              art: gcAsset9,
            },
            {
              id: 'vip-service',
              sectionTitle: '专属客服',
              sectionSub: '专线优先处理，服务优质更贴心',
              headline: '您当前享受专属星级客服接待',
              desc: '预计24小时内处理完结',
              icon: 'Headphones',
              art: gcAsset10,
            },
          ],
          trials: [
            {
              id: 'coffee',
              title: '永璞浓缩咖啡液25g*1条',
              image: gcAsset11,
              originPrice: '9.90',
              buttonText: '0元尝鲜',
            },
            {
              id: 'berry',
              title: '秘鲁超大蓝莓125g',
              image: gcAsset12,
              originPrice: '9.90',
              buttonText: '0元尝鲜',
            },
            {
              id: 'wine',
              title: '奔富红葡萄酒500ml/瓶',
              image: gcAsset13,
              originPrice: '9.90',
              buttonText: '0元尝鲜',
              soldOut: true,
            },
            {
              id: 'juice',
              title: '小青柠汁 500ml',
              image: gcAsset5,
              originPrice: '9.90',
              buttonText: '0元尝鲜',
            },
          ],
          artwork: {
            tasting: gcAsset14,
            study: gcAsset15,
            goods: gcAsset16,
            packet: gcAsset17,
            viewers: [gcAsset18, gcAsset19, gcAsset20],
          },
          membership: 'member',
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
            {
              id: 'gc-vp1',
              image: placeholderImage('沙拉菜', 160, 160),
              title: '有机轻食沙拉菜 约500g',
              tag: '鲜摘口感',
              memberPrice: '9.90',
              originPrice: '12.90',
            },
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
            {
              id: 'gc-vp1',
              image: placeholderImage('沙拉菜', 160, 160),
              title: '有机轻食沙拉菜 约500g',
              tag: '鲜摘口感',
              memberPrice: '9.90',
              originPrice: '12.90',
            },
          ],
          freePicks: [],
          coupons: [],
          privileges: [
            {
              id: 'member-day',
              sectionTitle: '绿卡会员日',
              sectionSub: '每周二、周五提供更多低价爆品',
              headline: '大额神券 绿卡会员日专享',
              desc: '半价爆款 超多精选热卖爆款',
              icon: 'Calendar',
            },
          ],
        }),
        demoBlockContext('green-card-benefits-no-coupons'),
      ),
  },
]
