import type { Demo } from '@ddmc-ds/ui'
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
]
