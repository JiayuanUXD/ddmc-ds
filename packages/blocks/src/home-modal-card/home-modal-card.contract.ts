import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

const modalGridProductSchema = z.object({
  id: z.string().meta({ label: 'ID' }),
  title: z.string().meta({ label: '标题' }),
  image: z.string().meta({ label: '图' }),
  badge: z.string().optional().meta({ label: '角标' }),
  price: z.string().meta({ label: '价' }),
})

export const homeModalCardProps = z.object({
  variant: z.enum(['campaign', 'grid', 'notice']).default('campaign').meta({ label: '形态' }),
  title: z.string().meta({ label: '标题' }),
  subtitle: z.string().optional().meta({ label: '副标' }),
  paragraphs: z.array(z.string()).default([]).meta({ label: '正文' }),
  products: z.array(modalGridProductSchema).default([]).meta({ label: '商品' }),
  ctaText: z.string().default('点击查看').meta({ label: '按钮' }),
})

const ITEM_IMG = placeholderImage('商品', 180, 180)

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
    { name: 'ctaPress', label: '主按钮' },
    { name: 'productPress', label: '商品', payload: z.object({ id: z.string() }) },
  ],
  variants: [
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
