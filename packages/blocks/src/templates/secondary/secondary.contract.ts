// 节点安全的定义数据（不含 render）。参考设计稿「二级页」（Figma AJikPirZmrpaP59L6Gqhnn 25708:142893）。
import { z } from 'zod'
import { badgeDataSchema } from '@ddmc-ds/ui/contracts'
import { templateDef } from '../../define.js'

export const secondaryProps = z.object({
  showStatusBar: z.boolean().optional().meta({
    label: '无标题栏时显示骨架状态栏',
    description: '仅 header=none 时生效；默认显示，支付结果等由内容自行承接状态栏的页面传 false，避免重复叠加。',
  }),
  header: z.enum(['immersive', 'standard', 'none']).default('immersive').meta({
    label: '头部样式',
    description: 'immersive=状态栏+标题栏叠在内容上、透明背景反白图标；standard=状态栏+标题栏正常占位；none=无标题栏（首页/一级页）',
  }),
  statusBarDensity: z.enum(['default', 'compact']).optional().meta({ label: '状态栏密度' }),
  pinHeader: z.boolean().optional().meta({ label: '渐变页头吸顶', description: '渐变页头的状态栏和导航栏保持在滚动区顶部；默认沿用随内容滚动' }),
  statusBarTheme: z.enum(['light', 'dark']).optional().meta({
    label: '状态栏配色',
    description: '仅 header=none 时生效：light=白色图标（深色/彩色顶栏，默认），dark=深色自适应图标（白底/浅色顶栏，自动随深色模式反色）',
  }),
  homeIndicatorOverlay: z.boolean().optional().meta({ label: '透明悬浮底部横条', description: '横条叠在滚动内容上，内容可从下方经过；不传保持原布局' }),
  title: z.string().optional().meta({ label: '标题', description: '透传给内部 NavBar 的 title' }),
  showCart: z.boolean().optional().meta({ label: '显示购物车入口' }),
  badge: badgeDataSchema.optional().meta({
    label: '购物车角标',
    description: '透传给内部 NavBar（原名 cartBadge，number）',
  }),
  showShare: z.boolean().optional().meta({ label: '显示分享入口' }),
  showService: z.boolean().optional().meta({
    label: '显示客服入口',
    description: '透传给内部 NavBar 的 showService：右侧 Headphones 图标（Figma AJikPirZmrpaP59L6Gqhnn 订单详情标题栏 25708:176038 右侧 25708:176044）。接手 T13 新增；点了发 service 事件',
  }),
  headerBackdrop: z.boolean().optional().meta({
    label: '渐变页头背景',
    description:
      '只在 header=immersive 时生效（接手 T12 新增，Figma AJikPirZmrpaP59L6Gqhnn「提单页背景」25720:188896，组件 21814:32819「常规」）：' +
      '可滚动内容区最上方垫一层高 secondary-template.header-backdrop-height（196）、渐变 secondary-template.header-backdrop（品牌绿 → 页面灰）的背景，' +
      '随内容滚动、位于所有楼层之下（与一级页 heroImage 的头图层同样做法）；状态栏与标题栏照帧里的结构放进内容区最上方（帧里头部 25720:188898 是内容列 Frame 59 的第一项），' +
      '楼层从标题栏下方开始。不传不渲染',
  }),
})

export const secondaryDef = templateDef({
  name: 'SecondaryTemplate',
  label: '二级页',
  version: '1.0.0',
  status: 'draft',
  summary: '二级及以下页面骨架：状态栏 + 标题栏、可滚动内容区、底部固定栏插槽、HomeIndicator',
  source: 'packages/blocks/src/templates/secondary',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:142893' },
  props: secondaryProps,
  slots: ['header', 'content', 'footer'],
  events: [
    { name: 'back', label: '点击返回' },
    { name: 'cart', label: '点击购物车' },
    { name: 'share', label: '点击分享' },
    { name: 'service', label: '点击客服', description: '只在 showService 为 true 时有这个图标；没有绑定时图标不可交互' },
  ] as const,
  variants: [
    { name: 'immersive', label: '沉浸式（商详主图场景，默认）', props: { header: 'immersive', showCart: true, showShare: true } },
    { name: 'standard', label: '标准（白底标题栏）', props: { header: 'standard', title: '商品详情', showCart: true, showShare: true } },
    { name: 'none', label: '无标题栏（首页/一级页）', props: { header: 'none' } },
    {
      name: 'immersive-backdrop',
      label: '渐变页头（提单页，Figma 25720:188895）',
      props: { header: 'immersive', title: '确认订单', headerBackdrop: true },
    },
    { name: 'empty-content', label: '内容区为空（空态）', props: { header: 'standard', title: '商品详情' } },
    {
      name: 'all-entries',
      label: '右侧三个入口全开（分享 / 购物车 / 客服）',
      props: { header: 'standard', title: '商品详情', showCart: true, badge: { count: 12 }, showShare: true, showService: true },
    },
    { name: 'status-bar-dark', label: '无标题栏 + 深色状态栏图标', props: { header: 'none', statusBarTheme: 'dark' } },
  ],
})
