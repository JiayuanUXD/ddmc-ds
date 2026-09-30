import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

/** 订单商品列表项（来自 Figma DDMC APP UI Kits「商品卡片」component 10204:25180）。
 *
 * 阶段 4–5 修复波 §4.4：从 CartItemGroup 解耦出来的「订单专用商品项」——
 * 区别是订单列表只读、不需要勾选与数量步进器，但底部多了按钮行（通常是「加购物车」）。
 *
 * 注意与 CartItemGroup 的视觉差异：
 * - 没有左侧勾选框；
 * - 商品图固定 75×75，9px 圆角，加 0.03 黑色叠加（让退色产品照不出戏）；
 * - 下方是按钮行（加购物车按钮，30 高、Primary 绿色或 Secondary 描边）；
 * - 整张卡用 0.5px 下边线（#E6E6E6 = --color-border-default）与下方相邻卡片分隔。 */

export const orderItemSchema = z.object({
  id: z.string().meta({ label: '商品 ID' }),
  title: z.string().meta({ label: '商品标题' }),
  spec: z.string().optional().meta({ label: '规格说明，如 500g/盒' }),
  image: z.string().meta({ label: '商品主图 URL' }),
  price: z.string().meta({ label: '售价，如 29.90' }),
  originPrice: z.string().optional().meta({ label: '划线原价，如 38.00' }),
  /** 是否在底部显示「加购物车」按钮。订单详情页默认 true（ddds 里所有订单卡都有加购按钮，
   * 即使配送中也允许用户「再下一单」回购买）；如果以后做不可加购变体可以关掉 */
  showAddToCart: z.boolean().default(true).meta({ label: '是否显示底部加购按钮' }),
})

export const orderItemProps = z.object({
  items: z.array(orderItemSchema).meta({ label: '订单商品列表' }),
})

export const orderItemDef = blockDef({
  name: 'OrderItem',
  label: '订单商品项',
  version: '1.0.0',
  status: 'draft',
  summary: '订单详情专用商品列表项：不带勾选与数量步进，底部带「加购物车」按钮；按 Figma 商品卡片 10204:25180',
  source: 'packages/blocks/src/order-item',
  props: orderItemProps,
  slots: ['content'],
  events: [
    {
      name: 'addToCart',
      label: '加购按钮按下',
      payload: z.object({ id: z.string().meta({ label: '商品 ID' }) }),
    },
    {
      name: 'itemPress',
      label: '点击商品',
      payload: z.object({ id: z.string().meta({ label: '商品 ID' }) }),
    },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '常规订单商品',
      props: {
        items: [
          {
            id: 'oi1',
            title: '崇明生态草莓 500g 精装盒',
            spec: '500g/盒',
            image: placeholderImage('生态草莓', 300, 300),
            price: '29.90',
            originPrice: '38.00',
            showAddToCart: true,
          },
          {
            id: 'oi2',
            title: '日日鲜冷藏鲜牛奶 950ml',
            spec: '950ml/瓶',
            image: placeholderImage('鲜牛奶', 300, 300),
            price: '12.80',
            showAddToCart: true,
          },
        ],
      },
    },
  ],
})

export default orderItemDef