import { z } from 'zod'
import { defineContract } from '../contract/index.js'

const LEFT_ACTIONS = ['back', 'close', 'none'] as const
const APPEARANCES = ['standard', 'immersive'] as const

export const navBarContract = defineContract({
  name: 'NavBar',
  label: '标题栏',
  layer: 'ui',
  version: '1.0.0',
  status: 'stable',
  summary: '二级及以下页面顶部导航栏',
  props: z.object({
    appearance: z.enum(APPEARANCES).optional().meta({
      label: '外观',
      description: 'standard=白底深色图标（默认），immersive=透明背景+反白图标（叠在主图上）；沉浸式随滚动渐变过渡到 standard 的行为放到阶段 4',
    }),
    leftAction: z.enum(LEFT_ACTIONS).optional().meta({
      label: '左侧操作',
      description: 'Figma variant「左操作」的取值子集：back=返回（默认）、close=关闭、none=无。「用户信息」左操作本阶段未迁移',
    }),
    onBack: z.custom<() => void>().optional().meta({ label: '返回/关闭点击回调' }),
    title: z.string().optional().meta({ label: '标题', description: '居中单行，超长省略号截断' }),
    rightText: z.string().optional().meta({ label: '右侧文案', description: '与图标入口（购物车/分享）互斥' }),
    onRightTextPress: z.custom<() => void>().optional().meta({ label: '右侧文案点击回调' }),
    showCart: z.boolean().optional().meta({ label: '显示购物车入口' }),
    cartBadge: z.number().optional().meta({ label: '购物车角标数量', description: '大于 0 时显示；大于 99 显示 99+' }),
    onCartPress: z.custom<() => void>().optional().meta({ label: '购物车点击回调' }),
    showShare: z.boolean().optional().meta({ label: '显示分享入口' }),
    onSharePress: z.custom<() => void>().optional().meta({ label: '分享点击回调' }),
    className: z.string().optional().meta({ label: '类名' }),
  }),
  variants: [
    { name: 'standard', label: '标准（默认，白底）', props: { title: '商品详情', leftAction: 'back', showCart: true, showShare: true, cartBadge: 3 } },
    { name: 'immersive', label: '沉浸式（叠在主图上）', props: { appearance: 'immersive', leftAction: 'back', showCart: true, showShare: true } },
    { name: 'close-with-right-text', label: '关闭 + 右侧文案', props: { leftAction: 'close', title: '筛选', rightText: '重置' } },
  ],
  events: [
    { name: 'back', label: '返回/关闭' },
    { name: 'rightTextPress', label: '右侧文案点击' },
    { name: 'cartPress', label: '购物车点击' },
    { name: 'sharePress', label: '分享点击' },
  ],
})
