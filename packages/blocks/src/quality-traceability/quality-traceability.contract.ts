// 节点安全的定义数据（不含 render）。参考设计稿「品控溯源」（Figma AJikPirZmrpaP59L6Gqhnn 25708:142952）。
import { z } from 'zod'
import { blockDef } from '../define.js'

export const qualityTraceabilityProps = z.object({
  title: z.string().default('叮咚品控 安心溯源').meta({ label: '楼层标题' }),
  steps: z.array(z.string()).min(1).meta({ label: '品控溯源流程步骤' }),
})

export const qualityTraceabilityDef = blockDef({
  name: 'QualityTraceability',
  label: '品控溯源',
  version: '1.0.0',
  status: 'draft',
  summary: '商详页品控溯源卡片：盾牌图标、渐变艺术标题「叮咚品控 安心溯源」与五步虚线时间轴',
  source: 'packages/blocks/src/quality-traceability',
  figma: { file: 'AJikPirZmrpaP59L6Gqhnn', node: '25708:142952' },
  props: qualityTraceabilityProps,
  slots: ['content'],
  events: [{ name: 'press', label: '点击品控溯源整卡' }],
  variants: [
    {
      name: 'default',
      label: '默认（五步溯源）',
      props: {
        title: '叮咚品控 安心溯源',
        steps: ['基地直采', '冷链直达', '入库质检', '严格分级', '安全配送'],
      },
    },
    {
      // 边界：只有一步（真实数据 `product.traceability.steps` 的第一项）
      name: 'single-step',
      label: '单步溯源',
      props: { title: '叮咚品控 安心溯源', steps: ['基地直采'] },
    },
    {
      // 多状态：两步（真实数据的前两项）
      name: 'two-steps',
      label: '两步溯源',
      props: { title: '叮咚品控 安心溯源', steps: ['基地直采', '冷链直达'] },
    },
    {
      // 多状态：三步（真实数据的前三项）
      name: 'three-steps',
      label: '三步溯源',
      props: { title: '叮咚品控 安心溯源', steps: ['基地直采', '冷链直达', '入库质检'] },
    },
  ],
})
