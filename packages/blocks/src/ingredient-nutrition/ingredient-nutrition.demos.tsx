import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { ingredientNutritionBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（含配料表、每100g/每份营养成分与营养特征）',
    render: () =>
      ingredientNutritionBlock.render(
        {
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
        demoBlockContext('ingredient-nutrition-demo'),
      ),
  },
  {
    // 空态：没有营养特征（`features` 允许为空数组），其余取真实数据 `product.nutrition`
    name: 'no-features',
    label: '无营养特征（空态）',
    render: () =>
      ingredientNutritionBlock.render(
        {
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
        demoBlockContext('ingredient-nutrition-no-features'),
      ),
  },
  {
    // 边界：只有两个营养素（真实数据的前两项，表格列数跟着变少）
    name: 'two-nutrients',
    label: '两个营养素',
    render: () =>
      ingredientNutritionBlock.render(
        {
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
        demoBlockContext('ingredient-nutrition-two-nutrients'),
      ),
  },
  {
    // 多状态：只有一个规格（真实数据 `product.nutrition` 的每100g）
    name: 'single-spec',
    label: '单个规格（每100g）',
    render: () =>
      ingredientNutritionBlock.render(
        {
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
        demoBlockContext('ingredient-nutrition-single-spec'),
      ),
  },
]
