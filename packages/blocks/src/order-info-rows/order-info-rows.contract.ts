import { z } from 'zod'
import { blockDef } from '../define.js'

/** 预约时间与收货地址（接手 T13 新建）：Figma AJikPirZmrpaP59L6Gqhnn 订单详情帧 25708:175995 的「预约时间/收货地址」25708:176005——
 * 白卡里两行「列表」（组件 10204:54355：左标题、右内容右对齐），行间 0.5 分隔线。纯展示，帧里没有可点的控件，所以没有事件。 */
export const orderInfoRowSchema = z.object({
  label: z.string().meta({ label: '左侧标题（14/16/400 灰），如「预约时间」' }),
  value: z.string().meta({ label: '右侧内容（14/16/400，右对齐）；多行用 \\n 分隔，如地址 + 联系人' }),
})

export const orderInfoRowsProps = z.object({
  rows: z.array(orderInfoRowSchema).min(1).meta({ label: '信息行，从上到下；除最后一行外每行下面有 0.5 分隔线' }),
})

export const orderInfoRowsDef = blockDef({
  name: 'OrderInfoRows',
  label: '订单信息行',
  version: '1.0.0',
  status: 'draft',
  summary: '订单详情里的静态信息卡：每行左标题、右内容（可多行、右对齐），行间分隔线；按 Figma 预约时间/收货地址 25708:176005',
  source: 'packages/blocks/src/order-info-rows',
  props: orderInfoRowsProps,
  slots: ['content'],
  variants: [
    {
      name: 'default',
      label: '预约时间与收货地址（订单详情帧 25708:176005）',
      props: {
        rows: [
          { label: '预约时间', value: '11月28日 16:00-16:30' },
          { label: '收货地址', value: '鑫智汇科技产业园2号楼6楼\n叮小咚 12388889999' },
        ],
      },
    },
    {
      // 边界：只有一行（真实数据 `order-detail.infoRows.rows` 的第一行）
      name: 'single-row',
      label: '单行信息',
      props: { rows: [{ label: '预约时间', value: '11月28日 16:00-16:30' }] },
    },
    {
      // 多状态：只有收货地址行（值里带换行，真实数据的第二行）
      name: 'address-only',
      label: '仅收货地址（多行值）',
      props: { rows: [{ label: '收货地址', value: '鑫智汇科技产业园2号楼6楼\n叮小咚 12388889999' }] },
    },
  ],
})

export default orderInfoRowsDef
