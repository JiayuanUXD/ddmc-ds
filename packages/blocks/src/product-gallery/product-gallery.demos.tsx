import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { productGalleryBlock } from './index.js'
import radishMain from './radish-main.jpg'
import radishThumbnail from './radish-thumbnail.jpg'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（带锚点与养护手册）',
    render: () =>
      productGalleryBlock.render(
        {
          images: [radishMain, radishThumbnail],
          totalCount: 6,
          anchors: [{ label: '图片', active: true }, { label: '视频' }],
          careGuide: '养护手册',
        },
        demoBlockContext('product-gallery-demo'),
      ),
  },
  {
    name: 'minimal',
    label: '仅主图（无锚点）',
    render: () => productGalleryBlock.render({ images: [radishMain], anchors: [] }, demoBlockContext('product-gallery-minimal')),
  },
  {
    // 多状态：商详页真实配置 `product.gallery` 的三个锚点（视频 / 图片 / 营养），图片选中
    name: 'three-anchors',
    label: '三个锚点（视频 / 图片 / 营养，图片选中）',
    render: () =>
      productGalleryBlock.render(
        {
          images: [radishMain],
          totalCount: 6,
          anchors: [{ label: '视频' }, { label: '图片', active: true }, { label: '营养' }],
          careGuide: '养护手册',
        },
        demoBlockContext('product-gallery-three-anchors'),
      ),
  },
  {
    // 多状态：选中态落在「视频」上，带 totalCount 时显示「视频1/6」
    name: 'video-active',
    label: '选中视频锚点（显示「视频1/6」）',
    render: () =>
      productGalleryBlock.render(
        {
          images: [radishMain],
          totalCount: 6,
          anchors: [{ label: '视频', active: true }, { label: '图片' }, { label: '营养' }],
        },
        demoBlockContext('product-gallery-video-active'),
      ),
  },
  {
    // 空态不适用：`images` 至少 1 张（见 rules.md）；这里补 minimal 的补集——无锚点、只有养护手册入口
    name: 'care-guide-only',
    label: '无锚点、仅养护手册',
    render: () =>
      productGalleryBlock.render({ images: [radishMain], anchors: [], careGuide: '养护手册' }, demoBlockContext('product-gallery-care-guide-only')),
  },
]
