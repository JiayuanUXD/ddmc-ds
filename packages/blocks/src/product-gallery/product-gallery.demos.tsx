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
]
