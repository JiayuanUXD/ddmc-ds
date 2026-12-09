import { z } from 'zod'
import { blockDef } from '../define.js'

/** 提单页绿卡会员卡片（接手 T12 新建，Figma AJikPirZmrpaP59L6Gqhnn 提单页帧 25720:188895 的「绿卡会员」25720:188930，372×76）。
 * 左上角条（绿卡 logo 切图 25720:188933 + 角条文案）→ 主文案 + 价格 + 划线价 + 勾选（「最新的选择器」组件 3434:42368）→ 说明（可标红一段）+ 问号。
 * 层名「限时双十一买一得十四十四」「开通绿卡，本单立减」是旧文案，内容以文字层的 characters 为准。 */
export const checkoutMemberCardProps = z.object({
  badgeText: z.string().meta({ label: '左上角条文案，如「续费绿卡会员享优惠」' }),
  title: z.string().meta({ label: '主文案（14/18/400），如「14天后过期，立即续费年卡会员」' }),
  price: z.string().meta({ label: '价格，整段文字，如「¥299/年」' }),
  originalPrice: z.string().optional().meta({ label: '划线价，整段文字，如「￥380」；不传不显示' }),
  note: z.string().optional().meta({ label: '说明文案（11/14/400），如「续费最高送价值39.99元好礼」；不传不显示' }),
  noteHighlight: z.string().optional().meta({ label: '说明里标红的一段（第一次出现处），如「39.99元」' }),
  checked: z.boolean().default(true).meta({ label: '是否勾选开通（帧里是选中态）' }),
  checkLabel: z.string().default('勾选续费绿卡会员').meta({ label: '勾选框的无障碍名称（勾选框本身没有可见文字）' }),
})

export const checkoutMemberCardCheckPayload = z.object({
  checked: z.boolean().meta({ label: '点击之后的勾选状态' }),
})

export const checkoutMemberCardDef = blockDef({
  name: 'CheckoutMemberCard',
  label: '提单绿卡会员',
  version: '1.0.0',
  status: 'draft',
  summary: '提单页的绿卡会员开通/续费卡片：角条、主文案、价格与划线价、多选勾选、说明；按 Figma 绿卡会员 25720:188930',
  source: 'packages/blocks/src/checkout-member-card',
  props: checkoutMemberCardProps,
  slots: ['content'],
  events: [{ name: 'checkChange', label: '点勾选（载荷是点击之后的状态）', payload: checkoutMemberCardCheckPayload }] as const,
  variants: [
    {
      name: 'default',
      label: '提单页帧（已勾选，25720:188930）',
      props: {
        badgeText: '续费绿卡会员享优惠',
        title: '14天后过期，立即续费年卡会员',
        price: '¥299/年',
        originalPrice: '￥380',
        note: '续费最高送价值39.99元好礼',
        noteHighlight: '39.99元',
        checked: true,
      },
    },
    {
      // 多状态：未勾选续费（真实数据 `checkout.memberCard`，checked 取 false）
      name: 'unchecked',
      label: '未勾选续费',
      props: {
        badgeText: '续费绿卡会员享优惠',
        title: '14天后过期，立即续费年卡会员',
        price: '¥299/年',
        originalPrice: '￥380',
        note: '续费最高送价值39.99元好礼',
        noteHighlight: '39.99元',
        checked: false,
      },
    },
    {
      // 多状态：不传 originalPrice（可选），不显示原价
      name: 'no-original-price',
      label: '无原价',
      props: {
        badgeText: '续费绿卡会员享优惠',
        title: '14天后过期，立即续费年卡会员',
        price: '¥299/年',
        note: '续费最高送价值39.99元好礼',
        noteHighlight: '39.99元',
        checked: true,
      },
    },
    {
      // 多状态：不传 note 与 noteHighlight（都可选），不显示赠礼说明
      name: 'no-note',
      label: '无赠礼说明',
      props: {
        badgeText: '续费绿卡会员享优惠',
        title: '14天后过期，立即续费年卡会员',
        price: '¥299/年',
        originalPrice: '￥380',
        checked: true,
      },
    },
  ],
})

export default checkoutMemberCardDef
