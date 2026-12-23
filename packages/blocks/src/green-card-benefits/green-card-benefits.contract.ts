import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

const vipProductSchema = z.object({
  id: z.string().meta({ label: '商品 ID' }),
  image: z.string().meta({ label: '商品图 URL' }),
  title: z.string().meta({ label: '商品标题' }),
  count: z.number().int().nonnegative().optional().meta({ label: '已加购件数' }),
  chilled: z.boolean().optional().meta({ label: '是否冷鲜' }),
  tag: z.string().optional().meta({ label: '卖点文案' }),
  memberPrice: z.string().meta({ label: '绿卡专享价' }),
  originPrice: z.string().meta({ label: '原价' }),
})

const freePickSchema = z.object({
  id: z.string().meta({ label: '领菜商品 ID' }),
  image: z.string().meta({ label: '商品图 URL' }),
  title: z.string().meta({ label: '商品标题' }),
  originPrice: z.string().meta({ label: '参考价' }),
  soldOut: z.boolean().optional().meta({ label: '是否领完' }),
  buttonText: z.string().default('0元领').meta({ label: '按钮文案' }),
})

const vipCouponSchema = z.object({
  id: z.string().meta({ label: '券 ID' }),
  amount: z.string().meta({ label: '面额' }),
  threshold: z.string().meta({ label: '使用门槛' }),
  scope: z.string().meta({ label: '适用范围' }),
  expandable: z.boolean().default(false).meta({ label: '可膨胀角标' }),
  claimed: z.boolean().default(false).meta({ label: '是否已领取' }),
})

const privilegeBannerSchema = z.object({
  id: z.string().meta({ label: '特权 ID' }),
  art: z.string().optional().meta({ label: '特权卡配图' }),
  sectionTitle: z.string().meta({ label: '楼层标题' }),
  sectionSub: z.string().meta({ label: '楼层副标题' }),
  headline: z.string().meta({ label: '卡内主文案' }),
  desc: z.string().meta({ label: '卡内补充说明' }),
  icon: z.enum(['Calendar', 'Delivery', 'Headphones']).meta({ label: '右侧图标' }),
})

export const greenCardBenefitsProps = z.object({
  membership: z.enum(['guest', 'member', 'expired']).optional().meta({ label: '会员状态' }),
  artwork: z.object({
    viewers: z.array(z.string()).optional().meta({label:'会员日围观头像'}),
    tasting: z.string().meta({ label: '免费尝鲜横幅' }),
    study: z.string().meta({ label: '游学活动封面' }),
    goods: z.string().meta({ label: '福利券商品图' }),
    packet: z.string().meta({ label: '红包配图' }),
  }).optional().meta({ label: '活动和福利券配图' }),
  trials: z.array(freePickSchema).optional().meta({ label: '新品尝鲜' }),
  featured: vipProductSchema.meta({ label: '为您精选主推商品' }),
  vipProducts: z.array(vipProductSchema).meta({ label: '三列绿卡专享商品' }),
  freePicks: z.array(freePickSchema).meta({ label: '免费领菜商品' }),
  coupons: z.array(vipCouponSchema).meta({ label: '绿卡专享券列表' }),
  privileges: z.array(privilegeBannerSchema).meta({ label: '会员日/免配送/专属客服特权卡' }),
})

export const greenCardBenefitsDef = blockDef({
  name: 'GreenCardBenefits',
  label: '绿卡会员权益大厅',
  version: '1.0.0',
  status: 'draft',
  summary: '绿卡会员页主体模块，聚合绿卡专享价、免费领菜、绿卡专享券以及会员日/免配送费/专属客服特权卡',
  source: 'packages/blocks/src/green-card-benefits',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25699:43007' },
  props: greenCardBenefitsProps,
  slots: ['content'],
  events: [
    { name: 'lifeClaim', label: '领取生活特权' },
    { name: 'trialPress', label: '报名新品尝鲜' },
    { name: 'enroll', label: '开通绿卡会员' },
    { name: 'productAdd', label: '加购绿卡专享商品', payload: z.object({ id: z.string() }) },
    { name: 'viewAllVip', label: '点击查看全部绿卡价商品' },
    { name: 'freePickPress', label: '点击0元领菜', payload: z.object({ id: z.string() }) },
    { name: 'couponClaim', label: '领取绿卡专享券', payload: z.object({ id: z.string() }) },
    { name: 'privilegePress', label: '点击特权卡片', payload: z.object({ id: z.string() }) },
  ],
  variants: [
    {
      name: 'default',
      label: '默认',
      props: {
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
      },
    },
    {
      // 空态：除主推商品外四个列表都为空（都允许为空数组）
      name: 'empty-lists',
      label: '四个列表都为空（空态）',
      props: { featured: { id: 'gc-vp0', image: placeholderImage('耙耙柑', 200, 200), title: '四川耙耙柑（单果180g+）约900g', tag: '鲜摘口感 | 无药残 | 酸甜多汁', memberPrice: '36.76', originPrice: '38.76' }, vipProducts: [], freePicks: [], coupons: [], privileges: [] },
    },
    {
      // 边界：只有一个专享商品（真实数据 `green-card.vipProducts` 的第一项）
      name: 'single-vip',
      label: '单个专享商品',
      props: { featured: { id: 'gc-vp0', image: placeholderImage('耙耙柑', 200, 200), title: '四川耙耙柑（单果180g+）约900g', tag: '鲜摘口感 | 无药残 | 酸甜多汁', memberPrice: '36.76', originPrice: '38.76' }, vipProducts: [{ id: 'gc-vp1', image: placeholderImage('沙拉菜', 160, 160), title: '有机轻食沙拉菜 约500g', tag: '鲜摘口感', memberPrice: '9.90', originPrice: '12.90' }], freePicks: [], coupons: [], privileges: [] },
    },
    {
      // 多状态：没有优惠券（`coupons` 允许为空数组）
      name: 'no-coupons',
      label: '无优惠券',
      props: { featured: { id: 'gc-vp0', image: placeholderImage('耙耙柑', 200, 200), title: '四川耙耙柑（单果180g+）约900g', tag: '鲜摘口感 | 无药残 | 酸甜多汁', memberPrice: '36.76', originPrice: '38.76' }, vipProducts: [{ id: 'gc-vp1', image: placeholderImage('沙拉菜', 160, 160), title: '有机轻食沙拉菜 约500g', tag: '鲜摘口感', memberPrice: '9.90', originPrice: '12.90' }], freePicks: [], coupons: [], privileges: [{ id: 'member-day', sectionTitle: '绿卡会员日', sectionSub: '每周二、周五提供更多低价爆品', headline: '大额神券 绿卡会员日专享', desc: '半价爆款 超多精选热卖爆款', icon: 'Calendar' }] },
    },
  ],
})
