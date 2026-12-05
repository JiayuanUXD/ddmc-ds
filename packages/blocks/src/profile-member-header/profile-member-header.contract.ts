import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

export const profileMemberHeaderProps = z.object({
  nickname: z.string().default('豆芽儿').meta({ label: '用户昵称' }),
  avatar: z.string().meta({ label: '头像图片' }),
  memberYears: z.string().default('3年').meta({ label: '会员年限文案' }),
  phone: z.string().default('130****8876').meta({ label: '脱敏手机号' }),
  noticeCount: z.number().int().default(1).meta({ label: '通知未读数' }),
  savedAmount: z.string().default('1000.09').meta({ label: '累计已省金额' }),
  renewText: z.string().default('¥68续年卡').meta({ label: '续费按钮文案' }),
  freeVegImage: z.string().meta({ label: '免费领菜商品图' }),
  couponAmount: z.string().default('4').meta({ label: '绿卡专享券金额' }),
})

export const profileMemberHeaderDef = blockDef({
  name: 'ProfileMemberHeader',
  label: '我的页会员态头部',
  version: '1.0.0',
  status: 'draft',
  summary: '「我的」页有效绿卡会员态顶部：头像与 V 标年限、客服/设置/通知入口、绿卡累计已省卡与三项权益卡片（开卡礼、免费领菜、绿卡专享券）',
  source: 'packages/blocks/src/profile-member-header',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25723:196433' },
  props: profileMemberHeaderProps,
  slots: ['content'],
  events: [
    { name: 'servicePress', label: '点击客服' },
    { name: 'settingsPress', label: '点击设置' },
    { name: 'noticePress', label: '点击通知' },
    { name: 'renewPress', label: '点击续年卡' },
  ],
  variants: [
    {
      name: 'default',
      label: '有效绿卡会员态（25723:196433）',
      props: {
        nickname: '豆芽儿',
        avatar: placeholderImage('头像', 96, 96),
        memberYears: '3年',
        phone: '130****8876',
        noticeCount: 1,
        savedAmount: '1000.09',
        renewText: '¥68续年卡',
        freeVegImage: placeholderImage('彩椒', 100, 100),
        couponAmount: '4',
      },
    },
    {
      // 边界：没有未读通知
      name: 'zero-notices',
      label: '无未读通知',
      props: {
        nickname: '豆芽儿',
        avatar: placeholderImage('头像', 96, 96),
        memberYears: '3年',
        phone: '130****8876',
        noticeCount: 0,
        savedAmount: '1000.09',
        renewText: '¥68续年卡',
        freeVegImage: placeholderImage('免费菜', 60, 60),
        couponAmount: '4',
      },
    },
    {
      // 异常：未读通知很多
      name: 'many-notices',
      label: '未读通知很多（异常）',
      props: {
        nickname: '豆芽儿',
        avatar: placeholderImage('头像', 96, 96),
        memberYears: '3年',
        phone: '130****8876',
        noticeCount: 128,
        savedAmount: '1000.09',
        renewText: '¥68续年卡',
        freeVegImage: placeholderImage('免费菜', 60, 60),
        couponAmount: '4',
      },
    },
    {
      // 边界：累计已省为 0
      name: 'zero-saved',
      label: '累计已省为 0',
      props: {
        nickname: '豆芽儿',
        avatar: placeholderImage('头像', 96, 96),
        memberYears: '3年',
        phone: '130****8876',
        noticeCount: 1,
        savedAmount: '0',
        renewText: '¥68续年卡',
        freeVegImage: placeholderImage('免费菜', 60, 60),
        couponAmount: '4',
      },
    },
  ],
})

export default profileMemberHeaderDef
