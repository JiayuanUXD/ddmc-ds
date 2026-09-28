import { z } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'
import { productInfoListMeta } from './product-info-list.meta.js'

const productInfoValueSchema = z.object({
  text: z.string().meta({ label: '主值文本', description: '参数值主文本，如 "2022年12月01日"' }),
  remark: z.string().optional().meta({ label: '补充备注', description: '行内补充文字，自动附加全角括号，如 "时间以实物为准"' }),
  description: z.string().optional().meta({ label: '详细说明', description: '值下方的灰色说明文字' }),
})

const productInfoRowSchema = z.object({
  name: z.string().meta({ label: '参数名称', description: '左列名称，如 "生产日期"、"产地"' }),
  values: z.array(productInfoValueSchema).meta({ label: '参数值列表', description: '右列值数组，支持单值或多值' }),
})

export const productInfoListContract = defineContract({
  ...productInfoListMeta,
  label: '商品信息列表',
  layer: 'biz',
  status: 'stable',
  summary: '商品详情图文详情楼层参数列表，展示生产日期、保质期、净含量、贮存条件、产地等基础参数',
  source: 'packages/biz/src/product-info-list',
  props: z.object({
    title: z.string().default('详情').meta({ label: '标题文案', description: '列表顶部标题，默认“详情”' }),
    rows: z.array(productInfoRowSchema).meta({ label: '信息行列表', description: '商品参数行数组' }),
  }),
  variants: [
    {
      name: 'default',
      label: '默认态',
      props: {
        title: '详情',
        rows: [
          { name: '生产日期', values: [{ text: '2022年12月01日', remark: '时间以实物为准' }] },
          { name: '保质期', values: [{ text: '5天' }] },
          {
            name: '产地',
            values: [
              { text: '海口市', remark: '原料产地', description: '具体产地以实际购买商品批次为准' },
              { text: '上海市', remark: '加工产地', description: '具体产地以实际购买商品批次为准' },
            ],
          },
        ],
      },
    },
  ],
  states: [
    { name: 'default', label: '默认态' },
  ],
})
