import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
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
            placeholderImage('图文详情长图1', 750, 600),
            placeholderImage('图文详情长图2', 750, 600),
          ],
        },
        demoBlockContext('rich-text-detail-demo'),
      ),
  },
  {
    // 空态：没有详情长图（`detailImages` 允许为空数组），参数行取真实数据 `product.detail`
    name: 'no-images',
    label: '无详情长图（空态）',
    render: () =>
      richTextDetailBlock.render(
        {
          title: '详情',
          rows: [
            { name: '规格', values: [{ text: '500g / 份' }] },
            {
              name: '产地',
              values: [{ text: '云南省剑川县', description: '具体产地以实际购买商品包装批次为准' }],
            },
            { name: '储藏方法', values: [{ text: '冷藏 0-4℃ 保存' }] },
            { name: '保质期', values: [{ text: '7天', remark: '时间以实物为准' }] },
          ],
          detailImages: [],
        },
        demoBlockContext('rich-text-detail-no-images'),
      ),
  },
  {
    // 边界：只有一行参数（真实数据 `product.detail.rows` 的第一行）
    name: 'single-row',
    label: '单行参数',
    render: () =>
      richTextDetailBlock.render(
        {
          title: '详情',
          rows: [{ name: '规格', values: [{ text: '500g / 份' }] }],
          detailImages: [placeholderImage('图文详情长图', 750, 600)],
        },
        demoBlockContext('rich-text-detail-single-row'),
      ),
  },
  {
    // 多状态：带说明与备注的行（真实数据里「产地」有 description、「保质期」有 remark）
    name: 'with-remark',
    label: '带说明与备注的行',
    render: () =>
      richTextDetailBlock.render(
        {
          title: '详情',
          rows: [
            {
              name: '产地',
              values: [{ text: '云南省剑川县', description: '具体产地以实际购买商品包装批次为准' }],
            },
            { name: '保质期', values: [{ text: '7天', remark: '时间以实物为准' }] },
          ],
          detailImages: [placeholderImage('图文详情长图', 750, 600)],
        },
        demoBlockContext('rich-text-detail-with-remark'),
      ),
  },
]
