import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

/** 提单页「商品清单」（接手 T11，按 Figma AJikPirZmrpaP59L6Gqhnn「甬道商卡」组件集 4470:134364 的「商品图泳道」变体 4470:134365
 * 与提单页帧里的实例 25720:188929 重做）。
 *
 * 结构：标题区（「送达时间」+ 可选「即时配送」标签，右侧配送时效按钮）→ 商品泳道（54×54 商品图横排，超出裁切，右侧「共 N 件」盖在泳道上）
 * → 可选的说明行（「含不支持开发票商品」）。标题「送达时间」在帧里是纯文字，不是控件（原 titlePress 已删除）。
 * 组件集的另一个变体「单商品」4470:134410 两帧都没用到，不做。 */

export const corridorItemSchema = z.object({
  id: z.string().meta({ label: '商品 ID' }),
  title: z.string().meta({ label: '商品标题（只用于无障碍名称「查看<标题>」，不显示）' }),
  image: z.string().meta({ label: '商品图 URL' }),
  temperatureTag: z.string().optional().meta({ label: '商品图右上角的温层标签，如「冰鲜」；不传不显示' }),
})

export const orderItemCorridorProps = z.object({
  title: z.string().meta({ label: '左上标题（14/16/500），如「送达时间」' }),
  titleTag: z.string().optional().meta({ label: '标题后的绿色标签（标签/营销「绿色底」），如「即时配送」；不传不显示（帧里隐藏）' }),
  deliveryText: z.string().meta({ label: '右上配送时效（14/16/500 品牌绿 + 右箭头），如「尽快送达（预计18:30）」' }),
  items: z.array(corridorItemSchema).meta({ label: '泳道里的商品图，超出卡片宽度的部分裁切' }),
  totalText: z.string().meta({ label: '右侧「查看更多」文字，整段，如「共10件」' }),
  note: z.string().optional().meta({ label: '底部说明标签，如「含不支持开发票商品」；不传不显示（帧里隐藏）' }),
})

export const orderItemCorridorDef = blockDef({
  name: 'OrderItemCorridor',
  label: '提单页商品泳道',
  version: '2.0.0',
  status: 'draft',
  summary: '提单页商品清单：标题与配送时效、横排 54×54 商品图（超出裁切）、右侧「共 N 件」；按 Figma 甬道商卡 4470:134365',
  source: 'packages/blocks/src/order-item-corridor',
  props: orderItemCorridorProps,
  slots: ['content'],
  events: [
    { name: 'deliveryPress', label: '点右上配送时效', description: '帧里配送时效带右箭头；选择配送时段的设计不在帧里' },
    { name: 'itemPress', label: '点商品图', payload: z.object({ id: z.string().meta({ label: '商品 ID' }) }) },
    { name: 'morePress', label: '点「共 N 件」' },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '提单页帧（25720:188929）',
      props: {
        title: '送达时间',
        deliveryText: '尽快送达（预计18:30）',
        totalText: '共10件',
        items: [
          { id: 'c1', title: '元气森林气泡水', image: placeholderImage('气泡水', 162, 162) },
          { id: 'c2', title: '海鲜捞汁', image: placeholderImage('海鲜捞汁', 162, 162) },
          { id: 'c3', title: '崇明小葱', image: placeholderImage('小葱', 162, 162) },
          { id: 'c4', title: '生态草莓', image: placeholderImage('草莓', 162, 162) },
          { id: 'c5', title: '鲜牛奶', image: placeholderImage('牛奶', 162, 162) },
          { id: 'c6', title: '赣南脐橙', image: placeholderImage('脐橙', 162, 162) },
          { id: 'c7', title: '智利车厘子', image: placeholderImage('车厘子', 162, 162) },
          { id: 'c8', title: '冰鲜三文鱼', image: placeholderImage('三文鱼', 162, 162), temperatureTag: '冰鲜' },
        ],
      },
    },
    {
      name: 'with-tags',
      label: '带「即时配送」标签、温层标签与说明行（组件母版 4470:134365）',
      props: {
        title: '送达时间',
        titleTag: '即时配送',
        deliveryText: '尽快送达（预计18:30）',
        totalText: '共3件',
        note: '含不支持开发票商品',
        items: [
          { id: 'c1', title: '冰鲜三文鱼', image: placeholderImage('三文鱼', 162, 162), temperatureTag: '冰鲜' },
          { id: 'c2', title: '海鲜捞汁', image: placeholderImage('海鲜捞汁', 162, 162) },
          { id: 'c3', title: '崇明小葱', image: placeholderImage('小葱', 162, 162) },
        ],
      },
    },
    {
      // 空态：没有商品（`items` 允许为空数组）
      name: 'empty',
      label: '空商品甬道（空态）',
      props: {
        title: '送达时间',
        deliveryText: '尽快送达（预计18:30）',
        totalText: '共0件',
        items: [],
      },
    },
    {
      // 边界：只有一个商品（真实数据 `checkout.items` 的第一项）
      name: 'single-item',
      label: '单个商品',
      props: {
        title: '送达时间',
        deliveryText: '尽快送达（预计18:30）',
        totalText: '共1件',
        items: [{ id: 'ck1', title: '元气森林气泡水', image: placeholderImage('气泡水', 162, 162) }],
      },
    },
    {
      // 多状态：不传 note（可选），不显示说明行（真实数据 `checkout.items` 的八项）
      name: 'no-note',
      label: '无说明行',
      props: {
        title: '送达时间',
        deliveryText: '尽快送达（预计18:30）',
        totalText: '共10件',
        items: [
          { id: 'ck1', title: '元气森林气泡水', image: placeholderImage('气泡水', 162, 162) },
          { id: 'ck2', title: '元气森林气泡水', image: placeholderImage('气泡水', 162, 162) },
          { id: 'ck3', title: '元气森林气泡水', image: placeholderImage('气泡水', 162, 162) },
          { id: 'ck4', title: '元气森林气泡水', image: placeholderImage('气泡水', 162, 162) },
          { id: 'ck5', title: '元气森林气泡水', image: placeholderImage('气泡水', 162, 162) },
          { id: 'ck6', title: '元气森林气泡水', image: placeholderImage('气泡水', 162, 162) },
          { id: 'ck7', title: '元气森林气泡水', image: placeholderImage('气泡水', 162, 162) },
          { id: 'ck8', title: '元气森林气泡水', image: placeholderImage('气泡水', 162, 162), temperatureTag: '冰鲜' },
        ],
      },
    },
  ],
})

export default orderItemCorridorDef
