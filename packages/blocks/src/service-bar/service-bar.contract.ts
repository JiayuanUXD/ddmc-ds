// 节点安全的定义数据（不含 render）。参考 ddds `src/blocks/服务栏/index.tsx`。
import { z } from 'zod'
import type { BlockDef } from '../define.js'

const serviceItemSchema = z.object({
  label: z.string().meta({ label: '服务文字' }),
  icon: z.enum(['scale', 'shield']).default('shield').meta({ label: '图标', description: 'scale=称重（天平图标），shield=保障（盾牌勾图标，默认）' }),
})

export const serviceBarProps = z.object({
  deliveryLabel: z.string().meta({ label: '配送标签', description: '配送行的蓝色描边小标签，如"明日送达"' }),
  deliveryText: z.string().meta({ label: '配送文案', description: '配送行标签右侧的文字，如"最快明日13:00-13:30送达"' }),
  qualifications: z.array(z.string()).default([]).meta({ label: '资质', description: '资质行的一组白底描边小标签，统一带绿色对勾图标' }),
  services: z.array(serviceItemSchema).default([]).meta({ label: '服务', description: '服务行的一组白底描边小标签' }),
})

export const serviceBarDef = {
  name: 'ServiceBar',
  label: '服务栏',
  version: '1.0.0',
  status: 'draft',
  summary: '商详首屏的服务信息卡：配送、资质、服务三行，整卡可点击查看详情',
  source: 'packages/blocks/src/service-bar',
  figma: { file: 'An7YbG0EWIpL2ha3r1Wd0B', node: '25708:143012' },
  props: serviceBarProps,
  slots: ['content'],
  events: [{ name: 'press', label: '点击整行' }],
  variants: [
    {
      name: 'default',
      label: '默认',
      props: {
        deliveryLabel: '明日送达',
        deliveryText: '最快明日13:00-13:30送达',
        qualifications: ['食品安全检测报告', '质检报告', '低GI'],
        services: [
          { label: '称重退差价', icon: 'scale' },
          { label: '可切块/可削皮', icon: 'shield' },
          { label: '坏果必退', icon: 'shield' },
        ],
      },
    },
  ],
} satisfies Omit<BlockDef<typeof serviceBarProps.shape>, 'render'>
