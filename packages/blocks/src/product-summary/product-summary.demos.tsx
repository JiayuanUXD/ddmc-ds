import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { productSummaryBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（完整字段）',
    render: () =>
      productSummaryBlock.render(
        {
          beltLabel: '有机汇',
          relatedSpecs: [
            { name: '元气绿洲0蔗糖茯苓薏米水 680g/杯', selected: true },
            { name: '元气绿洲0蔗糖红豆薏米水 680g/杯' },
          ],
          price: '38.76',
          unit: '/份',
          extraPrice: '约¥33.5/500g',
          badge: '清仓',
          seasonalTag: '时令',
          title: '有机白萝卜 500g/份',
          sellingPoint: '个头饱满，水分充足沉甸甸，鲜嫩脆爽带点甜',
          harvestDate: '采摘：2025.06.22 23时',
          expiryDate: '保质期至：2025.06.22',
          attributes: [
            { value: '云南省剑川县', name: '原料产地' },
            { value: '水润脆嫩', name: '推荐理由' },
            { value: '可炒可涮', name: '推荐理由' },
            { value: '可生吃', name: '推荐理由' },
          ],
          sincerityCard: '萝卜自然生长，个别果实会有轻微花皮',
          sincerityCardHighlight: '轻微花皮',
        },
        demoBlockContext('product-summary-demo'),
      ),
  },
  {
    name: 'minimal',
    label: '最简（仅必填字段）',
    render: () =>
      productSummaryBlock.render({ beltLabel: '有机汇', relatedSpecs: [], price: '9.9', unit: '/份', title: '商品标题', attributes: [] }, demoBlockContext('product-summary-minimal')),
  },
]
