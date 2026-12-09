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
  {
    // 多状态：普通用户、不传 unreadText（可选），不显示未读条数
    name: 'no-unread',
    label: '无未读条数',
    render: () =>
      serviceCenterFooterBlock.render(
        serviceCenterFooterBlock.props.parse({ theme: 'regular', chatText: '在线客服 7:00-22:00' }),
        demoBlockContext('service-center-footer-no-unread'),
      ),
  },
  {
    // 多状态：绿卡会员带未读条数（真实页面 `member` 状态不传 unreadText，这里补上组合）
    name: 'member-with-unread',
    label: '绿卡会员、带未读',
    render: () =>
      serviceCenterFooterBlock.render(
        serviceCenterFooterBlock.props.parse({ theme: 'member', chatText: '专属在线客服 7:00-23:00', unreadText: '3条未读' }),
        demoBlockContext('service-center-footer-member-with-unread'),
      ),
  },
  {
    // 多状态：不传 hotlineText（可选），用契约默认的「热线」
    name: 'no-hotline',
    label: '无热线文案（用默认）',
    render: () =>
      serviceCenterFooterBlock.render(
        serviceCenterFooterBlock.props.parse({ theme: 'regular', chatText: '在线客服 7:00-22:00', unreadText: '3条未读' }),
        demoBlockContext('service-center-footer-no-hotline'),
      ),
  },
]
