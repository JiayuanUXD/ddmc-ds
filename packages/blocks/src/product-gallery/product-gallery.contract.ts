// 节点安全的定义数据（不含 render，不含图片导入）。参考 ddds `src/blocks/商品主图区/index.tsx`。
import { z } from 'zod'
import type { BlockDef } from '../define.js'

const anchorSchema = z.object({
  label: z.string().meta({ label: '锚点文字' }),
  active: z.boolean().optional().meta({
    label: '是否选中',
    description: '选中态渲染为更深一级的胶囊；若同时提供 totalCount，选中项显示"锚点文字1/总数"',
  }),
})

export const productGalleryProps = z.object({
  images: z.array(z.string()).min(1).meta({
    label: '图片',
    description: '商品主图列表（URL）。当前只展示第一张（images[0]），其余留待后续阶段实现轮播',
  }),
  totalCount: z.number().int().optional().meta({
    label: '图片总数',
    description: '选中「图片」锚点时显示"图片1/总数"；不传则只显示锚点文字',
  }),
  anchors: z.array(anchorSchema).default([]).meta({
    label: '锚点',
    description: '主图右下角的媒体分类胶囊，如"图片""视频"',
  }),
  careGuide: z.string().optional().meta({ label: '养护手册文案' }),
})

const anchorPressPayload = z.object({ anchor: z.string().meta({ label: '锚点文字' }) })

export const productGalleryDef = {
  name: 'ProductGallery',
  label: '商品主图区',
  version: '1.0.0',
  status: 'draft',
  summary: '商详首屏顶部的商品主图，右下角带媒体分类锚点与养护手册入口',
  source: 'packages/blocks/src/product-gallery',
  figma: { file: 'An7YbG0EWIpL2ha3r1Wd0B', node: '25708:142881' },
  props: productGalleryProps,
  slots: ['content'],
  events: [
    { name: 'anchorPress', label: '点击锚点（anchor 为该锚点的 label）', payload: anchorPressPayload },
    { name: 'careGuidePress', label: '点击养护手册' },
  ],
  variants: [
    {
      name: 'default',
      label: '默认（带锚点与养护手册）',
      props: {
        images: ['radish-main.jpg'],
        totalCount: 6,
        anchors: [{ label: '图片', active: true }, { label: '视频' }],
        careGuide: '养护手册',
      },
    },
    { name: 'minimal', label: '仅主图', props: { images: ['radish-main.jpg'], anchors: [] } },
  ],
} satisfies Omit<BlockDef<typeof productGalleryProps.shape>, 'render'>
