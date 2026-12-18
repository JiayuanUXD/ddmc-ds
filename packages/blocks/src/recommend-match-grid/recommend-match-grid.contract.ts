import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

const matchItemSchema = z.object({
  id: z.string().meta({ label: '商品 ID' }),
  title: z.string().meta({ label: '商品标题' }),
  image: z.string().meta({ label: '商品图' }),
  subText: z.string().optional().meta({ label: '副文案（如 500+人一起买）' }),
  tags: z.array(z.string()).default([]).meta({ label: '标签列表（如 明日送达、特惠）' }),
  price: z.string().meta({ label: '售价' }),
  unit: z.string().default('/份').meta({ label: '单位' }),
})

export const recommendMatchGridProps = z.object({
  variant: z.enum(['match', 'addSuccess']).default('match').meta({ label: '展示形态' }),
  successTitle: z.string().default('加入购物车成功').meta({ label: '加购成功标题' }),
  successSubtitle: z.string().default('邻居们还会买这些').meta({ label: '加购成功副标题' }),
  items: z.array(matchItemSchema).meta({ label: '三列推荐商品列表' }),
  backText: z.string().default('返回上一页').meta({ label: '次按钮文案' }),
  checkoutText: z.string().default('去购物车结算').meta({ label: '主按钮文案' }),
})

export const recommendMatchGridDef = blockDef({
  name: 'RecommendMatchGrid',
  label: '推荐搭配三列网格',
  version: '1.0.0',
  status: 'draft',
  summary: '3 列商品推荐弹窗内容，同时承载分类页「最佳搭配弹窗」与商详页「加购成功弹窗」',
  source: 'packages/blocks/src/recommend-match-grid',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:152376' },
  props: recommendMatchGridProps,
  slots: ['content'],
  events: [
    { name: 'productAdd', label: '点击加购', payload: z.object({ id: z.string() }) },
    { name: 'backPress', label: '点击返回上一页' },
    { name: 'checkoutPress', label: '点击去购物车结算' },
  ],
  variants: [
    {
      name: 'match',
      label: '推荐搭配（25708:152376）',
      props: {
        variant: 'match',
        items: [
          { id: 'm1', title: '元气森林气泡水白桃味 480ml', image: placeholderImage('气泡水', 200, 200), subText: '500+人一起买', price: '5.50', unit: '/瓶' },
          { id: 'm2', title: '有机普罗旺斯番茄 400g', image: placeholderImage('番茄', 200, 200), subText: '500+人一起买', price: '10.90', unit: '/份' },
          { id: 'm3', title: '崇明有机青菜 300g', image: placeholderImage('青菜', 200, 200), subText: '500+人一起买', price: '6.80', unit: '/份' },
          { id: 'm4', title: '光明鲜牛奶 950ml', image: placeholderImage('牛奶', 200, 200), subText: '300+人一起买', price: '15.90', unit: '/盒' },
          { id: 'm5', title: '简爱0蔗糖酸奶 135g', image: placeholderImage('酸奶', 200, 200), subText: '400+人一起买', price: '12.90', unit: '/杯' },
          { id: 'm6', title: '澳洲安格斯肥牛卷 200g', image: placeholderImage('肥牛', 200, 200), subText: '600+人一起买', price: '29.90', unit: '/份' },
        ],
      },
    },
    {
      name: 'addSuccess',
      label: '商详加购成功（25708:150943）',
      props: {
        variant: 'addSuccess',
        successTitle: '加入购物车成功',
        successSubtitle: '邻居们还会买这些',
        items: [
          { id: 's1', title: '元气森林气泡水白桃味 480ml', image: placeholderImage('气泡水', 200, 200), tags: ['明日送达', '特惠'], price: '5.50', unit: '/瓶' },
          { id: 's2', title: '有机普罗旺斯番茄 400g', image: placeholderImage('番茄', 200, 200), tags: ['明日送达', '特惠'], price: '10.90', unit: '/份' },
          { id: 's3', title: '简爱0蔗糖发酵乳 4杯', image: placeholderImage('酸奶', 200, 200), tags: ['明日送达', '特惠'], price: '18.90', unit: '/组' },
          { id: 's4', title: '澳洲谷饲和牛牛肉粒 200g', image: placeholderImage('牛肉', 200, 200), tags: ['明日送达'], price: '29.90', unit: '/份' },
          { id: 's5', title: '春果秘鲁超大蓝莓 125g', image: placeholderImage('蓝莓', 200, 200), tags: ['特惠'], price: '15.80', unit: '/盒' },
          { id: 's6', title: '有机轻食沙拉菜 约500g', image: placeholderImage('沙拉', 200, 200), tags: ['明日送达'], price: '9.90', unit: '/份' },
        ],
      },
    },
    {
      // 空态：没有推荐商品（`items` 允许为空数组）
      name: 'empty',
      label: '空列表（空态）',
      props: { variant: 'match', items: [] },
    },
    {
      // 边界：只有两个商品（取分类页真实配置 `category.bestMatch` 的前两项）
      name: 'few-items',
      label: '少量商品（两项）',
      props: {
        variant: 'match',
        items: [
          { id: 'bm1', title: '元气森林气泡水白桃味 480ml', image: placeholderImage('气泡水', 200, 200), subText: '500+人一起买', price: '5.50', unit: '/瓶' },
          { id: 'bm2', title: '崇明小葱 200g 现摘', image: placeholderImage('小葱', 200, 200), subText: '500+人一起买', price: '3.90', unit: '/把' },
        ],
      },
    },
    {
      // 另一组真实数据：商详加购成功 `product.addSuccess` 的六项（文案用契约默认值）
      name: 'add-success-real',
      label: '加购成功（商详页真实数据）',
      props: {
        variant: 'addSuccess',
        items: [
          { id: 'as1', title: '元气森林气泡水白桃味 480ml', image: placeholderImage('气泡水', 200, 200), tags: ['明日送达', '特惠'], price: '5.50', unit: '/瓶' },
          { id: 'as2', title: '崇明小葱 200g 现摘', image: placeholderImage('小葱', 200, 200), tags: ['明日送达', '特惠'], price: '3.90', unit: '/把' },
          { id: 'as3', title: '海鲜捞汁（升级版本）500ml', image: placeholderImage('海鲜捞汁', 200, 200), tags: ['明日送达', '特惠'], price: '19.90', unit: '/瓶' },
          { id: 'as4', title: '叮咚自产 鲜嫩茼蒿 300g', image: placeholderImage('茼蒿', 200, 200), tags: ['明日送达'], price: '5.90', unit: '/把' },
          { id: 'as5', title: '乳山 鲜活带壳生蚝 6只', image: placeholderImage('生蚝', 200, 200), tags: ['特惠'], price: '29.90', unit: '/盒' },
          { id: 'as6', title: '智利进口 特大车厘子 500g', image: placeholderImage('车厘子', 200, 200), tags: ['明日送达'], price: '38.80', unit: '/盒' },
        ],
      },
    },
  ],
})

export default recommendMatchGridDef
