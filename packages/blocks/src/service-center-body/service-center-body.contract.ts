import { z } from 'zod'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { blockDef } from '../define.js'

const faqTabSchema = z.object({
  key: z.string().meta({ label: '分类键' }),
  label: z.string().meta({ label: '分类名' }),
})

const faqItemSchema = z.object({
  id: z.string().meta({ label: '问题 ID' }),
  tab: z.string().meta({ label: '所属分类键' }),
  title: z.string().meta({ label: '问题标题' }),
})

export const serviceCenterBodyProps = z.object({
  theme: z.enum(['regular', 'member']).default('regular').meta({ label: '主题风格' }),
  ticketTitle: z.string().default('问题处理').meta({ label: '工单标题' }),
  ticketStatus: z.string().default('处理中').meta({ label: '工单状态' }),
  ticketCreatedAt: z.string().meta({ label: '创建时间' }),
  ticketNo: z.string().meta({ label: '工单号' }),
  orderImage: z.string().meta({ label: '最近订单商品图' }),
  orderTitle: z.string().meta({ label: '最近订单商品标题' }),
  orderTime: z.string().meta({ label: '最近订单送达时间' }),
  activeFaqTab: z.string().default('focus').meta({ label: '当前常见问题分类' }),
  faqTabs: z.array(faqTabSchema).meta({ label: '常见问题分类页签' }),
  faqs: z.array(faqItemSchema).meta({ label: '常见问题列表' }),
})

export const serviceCenterBodyDef = blockDef({
  name: 'ServiceCenterBody',
  label: '客服进度与常见问题',
  version: '1.0.0',
  status: 'draft',
  summary: '联系客服页主体区域，包含服务进度与最近订单横滑卡片，以及按分类切换的常见问题列表',
  source: 'packages/blocks/src/service-center-body',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:163111' },
  props: serviceCenterBodyProps,
  slots: ['content'],
  events: [
    { name: 'allTicketsPress', label: '点击全部服务进度' },
    { name: 'ticketDetailPress', label: '点击查看工单详情' },
    { name: 'orderDetailPress', label: '点击查看订单服务详情' },
    { name: 'faqTabChange', label: '切换常见问题分类', payload: z.object({ key: z.string() }) },
    { name: 'faqPress', label: '点击常见问题', payload: z.object({ id: z.string(), title: z.string() }) },
  ],
  variants: [
    {
      name: 'regular',
      label: '普通用户',
      props: {
        theme: 'regular',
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
      },
    },
    {
      name: 'member',
      label: '绿卡会员',
      props: {
        theme: 'member',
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
      },
    },
    {
      // 空态：没有常见问题（`faqs` 允许为空数组）
      name: 'no-faqs',
      label: '无常见问题（空态）',
      props: { theme: 'regular', ticketCreatedAt: '2017-11-16 18:23:21', ticketNo: '8383849499994', orderImage: placeholderImage('牛肉', 88, 88), orderTitle: '澳洲谷饲和牛牛肉粒 200g', orderTime: '送达时间 12:45', activeFaqTab: 'focus', faqTabs: [{ key: 'focus', label: '问题聚焦' }], faqs: [] },
    },
    {
      // 多状态：切到「账户问题」页签（真实页面 `customer-service` 的 `activeFaqTab` 变量取值之一）
      name: 'account-tab',
      label: '账户问题页签',
      props: { theme: 'regular', ticketCreatedAt: '2017-11-16 18:23:21', ticketNo: '8383849499994', orderImage: placeholderImage('牛肉', 88, 88), orderTitle: '澳洲谷饲和牛牛肉粒 200g', orderTime: '送达时间 12:45', activeFaqTab: 'account', faqTabs: [{ key: 'focus', label: '问题聚焦' }, { key: 'account', label: '账户问题' }], faqs: [{ id: 'a1', tab: 'account', title: '账户问题示例' }] },
    },
    {
      // 多状态：没有页签（`faqTabs` 允许为空数组）
      name: 'no-faq-tabs',
      label: '无问题分类页签',
      props: { theme: 'regular', ticketCreatedAt: '2017-11-16 18:23:21', ticketNo: '8383849499994', orderImage: placeholderImage('牛肉', 88, 88), orderTitle: '澳洲谷饲和牛牛肉粒 200g', orderTime: '送达时间 12:45', activeFaqTab: 'focus', faqTabs: [], faqs: [{ id: 'f1', tab: 'focus', title: '榴莲售后服务说明' }] },
    },
  ],
})
