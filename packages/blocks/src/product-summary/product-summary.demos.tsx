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
  {
    // 多状态：两个规格、选中态落在第二个（规格取商详页真实配置 `product.summary.relatedSpecs`）
    name: 'spec-selected-second',
    label: '多规格、选中第二个',
    render: () =>
      productSummaryBlock.render(
        {
          beltLabel: '有机汇',
          relatedSpecs: [{ name: '元气绿洲0蔗糖茯苓薏米水 680g/杯' }, { name: '元气绿洲0蔗糖红豆薏米水 680g/杯', selected: true }],
          price: '38.76',
          unit: '/份',
          title: '有机白萝卜 500g/份',
          sellingPoint: '个头饱满，水分充足沉甸甸，鲜嫩脆爽带点甜',
          attributes: [
            { value: '云南省剑川县', name: '原料产地' },
            { value: '水润脆嫩', name: '推荐理由' },
          ],
        },
        demoBlockContext('product-summary-spec-selected-second'),
      ),
  },
  {
    // 空态：基础信息与真诚卡都没有（`attributes` 为空、不传 sincerityCard）
    name: 'no-attributes',
    label: '无基础信息、无真诚卡（空态）',
    render: () =>
      productSummaryBlock.render(
        {
          beltLabel: '叮咚好物',
          relatedSpecs: [{ name: '元气绿洲0蔗糖茯苓薏米水 680g/杯', selected: true }],
          price: '38.76',
          unit: '/份',
          title: '有机白萝卜 500g/份',
          attributes: [],
        },
        demoBlockContext('product-summary-no-attributes'),
      ),
  },
  {
    // 异常：长标题 + 四条基础信息（标题取新品页真实商品 `new-arrivals.products` 第一项，属性取 `product.summary.attributes`）
    name: 'long-title',
    label: '长标题与四条基础信息（异常）',
    render: () =>
      productSummaryBlock.render(
        {
          beltLabel: '有机汇',
          price: '12.80',
          unit: '/盒',
          title: '叮咚V5有机A2β-酪蛋白4.0鲜牛奶 950mL/盒',
          sellingPoint: '原生高钙｜A2蛋白易吸收',
          relatedSpecs: [],
          attributes: [
            { value: '云南省剑川县', name: '原料产地' },
            { value: '水润脆嫩', name: '推荐理由' },
            { value: '可炒可涮', name: '推荐理由' },
            { value: '可生吃', name: '推荐理由' },
          ],
        },
        demoBlockContext('product-summary-long-title'),
      ),
  },
]
