import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { serviceCenterFooterBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'regular',
    label: '普通用户',
    render: () =>
      serviceCenterFooterBlock.render(
        serviceCenterFooterBlock.props.parse({
          theme: 'regular',
          chatText: '在线客服 7:00-22:00',
          unreadText: '3条未读',
        }),
        demoBlockContext('service-center-footer-regular'),
      ),
  },
  {
    name: 'member',
    label: '绿卡会员',
    render: () =>
      serviceCenterFooterBlock.render(
        serviceCenterFooterBlock.props.parse({
          theme: 'member',
          chatText: '专属在线客服 7:00-23:00',
        }),
        demoBlockContext('service-center-footer-member'),
      ),
  },
]
