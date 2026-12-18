import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

/** 订单详情「商品信息」模块（接手 T11，按 Figma AJikPirZmrpaP59L6Gqhnn「商品信息」25708:176021 与「商品卡片」组件 10204:25180 重做）。
 *
 * 一个实例渲染整个模块：若干张商品卡片（帧实例 25708:176022…176027）→ 可选的「还有 N 种商品」行（25708:176028）→ 可选的费用行
 * （「列表」实例 25708:176031…176035，组件 10137:19073）。商品卡片之间没有间距，靠 0.5 下边线分隔；外框白底 r=12 裁切。
 * 卡片里的可选部分都对应组件母版里的层：规格行（处理方式 10204:24221、单价 10204:25983）、标签行（10204:24249）、
 * 「申请退款」（10204:24262，帧里隐藏、母版可见）、「加购物车」（10204:24263）、小贴士（10204:24280）、提示条（10204:24274）。 */

export const orderItemTagSchema = z.object({
  text: z.string().meta({ label: '标签文字' }),
  tone: z.enum(['discount', 'marketing', 'neutral']).meta({
    label: '标签样式：discount 折扣（红字红描边，10204:24250）、marketing 营销（绿底绿字带箭头，10204:24251）、neutral 说明（灰底灰字，10204:24256）',
  }),
})

export const orderItemHintSchema = z.object({
  tag: z.string().meta({ label: '提示条左侧的红色描边标签，如「称重退差价」' }),
  text: z.string().meta({ label: '提示条文案，如「因重量误差300g，已退款￥1.99」' }),
})

export const orderItemSchema = z.object({
  id: z.string().meta({ label: '商品 ID' }),
  title: z.string().meta({ label: '商品标题（最多 2 行）' }),
  image: z.string().meta({ label: '商品图 URL' }),
  options: z.array(z.string()).optional().meta({ label: '规格行（11/14 灰字），如「处理方式: 清洗干净」' }),
  unitPrice: z.string().optional().meta({ label: '单价行，整行文字，如「单价: ¥17.90/份」' }),
  paidPrice: z.string().meta({ label: '右侧实付，整段文字，如「实付￥17.90/份」「赠品」' }),
  quantityText: z.string().meta({ label: '右侧数量，整段文字，如「数量: 1条」' }),
  tags: z.array(orderItemTagSchema).optional().meta({ label: '标签行' }),
  tip: z.string().optional().meta({ label: '「小贴士」一行的文案；不传不显示' }),
  hints: z.array(orderItemHintSchema).optional().meta({ label: '灰底提示条（如称重退差价）' }),
  showRefund: z.boolean().optional().meta({ label: '显示「申请退款」按钮（组件母版可见、订单详情帧里隐藏，默认不显示）' }),
  showAddToCart: z.boolean().default(true).meta({ label: '显示「加购物车」按钮（默认显示）' }),
})

export const orderItemFeeRowSchema = z.object({
  label: z.string().meta({ label: '费用名，如「商品金额」' }),
  value: z.string().meta({ label: '金额，整段文字，如「¥88.88」「-¥50.00」' }),
  highlight: z.boolean().optional().meta({ label: '金额用红色 14/16/500（帧里只有「实付金额」这样）' }),
})

export const orderItemProps = z.object({
  items: z.array(orderItemSchema).meta({ label: '商品卡片列表' }),
  moreText: z.string().optional().meta({ label: '商品卡片下面的展开行文字，如「还有1种商品」；不传不显示' }),
  feeRows: z.array(orderItemFeeRowSchema).optional().meta({ label: '模块底部的费用行；不传不显示' }),
})

