import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

export const cartGatherPanelProps = z.object({
  tabs: z
    .array(
      z.object({
        id: z.string().meta({ label: '凑单页签 ID' }),
        title: z.string().meta({ label: '页签主标题' }),
        subtitle: z.string().meta({ label: '页签副文案' }),
      }),
    )
    .meta({ label: '顶部凑单页签' }),
  activeTabId: z.string().default('shipping').meta({ label: '当前选中页签 ID' }),
  items: z
    .array(
      z.object({
        id: z.string().meta({ label: '商品 ID' }),
        title: z.string().meta({ label: '商品标题' }),
        image: z.string().meta({ label: '商品图' }),
        benefit: z.string().meta({ label: '利益点文案' }),
        tags: z.array(z.string()).default([]).meta({ label: '活动标签' }),
        price: z.string().meta({ label: '售价' }),
        unit: z.string().default('/份').meta({ label: '单位' }),
      }),
    )
    .meta({ label: '凑单商品列表' }),
})

export const cartGatherPanelDef = blockDef({
  name: 'CartGatherPanel',
  label: '购物车凑单面板',
  version: '1.0.0',
  status: 'draft',
  summary: '购物车凑单半屏弹窗正文，顶部展示配送费/满折/满减券三类凑单目标，下方为单列凑单商品加购列表',
  source: 'packages/blocks/src/cart-gather-panel',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:106344' },
  props: cartGatherPanelProps,
  slots: ['content'],
  events: [
    { name: 'addProduct', label: '点击加购凑单品', payload: z.object({ id: z.string() }) },
  ],
  variants: [
    {
      name: 'default',
      label: '凑单弹窗（25708:106344）',
      props: {
        activeTabId: 'shipping',
        tabs: [
          { id: 'shipping', title: '配送费', subtitle: '已免基础配送费' },
          { id: 'discount', title: '7件8.8折', subtitle: '还差3件' },
          { id: 'coupon', title: '满50减50', subtitle: '还差3件' },
        ],
        items: [
          { id: 'cg1', title: '生菜 约500g', image: placeholderImage('生菜', 140, 140), benefit: '五星｜脆嫩清甜', tags: ['明日送达', '2件8.5折'], price: '6.90', unit: '/份' },
          { id: 'cg2', title: '澳洲安格斯肥牛卷 200g', image: placeholderImage('肥牛', 140, 140), benefit: '五星｜肥瘦相间', tags: ['特惠'], price: '29.90', unit: '/份' },
          { id: 'cg3', title: '红黄彩椒 400g/份', image: placeholderImage('彩椒', 140, 140), benefit: '五星｜果肉厚实', tags: ['2件8.5折'], price: '9.90', unit: '/份' },
        ],
      },
    },
    {
      // 空态：没有页签也没有商品（两项都允许为空数组）
      name: 'empty',
      label: '空凑单面板（空态）',
      props: { activeTabId: 'shipping', tabs: [], items: [] },
    },
    {
      // 边界：只有一个商品（真实数据 `cart.gatherPanel.items` 的第一项）
      name: 'single-item',
      label: '单个商品',
      props: {
        activeTabId: 'shipping',
        tabs: [{ id: 'shipping', title: '配送费', subtitle: '已免基础配送费' }],
        items: [
          {
            id: 'cg1',
            title: '元气森林气泡水乳酸菌味 1瓶',
            image: placeholderImage('气泡水', 120, 120),
            benefit: '五星｜0糖0脂气泡绵密',
            tags: ['明日送达', '2件8.5折'],
            price: '8.90',
            unit: '/份',
          },
        ],
      },
    },
    {
      // 多状态：切到「7件8.8折」页签（真实数据 `cart.gatherPanel.tabs` 的第二项）
      name: 'discount-tab',
      label: '7件8.8折页签',
      props: {
        activeTabId: 'discount',
        tabs: [
          { id: 'shipping', title: '配送费', subtitle: '已免基础配送费' },
          { id: 'discount', title: '7件8.8折', subtitle: '还差3件' },
        ],
        items: [
          {
            id: 'cg1',
            title: '元气森林气泡水乳酸菌味 1瓶',
            image: placeholderImage('气泡水', 120, 120),
            benefit: '五星｜0糖0脂气泡绵密',
            tags: ['明日送达', '2件8.5折'],
            price: '8.90',
            unit: '/份',
          },
        ],
      },
    },
  ],
})

export default cartGatherPanelDef
