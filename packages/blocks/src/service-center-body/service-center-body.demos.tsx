import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { demoBlockContext } from '../define.js'
import { serviceCenterBodyBlock } from './index.js'

const BASE_PROPS = {
  ticketCreatedAt: '2017-11-16 18:23:21',
  ticketNo: '8383849499994',
  orderImage: placeholderImage('牛肉', 88, 88),
  orderTitle: '澳洲谷饲和牛牛肉粒 200g',
  orderTime: '送达时间 12:45',
  activeFaqTab: 'focus',
  faqTabs: [
    { key: 'focus', label: '问题聚焦' },
    { key: 'account', label: '账户问题' },
    { key: 'order', label: '订单问题' },
    { key: 'coupon', label: '优惠券问题' },
  ],
  faqs: [
    { id: 'f1', tab: 'focus', title: '榴莲售后服务说明' },
    { id: 'f2', tab: 'focus', title: '怎么判断榴莲生熟' },
    { id: 'f3', tab: 'focus', title: '怎么判断西瓜生熟' },
    { id: 'f4', tab: 'focus', title: '鲜花不开苞怎么办' },
  ],
}

export const demos: Demo[] = [
  {
    name: 'regular',
    label: '普通用户',
    render: () =>
      serviceCenterBodyBlock.render(
        serviceCenterBodyBlock.props.parse({ ...BASE_PROPS, theme: 'regular' }),
        demoBlockContext('service-center-body-regular'),
      ),
  },
  {
    name: 'member',
    label: '绿卡会员',
    render: () =>
      serviceCenterBodyBlock.render(
        serviceCenterBodyBlock.props.parse({ ...BASE_PROPS, theme: 'member' }),
        demoBlockContext('service-center-body-member'),
      ),
  },
  {
    // 空态：没有常见问题（`faqs` 允许为空数组）
    name: 'no-faqs',
    label: '无常见问题（空态）',
    render: () =>
      serviceCenterBodyBlock.render(
        serviceCenterBodyBlock.props.parse({ ...BASE_PROPS, theme: 'regular', faqs: [] }),
        demoBlockContext('service-center-body-no-faqs'),
      ),
  },
  {
    // 多状态：切到「账户问题」页签（真实页面 `customer-service` 的 `activeFaqTab` 变量取值之一）
    name: 'account-tab',
    label: '账户问题页签',
    render: () =>
      serviceCenterBodyBlock.render(
        serviceCenterBodyBlock.props.parse({
          ...BASE_PROPS,
          theme: 'regular',
          activeFaqTab: 'account',
          faqTabs: [
            { key: 'focus', label: '问题聚焦' },
            { key: 'account', label: '账户问题' },
          ],
          faqs: [{ id: 'a1', tab: 'account', title: '账户问题示例' }],
        }),
        demoBlockContext('service-center-body-account-tab'),
      ),
  },
  {
    // 多状态：没有页签（`faqTabs` 允许为空数组）
    name: 'no-faq-tabs',
    label: '无问题分类页签',
    render: () =>
      serviceCenterBodyBlock.render(
        serviceCenterBodyBlock.props.parse({ ...BASE_PROPS, theme: 'regular', faqTabs: [] }),
        demoBlockContext('service-center-body-no-faq-tabs'),
      ),
  },
]
