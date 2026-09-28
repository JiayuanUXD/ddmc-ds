import type { Demo } from '@ddmc-ds/ui'
import { MemberBadge } from './MemberBadge.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认态（3年会员）',
    render: () => <MemberBadge level="3年" />,
  },
  {
    name: 'three-years',
    label: '3年会员变体',
    render: () => <MemberBadge level="3年" onPress={() => {}} />,
  },
  {
    name: 'one-year',
    label: '1年会员变体',
    render: () => <MemberBadge level="1年" onPress={() => {}} />,
  },
]
