import { z } from 'zod'
import { blockDef } from '../define.js'

/** 订单状态（接手 T11，按 Figma AJikPirZmrpaP59L6Gqhnn「订单操作」10204:23480 重做）。
 *
 * 「订单操作」是单个组件（不是组件集），只有两个布尔属性；有设计来源的状态只有两份（T10 取数清单 inventory.md §2.1）：
 * - `pendingPayment`（待支付）：组件母版默认——标题、地址距离提示、超时补偿、说明；按钮「分享」「修改订单信息」「去支付02:03」；
 * - `delivering`（配送中）：订单详情帧里的实例 25708:176003——提示条隐藏；按钮「再来一单」「分享」「催单」。
 * 其余订单状态（待分拣、已送达、已取消等）在 Figma 里没有设计来源，按设计负责人授权（Q7 取 C）不做。
 * 枚举值用英文键、中文只作显示名（D8）。 */
export const orderStateSchema = z.enum(['pendingPayment', 'delivering'])

export const orderActionBarProps = z.object({
  state: orderStateSchema.meta({ label: '订单状态：pendingPayment 待支付、delivering 配送中，决定右侧按钮组' }),
  statusTitle: z.string().meta({ label: '状态标题（16/18/500），如「尽快送达（预计16:30前）」' }),
  tip: z.string().optional().meta({ label: '标题下的提示条文案（地址距离提示「无法送货上门」样式）；不传不显示' }),
  compensationLabel: z.string().optional().meta({ label: '「超时补偿」入口文字（带问号图标）；不传不显示' }),
  statusNote: z.string().optional().meta({ label: '灰色说明文字（14/16/400，text.tertiary）；不传不显示' }),
  payCountdown: z.string().optional().meta({ label: '待支付「去支付」按钮后面的倒计时，如 02:03；只在 pendingPayment 显示' }),
  showAddItems: z.boolean().optional().meta({ label: '显示「追加商品」胶囊（Figma 布尔属性 Show 追单按钮#25929:2，默认不显示）' }),
})

export const orderActionBarDef = blockDef({
  name: 'OrderActionBar',
  label: '订单详情操作栏',
  version: '2.0.0',
  status: 'draft',
  summary: '订单详情的状态与操作卡片：状态标题、提示条、超时补偿、说明，下面左「更多」右按钮组；按 Figma 订单操作 10204:23480',
  source: 'packages/blocks/src/order-action-bar',
  props: orderActionBarProps,
  slots: ['content'],
  events: [
    { name: 'morePress', label: '点「更多」', description: '帧里只有文字，没有菜单设计（Q7）' },
    { name: 'compensationPress', label: '点「超时补偿」', description: '文字带问号图标，点开说明；说明的设计不在帧里' },
    { name: 'sharePress', label: '点「分享」', description: '两个状态都有' },
    { name: 'modifyPress', label: '点「修改订单信息」', description: '只在待支付' },
    { name: 'payPress', label: '点「去支付」', description: '只在待支付；唯一的实心按钮' },
    { name: 'reorderPress', label: '点「再来一单」', description: '只在配送中' },
    { name: 'urgePress', label: '点「催单」', description: '只在配送中' },
    { name: 'addItemsPress', label: '点「追加商品」', description: 'showAddItems 为 true 时才显示' },
  ] as const,
  variants: [
    {
      name: 'pending-payment',
      label: '待支付（组件母版默认）',
      props: {
        state: 'pendingPayment',
        statusTitle: '逾期未支付订单将自动取消',
        tip: '支付后尽快送达时间将更新，早支付早送达',
        compensationLabel: '超时补偿',
        statusNote: '因特殊时期配送量大，暂时取消超时补偿，敬请谅解',
        payCountdown: '02:03',
      },
    },
    {
      name: 'delivering',
      label: '配送中（订单详情帧 25708:176003）',
      props: {
        state: 'delivering',
        statusTitle: '尽快送达（预计16:30前）',
        compensationLabel: '超时补偿',
        statusNote: '因特殊时期配送量大，暂时取消超时补偿，敬请谅解',
      },
    },
    {
      name: 'delivering-add-items',
      label: '配送中·显示追加商品（布尔属性 Show 追单按钮=true）',
      props: {
        state: 'delivering',
        statusTitle: '尽快送达（预计16:30前）',
        compensationLabel: '超时补偿',
        statusNote: '因特殊时期配送量大，暂时取消超时补偿，敬请谅解',
        showAddItems: true,
      },
    },
    {
      // 多状态：待分拣（订单详情页真实状态 `pendingSorting` 的 `order-detail.actionBarPendingSort`）
      name: 'pending-sorting',
      label: '待分拣',
      props: {
        state: 'delivering',
        statusTitle: '等待商品分拣打包',
      },
    },
    {
      // 多状态：不传 compensationLabel（可选），不显示超时补偿入口
      name: 'no-compensation',
      label: '无超时补偿',
      props: {
        state: 'delivering',
        statusTitle: '尽快送达（预计16:30前）',
        statusNote: '因特殊时期配送量大，暂时取消超时补偿，敬请谅解',
      },
    },
    // 待支付但不传 tip 的变体没有补：不传 tip 时「超时补偿」的热区与相邻「更多」按钮重叠（1 个探针落在「更多」上），待设计负责人决定
  ],
})

export default orderActionBarDef
