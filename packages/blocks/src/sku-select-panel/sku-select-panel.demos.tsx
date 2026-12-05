import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { skuSelectPanelBlock } from './index.js'
import { skuSelectPanelDef } from './sku-select-panel.contract.js'

const defaultProps = skuSelectPanelDef.variants![0]!.props

export const demos: Demo[] = [
  {
    name: 'default',
    label: '加购规格聚合面板（25708:143940）',
    render: () => skuSelectPanelBlock.render(skuSelectPanelBlock.props.parse(defaultProps), demoBlockContext('sku-select-panel-1')),
  },
  {
    // 空态：没有规格选项（`skuOptions` 允许为空数组）
    name: 'no-sku-options',
    label: '无规格选项（空态）',
    render: () =>
      skuSelectPanelBlock.render(
        skuSelectPanelBlock.props.parse({
          title: '【日日鲜】高原脆甜白萝卜 500g',
          image: placeholderImage('白萝卜', 300, 300),
          marketingTag: '限时特惠',
          price: '5.90',
          unit: '/份',
          originPrice: '8.90',
          quantity: 1,
          skuOptions: [],
        }),
        demoBlockContext('sku-select-panel-no-sku-options'),
      ),
  },
  {
    // 边界：只有一个规格（真实数据 `product.skuSelect.skuOptions` 的第一项）
    name: 'single-sku',
    label: '单个规格',
    render: () =>
      skuSelectPanelBlock.render(
        skuSelectPanelBlock.props.parse({
          title: '【日日鲜】高原脆甜白萝卜 500g',
          image: placeholderImage('白萝卜', 300, 300),
          marketingTag: '限时特惠',
          price: '5.90',
          unit: '/份',
          originPrice: '8.90',
          quantity: 1,
          skuOptions: [{ id: 'sk1', label: '高原脆甜白萝卜 500g/份', price: '5.90', badge: '立省3元', selected: true }],
        }),
        demoBlockContext('sku-select-panel-single-sku'),
      ),
  },
  {
    // 多状态：不传 addons（可选），不显示加购项
    name: 'no-addons',
    label: '无加购项',
    render: () =>
      skuSelectPanelBlock.render(
        skuSelectPanelBlock.props.parse({
          title: '【日日鲜】高原脆甜白萝卜 500g',
          image: placeholderImage('白萝卜', 300, 300),
          marketingTag: '限时特惠',
          price: '5.90',
          unit: '/份',
          originPrice: '8.90',
          quantity: 1,
          skuOptions: [
            { id: 'sk1', label: '高原脆甜白萝卜 500g/份', price: '5.90', badge: '立省3元', selected: true },
            { id: 'sk2', label: '高原脆甜白萝卜 1000g/袋', price: '10.80' },
          ],
        }),
        demoBlockContext('sku-select-panel-no-addons'),
      ),
  },
]
