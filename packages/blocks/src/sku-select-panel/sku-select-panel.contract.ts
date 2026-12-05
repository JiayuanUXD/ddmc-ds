import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

const skuOptionSchema = z.object({
  id: z.string().meta({ label: 'SKU 标识' }),
  label: z.string().meta({ label: '规格文案' }),
  price: z.string().meta({ label: '售价' }),
  unitHint: z.string().optional().meta({ label: '折算单价' }),
  badge: z.string().optional().meta({ label: '角标' }),
  selected: z.boolean().default(false).meta({ label: '是否选中' }),
  disabled: z.boolean().default(false).meta({ label: '是否置灰不可选' }),
})

const chipGroupSchema = z.object({
  title: z.string().meta({ label: '分组标题' }),
  note: z.string().optional().meta({ label: '右侧提示文案' }),
  options: z
    .array(
      z.object({
        label: z.string().meta({ label: '选项文案' }),
        selected: z.boolean().default(false).meta({ label: '是否选中' }),
        disabled: z.boolean().default(false).meta({ label: '是否不可选' }),
      }),
    )
    .meta({ label: '选项列表' }),
})

const addonSchema = z.object({
  id: z.string().meta({ label: '加购品 ID' }),
  title: z.string().meta({ label: '加购品标题' }),
  price: z.string().meta({ label: '加购价' }),
  image: z.string().meta({ label: '图片' }),
  qty: z.number().int().default(0).meta({ label: '当前数量' }),
  minQtyLabel: z.string().optional().meta({ label: '起购文案（如 10份起购）' }),
})

export const skuSelectPanelProps = z.object({
  title: z.string().meta({ label: '商品标题' }),
  image: z.string().meta({ label: '商品缩略图' }),
  marketingTag: z.string().optional().meta({ label: '营销标签' }),
  price: z.string().meta({ label: '售价' }),
  unit: z.string().default('/份').meta({ label: '单位' }),
  originPrice: z.string().optional().meta({ label: '划线价' }),
  quantity: z.number().int().default(1).meta({ label: '购买数量' }),
  skuOptions: z.array(skuOptionSchema).meta({ label: '商品选择列表' }),
  chipGroups: z.array(chipGroupSchema).default([]).meta({ label: '属性与处理方式分组' }),
  addons: z.array(addonSchema).default([]).meta({ label: '搭配加购配件' }),
  confirmText: z.string().default('确定').meta({ label: '底部确认按钮文案' }),
})

export const skuSelectPanelDef = blockDef({
  name: 'SkuSelectPanel',
  label: '商详加购规格面板',
  version: '1.0.0',
  status: 'draft',
  summary: '商品详情点击加购/选规格后展开的半屏聚合面板，覆盖购买数量、多规格、贮存/处理方式与配件加购',
  source: 'packages/blocks/src/sku-select-panel',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:143940' },
  props: skuSelectPanelProps,
  slots: ['content'],
  events: [
    { name: 'confirm', label: '点击确定' },
    { name: 'selectSku', label: '切换规格', payload: z.object({ id: z.string() }) },
  ],
  variants: [
    {
      name: 'default',
      label: '加购规格聚合面板（25708:143940）',
      props: {
        title: '【日日鲜】冰镇麒麟西瓜切半 约2kg',
        image: placeholderImage('西瓜', 160, 160),
        marketingTag: '限时特惠',
        price: '27.9',
        unit: '/份',
        originPrice: '40.76',
        quantity: 1,
        skuOptions: [
          { id: 's1', label: '冰镇麒麟西瓜切半 约2kg', price: '27.9', badge: '立省12元', selected: true },
          { id: 's2', label: '常温麒麟西瓜1个 4kg', price: '29.9' },
          { id: 's3', label: '常温麒麟西瓜1箱 4个', price: '99', unitHint: '¥24.75/个', disabled: true },
        ],
        chipGroups: [
          {
            title: '规格',
            options: [
              { label: '500g', selected: true },
              { label: '1000g' },
              { label: '2000g' },
              { label: '3000g', disabled: true },
            ],
          },
          {
            title: '贮存方式',
            options: [
              { label: '冰镇', selected: true },
              { label: '常温' },
              { label: '冷冻', disabled: true },
            ],
          },
          {
            title: '处理方式',
            note: '处理后失重约10%-30%',
            options: [
              { label: '不切片', selected: true },
              { label: '切片' },
              { label: '杀好（不要内脏）' },
            ],
          },
        ],
        addons: [
          { id: 'a1', title: '安买不锈钢多功能勺 1个', price: '4.9', image: placeholderImage('勺子', 96, 96), qty: 0 },
          { id: 'a2', title: '加厚保冷冰袋 2只装', price: '1.9', image: placeholderImage('冰袋', 96, 96), qty: 1 },
        ],
      },
    },
    {
      // 空态：没有规格选项（`skuOptions` 允许为空数组）
      name: 'no-sku-options',
      label: '无规格选项（空态）',
      props: {
        title: '【日日鲜】高原脆甜白萝卜 500g',
        image: placeholderImage('白萝卜', 300, 300),
        marketingTag: '限时特惠',
        price: '5.90',
        unit: '/份',
        originPrice: '8.90',
        quantity: 1,
        skuOptions: [],
      },
    },
    {
      // 边界：只有一个规格（真实数据 `product.skuSelect.skuOptions` 的第一项）
      name: 'single-sku',
      label: '单个规格',
      props: {
        title: '【日日鲜】高原脆甜白萝卜 500g',
        image: placeholderImage('白萝卜', 300, 300),
        marketingTag: '限时特惠',
        price: '5.90',
        unit: '/份',
        originPrice: '8.90',
        quantity: 1,
        skuOptions: [{ id: 'sk1', label: '高原脆甜白萝卜 500g/份', price: '5.90', badge: '立省3元', selected: true }],
      },
    },
    {
      // 多状态：不传 addons（可选），不显示加购项
      name: 'no-addons',
      label: '无加购项',
      props: {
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
      },
    },
  ],
})

export default skuSelectPanelDef
