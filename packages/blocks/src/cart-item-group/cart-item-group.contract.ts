import { z } from 'zod'
import { blockDef } from '../define.js'

export const cartItemSchema = z.object({
  id: z.string().meta({ label: '商品 ID' }),
  title: z.string().meta({ label: '商品标题' }),
  spec: z.string().optional().meta({ label: '规格说明，如 500g/盒' }),
  image: z.string().meta({ label: '商品主图 URL' }),
  price: z.string().meta({ label: '售价，如 29.90' }),
  originPrice: z.string().optional().meta({ label: '划线原价，如 38.00' }),
  quantity: z.number().int().min(1).meta({ label: '购买数量' }),
  checked: z.boolean().meta({ label: '是否选中' }),
  benefitTag: z.string().optional().meta({ label: '利益标签，如 降价¥3' }),
})

export const expiredItemSchema = z.object({
  id: z.string().meta({ label: '商品 ID' }),
  title: z.string().meta({ label: '商品标题' }),
  image: z.string().meta({ label: '商品主图 URL' }),
  price: z.string().meta({ label: '售价' }),
  reason: z.string().meta({ label: '失效原因，如“已售罄”或“已下架”' }),
})

export const cartItemGroupProps = z.object({
  title: z.string().default('自营生鲜').meta({ label: '分组标题' }),
  items: z.array(cartItemSchema).meta({ label: '购物车在售商品列表' }),
  expiredItems: z.array(expiredItemSchema).optional().meta({ label: '失效商品列表' }),
})

export const cartItemGroupDef = blockDef({
  name: 'CartItemGroup',
  label: '购物车商品分组',
  version: '1.0.0',
  status: 'draft',
  summary: '购物车商品项卡片流，集成勾选、数量步进、规格信息及失效商品折叠清理',
  source: 'packages/blocks/src/cart-item-group',
  props: cartItemGroupProps,
  slots: ['content'],
  events: [
    {
      name: 'itemCheck',
      label: '勾选状态变更',
      payload: z.object({
        id: z.string().meta({ label: '商品 ID' }),
        checked: z.boolean().meta({ label: '是否勾选' }),
      }),
    },
    {
      name: 'itemQuantityChange',
      label: '商品数量变更',
      payload: z.object({
        id: z.string().meta({ label: '商品 ID' }),
        quantity: z.number().meta({ label: '调整后的数量' }),
      }),
    },
    {
      name: 'itemPress',
      label: '点击商品',
      payload: z.object({
        id: z.string().meta({ label: '商品 ID' }),
      }),
    },
    {
      name: 'clearExpired',
      label: '清空失效商品',
      payload: z.object({
        count: z.number().meta({ label: '清空的失效商品数' }),
      }),
    },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '常规在售列表',
      props: {
        title: '自营生鲜',
        items: [
          {
            id: 'c1',
            title: '崇明生态草莓 500g 精装盒',
            spec: '500g/盒',
            image: 'https://images.unsplash.com/photo-1464965911861-746a04b4bca6?w=300',
            price: '29.90',
            originPrice: '38.00',
            quantity: 2,
            checked: true,
            benefitTag: '直降¥8.1',
          },
          {
            id: 'c2',
            title: '日日鲜冷藏鲜牛奶 950ml',
            spec: '950ml/瓶',
            image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=300',
            price: '12.80',
            quantity: 1,
            checked: true,
          },
        ],
      },
    },
    {
      name: 'with-expired',
      label: '包含失效商品',
      props: {
        title: '自营生鲜',
        items: [
          {
            id: 'c1',
            title: '崇明生态草莓 500g 精装盒',
            spec: '500g/盒',
            image: 'https://images.unsplash.com/photo-1464965911861-746a04b4bca6?w=300',
            price: '29.90',
            quantity: 1,
            checked: false,
          },
        ],
        expiredItems: [
          {
            id: 'e1',
            title: '鲜活小龙虾 1kg 尝鲜装',
            image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300',
            price: '49.90',
            reason: '已售罄',
          },
        ],
      },
    },
  ],
})

export default cartItemGroupDef
