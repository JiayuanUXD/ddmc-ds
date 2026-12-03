import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { productComboSectionBlock } from './index.js'
import { productComboSectionDef } from './product-combo-section.contract.js'

const [single, combo] = productComboSectionDef.variants!

export const demos: Demo[] = [
  {
    name: 'single',
    label: '单品购买态（25708:151903）',
    render: () => productComboSectionBlock.render(productComboSectionBlock.props.parse(single!.props), demoBlockContext('product-combo-section-0')),
  },
  {
    name: 'combo',
    label: '搭配购买态（25708:151509）',
    render: () => productComboSectionBlock.render(productComboSectionBlock.props.parse(combo!.props), demoBlockContext('product-combo-section-1')),
  },
]
