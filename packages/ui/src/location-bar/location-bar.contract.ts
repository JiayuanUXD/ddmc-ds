import { z } from 'zod'
import { defineContract } from '../contract/index.js'
import { locationBarMeta } from './location-bar.meta.js'

export const locationBarContract = defineContract({
  ...locationBarMeta,
  label: '定位',
  layer: 'ui',
  status: 'stable',
  summary: '首页顶部地址栏：收货地址 + 站点名称，含消息入口（对应 ddds src/components/定位，不是楼层「定位栏」）',
  source: 'packages/ui/src/location-bar',
  figma: { file: 'An7YbG0EWIpL2ha3r1Wd0B', node: '22716:7743' },
  props: z.object({
    address: z.string().meta({
      label: '收货地址',
      description: '必填；单行展示，超出宽度用省略号截断。Track C：移除了 ddds 示例默认值——不传会静默展示一个看起来真实的地址，掩盖调用方忘记传数据的问题',
    }),
    site: z.string().meta({
      label: '站点名称',
      description: '必填，展示在地址右侧的半透明胶囊里。Track C：移除了 ddds 示例默认值，理由同 address',
    }),
    addressPrefixLabel: z.string().optional().meta({
      label: '地址无障碍前缀',
      description: '视觉隐藏、只朗读给屏幕阅读器的前缀（WCAG 2.5.3 label-in-name），紧跟着朗读可见的地址/站点文案；默认「收货地址：」，可覆盖（CONVENTIONS.md §5，Track B 收口）',
    }),
  }),
  callbacks: [
    {
      name: 'onAddressPress',
      label: '点击地址回调',
      description: '点击/键盘激活地址区域（地址文字 + 站点胶囊 + 下拉箭头，是同一个点击目标）时触发；缺席时整块区域不可交互（OptionalPressable）（原名 onAddressClick）',
    },
    {
      name: 'onMessagePress',
      label: '点击消息图标回调',
      description: '点击/键盘激活右侧消息图标时触发；缺席时图标不可交互（OptionalPressable）（原名 onMessageClick）',
    },
  ],
  variants: [
    { name: 'default', label: '默认（ddds 示例地址/站点）', props: { address: '张建创业工坊', site: '唐镇站' } },
    {
      name: 'long-address',
      label: '超长地址（截断）',
      props: { address: '上海市浦东新区世纪大道1000号张江高科技园区创业工坊大厦A座', site: '唐镇站' },
    },
  ],
})
