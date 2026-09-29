import { z } from 'zod'
import { blockDef } from '../define.js'

export const profileHeaderProps = z.object({
  nickname: z.string().meta({ label: '用户昵称' }),
  avatar: z.string().meta({ label: '头像图片 URL' }),
  phone: z.string().optional().meta({ label: '脱敏手机号，如 138****8888' }),
  memberType: z.enum(['regular', 'green-card', 'black-gold']).default('green-card').meta({
    label: '会员身份类型',
    description: 'regular=普通用户；green-card=绿卡会员；black-gold=黑金会员',
  }),
  memberTitle: z.string().optional().meta({ label: '会员卡片标题' }),
  memberExpire: z.string().optional().meta({ label: '会员到期说明或权益提示' }),
  memberActionText: z.string().optional().meta({ label: '会员操作按钮文案' }),
})

export const profileHeaderDef = blockDef({
  name: 'ProfileHeader',
  label: '个人中心头部',
  version: '1.0.0',
  status: 'draft',
  summary: '个人中心顶部用户信息、设置入口与绿卡/黑金会员特权卡片',
  source: 'packages/blocks/src/profile-header',
  props: profileHeaderProps,
  slots: ['content'],
  events: [
    {
      name: 'avatarPress',
      label: '点击头像',
      payload: z.object({
        nickname: z.string().meta({ label: '昵称' }),
      }),
    },
    {
      name: 'settingsPress',
      label: '点击设置',
      payload: z.object({}),
    },
    {
      name: 'memberCardPress',
      label: '点击会员卡片',
      payload: z.object({
        memberType: z.string().meta({ label: '会员类型' }),
      }),
    },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '绿卡会员',
      props: {
        nickname: '叮咚优质会员',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200',
        phone: '138****8888',
        memberType: 'green-card',
        memberTitle: '绿卡会员 · 尊享8大特权',
        memberExpire: '2026-12-31 到期',
        memberActionText: '立即续费',
      },
    },
    {
      name: 'regular',
      label: '普通用户开卡引导',
      props: {
        nickname: '叮咚新朋友',
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200',
        phone: '139****1234',
        memberType: 'regular',
        memberTitle: '开通绿卡会员 · 年省1280元',
        memberExpire: '限时 88元/年',
        memberActionText: '立即开通',
      },
    },
    {
      name: 'black-gold',
      label: '黑金会员',
      props: {
        nickname: '黑金尊享客户',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200',
        phone: '136****9999',
        memberType: 'black-gold',
        memberTitle: '黑金会员 · 专属管家履约',
        memberExpire: '专享优先配送与极速退款',
        memberActionText: '查看特权',
      },
    },
  ],
})

export default profileHeaderDef
