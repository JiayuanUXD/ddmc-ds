import { z } from 'zod'
import { blockDef } from '../define.js'

/** 提单页价格明细（接手 T12 新建，Figma AJikPirZmrpaP59L6Gqhnn 提单页帧 25720:188895 的「价格明细模块」25720:188948，372×325）。
 *
 * 逐行按帧：商品金额（「列表」组件 10139:55798，25720:188950）、配送费（25720:188951，上下内边距 12）、包装费（25720:188974，带一行说明）、
 * 开通绿卡（「包装费」组件集 19516:58225 的「默认使用」变体，帧里实例名改成了「开通绿卡」，25720:188987）、活动立减（25720:188988）、
 * 优惠券（25720:188999）、余额（组件 19516:58283「开」，25720:189012）、小计（25720:189013）。
 * 帧里 visible=false 的层不还原（「免基础配送费」金色标签、「本月还可免基础配送费5次」、各行隐藏的问号与箭头）；
 * 行右侧的箭头在帧里没有去向设计，整行不做成控件。帧里的占位文字「请改为线上真实文案」（25720:188986）不进示例与 mock：说明行不传。 */
export const checkoutPriceRowSchema = z.object({
  label: z.string().meta({ label: '行标题，如「商品金额」' }),
  subtitle: z.string().optional().meta({ label: '标题右侧的灰色副标题（12/14，checkout-price-detail.subtitle-text），如「共10件」' }),
  tag: z.string().optional().meta({ label: '标题右侧的描边标签（10/12 text.tertiary，描边 checkout-price-detail.tag-border），如「满39元已免基础配送费」' }),
  help: z.boolean().optional().meta({ label: '标题右侧显示问号图标（16，text.disabled；没有去向设计，不可点）' }),
  hint: z.string().optional().meta({ label: '金额左侧的灰色小字（11/14 text.tertiary），如「已选最大优惠」' }),
  originalValue: z.string().optional().meta({ label: '划线原价（14/16/400 text.tertiary），如「¥112」' }),
  value: z.string().meta({ label: '金额（14/16/500），如「¥102」「-¥50」' }),
  tone: z.enum(['default', 'discount', 'dark']).default('default').meta({
    label: '金额颜色：default text.primary；discount 价格红 status.error（活动立减、优惠券）；dark checkout-price-detail.value-dark（开通绿卡 I25720:188987;929:14790）',
  }),
  arrow: z.boolean().optional().meta({ label: '金额右侧显示「Right-居右」箭头（帧里没有去向设计，不可点）' }),
  note: z.string().optional().meta({ label: '第二行说明（11/14 text.tertiary）；帧里这一行是占位文字，不要传占位文字' }),
  loose: z.boolean().optional().meta({ label: '上下内边距 12（帧里「配送费」行 25720:188951 是 12，其余行 9）' }),
})

export const checkoutPriceBalanceSchema = z.object({
  label: z.string().meta({ label: '行标题，如「余额」' }),
  text: z.string().meta({ label: '开关左侧文案，如「用通用余额抵扣¥20」' }),
  highlight: z.string().optional().meta({ label: '文案里标红加粗的一段（第一次出现处），如「¥20」' }),
})

export const checkoutPriceSubtotalSchema = z.object({
  discount: z.string().optional().meta({ label: '左侧红字，如「已优惠 ¥4」' }),
  label: z.string().default('小计：').meta({ label: '金额前的文字' }),
  currency: z.string().default('¥').meta({ label: '币种符号（14/16/700 DdmcSans）' }),
  amount: z.string().meta({ label: '金额数字（22/20/700 DdmcSans），如「17」' }),
})

export const checkoutPriceDetailProps = z.object({
  couponSummary: z.string().optional().meta({ label: '已确认的优惠券摘要' }),
  rows: z.array(checkoutPriceRowSchema).meta({ label: '金额行（余额与小计之前）' }),
  balance: checkoutPriceBalanceSchema.optional().meta({ label: '余额行（带开关）；不传不显示' }),
  balanceChecked: z.boolean().default(true).meta({ label: '余额开关是否打开（页面绑到页面变量，帧里是打开）' }),
  balanceAriaLabel: z.string().default('用通用余额抵扣').meta({ label: '余额开关的无障碍名称' }),
  subtotal: checkoutPriceSubtotalSchema.meta({ label: '小计行' }),
})

export const checkoutPriceBalancePayload = z.object({
  checked: z.boolean().meta({ label: '点击之后开关是否打开' }),
})

const FRAME_ROWS = [
  { label: '商品金额', subtitle: '共10件', originalValue: '¥112', value: '¥102' },
  { label: '配送费', tag: '满39元已免基础配送费', help: true, originalValue: '¥5', value: '¥0', arrow: true, loose: true },
  { label: '包装费', originalValue: '¥1', value: '¥0', arrow: true },
  { label: '开通绿卡', value: '¥45', tone: 'dark' },
  { label: '活动立减', value: '-¥50', tone: 'discount' },
  { label: '优惠券', hint: '已选最大优惠', value: '-¥50', tone: 'discount', arrow: true },
] as const

export const checkoutPriceDetailDef = blockDef({
  name: 'CheckoutPriceDetail',
  label: '提单价格明细',
  version: '1.0.0',
  status: 'draft',
  summary: '提单页价格明细卡片：逐行金额（原价/现价、标签、副标题、说明）、余额抵扣开关、小计；按 Figma 价格明细模块 25720:188948',
  source: 'packages/blocks/src/checkout-price-detail',
  props: checkoutPriceDetailProps,
  slots: ['content'],
  events: [{ name: 'couponPress', label: '选择优惠券' }, { name: 'balanceChange', label: '点余额开关（载荷是点击之后的状态）', payload: checkoutPriceBalancePayload }] as const,
  variants: [
    {
      name: 'default',
      label: '提单页帧（25720:188948）',
      props: {
        rows: FRAME_ROWS.map((row) => ({ ...row })),
        balance: { label: '余额', text: '用通用余额抵扣¥20', highlight: '¥20' },
        balanceChecked: true,
        subtotal: { discount: '已优惠 ¥4', amount: '17' },
      },
    },
    {
      // 空态：没有费用明细行（`rows` 允许为空数组），保留合计
      name: 'empty',
      label: '无明细行（空态）',
      props: {
        rows: [],
        balance: { label: '余额', text: '用通用余额抵扣¥20', highlight: '¥20' },
        balanceChecked: true,
        subtotal: { discount: '已优惠 ¥4', amount: '17' },
      },
    },
    {
      // 多状态：不传 balance（可选），不显示余额抵扣
      name: 'no-balance',
      label: '无余额抵扣',
      props: {
        rows: FRAME_ROWS.map((row) => ({ ...row })),
        subtotal: { discount: '已优惠 ¥4', amount: '17' },
      },
    },
    {
      // 边界：只有一行明细（真实数据 `checkout.priceDetail.rows` 的第一行）
      name: 'single-row',
      label: '单行明细',
      props: {
        rows: [{ label: '商品金额', subtitle: '共10件', originalValue: '¥112', value: '¥102' }],
        subtotal: { discount: '已优惠 ¥4', amount: '17' },
      },
    },
  ],
})

export default checkoutPriceDetailDef
