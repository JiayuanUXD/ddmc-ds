import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

/** 提单页「商品清单」楼层 —— Figma DDMC APP UI Kits「甬道商卡」(component 4470:134365)。
 *
 * 阶段 4–5 修复波 §4.4：从 CartItemGroup 解耦出来的「提单页专用商品泳道」——
 * 横向滚动的 54×54 商品图，最后一张图上覆盖一个「共 N 件」右半透明白色渐变卡。
 *
 * 注意与 CartItemGroup 的视觉差异：
 * - 没有勾选框、没有数量步进器（提单页只读，不能加减数量）；
 * - 商品图固定 54×54，9px 圆角；
 * - 顶部是「送达时间」+ 「尽快送达（预计时间）」；
 * - 右侧是「共 N 件」+ 右箭头（点进看更多商品）。
 */

export const corridorItemSchema = z.object({
  id: z.string().meta({ label: '商品 ID' }),
  title: z.string().meta({ label: '商品标题（用于 aria-label）' }),
  image: z.string().meta({ label: '商品主图 URL' }),
  /** 可选温层标签，如「冰鲜」「冷冻」「常温」，显示在商品图右上角 */
  temperatureTag: z.string().optional().meta({ label: '温层标签，如 冰鲜/冷冻/常温' }),
})

export const orderItemCorridorProps = z.object({
  /** 顶部左侧的标题文本（默认「送达时间」） */
  title: z.string().default('送达时间').meta({ label: '顶部左侧标题' }),
  /** 顶部右侧的状态文本（默认「尽快送达（预计 18:30）」） */
  deliveryNotice: z.string().default('尽快送达（预计 18:30）').meta({ label: '顶部右侧配送时效' }),
  /** 商品列表（横向滚动），通常 3-10 张图 */
  items: z.array(corridorItemSchema).meta({ label: '横向商品列表' }),
  /** 「查看更多」上要展示的总件数（默认 items.length） */
  totalCount: z.number().int().positive().optional().meta({ label: '总件数，默认等于 items.length' }),
})

export const orderItemCorridorDef = blockDef({
  name: 'OrderItemCorridor',
  label: '提单页商品泳道',
  version: '1.0.0',
  status: 'draft',
  summary: '提单页专用商品清单（横向泳道 + 右侧共 N 件查看更多），按 Figma 甬道商卡 4470:134365',
  source: 'packages/blocks/src/order-item-corridor',
  props: orderItemCorridorProps,
  slots: ['content'],
  events: [
    {
      name: 'titlePress',
      label: '顶部左侧标题点击',
      description: 'CONVENTIONS §1：标题可点击切换时间',
    },
    {
      name: 'deliveryPress',
      label: '顶部右侧配送时效点击',
      description: '打开配送时段选择浮层',
    },
    {
      name: 'itemPress',
      label: '点击单个商品',
      payload: z.object({ id: z.string() }),
    },
    {
      name: 'morePress',
      label: '查看更多商品',
      payload: z.object({ count: z.number().int() }),
    },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '常规商品泳道',
      props: {
        title: '送达时间',
        deliveryNotice: '尽快送达（预计 18:30）',
        items: [
          { id: 'c1', title: '崇明生态草莓', image: placeholderImage('生态草莓', 300, 300) },
          { id: 'c2', title: '日日鲜冷藏鲜牛奶', image: placeholderImage('鲜牛奶', 300, 300) },
          { id: 'c3', title: '赣南脐橙', image: placeholderImage('赣南脐橙', 300, 300), temperatureTag: '常温' },
          { id: 'c4', title: '智利车厘子', image: placeholderImage('车厘子', 300, 300), temperatureTag: '冰鲜' },
        ],
      },
    },
  ],
})

export default orderItemCorridorDef