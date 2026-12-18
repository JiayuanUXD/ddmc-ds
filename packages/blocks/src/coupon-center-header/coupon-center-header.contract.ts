import { z } from 'zod'
import { blockDef } from '../define.js'

export const couponCenterHeaderProps = z.object({
  defaultRedeemOpen: z.boolean().optional().meta({ label: '初始展示兑换抽屉' }),
  redemptionStatus: z.enum(['error', 'success']).optional().meta({ label: '兑换响应状态' }),
  redemptionMessage: z.string().optional().meta({ label: '后端兑换失败文案' }),
  redemptionVersion: z.number().int().nonnegative().optional().meta({ label: '兑换响应序号', description: '每次响应后递增，允许连续返回相同错误' }),
  mode: z.enum(['unused', 'history']).default('unused').meta({ label: '页面模式' }),
  historyTab: z.enum(['used', 'expired']).default('used').meta({ label: '历史券页签' }),
  title: z.string().default('我的优惠券').meta({ label: '页面标题' }),
  redeemText: z.string().default('优惠券兑换').meta({ label: '右上角兑换入口文案' }),
  activeTab: z.enum(['unused', 'history']).default('unused').meta({ label: '当前页签' }),
  unusedCount: z.number().int().nonnegative().default(8).meta({ label: '未使用张数' }),
  helpText: z.string().default('说明').meta({ label: '右侧说明入口文案' }),
})

export const couponCenterHeaderDef = blockDef({
  name: 'CouponCenterHeader',
  label: '优惠券页头',
  version: '1.0.0',
  status: 'draft',
  summary: '我的优惠券顶部导航栏与「未使用 / 历史优惠券」子页签栏，内置状态栏安全区',
  source: 'packages/blocks/src/coupon-center-header',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25721:192567' },
  props: couponCenterHeaderProps,
  slots: ['header', 'content'],
  events: [
    { name: 'historyTabChange', label: '切换历史券状态', payload: z.object({ tab: z.enum(['used', 'expired']).meta({ label: '历史券状态' }) }) },
    { name: 'back', label: '点击返回' },
    { name: 'redeemSubmit', label: '提交兑换码', payload: z.object({ code: z.string().meta({ label: '兑换码' }) }) },
    { name: 'redeemPress', label: '点击优惠券兑换' },
    { name: 'tabChange', label: '切换优惠券页签', payload: z.object({ tab: z.enum(['unused', 'history']) }) },
    { name: 'helpPress', label: '点击说明' },
  ],
  variants: [
    {
      name: 'default',
      label: '未使用',
      props: { title: '我的优惠券', activeTab: 'unused', unusedCount: 8 },
    },
    {
      name: 'history',
      label: '历史优惠券',
      props: { title: '我的优惠券', mode: 'history', historyTab: 'used', activeTab: 'history', unusedCount: 8 },
    },
    {
      // 边界：没有未使用的优惠券
      name: 'zero-unused',
      label: '未使用 0 张',
      props: { title: '我的优惠券', activeTab: 'unused', unusedCount: 0 },
    },
    {
      // 异常：未使用张数很多
      name: 'many-unused',
      label: '未使用很多张（异常）',
      props: { title: '我的优惠券', activeTab: 'unused', unusedCount: 128 },
    },
    {
      // 多状态：历史页签且没有未使用的优惠券（真实页面 `activeTab` 变量与 `unusedCount` 的组合）
      name: 'history-zero',
      label: '历史页签、未使用 0 张',
      props: { title: '我的优惠券', mode: 'history', historyTab: 'used', activeTab: 'history', unusedCount: 0 },
    },
  ],
})
