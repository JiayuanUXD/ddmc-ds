import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { profileMemberHeaderBlock } from './index.js'
import { profileMemberHeaderDef } from './profile-member-header.contract.js'

const defaultProps = profileMemberHeaderDef.variants![0]!.props

export const demos: Demo[] = [
  {
    name: 'default',
    label: '有效绿卡会员态（25723:196433）',
    render: () => profileMemberHeaderBlock.render(profileMemberHeaderBlock.props.parse(defaultProps), demoBlockContext('profile-member-header-1')),
  },
  {
    // 边界：没有未读通知
    name: 'zero-notices',
    label: '无未读通知',
    render: () =>
      profileMemberHeaderBlock.render(
        profileMemberHeaderBlock.props.parse({
          nickname: '豆芽儿',
          avatar: placeholderImage('头像', 96, 96),
          memberYears: '3年',
          phone: '130****8876',
          noticeCount: 0,
          savedAmount: '1000.09',
          renewText: '¥68续年卡',
          freeVegImage: placeholderImage('免费菜', 60, 60),
          couponAmount: '4',
        }),
        demoBlockContext('profile-member-header-zero-notices'),
      ),
  },
  {
    // 异常：未读通知很多
    name: 'many-notices',
    label: '未读通知很多（异常）',
    render: () =>
      profileMemberHeaderBlock.render(
        profileMemberHeaderBlock.props.parse({
          nickname: '豆芽儿',
          avatar: placeholderImage('头像', 96, 96),
          memberYears: '3年',
          phone: '130****8876',
          noticeCount: 128,
          savedAmount: '1000.09',
          renewText: '¥68续年卡',
          freeVegImage: placeholderImage('免费菜', 60, 60),
          couponAmount: '4',
        }),
        demoBlockContext('profile-member-header-many-notices'),
      ),
  },
  {
    // 边界：累计已省为 0
    name: 'zero-saved',
    label: '累计已省为 0',
    render: () =>
      profileMemberHeaderBlock.render(
        profileMemberHeaderBlock.props.parse({
          nickname: '豆芽儿',
          avatar: placeholderImage('头像', 96, 96),
          memberYears: '3年',
          phone: '130****8876',
          noticeCount: 1,
          savedAmount: '0',
          renewText: '¥68续年卡',
          freeVegImage: placeholderImage('免费菜', 60, 60),
          couponAmount: '4',
        }),
        demoBlockContext('profile-member-header-zero-saved'),
      ),
  },
]
