// 节点安全的定义数据（不含 render）。参考设计稿「配料营养」（Figma AJikPirZmrpaP59L6Gqhnn 25708:143034）。
import { z } from 'zod'
import { blockDef } from '../define.js'

export const nutritionRowSchema = z.object({
  /** 行名（如 "每100g"、"NRV%"） */
  name: z.string().meta({ label: '行名' }),
  /** 与营养项一一对应的值 */
  values: z.array(z.string()).min(1).meta({ label: '数值列表' }),
})

export const nutritionSpecSchema = z.object({
  /** 规格名，如 "每100g"；同时是切换器上的文字 */
  name: z.string().meta({ label: '规格名称' }),
  /** 表格行：行名 + 与 营养项 一一对应的值 */
  rows: z.array(nutritionRowSchema).min(1).meta({ label: '表格行列表' }),
})

export const ingredientSegmentSchema = z.object({
  /** 配料文字分段 */
  text: z.string().meta({ label: '配料文字' }),
  /** 高亮段为绿色并带说明小图标（如「干酵母」） */
  highlight: z.boolean().optional().meta({ label: '是否高亮' }),
})

export const ingredientNutritionProps = z.object({
  cleanBadge: z.string().default('配料干净').meta({ label: '配料标识文案' }),
  /** 配料文字分段；高亮段为绿色并带说明小图标 */
  ingredients: z.array(ingredientSegmentSchema).min(1).meta({ label: '配料分段列表' }),
  /** 表头首格文字 */
  tableHeader: z.string().default('项目').meta({ label: '表头首格文字' }),
  /** 营养项（列），可用 \n 手动换行，如 "碳水\n化合物" */
  nutrients: z.array(z.string()).min(1).meta({ label: '营养项（列）' }),
  specs: z.array(nutritionSpecSchema).min(1).meta({ label: '规格列表' }),
  /** 初始选中的规格名，默认第一个 */
  currentSpec: z.string().optional().meta({ label: '当前选中规格名' }),
  features: z.array(z.string()).default([]).meta({ label: '营养特征列表' }),
})

export type NutritionRow = z.infer<typeof nutritionRowSchema>
export type NutritionSpec = z.infer<typeof nutritionSpecSchema>
export type IngredientSegment = z.infer<typeof ingredientSegmentSchema>
export type IngredientNutritionProps = z.infer<typeof ingredientNutritionProps>

export const specChangePayload = z.object({
  spec: z.string().meta({ label: '规格名称' }),
})

export const ingredientPressPayload = z.object({
  ingredient: z.string().meta({ label: '点击的配料名称' }),
})

export const ingredientNutritionDef = blockDef({
  name: 'IngredientNutrition',
  label: '配料营养',
  version: '1.0.0',
  status: 'draft',
  summary: '商详页配料与营养成分楼层：包含配料表、配料干净标识、规格切换（每100g/每份）、可横滑营养成分表及营养特征标签',
  source: 'packages/blocks/src/ingredient-nutrition',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:143034' },
  props: ingredientNutritionProps,
  slots: ['content'],
  events: [
    { name: 'specChange', label: '切换规格', payload: specChangePayload },
    { name: 'cleanBadgePress', label: '点击配料标识' },
    { name: 'infoPress', label: '点击说明' },
    { name: 'ingredientPress', label: '点击配料', payload: ingredientPressPayload },
  ],
  variants: [
    {
      name: 'default',
      label: '默认（含配料表、每100g/每份营养成分与营养特征）',
      props: {
        cleanBadge: '配料干净',
        ingredients: [
          { text: '小麦粉、水、全麦粉（添加量≥20%）、食用盐、' },
          { text: '干酵母', highlight: true },
          { text: '、维生素C。' },
        ],
        tableHeader: '项目',
        nutrients: ['能量', '蛋白质', '脂肪', '碳水\n化合物', '钠'],
        specs: [
          {
            name: '每100g',
            rows: [
              { name: '每100g', values: ['988kJ', '8.5g', '1.2g', '49.8g', '350mg'] },
              { name: 'NRV%', values: ['12%', '14%', '2%', '17%', '18%'] },
            ],
          },
          {
            name: '每份',
            rows: [
              { name: '每份', values: ['494kJ', '4.3g', '0.6g', '24.9g', '175mg'] },
              { name: 'NRV%', values: ['6%', '7%', '1%', '8%', '9%'] },
            ],
          },
        ],
        features: ['高膳食纤维', '低脂', '0反式脂肪酸'],
      },
    },
    {
      // 空态：没有营养特征（`features` 允许为空数组），其余取真实数据 `product.nutrition`
      name: 'no-features',
      label: '无营养特征（空态）',
      props: {
        cleanBadge: '配料干净',
        ingredients: [{ text: '有机白萝卜（100%）。' }],
        tableHeader: '项目',
        nutrients: ['能量', '蛋白质', '脂肪', '碳水化合物', '钠'],
        specs: [
          {
            name: '每100g',
            rows: [
              { name: '每100g', values: ['88kJ', '0.9g', '0.1g', '4.0g', '61mg'] },
              { name: 'NRV%', values: ['1%', '2%', '0%', '1%', '3%'] },
            ],
          },
        ],
        features: [],
      },
    },
    {
      // 边界：只有两个营养素（真实数据的前两项，表格列数跟着变少）
      name: 'two-nutrients',
      label: '两个营养素',
      props: {
        cleanBadge: '配料干净',
        ingredients: [{ text: '有机白萝卜（100%）。' }],
        tableHeader: '项目',
        nutrients: ['能量', '蛋白质'],
        specs: [
          {
            name: '每100g',
            rows: [
              { name: '每100g', values: ['88kJ', '0.9g'] },
              { name: 'NRV%', values: ['1%', '2%'] },
            ],
          },
        ],
        features: ['低脂', '0脂肪', '富含维生素C'],
      },
    },
    {
      // 多状态：只有一个规格（真实数据 `product.nutrition` 的每100g）
      name: 'single-spec',
      label: '单个规格（每100g）',
      props: {
        cleanBadge: '配料干净',
        ingredients: [{ text: '有机白萝卜（100%）。' }],
        tableHeader: '项目',
        nutrients: ['能量', '蛋白质', '脂肪', '碳水化合物', '钠'],
        specs: [
          {
            name: '每100g',
            rows: [
              { name: '每100g', values: ['88kJ', '0.9g', '0.1g', '4.0g', '61mg'] },
              { name: 'NRV%', values: ['1%', '2%', '0%', '1%', '3%'] },
            ],
          },
        ],
        features: ['低脂', '0脂肪', '富含维生素C'],
      },
    },
  ],
})
