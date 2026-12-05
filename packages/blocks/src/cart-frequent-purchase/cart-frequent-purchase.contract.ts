import { z } from 'zod'
import { productCardContract } from '@ddmc-ds/biz/contracts'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

const itemSchema = productCardContract.props.extend({
  id: z.string().meta({ label: '商品标识' }),
  purchaseCount: z.number().int().min(0).optional().meta({ label: '近半年购买次数' }),
  discountRate: z.number().optional().meta({ label: '折扣率，越小优惠越大' }),
})
export const cartFrequentPurchaseProps = z.object({
  variant: z.enum(['list', 'grouped']).default('list').meta({ label: '我常买展示样式', description: 'list=样式1；grouped=样式2，展示条件由算法提供，本组件不推断' }),
  products: z.array(itemSchema).meta({ label: '常买商品列表' }),
  buyNowProducts: z.array(itemSchema).default([]).meta({ label: '现在就想买商品列表' }),
  recommendations: z.array(productCardContract.props).default([]).meta({ label: '猜你喜欢商品列表' }),
  filter: z.enum(['purchase-count', 'discount', 'in-stock']).default('purchase-count').meta({ label: '样式1筛选项' }),
  ascending: z.boolean().default(false).meta({ label: '购买次数升序' }),
  expanded: z.boolean().default(false).meta({ label: '其他常买是否展开' }),
  collapsedCount: z.number().int().min(1).default(2).meta({ label: '其他常买收起展示数量' }),
})
const example = { id: 'frequent-1', image: placeholderImage('常买商品', 120, 120), title: '元气森林气泡水乳酸菌味 1瓶', price: '38.76', purchaseCount: 7, mktTags: [{ type: 'pink', text: '近半年买过7次' }, { type: 'save', text: '省1.8元' }] }
export const cartFrequentPurchaseDef = blockDef({
  name: 'CartFrequentPurchase', label: '购物车我常买', version: '1.0.0', status: 'draft',
  summary: '我常买的筛选列表与分组推荐两种展示，由外部状态或算法选择',
  source: 'packages/blocks/src/cart-frequent-purchase',
  props: cartFrequentPurchaseProps, slots: ['content'],
  events: [
    { name: 'filterChange', label: '切换常买筛选', payload: z.object({ filter: z.enum(['purchase-count', 'discount', 'in-stock']).meta({ label: '筛选项' }), ascending: z.boolean().meta({ label: '升序' }) }) },
    { name: 'expandChange', label: '展开或收起其他常买', payload: z.object({ expanded: z.boolean().meta({ label: '展开状态' }) }) },
    { name: 'cardPress', label: '查看商品', payload: z.object({ id: z.string().meta({ label: '商品标识' }) }) },
    { name: 'add', label: '加购常买商品', payload: z.object({ id: z.string().meta({ label: '商品标识' }) }) },
  ] as const,
  variants: [
    { name: 'list', label: '我常买·样式1', props: { variant: 'list', products: [example] } },
    { name: 'grouped', label: '我常买·样式2', props: { variant: 'grouped', products: [example], buyNowProducts: [example] } },
    {
      // 空态：没有常买商品（`products` 允许为空数组）
      name: 'empty',
      label: '空常买列表（空态）',
      props: { variant: 'list', products: [] },
    },
    {
      // 多状态：展开「其他常买」（真实页面 `cart` 的常买商品前两项）
      name: 'expanded',
      label: '展开其他常买',
      props: {
        variant: 'list',
        expanded: true,
        products: [
          { id: 'frequent-0', image: placeholderImage('常买商品', 120, 120), title: '元气森林气泡水乳酸菌味 1瓶', price: '38.76', unit: '/份', purchaseCount: 7, discountRate: 0.8, mktTags: [{ type: 'pink', text: '近半年买过7次' }, { type: 'save', text: '省1.8元' }] },
          { id: 'frequent-1', image: placeholderImage('常买商品', 120, 120), title: '元气森林气泡水乳酸菌味 1瓶', price: '38.76', unit: '/份', purchaseCount: 8, discountRate: 0.75, mktTags: [{ type: 'pink', text: '近半年买过7次' }, { type: 'save', text: '省1.8元' }] },
        ],
      },
    },
  ],
})
