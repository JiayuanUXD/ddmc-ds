import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

const comboItemSchema = z.object({
  id: z.string().meta({ label: '商品 ID' }),
  title: z.string().meta({ label: '商品标题' }),
  image: z.string().meta({ label: '商品图' }),
  tag: z.string().optional().meta({ label: '标题前标签' }),
  benefit: z.string().optional().meta({ label: '利益点文案' }),
  sales: z.string().optional().meta({ label: '下单热度' }),
  price: z.string().meta({ label: '售价' }),
  checked: z.boolean().default(false).meta({ label: '是否勾选' }),
})

export const productComboSectionProps = z.object({
  mode: z.enum(['single', 'combo']).default('single').meta({ label: '展示模式' }),
  comboBadge: z.string().default('满3件9折').meta({ label: '搭配购买角标' }),
  price: z.string().default('3.76').meta({ label: '单品价格' }),
  title: z.string().default('有机普罗旺斯番茄 400g/份').meta({ label: '单品标题' }),
  description: z.string().default('荷兰品种，有儿时的番茄味，果肉饱满沙瓤多汁，酸甜多汁且番茄味浓郁。').meta({ label: '单品卖点描述' }),
  productionDate: z.string().default('生产：2025.06.22').meta({ label: '生产日期' }),
  specs: z
    .array(
      z.object({
        value: z.string().meta({ label: '属性值' }),
        label: z.string().meta({ label: '属性名' }),
      }),
    )
    .default([])
    .meta({ label: '单品特征胶囊' }),
  comboTip: z.string().default('仅需39.9元，可任选2件，还差1件').meta({ label: '搭配规则提示' }),
  comboItems: z.array(comboItemSchema).default([]).meta({ label: '搭配商品列表' }),
  summaryText: z.string().default('已选1件，组合价¥3.76 共减¥27.41').meta({ label: '底部组合汇总' }),
  ctaText: z.string().default('一键加购 1 件').meta({ label: '主按钮文案' }),
})

export const productComboSectionDef = blockDef({
  name: 'ProductComboSection',
  label: '商详单品与搭配购买区',
  version: '1.0.0',
  status: 'draft',
  summary: '商品详情单品/搭配购买双态切换模块，同时覆盖单品特征卡与搭配一键购齐清单',
  source: 'packages/blocks/src/product-combo-section',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:151903' },
  props: productComboSectionProps,
  slots: ['content'],
  events: [
    { name: 'switchMode', label: '切换单品/搭配购买', payload: z.object({ mode: z.enum(['single', 'combo']) }) },
    { name: 'addCombo', label: '一键加购搭配' },
  ],
  variants: [
    {
      name: 'single',
      label: '单品购买态（25708:151903）',
      props: {
        mode: 'single',
        comboBadge: '满3件9折',
        price: '3.76',
        title: '有机普罗旺斯番茄 400g/份',
        description: '荷兰品种，有儿时的番茄味，果肉饱满沙瓤多汁，酸甜多汁且番茄味浓郁。',
        productionDate: '生产：2025.06.22',
        specs: [
          { value: '河北省承德市', label: '原料产地' },
          { value: '荷兰品种', label: '推荐理由' },
          { value: '可炒可涮', label: '推荐理由' },
        ],
      },
    },
    {
      name: 'combo',
      label: '搭配购买态（25708:151509）',
      props: {
        mode: 'combo',
        comboBadge: '3件39.9元',
        comboTip: '仅需39.9元，可任选2件，还差1件',
        comboItems: [
          { id: 'cb1', title: '有机番茄 500g/份', image: placeholderImage('番茄', 160, 160), tag: '当前商品', benefit: '五星｜果肉饱满多汁', sales: '2.1万人已下单', price: '3.76', checked: true },
          { id: 'cb2', title: '有豆志柴火山涧豆腐 500g', image: placeholderImage('豆腐', 160, 160), tag: '新品', benefit: '五星｜豆香浓郁细腻', sales: '1.3万人已下单', price: '6.90', checked: false },
          { id: 'cb3', title: '春果秘鲁超大蓝莓 125g', image: placeholderImage('蓝莓', 160, 160), tag: '热卖', benefit: '五星｜脆甜爆汁', sales: '9800人已下单', price: '15.80', checked: false },
        ],
        summaryText: '已选1件，组合价¥3.76 共减¥27.41',
        ctaText: '一键加购 1 件',
      },
    },
    {
      // 空态：没有规格参数（`specs` 允许为空数组）
      name: 'no-specs',
      label: '无规格参数（空态）',
      props: {
        mode: 'single',
        price: '5.90',
        title: '云南剑川高原白萝卜 500g/份',
        description: '云南高原昼夜温差大，果肉清脆饱满、汁水清甜无辣味，生吃、清炖或煲汤皆宜。',
        productionDate: '生产：2025.06.22',
        specs: [],
      },
    },
    {
      // 多状态：组合购但没有组合商品（`comboItems` 允许为空数组）
      name: 'combo-empty-items',
      label: '组合购、无组合商品',
      props: {
        mode: 'combo',
        comboBadge: '满3件9折',
        price: '5.90',
        title: '云南剑川高原白萝卜 500g/份',
        comboTip: '仅需39.9元，可任选2件，还差1件',
        comboItems: [],
        summaryText: '已选0件，组合价¥0 共减¥0',
        ctaText: '一键加购 0 件',
      },
    },
  ],
})

export default productComboSectionDef
