import { z } from 'zod'
import { badgeDataSchema, placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

// 接手 T9：「我的」页（设计参考 Figma AJikPirZmrpaP59L6Gqhnn 12321:43156，过期会员态）重做。
// 楼层边界 = 顶部通栏 + 会员栏。只做过期会员态：原来的 memberType 开关、black-gold（黑金）与
// regular（非会员）变体、「有效绿卡」写法没有来源，按治理项 component.profileMemberStatesWithoutSource（Q4 取 A）删除。
// 会员卡的三张子卡（绿卡会员日、免费领菜、免配送费）是过期会员态的固定内容，文字与图片都写在楼层里，不做成参数。
export const profileHeaderProps = z.object({
  nickname: z.string().meta({ label: '用户昵称' }),
  avatar: z.string().meta({ label: '头像图片', description: '页面里用 $asset' }),
  memberYears: z.string().optional().meta({ label: '会员年限', description: '只写数字，显示为「<数字>年」；不传不显示角标' }),
  phone: z.string().optional().meta({ label: '脱敏手机号' }),
  badge: badgeDataSchema.optional().meta({ label: '通知角标', description: '铃铛右上角，Badge 数据形状；不传不显示' }),
  memberStatus: z.string().meta({ label: '会员状态文案' }),
  memberActionText: z.string().default('立即开通').meta({ label: '会员卡按钮文案' }),
  memberBubbleText: z.string().optional().meta({ label: '会员卡气泡文案', description: '不传不显示' }),
})

export const profileHeaderDef = blockDef({
  name: 'ProfileHeader',
  label: '个人中心头部',
  version: '2.0.0',
  status: 'draft',
  summary: '「我的」页顶部：状态栏、头像昵称与会员年限、设置与通知入口、过期绿卡会员卡（立即开通与三张权益子卡）',
  source: 'packages/blocks/src/profile-header',
  props: profileHeaderProps,
  slots: ['content'],
  events: [
    {
      name: 'avatarPress',
      label: '点击头像与昵称',
      payload: z.object({
        nickname: z.string().meta({ label: '昵称' }),
      }),
    },
    {
      name: 'settingsPress',
      label: '点击设置',
    },
    {
      name: 'notificationPress',
      label: '点击通知',
    },
    {
      name: 'memberCardPress',
      label: '点击会员卡「立即开通」',
    },
  ] as const,
  variants: [
    {
      name: 'default',
      label: '过期绿卡会员（「我的」页）',
      props: {
        nickname: '豆芽儿',
        avatar: placeholderImage('头像', 96, 96),
        memberYears: '18',
        phone: '130****8876',
        badge: { count: 1 },
        memberStatus: '已过期3天，累计已省¥8000.09',
        memberActionText: '立即开通',
        memberBubbleText: '送20元无门槛券',
      },
    },
    {
      // 多状态：不传 memberYears 与 phone（都是可选），只有昵称、头像与会员状态
      name: 'no-member-years',
      label: '无会员年限与手机号',
      props: {
        nickname: '豆芽儿',
        avatar: placeholderImage('头像', 96, 96),
        badge: { count: 1 },
        memberStatus: '已过期3天，累计已省¥8000.09',
        memberActionText: '立即开通',
        memberBubbleText: '送20元无门槛券',
      },
    },
    {
      // 异常：消息角标超过上限，显示「99+」
      name: 'badge-overflow',
      label: '角标超过上限（显示 99+）',
      props: {
        nickname: '豆芽儿',
        avatar: placeholderImage('头像', 96, 96),
        memberYears: '18',
        phone: '130****8876',
        badge: { count: 128, max: 99 },
        memberStatus: '已过期3天，累计已省¥8000.09',
        memberActionText: '立即开通',
        memberBubbleText: '送20元无门槛券',
      },
    },
    {
      // 多状态：不传 memberBubbleText（可选），不显示开通气泡
      name: 'no-bubble',
      label: '无开通气泡',
      props: {
        nickname: '豆芽儿',
        avatar: placeholderImage('头像', 96, 96),
        memberYears: '18',
        phone: '130****8876',
        badge: { count: 1 },
        memberStatus: '已过期3天，累计已省¥8000.09',
        memberActionText: '立即开通',
      },
    },
  ],
})

export default profileHeaderDef
