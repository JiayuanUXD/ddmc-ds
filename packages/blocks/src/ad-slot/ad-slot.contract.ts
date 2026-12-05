import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

/** 广告位（接手 T13 新建）：Figma AJikPirZmrpaP59L6Gqhnn 订单详情帧 25708:175995 的「广告位」实例 25708:176020（组件 10079:53892）——
 * 白卡里一张整宽广告图。帧里的图片层 I25708:176020;1:19787 是 visible=false，只剩浅灰「叮咚买菜」字标，是占位广告，没有真实素材。 */
export const adSlotProps = z.object({
  image: z.string().optional().meta({ label: '广告图 URL（卡片高 75，图片 cover 铺满；帧里宽高比 372:75）；不传用帧里的占位图（25708:176020 整块导出）' }),
  alt: z.string().default('广告').meta({ label: '广告图的替代文字，也是整卡入口的无障碍名称，默认「广告」' }),
})

export const adSlotDef = blockDef({
  name: 'AdSlot',
  label: '广告位',
  version: '1.0.0',
  status: 'draft',
  summary: '内容列里的一张整宽广告图（白底 r=12 裁切），整卡可点；按 Figma 广告位 10079:53892（订单详情帧实例 25708:176020，占位图）',
  source: 'packages/blocks/src/ad-slot',
  props: adSlotProps,
  slots: ['content'],
  events: [{ name: 'press', label: '点广告', description: '帧里没有去向设计（Q7）；订单详情页不绑定' }] as const,
  variants: [
    { name: 'default', label: '占位广告（订单详情帧 25708:176020）', props: {} },
    {
      // 多状态：带广告图与 alt（真实页面 `order-detail` 不传任何 props，示例用占位图）
      name: 'with-image',
      label: '带广告图与 alt',
      props: { image: placeholderImage('广告位', 750, 160), alt: '生鲜特惠广告位' },
    },
    {
      // 多状态：带广告图但不传 alt（用契约默认的「广告」）
      name: 'image-no-alt',
      label: '带图、无 alt',
      props: { image: placeholderImage('广告位', 750, 160) },
    },
    {
      // 空态：只传 alt、不传 image（image 可选）
      name: 'alt-only',
      label: '仅 alt、无图（空态）',
      props: { alt: '订单详情页广告位' },
    },
  ],
})

export default adSlotDef
