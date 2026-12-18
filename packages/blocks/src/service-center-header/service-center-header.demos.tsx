import type { Demo } from '@ddmc-ds/ui'
import { placeholderImage } from '@ddmc-ds/ui/contracts'
import { demoBlockContext } from '../define.js'
import { serviceCenterHeaderBlock } from './index.js'

const TOOLS = [
  { id: 'refund', label: '售后/退款', icon: 'Refund' as const },
  { id: 'urge', label: '催单', icon: 'Bell' as const },
  { id: 'modify', label: '修改订单信息', icon: 'Edit 2' as const, badge: '改时间/备注' },
  { id: 'invoice', label: '发票服务', icon: 'Receipt' as const },
  { id: 'proof', label: '凭证提交', icon: 'Document 2 edit' as const },
  { id: 'area', label: '配送范围', icon: 'Location' as const },
  { id: 'vip', label: '绿卡会员', icon: 'Vip' as const },
  { id: 'points', label: '我的积分', icon: 'RPoint' as const },
]

export const demos: Demo[] = [
  {
    name: 'regular',
    label: '普通用户',
    render: () =>
      serviceCenterHeaderBlock.render(
        serviceCenterHeaderBlock.props.parse({
          theme: 'regular',
          greeting: 'Hi, 油焖大侠炒青菜',
          subtitle: '叮咚客服为您服务',
          mascotImage: placeholderImage('叮咚客服', 144, 144),
          tools: TOOLS,
        }),
        demoBlockContext('service-center-header-regular'),
      ),
  },
  {
    name: 'member',
    label: '绿卡会员',
    render: () =>
      serviceCenterHeaderBlock.render(
        serviceCenterHeaderBlock.props.parse({
          theme: 'member',
          greeting: 'Hi, 油焖大侠炒青菜',
          subtitle: '叮咚客服为您服务',
          mascotImage: placeholderImage('绿卡客服', 144, 144),
          tools: TOOLS,
        }),
        demoBlockContext('service-center-header-member'),
      ),
  },
  {
    // 空态：没有工具入口（`tools` 允许为空数组）
    name: 'no-tools',
    label: '无工具入口（空态）',
    render: () =>
      serviceCenterHeaderBlock.render(
        serviceCenterHeaderBlock.props.parse({
          theme: 'regular',
          greeting: 'Hi, 油焖大侠炒青菜',
          subtitle: '叮咚客服为您服务',
          mascotImage: placeholderImage('叮咚客服', 144, 144),
          tools: [],
        }),
        demoBlockContext('service-center-header-no-tools'),
      ),
  },
  {
    // 边界：只有一个工具入口（真实数据 `customer-service.tools` 的第一项）
    name: 'single-tool',
    label: '单个工具入口',
    render: () =>
      serviceCenterHeaderBlock.render(
        serviceCenterHeaderBlock.props.parse({
          theme: 'regular',
          greeting: 'Hi, 油焖大侠炒青菜',
          subtitle: '叮咚客服为您服务',
          mascotImage: placeholderImage('叮咚客服', 144, 144),
          tools: [{ id: 'refund', label: '售后/退款', icon: 'Refund' }],
        }),
        demoBlockContext('service-center-header-single-tool'),
      ),
  },
  {
    // 多状态：不传 subtitle（可选），用契约默认的「叮咚客服为您服务」
    name: 'no-subtitle',
    label: '无副标题（用默认文案）',
    render: () =>
      serviceCenterHeaderBlock.render(
        serviceCenterHeaderBlock.props.parse({
          theme: 'member',
          greeting: 'Hi, 油焖大侠炒青菜',
          mascotImage: placeholderImage('叮咚客服', 144, 144),
          tools: TOOLS,
        }),
        demoBlockContext('service-center-header-no-subtitle'),
      ),
  },
]
