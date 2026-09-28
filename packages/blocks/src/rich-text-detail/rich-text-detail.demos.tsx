import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { richTextDetailBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（商品参数与详情长图）',
    render: () =>
      richTextDetailBlock.render(
        {
          title: '详情',
          rows: [
            {
              name: '规格',
              values: [{ text: '1kg / 份' }],
            },
            {
              name: '产地',
              values: [
                {
                  text: '山东省青岛市',
                  description: '具体产地以实际购买商品包装批次为准',
                },
              ],
            },
            {
              name: '储藏方法',
              values: [{ text: '冷藏 0-4℃ 保存' }],
            },
            {
              name: '保质期',
              values: [{ text: '7天', remark: '时间以实物为准' }],
            },
          ],
          detailImages: [
            'https://images.unsplash.com/photo-1610348725531-843dff563e2c?w=750',
            'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=750',
          ],
        },
        demoBlockContext('rich-text-detail-demo'),
      ),
  },
]
