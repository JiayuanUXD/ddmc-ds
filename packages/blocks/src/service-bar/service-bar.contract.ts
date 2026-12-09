// 节点安全的定义数据（不含 render）。参考设计稿「服务栏」（Figma AJikPirZmrpaP59L6Gqhnn 25708:143012）。
import { z } from 'zod'
import { blockDef } from '../define.js'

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

export const serviceBarDef = blockDef({
  name: 'ServiceBar',
  label: '服务栏',
  version: '1.0.0',
  status: 'draft',
  summary: '商详首屏的服务信息卡：配送、资质、服务三行，整卡可点击查看详情',
  source: 'packages/blocks/src/service-bar',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:143012' },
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
    {
      // 空态：只有配送信息，没有资质与服务项（两项都允许为空数组）
      name: 'no-services',
      label: '仅配送信息（空态）',
      props: { deliveryLabel: '明日送达', deliveryText: '最快明日13:00-13:30送达', qualifications: [], services: [] },
    },
    {
      // 多状态：有服务项、没有资质报告（真实数据 `service` 的三项服务）
      name: 'no-qualifications',
      label: '无资质报告',
      props: {
        deliveryLabel: '明日送达',
        deliveryText: '最快明日13:00-13:30送达',
        qualifications: [],
        services: [
          { label: '称重退差价', icon: 'scale' },
          { label: '可切块/可削皮', icon: 'shield' },
          { label: '坏果必退', icon: 'shield' },
        ],
      },
    },
    {
      // 边界：各一项（真实数据 `service` 的第一项资质与第一项服务）
      name: 'single-service',
      label: '单项资质与单项服务',
      props: {
        deliveryLabel: '明日送达',
        deliveryText: '最快明日13:00-13:30送达',
        qualifications: ['食品安全检测报告'],
        services: [{ label: '称重退差价', icon: 'scale' }],
      },
    },
  ],
})
