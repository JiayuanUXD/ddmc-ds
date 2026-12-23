import { z } from 'zod'
import { defineContract } from '@ddmc-ds/ui/contracts'
import { locationBarMeta } from './location-bar.meta.js'

export const locationBarContract = defineContract({
  ...locationBarMeta,
  label: '定位',
  layer: 'biz',
  status: 'stable',
  summary: '首页与购物车共用的配送地址栏，不包含福利及消息入口',
  source: 'packages/biz/src/location-bar',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '22716:7743' },
  props: z.object({
    address: z.string().meta({
      label: '收货地址',
      description: '必填；单行展示，超出宽度用省略号截断。Track C：移除了示例默认值——不传会静默展示一个看起来真实的地址，掩盖调用方忘记传数据的问题',
    }),
    variant: z.enum(['home', 'cart']).optional().meta({ label: '样式', description: 'home=首页地址；cart=购物车配送地址，默认 home' }),
    tone: z.enum(['inverse', 'dark']).optional().meta({ label: '前景配色', description: '首页使用：inverse=深色头图上反白（默认）；dark=浅色氛围底上深色文字与描边胶囊' }),
    site: z.string().optional().meta({
      label: '站点名称',
      description: '首页可选，展示在地址右侧的半透明胶囊；购物车不显示',
    }),
    addressPrefixLabel: z.string().optional().meta({
      label: '地址无障碍前缀',
      description: '首页视觉隐藏、购物车可见的前缀（WCAG 2.5.3 label-in-name），紧跟着朗读可见的地址/站点文案；默认「收货地址：」，可覆盖（CONVENTIONS.md §5，Track B 收口）',
    }),
  }),
  callbacks: [
    {
      name: 'onAddressPress',
      label: '点击地址回调',
      description: '点击/键盘激活地址区域（地址文字 + 站点胶囊 + 下拉箭头，是同一个点击目标）时触发；缺席时整块区域不可交互（OptionalPressable）（原名 onAddressClick）',
    },
  ],
  variants: [
    { name: 'cart', label: '购物车配送地址', props: { variant: 'cart', address: '鑫智汇科技产业园2号楼6楼' } },
    { name: 'default', label: '默认（示例地址/站点）', props: { address: '张建创业工坊', site: '唐镇站' } },
    {
      name: 'long-address',
      label: '超长地址（截断）',
      props: { address: '上海市浦东新区世纪大道1000号张江高科技园区创业工坊大厦A座', site: '唐镇站' },
    },
  ],
})
