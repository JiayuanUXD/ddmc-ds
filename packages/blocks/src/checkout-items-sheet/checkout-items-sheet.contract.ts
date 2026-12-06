import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

const checkoutItemDetailSchema = z.object({
  id: z.string().meta({ label: '商品 ID' }),
  title: z.string().meta({ label: '商品标题' }),
  image: z.string().meta({ label: '商品图' }),
  badge: z.string().optional().meta({ label: '图片角标（如 冰鲜）' }),
  processText: z.string().optional().meta({ label: '处理方式' }),
  weightText: z.string().meta({ label: '重量说明' }),
  unitPriceText: z.string().meta({ label: '单价说明' }),
  quantityText: z.string().meta({ label: '数量说明' }),
  price: z.string().meta({ label: '实付价' }),
  originPrice: z.string().optional().meta({ label: '划线价' }),
})

export const checkoutItemsSheetProps = z.object({
  items: z.array(checkoutItemDetailSchema).meta({ label: '提单商品清单' }),
})

export const checkoutItemsSheetDef = blockDef({
  name: 'CheckoutItemsSheet',
  label: '提单商品清单面板',
  version: '1.0.0',
  status: 'draft',
  summary: '提单页点击「共N件 >」展开的商品清单半屏面板，展示每件商品的处理方式、重量、单价、数量与金额',
  source: 'packages/blocks/src/checkout-items-sheet',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25720:191187' },
  props: checkoutItemsSheetProps,
  slots: ['content'],
  events: [],
  variants: [
    {
      name: 'default',
      label: '查看商品清单（25720:191187）',
      props: {
        items: [
          {
            id: 'ci1',
            title: '元气森林气泡水 1瓶',
            image: placeholderImage('气泡水', 140, 140),
            badge: '冰鲜',
            processText: '处理方式：冰镇',
            weightText: '重量：0.4kg',
            unitPriceText: '单价：¥55.8/条',
            quantityText: '数量：1瓶',
            price: '29.70',
            originPrice: '39.70',
          },
          {
            id: 'ci2',
            title: '有机普罗旺斯番茄 400g',
            image: placeholderImage('番茄', 140, 140),
            weightText: '重量：0.4kg',
            unitPriceText: '单价：¥10.9/份',
            quantityText: '数量：1份',
            price: '10.90',
            originPrice: '13.90',
          },
          {
            id: 'ci3',
            title: '澳洲安格斯肥牛卷 200g',
            image: placeholderImage('肥牛', 140, 140),
            weightText: '重量：0.2kg',
            unitPriceText: '单价：¥29.9/份',
            quantityText: '数量：1份',
            price: '29.90',
            originPrice: '36.80',
          },
        ],
      },
    },
    {
      // 空态：没有商品（`items` 允许为空数组）
      name: 'empty',
      label: '空商品清单（空态）',
      props: { items: [] },
    },
    {
      // 边界：只有一个商品（真实数据 `checkout.itemsSheet.items` 的第一项）
      name: 'single-item',
      label: '单个商品',
      props: {
        items: [
          {
            id: 'ci1',
            title: '元气森林气泡水 1瓶',
            image: placeholderImage('气泡水', 120, 120),
            badge: '冰鲜',
            processText: '处理方式：冰镇',
            weightText: '重量：0.4kg',
            unitPriceText: '单价：¥55.8/条',
            quantityText: '数量：1瓶',
            price: '29.70',
            originPrice: '39.70',
          },
        ],
      },
    },
    {
      // 多状态：多个商品（真实数据 `checkout.itemsSheet.items` 的前两项）
      name: 'many-items',
      label: '多个商品',
      props: {
        items: [
          {
            id: 'ci1',
            title: '元气森林气泡水 1瓶',
            image: placeholderImage('气泡水', 120, 120),
            badge: '冰鲜',
            processText: '处理方式：冰镇',
            weightText: '重量：0.4kg',
            unitPriceText: '单价：¥55.8/条',
            quantityText: '数量：1瓶',
            price: '29.70',
            originPrice: '39.70',
          },
          {
            id: 'ci2',
            title: '崇明小葱 200g 现摘',
            image: placeholderImage('小葱', 120, 120),
            weightText: '重量：0.2kg',
            unitPriceText: '单价：¥3.9/把',
            quantityText: '数量：1把',
            price: '3.90',
          },
        ],
      },
    },
  ],
})

export default checkoutItemsSheetDef
