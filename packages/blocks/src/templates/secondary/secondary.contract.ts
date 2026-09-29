// 节点安全的定义数据（不含 render）。参考 ddds `src/page-engine/templates/二级页.tsx`。
import { z } from 'zod'
import { badgeDataSchema } from '@ddmc-ds/ui/contracts'
import { templateDef } from '../../define.js'

export const secondaryProps = z.object({
  header: z.enum(['immersive', 'standard', 'none']).default('immersive').meta({
    label: '头部样式',
    description: 'immersive=状态栏+标题栏叠在内容上、透明背景反白图标；standard=状态栏+标题栏正常占位；none=无标题栏（首页/一级页）',
  }),
  title: z.string().optional().meta({ label: '标题', description: '透传给内部 NavBar 的 title' }),
  showCart: z.boolean().optional().meta({ label: '显示购物车入口' }),
  badge: badgeDataSchema.optional().meta({
    label: '购物车角标',
    description: '透传给内部 NavBar（原名 cartBadge，number）',
  }),
  showShare: z.boolean().optional().meta({ label: '显示分享入口' }),
})

export const secondaryDef = templateDef({
  name: 'SecondaryTemplate',
  label: '二级页',
  version: '1.0.0',
  status: 'draft',
  summary: '二级及以下页面骨架：状态栏 + 标题栏、可滚动内容区、底部固定栏插槽、HomeIndicator',
  source: 'packages/blocks/src/templates/secondary',
  figma: { file: 'An7YbG0EWIpL2ha3r1Wd0B', node: '25708:142893' },
  props: secondaryProps,
  slots: ['content', 'footer'],
  events: [
    { name: 'back', label: '点击返回' },
    { name: 'cart', label: '点击购物车' },
    { name: 'share', label: '点击分享' },
  ] as const,
  variants: [
    { name: 'immersive', label: '沉浸式（商详主图场景，默认）', props: { header: 'immersive', showCart: true, showShare: true } },
    { name: 'standard', label: '标准（白底标题栏）', props: { header: 'standard', title: '商品详情', showCart: true, showShare: true } },
    { name: 'none', label: '无标题栏（首页/一级页）', props: { header: 'none' } },
  ],
})
