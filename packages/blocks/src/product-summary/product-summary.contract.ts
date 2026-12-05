// 节点安全的定义数据（不含 render，不含图片导入）。参考设计稿「首屏信息区」（Figma AJikPirZmrpaP59L6Gqhnn 25708:142904）。
import { z } from 'zod'
import { blockDef } from '../define.js'

const relatedSpecSchema = z.object({
  name: z.string().meta({ label: '规格名称' }),
  image: z.string().optional().meta({ label: '规格图片', description: '不传则显示默认圆形占位图标' }),
  selected: z.boolean().optional().meta({ label: '是否选中' }),
})

const attributeSchema = z.object({
  value: z.string().meta({ label: '属性值' }),
  name: z.string().meta({ label: '属性名' }),
})

export const productSummaryProps = z.object({
  beltLabel: z.string().meta({ label: '心智腰封标签', description: '传给 biz MindBelt 的 label，如"有机汇"' }),
  relatedSpecs: z.array(relatedSpecSchema).default([]).meta({ label: '关联规格', description: '横向滚动的规格选择胶囊' }),
  price: z.string().meta({ label: '价格', description: '传给 biz Price 的 value，如"38.76"' }),
  unit: z.string().meta({ label: '单位', description: '如"/份"' }),
  extraPrice: z.string().optional().meta({ label: '附加价', description: '如"约¥33.5/500g"' }),
  badge: z.string().optional().meta({ label: '价格角标', description: '价格行右侧的营销角标文字，如"清仓"' }),
  seasonalTag: z.string().optional().meta({ label: '时令标签', description: '标题前的实心标签文字，如"时令"' }),
  title: z.string().meta({ label: '商品标题' }),
  sellingPoint: z.string().optional().meta({ label: '卖点文案' }),
  harvestDate: z.string().optional().meta({ label: '采摘信息' }),
  expiryDate: z.string().optional().meta({ label: '保质期信息' }),
  attributes: z.array(attributeSchema).default([]).meta({ label: '属性', description: '基础信息泳道，如产地/推荐理由' }),
  sincerityCard: z.string().optional().meta({ label: '真诚卡文案' }),
  sincerityCardHighlight: z.string().optional().meta({ label: '真诚卡强调片段', description: '真诚卡文案中需要绿色强调的子串' }),
})

const specPressPayload = z.object({ spec: z.string().meta({ label: '规格名称' }) })

export const productSummaryDef = blockDef({
  name: 'ProductSummary',
  label: '首屏信息区',
  version: '1.0.0',
  status: 'draft',
  summary: '商详首屏的心智腰封 + 白色信息卡：规格、价格、标题、卖点、基础信息与真诚卡',
  source: 'packages/blocks/src/product-summary',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:142904' },
  props: productSummaryProps,
  slots: ['content'],
  events: [
    { name: 'beltPress', label: '点击腰封' },
    { name: 'specPress', label: '点击规格', description: 'spec 为该规格的 name', payload: specPressPayload },
  ],
  variants: [
    {
      name: 'default',
      label: '默认（完整字段）',
      props: {
        beltLabel: '有机汇',
        relatedSpecs: [{ name: '元气绿洲0蔗糖茯苓薏米水 680g/杯', selected: true }, { name: '元气绿洲0蔗糖红豆薏米水 680g/杯' }],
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
        ],
        sincerityCard: '萝卜自然生长，个别果实会有轻微花皮',
        sincerityCardHighlight: '轻微花皮',
      },
    },
    { name: 'minimal', label: '最简（仅必填字段）', props: { beltLabel: '有机汇', price: '9.9', unit: '/份', title: '商品标题' } },
    {
      // 多状态：两个规格、选中态落在第二个（规格取商详页真实配置 `product.summary.relatedSpecs`）
      name: 'spec-selected-second',
      label: '多规格、选中第二个',
      props: {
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
    },
    {
      // 空态：基础信息与真诚卡都没有（`attributes` 为空、不传 sincerityCard）
      name: 'no-attributes',
      label: '无基础信息、无真诚卡（空态）',
      props: {
        beltLabel: '叮咚好物',
        relatedSpecs: [{ name: '元气绿洲0蔗糖茯苓薏米水 680g/杯', selected: true }],
        price: '38.76',
        unit: '/份',
        title: '有机白萝卜 500g/份',
        attributes: [],
      },
    },
    {
      // 异常：长标题 + 四条基础信息（标题取新品页真实商品 `new-arrivals.products` 第一项，属性取 `product.summary.attributes`）
      name: 'long-title',
      label: '长标题与四条基础信息（异常）',
      props: {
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
    },
  ],
})
