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
]
