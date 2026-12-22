import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { couponCardContract } from '@ddmc-ds/biz/contracts'
import { blockDef } from '../define.js'

const modalGridProductSchema = z.object({
  id: z.string().meta({ label: 'ID' }),
  title: z.string().meta({ label: '标题' }),
  image: z.string().meta({ label: '图' }),
  badge: z.string().optional().meta({ label: '角标' }),
  price: z.string().meta({ label: '价' }),
})

export const homeModalCardProps = z.object({
  variant: z.enum(['campaign', 'grid', 'notice', 'coupon']).default('campaign').meta({ label: '形态' }),
  couponSkin: z.enum(['one', 'two', 'three']).default('one').meta({ label: '券弹窗皮肤' }),
  coupons: z.array(couponCardContract.props.extend({ id: z.string().meta({ label: '券 ID' }) })).default([]).meta({ label: '优惠券', description: '有效期仅传倒计时和到期时间；首页弹窗不展示限制下单或配送的时间段，限制仍由业务校验。' }),
  venueText: z.string().max(8).optional().meta({ label: '会场入口文案' }),
  foreground: z.boolean().default(true).meta({ label: '底部前景' }),
  title: z.string().meta({ label: '标题' }),
  subtitle: z.string().optional().meta({ label: '副标' }),
  paragraphs: z.array(z.string()).default([]).meta({ label: '正文' }),
  products: z.array(modalGridProductSchema).default([]).meta({ label: '商品' }),
  ctaText: z.string().default('点击查看').meta({ label: '按钮' }),
})

const ITEM_IMG = placeholderImage('商品', 180, 180)

const HOME_COUPONS = [
  {
    "id": "home-0",
    "amount": "12",
    "threshold": "满 109 元使用",
    "title": "家常食材专享券",
    "expiry": "有效期至 2026-08-31 23:59"
  },
  {
    "id": "home-1",
    "amount": "8",
    "threshold": "满 59 元使用",
    "title": "8元绿卡专项券（限品类）",
    "expiry": "有效期至 2026-08-31 23:59",
    "type": "member",
    "memberBadge": true,
    "remainingHint": "剩 3 天"
  },
  {
    "id": "home-2",
    "amount": "7",
    "threshold": "满 49 元使用",
    "title": "4元社群专享券",
    "expiry": "有效期至 2026-08-31 23:59",
    "remainingHint": "剩 3 天"
  },
  {
    "id": "home-3",
    "amount": "3",
    "threshold": "满 29 元使用",
    "title": "3元社群专享券（限品类）",
    "expiry": "有效期至 2026-12-31 23:59"
  }
]

const COUPON_VARIANTS = [
  {
    "name": "coupon-one",
    "label": "优惠券·皮肤一",
    "props": {
      "variant": "coupon",
      "couponSkin": "one",
      "title": "专属红包已到账",
      "subtitle": "用券买菜更划算"
    }
  },
  {
    "name": "coupon-two",
    "label": "优惠券·皮肤二",
    "props": {
      "variant": "coupon",
      "couponSkin": "two",
      "title": "专属红包已到账",
      "subtitle": "用券买菜更划算"
    }
  },
  {
    "name": "coupon-three",
    "label": "优惠券·皮肤三",
    "props": {
      "variant": "coupon",
      "couponSkin": "three",
      "title": "专属红包已到账",
      "subtitle": "用券买菜更划算"
    }
  }
]

export const homeModalCardDef = blockDef({
  name: 'HomeModalCard',
  label: '首页弹窗卡片',
  version: '1.0.0',
  status: 'draft',
  summary: '首页居中弹窗（大促/网格/公告）',
  source: 'packages/blocks/src/home-modal-card',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25699:19402' },
  props: homeModalCardProps,
  slots: ['content'],
  events: [
    { name: 'usePress', label: '使用优惠券', payload: z.object({ couponId: z.string().meta({ label: '券 ID' }) }) },
    { name: 'venuePress', label: '进入会场' },
    { name: 'ctaPress', label: '主按钮' },
    { name: 'productPress', label: '商品', payload: z.object({ id: z.string() }) },
  ],
  variants: [
    ...COUPON_VARIANTS.map(item => ({ ...item, props: { ...item.props, coupons: HOME_COUPONS } })),
    {
      name: 'campaign',
      label: '大促',
      props: {
        variant: 'campaign',
        title: '超级品牌周',
        subtitle: '买一赠一',
        products: [
          { id: '1', title: '鲜奶', image: ITEM_IMG, price: '12.8' },
          { id: '2', title: '蒸包', image: ITEM_IMG, price: '19.9' },
          { id: '3', title: '果饮', image: ITEM_IMG, price: '9.9' },
        ],
        ctaText: '去看看',
      },
    },
    {
      name: 'grid',
      label: '网格',
      props: {
        variant: 'grid',
        title: '春游趣野',
        products: [
          { id: '1', title: '荔枝', image: ITEM_IMG, badge: '8折', price: '38.8' },
          { id: '2', title: '蜜瓜', image: ITEM_IMG, badge: '2件惠', price: '38.8' },
          { id: '3', title: '蓝莓', image: ITEM_IMG, badge: '8折', price: '38.8' },
          { id: '4', title: '丑柑', image: ITEM_IMG, badge: '叠券', price: '38.8' },
        ],
        ctaText: '去看看',
      },
    },
    {
      name: 'notice',
      label: '公告',
      props: {
        variant: 'notice',
        title: '包装费通知',
        subtitle: '尊敬的用户：',
        paragraphs: ['7月20日起升级冷链包装，收取0.5元/单包装费。'],
        ctaText: '知道了',
      },
    },
    {
      // 空态：活动弹窗没有商品（`products` 允许为空数组）
      name: 'no-products',
      label: '无商品（空态）',
      props: { variant: 'campaign', title: '超级品牌周', subtitle: '爆款买一赠一', products: [] },
    },
    {
      // 空态：通知弹窗没有正文段落（`paragraphs` 允许为空数组）
      name: 'no-paragraphs',
      label: '无正文段落（空态）',
      props: { variant: 'notice', title: '包装费通知', subtitle: '尊敬的用户：', paragraphs: [], ctaText: '知道了' },
    },
    {
      // 多状态：不传 ctaText（可选），用契约默认的「点击查看」
      name: 'no-cta',
      label: '无按钮文案（用默认）',
      props: { variant: 'campaign', title: '超级品牌周', subtitle: '爆款买一赠一', products: [] },
    },
  ],
})

export default homeModalCardDef
