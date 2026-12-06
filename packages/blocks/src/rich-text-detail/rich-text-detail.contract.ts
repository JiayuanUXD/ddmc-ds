import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

export const productInfoValueSchema = z.object({
  /** 主值文本，如 "2022年12月01日" */
  text: z.string().meta({ label: '参数值文本' }),
  /** 行内灰色补充，自动附加全角括号，如 "时间以实物为准" → （时间以实物为准） */
  remark: z.string().optional().meta({ label: '行内补充说明' }),
  /** 值下方的灰色说明行，如 "具体产地以实际购买商品批次为准" */
  description: z.string().optional().meta({ label: '下方备注说明' }),
})

export const productInfoRowSchema = z.object({
  /** 左列参数名称，如 "生产日期" */
  name: z.string().meta({ label: '参数名称' }),
  /** 右列值列表 */
  values: z.array(productInfoValueSchema).min(1).meta({ label: '参数值列表' }),
})

export const richTextDetailProps = z.object({
  title: z.string().default('详情').meta({ label: '详情列表标题' }),
  rows: z.array(productInfoRowSchema).min(1).meta({ label: '参数行列表' }),
  /** 详情长图，按顺序通栏堆叠，宽度撑满、高度按原图比例 */
  detailImages: z.array(z.string()).default([]).meta({ label: '详情长图 URL 列表' }),
})

export const imagePressPayload = z.object({
  index: z.number().meta({ label: '点击的图片序号' }),
  url: z.string().meta({ label: '点击的图片 URL' }),
})

export const richTextDetailDef = blockDef({
  name: 'RichTextDetail',
  label: '图文详情',
  version: '1.0.0',
  status: 'draft',
  summary: '商详页图文详情楼层：上方承载商品详细信息参数列表（ProductInfoList），下方顺序通栏堆叠详情长图，支持点击大图预览',
  source: 'packages/blocks/src/rich-text-detail',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:143256' },
  props: richTextDetailProps,
  slots: ['content'],
  events: [
    { name: 'imagePress', label: '查看大图', payload: imagePressPayload },
  ],
  variants: [
    {
      name: 'default',
      label: '默认（商品参数与详情长图）',
      props: {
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
          placeholderImage('图文详情大图1', 750, 600),
          placeholderImage('图文详情大图2', 750, 600),
        ],
      },
    },
    {
      // 空态：没有详情长图（`detailImages` 允许为空数组），参数行取真实数据 `product.detail`
      name: 'no-images',
      label: '无详情长图（空态）',
      props: {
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
    },
    {
      // 边界：只有一行参数（真实数据 `product.detail.rows` 的第一行）
      name: 'single-row',
      label: '单行参数',
      props: {
        title: '详情',
        rows: [{ name: '规格', values: [{ text: '500g / 份' }] }],
        detailImages: [placeholderImage('图文详情长图', 750, 600)],
      },
    },
    {
      // 多状态：带说明与备注的行（真实数据里「产地」有 description、「保质期」有 remark）
      name: 'with-remark',
      label: '带说明与备注的行',
      props: {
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
    },
  ],
})
