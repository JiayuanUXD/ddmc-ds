import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

const serviceToolSchema = z.object({
  id: z.string().meta({ label: '工具 ID' }),
  label: z.string().meta({ label: '工具名称' }),
  icon: z
    .enum(['Refund', 'Bell', 'Edit 2', 'Receipt', 'Document 2 edit', 'Location', 'Vip', 'RPoint'])
    .meta({ label: '图标名' }),
  badge: z.string().optional().meta({ label: '红底角标（如 改时间/备注）' }),
})

export const serviceCenterHeaderProps = z.object({
  theme: z.enum(['regular', 'member']).default('regular').meta({
    label: '客服中心主题',
    description: 'regular=普通用户浅绿底，member=绿卡会员浅金底',
  }),
  greeting: z.string().meta({ label: '用户问候语' }),
  subtitle: z.string().default('叮咚客服为您服务').meta({ label: '副标题' }),
  mascotImage: z.string().meta({ label: '客服形象插画 URL' }),
  tools: z.array(serviceToolSchema).meta({ label: '快捷服务金刚位列表' }),
})

export const serviceCenterHeaderDef = blockDef({
  name: 'ServiceCenterHeader',
  label: '客服中心页头与快捷服务',
  version: '1.0.0',
  status: 'draft',
  summary: '联系客服页顶部问候区、客服形象插画及 4×2 快捷自助服务网格，支持普通用户与绿卡会员双主题',
  source: 'packages/blocks/src/service-center-header',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:163111' },
  props: serviceCenterHeaderProps,
  slots: ['content'],
  events: [
    { name: 'back', label: '点击返回' },
    { name: 'toolPress', label: '点击快捷服务', payload: z.object({ id: z.string() }) },
  ],
  variants: [
    {
      name: 'regular',
      label: '普通用户',
      props: {
        theme: 'regular',
        greeting: 'Hi, 油焖大侠炒青菜',
        subtitle: '叮咚客服为您服务',
        mascotImage: placeholderImage('叮咚客服', 144, 144),
        tools: [
          { id: 'refund', label: '售后/退款', icon: 'Refund' },
          { id: 'urge', label: '催单', icon: 'Bell' },
          { id: 'modify', label: '修改订单信息', icon: 'Edit 2', badge: '改时间/备注' },
          { id: 'invoice', label: '发票服务', icon: 'Receipt' },
          { id: 'proof', label: '凭证提交', icon: 'Document 2 edit' },
          { id: 'area', label: '配送范围', icon: 'Location' },
          { id: 'vip', label: '绿卡会员', icon: 'Vip' },
          { id: 'points', label: '我的积分', icon: 'RPoint' },
        ],
      },
    },
    {
      name: 'member',
      label: '绿卡会员',
      props: {
        theme: 'member',
        greeting: 'Hi, 油焖大侠炒青菜',
        subtitle: '叮咚客服为您服务',
        mascotImage: placeholderImage('绿卡客服', 144, 144),
        tools: [
          { id: 'refund', label: '售后/退款', icon: 'Refund' },
          { id: 'urge', label: '催单', icon: 'Bell' },
          { id: 'modify', label: '修改订单信息', icon: 'Edit 2', badge: '改时间/备注' },
          { id: 'invoice', label: '发票服务', icon: 'Receipt' },
          { id: 'proof', label: '凭证提交', icon: 'Document 2 edit' },
          { id: 'area', label: '配送范围', icon: 'Location' },
          { id: 'vip', label: '绿卡会员', icon: 'Vip' },
          { id: 'points', label: '我的积分', icon: 'RPoint' },
        ],
      },
    },
    {
      // 空态：没有工具入口（`tools` 允许为空数组）
      name: 'no-tools',
      label: '无工具入口（空态）',
      props: { theme: 'regular', greeting: 'Hi, 油焖大侠炒青菜', subtitle: '叮咚客服为您服务', mascotImage: placeholderImage('叮咚客服', 144, 144), tools: [] },
    },    {
      // 边界：只有一个工具入口（真实数据 `customer-service.tools` 的第一项）
      name: 'single-tool',
      label: '单个工具入口',
      props: { theme: 'regular', greeting: 'Hi, 油焖大侠炒青菜', subtitle: '叮咚客服为您服务', mascotImage: placeholderImage('叮咚客服', 144, 144), tools: [{ id: 'refund', label: '售后/退款', icon: 'Refund' }] },
    },
    {
      // 多状态：不传 subtitle（可选），用契约默认的「叮咚客服为您服务」
      name: 'no-subtitle',
      label: '无副标题（用默认文案）',
      props: { theme: 'member', greeting: 'Hi, 油焖大侠炒青菜', mascotImage: placeholderImage('叮咚客服', 144, 144), tools: [
          { id: 'refund', label: '售后/退款', icon: 'Refund' },
          { id: 'urge', label: '催单', icon: 'Bell' },
          { id: 'modify', label: '修改订单信息', icon: 'Edit 2', badge: '改时间/备注' },
          { id: 'invoice', label: '发票服务', icon: 'Receipt' },
          { id: 'proof', label: '凭证提交', icon: 'Document 2 edit' },
          { id: 'area', label: '配送范围', icon: 'Location' },
          { id: 'vip', label: '绿卡会员', icon: 'Vip' },
          { id: 'points', label: '我的积分', icon: 'RPoint' },
        ] },
    },
  ],
})
