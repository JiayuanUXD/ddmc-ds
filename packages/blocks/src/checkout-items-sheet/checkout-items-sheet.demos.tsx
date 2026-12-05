import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { checkoutItemsSheetBlock } from './index.js'
import { checkoutItemsSheetDef } from './checkout-items-sheet.contract.js'

const defaultProps = checkoutItemsSheetDef.variants![0]!.props

export const demos: Demo[] = [
  {
    name: 'default',
    label: '查看商品清单（25720:191187）',
    render: () => checkoutItemsSheetBlock.render(checkoutItemsSheetBlock.props.parse(defaultProps), demoBlockContext('checkout-items-sheet-1')),
  },
  {
    // 空态：没有商品（`items` 允许为空数组）
    name: 'empty',
    label: '空商品清单（空态）',
    render: () =>
      checkoutItemsSheetBlock.render(
        checkoutItemsSheetBlock.props.parse({ items: [] }),
        demoBlockContext('checkout-items-sheet-empty'),
      ),
  },
  {
    // 边界：只有一个商品（真实数据 `checkout.itemsSheet.items` 的第一项）
    name: 'single-item',
    label: '单个商品',
    render: () =>
      checkoutItemsSheetBlock.render(
        checkoutItemsSheetBlock.props.parse({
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
        }),
        demoBlockContext('checkout-items-sheet-single-item'),
      ),
  },
  {
    // 多状态：多个商品（真实数据 `checkout.itemsSheet.items` 的前两项）
    name: 'many-items',
    label: '多个商品',
    render: () =>
      checkoutItemsSheetBlock.render(
        checkoutItemsSheetBlock.props.parse({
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
        }),
        demoBlockContext('checkout-items-sheet-many-items'),
      ),
  },
]
