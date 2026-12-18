import { z } from 'zod'
import { blockDef } from '../define.js'

export const serviceCenterFooterProps = z.object({
  theme: z.enum(['regular', 'member']).default('regular').meta({ label: '主题风格' }),
  hotlineText: z.string().default('热线').meta({ label: '热线按钮文案' }),
  chatText: z.string().default('在线客服 7:00-22:00').meta({ label: '在线客服按钮文案' }),
  unreadText: z.string().optional().meta({ label: '未读气泡文案（如 3条未读）' }),
})

export const serviceCenterFooterDef = blockDef({
  name: 'ServiceCenterFooter',
  label: '客服中心底部栏',
  version: '1.0.0',
  status: 'draft',
  summary: '联系客服页底部吸底操作栏，包含电话热线与在线客服主按钮，支持普通用户（含未读角标）与绿卡会员专属样式',
  source: 'packages/blocks/src/service-center-footer',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:163111' },
  props: serviceCenterFooterProps,
  slots: ['footer'],
  events: [
    { name: 'hotlinePress', label: '点击电话热线' },
    { name: 'chatPress', label: '点击在线客服' },
  ],
  variants: [
    {
      name: 'regular',
      label: '普通用户',
      props: { theme: 'regular', chatText: '在线客服 7:00-22:00', unreadText: '3条未读' },
    },
    {
      name: 'member',
      label: '绿卡会员',
      props: { theme: 'member', chatText: '专属在线客服 7:00-23:00' },
    },
    {
      // 多状态：普通用户、不传 unreadText（可选），不显示未读条数
      name: 'no-unread',
      label: '无未读条数',
      props: { theme: 'regular', chatText: '在线客服 7:00-22:00' },
    },
    {
      // 多状态：绿卡会员带未读条数（真实页面 `member` 状态不传 unreadText，这里补上组合）
      name: 'member-with-unread',
      label: '绿卡会员、带未读',
      props: { theme: 'member', chatText: '专属在线客服 7:00-23:00', unreadText: '3条未读' },
    },
    {
      // 多状态：不传 hotlineText（可选），用契约默认的「热线」
      name: 'no-hotline',
      label: '无热线文案（用默认）',
      props: { theme: 'regular', chatText: '在线客服 7:00-22:00', unreadText: '3条未读' },
    },
  ],
})
