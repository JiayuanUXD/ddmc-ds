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
  {
    // 空态：没有规格参数（`specs` 允许为空数组）
    name: 'no-specs',
    label: '无规格参数（空态）',
    render: () =>
      productComboSectionBlock.render(
        productComboSectionBlock.props.parse({
          mode: 'single',
          price: '5.90',
          title: '云南剑川高原白萝卜 500g/份',
          description: '云南高原昼夜温差大，果肉清脆饱满、汁水清甜无辣味，生吃、清炖或煲汤皆宜。',
          productionDate: '生产：2025.06.22',
          specs: [],
        }),
        demoBlockContext('product-combo-section-no-specs'),
      ),
  },
  {
    // 多状态：组合购但没有组合商品（`comboItems` 允许为空数组）
    name: 'combo-empty-items',
    label: '组合购、无组合商品',
    render: () =>
      productComboSectionBlock.render(
        productComboSectionBlock.props.parse({
          mode: 'combo',
          comboBadge: '满3件9折',
          price: '5.90',
          title: '云南剑川高原白萝卜 500g/份',
          comboTip: '仅需39.9元，可任选2件，还差1件',
          comboItems: [],
          summaryText: '已选0件，组合价¥0 共减¥0',
          ctaText: '一键加购 0 件',
        }),
        demoBlockContext('product-combo-section-combo-empty-items'),
      ),
  },
]
