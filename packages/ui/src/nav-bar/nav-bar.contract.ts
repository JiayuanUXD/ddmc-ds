import { z } from 'zod'
import { badgeDataSchema } from '../badge/badge.contract.js'
import { defineContract } from '../contract/index.js'
import { navBarMeta } from './nav-bar.meta.js'

const LEFT_ACTIONS = ['back', 'close', 'none'] as const
const APPEARANCES = ['standard', 'immersive'] as const

export const navBarContract = defineContract({
  ...navBarMeta,
  label: '标题栏',
  layer: 'ui',
  status: 'draft',
  summary: '二级及以下页面顶部导航栏',
  source: 'packages/ui/src/nav-bar',
  props: z.object({
    appearance: z.enum(APPEARANCES).optional().meta({
      label: '外观',
      description: 'standard=白底深色图标（默认），immersive=透明背景+反白图标（叠在主图上）；沉浸式随滚动渐变过渡到 standard 的行为放到阶段 4',
    }),
    leftAction: z.enum(LEFT_ACTIONS).optional().meta({
      label: '左操作',
      description: 'Figma variant「左操作」的取值子集：back=返回（默认）、close=关闭、none=无。「用户信息」左操作本阶段未迁移',
    }),
    title: z.string().optional().meta({ label: '标题', description: '居中单行，超长省略号截断' }),
    titleSize: z.enum(['medium', 'large']).optional().meta({
      label: '标题档位',
      description: 'medium=16/18/500（默认）；large=18/22/600（nav-bar.title-large，Figma AJikPirZmrpaP59L6Gqhnn 提单页标题 25720:188904，接手 T12 新增）',
    }),
    rightText: z.string().optional().meta({ label: '右侧文案', description: '与图标入口（购物车/分享）互斥' }),
    showCart: z.boolean().optional().meta({ label: '显示购物车入口' }),
    badge: badgeDataSchema.optional().meta({
      label: '购物车角标',
      description: '原名 cartBadge（number）',
    }),
    showShare: z.boolean().optional().meta({ label: '显示分享入口' }),
    showService: z.boolean().optional().meta({
      label: '显示客服入口',
      description: '右侧 Headphones 24 图标（接手 T13 新增：Figma AJikPirZmrpaP59L6Gqhnn 订单详情标题栏 25708:176038 右侧 25708:176044）；与 rightText 互斥',
    }),
  }),
  callbacks: [
    { name: 'onBack', label: '返回/关闭点击回调' },
    { name: 'onRightTextPress', label: '右侧文案点击回调' },
    { name: 'onCartPress', label: '购物车点击回调' },
    { name: 'onSharePress', label: '分享点击回调' },
    { name: 'onServicePress', label: '客服点击回调', description: '缺席时客服图标不可交互（OptionalPressable）' },
  ],
  variants: [
    { name: 'standard', label: '标准（默认，白底）', props: { title: '商品详情', leftAction: 'back', showCart: true, showShare: true, badge: { count: 3 } } },
    { name: 'immersive', label: '沉浸式（叠在主图上）', props: { appearance: 'immersive', leftAction: 'back', showCart: true, showShare: true } },
    { name: 'large-title', label: '大号标题（提单页，18/22/600）', props: { leftAction: 'back', title: '确认订单', titleSize: 'large' } },
    { name: 'service', label: '右侧客服图标（订单详情，25708:176038）', props: { leftAction: 'back', title: '订单详情', showService: true } },
    { name: 'close-with-right-text', label: '关闭 + 右侧文案', props: { leftAction: 'close', title: '筛选', rightText: '重置' } },
  ],
})
