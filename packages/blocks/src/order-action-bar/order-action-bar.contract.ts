import { z } from 'zod'
import { blockDef } from '../define.js'

/** 订单状态变体（与 Figma DDMC APP UI Kits 中「订单操作」实例一一对应；阶段 4–5 修复波 §4.4）：
 * - `pending-pay`（待支付）：底部按钮「立即支付」+「取消订单」；
 * - `pending-sort`（待分拣）：底部按钮「再来一单」+「分享」+「追单」；
 * - `in-transit`（配送中）：底部按钮「再来一单」+「分享」+「催单」（Figma 原稿的「Show 去支付按钮按钮」
 *   属性名实际绑在催单按钮上，命名错位——本 block 不复用那个名字，按状态直接列出按钮文案）。 */
export const orderStateSchema = z.enum(['pending-pay', 'pending-sort', 'in-transit'])

export const orderActionBarProps = z.object({
  state: orderStateSchema.meta({ label: '订单状态，决定按钮组与标题文案' }),
  /** 顶部状态摘要文本（必填）。通常形如「尽快送达（预计18:30前）」或「等待支付，超时自动取消」 */
  statusTitle: z.string().meta({ label: '状态摘要' }),
  /** 可选备注，例如配送中场景下的「因特殊时期配送量大，暂时取消超时补偿，敬请谅解」 */
  statusNote: z.string().optional().meta({ label: '状态补充说明（灰色 14px）' }),
  /** 可选金额合计：仅待支付场景用到，形如「¥89.50」 */
  totalAmount: z.string().optional().meta({ label: '金额合计（仅待支付显示）' }),
})

export const orderActionBarDef = blockDef({
  name: 'OrderActionBar',
  label: '订单详情操作栏',
  version: '1.0.0',
  status: 'draft',
  summary: '订单详情中部状态摘要 + 操作按钮组，按订单状态切换不同按钮文案与排列（待支付/已分拣/配送中）',
  source: 'packages/blocks/src/order-action-bar',
  props: orderActionBarProps,
  slots: ['content'],
  events: [
    // 按钮按 state 在 render 内部分发，无独立的 callback 命名；
    // 这里登记一个统一的「更多」与「按钮按下」载荷，向后兼容未来 payload 接口。
    {
      name: 'morePress',
      label: '「更多」菜单点击',
      description: '仅待分拣/配送中显示。载荷是当前 state。',
      payload: z.object({ state: orderStateSchema }),
    },
    {
      name: 'buttonPress',
      label: '操作按钮按下',
      description: '按 state 路由到不同动作：payPress / cancelPress / reorderPress / sharePress /追单 / 催单',
      payload: z.object({
        state: orderStateSchema,
        /** 按钮的语义 id，与 state 解耦：pay | cancel | reorder | share | 追单 | 催单 */
        action: z.enum(['pay', 'cancel', 'reorder', 'share', '追加商品', '催单']),
      }),
    },
  ] as const,
  variants: [
    {
      name: 'pending-pay',
      label: '待支付',
      props: {
        state: 'pending-pay',
        statusTitle: '等待支付（剩余 14:32 自动取消）',
        totalAmount: '89.50',
      },
    },
    {
      name: 'pending-sort',
      label: '待分拣',
      props: {
        state: 'pending-sort',
        statusTitle: '商品已下单，预计 18:30 前送达',
        statusNote: '如需追加商品，请尽快联系叮咚客服',
      },
    },
    {
      name: 'in-transit',
      label: '配送中',
      props: {
        state: 'in-transit',
        statusTitle: '尽快送达（预计 16:30 前）',
        statusNote: '因特殊时期配送量大，暂时取消超时补偿，敬请谅解',
      },
    },
  ],
})

export default orderActionBarDef