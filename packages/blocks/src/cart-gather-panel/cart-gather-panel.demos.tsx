import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { cartGatherPanelBlock } from './index.js'
import { cartGatherPanelDef } from './cart-gather-panel.contract.js'

const defaultProps = cartGatherPanelDef.variants![0]!.props

export const demos: Demo[] = [
  {
    name: 'default',
    label: '凑单弹窗（25708:106344）',
    render: () => cartGatherPanelBlock.render(cartGatherPanelBlock.props.parse(defaultProps), demoBlockContext('cart-gather-panel-1')),
  },
  {
    // 空态：没有页签也没有商品（两项都允许为空数组）
    name: 'empty',
    label: '空凑单面板（空态）',
    render: () =>
      cartGatherPanelBlock.render(
        cartGatherPanelBlock.props.parse({ activeTabId: 'shipping', tabs: [], items: [] }),
        demoBlockContext('cart-gather-panel-empty'),
      ),
  },
  {
    // 边界：只有一个商品（真实数据 `cart.gatherPanel.items` 的第一项）
    name: 'single-item',
    label: '单个商品',
    render: () =>
      cartGatherPanelBlock.render(
        cartGatherPanelBlock.props.parse({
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
        }),
        demoBlockContext('cart-gather-panel-single-item'),
      ),
  },
  {
    // 多状态：切到「7件8.8折」页签（真实数据 `cart.gatherPanel.tabs` 的第二项）
    name: 'discount-tab',
    label: '7件8.8折页签',
    render: () =>
      cartGatherPanelBlock.render(
        cartGatherPanelBlock.props.parse({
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
        }),
        demoBlockContext('cart-gather-panel-discount-tab'),
      ),
  },
]