export const orderItemDef = blockDef({
  name: 'OrderItem',
  label: '订单商品项',
  version: '2.0.0',
  status: 'draft',
  summary: '订单详情的商品信息模块：只读商品卡片（标题、规格、标签、实付与数量、申请退款/加购物车、小贴士与提示条），可带「还有 N 种商品」与费用行；按 Figma 商品卡片 10204:25180',
  source: 'packages/blocks/src/order-item',
  props: orderItemProps,
  slots: ['content'],
  events: [
    { name: 'itemPress', label: '点商品图', payload: z.object({ id: z.string().meta({ label: '商品 ID' }) }) },
    { name: 'refundPress', label: '点「申请退款」', payload: z.object({ id: z.string().meta({ label: '商品 ID' }) }) },
    { name: 'addToCartPress', label: '点「加购物车」', payload: z.object({ id: z.string().meta({ label: '商品 ID' }) }) },
    { name: 'morePress', label: '点「还有 N 种商品」' },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '订单详情帧（25708:176021）',
      props: {
        items: [
          {
            id: 'oi1',
            title: '恒都原切谷饲牛肉块 300g',
            image: placeholderImage('牛肉块', 300, 300),
            unitPrice: '单价: ¥17.90/份',
            paidPrice: '实付￥17.90/份',
            quantityText: '数量: 1条',
          },
          {
            id: 'oi2',
            title: '元气森林气泡水乳酸菌味 1瓶',
            image: placeholderImage('气泡水', 300, 300),
            options: ['处理方式: 清洗干净'],
            unitPrice: '单价: ¥17.90/份',
            paidPrice: '实付￥17.90/份',
            quantityText: '数量: 1条',
            tip: '夏天的榴莲放多久才可以拿出来?',
          },
          {
            id: 'oi3',
            title: '海鲜捞汁（升级版本）500ml',
            image: placeholderImage('海鲜捞汁', 300, 300),
            unitPrice: '单价: ¥17.90/份',
            paidPrice: '实付￥17.90/份',
            quantityText: '数量: 1条',
            tags: [
              { text: '含2件清仓品', tone: 'discount' },
              { text: '安全溯源', tone: 'marketing' },
              { text: '不支持开发票', tone: 'neutral' },
            ],
            hints: [{ tag: '称重退差价', text: '因重量误差300g，已退款￥1.99' }],
          },
        ],
        moreText: '还有1种商品',
        feeRows: [
          { label: '商品金额', value: '¥88.88' },
          { label: '配送费', value: '¥5.00' },
          { label: '包装费', value: '¥5.00' },
          { label: '优惠券', value: '-¥50.00' },
          { label: '实付金额', value: '¥18.30', highlight: true },
        ],
      },
    },
    {
      name: 'with-refund',
      label: '带「申请退款」（组件母版 10204:25180）',
      props: {
        items: [
          {
            id: 'oi1',
            title: '恒都原切谷饲牛肉块 300g',
            image: placeholderImage('牛肉块', 300, 300),
            unitPrice: '单价: ¥17.90/份',
            paidPrice: '实付￥17.90/份',
            quantityText: '数量: 1条',
            showRefund: true,
          },
        ],
      },
    },
    {
      // 空态：没有商品（`items` 允许为空数组）
      name: 'empty',
      label: '空商品列表（空态）',
      props: { items: [] },
    },
    {
      // 边界：只有一个商品（真实数据 `order-detail.items` 的第一项）
      name: 'single-item',
      label: '单个商品',
      props: {
        items: [
          {
            id: 'od1',
            title: '元气森林气泡水乳酸菌味 480ml',
            image: placeholderImage('气泡水', 300, 300),
            unitPrice: '单价: ¥5.90/瓶',
            paidPrice: '实付￥5.90/瓶',
            quantityText: '数量: 1瓶',
          },
        ],
      },
    },
    {
      // 多状态：只有赠品（真实数据 `order-detail.items` 里 paidPrice 为「赠品」的那一项）
      name: 'gift-only',
      label: '仅赠品',
      props: {
        items: [
          {
            id: 'od4',
            title: '海鲜捞汁（升级版本）500ml',
            image: placeholderImage('海鲜捞汁', 300, 300),
            unitPrice: '单价: ¥19.90/瓶',
            paidPrice: '赠品',
            quantityText: '数量: 1瓶',
          },
        ],
      },
    },
  ],
})

export default orderItemDef
