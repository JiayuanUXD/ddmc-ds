import type { Demo } from '@ddmc-ds/ui'
import { demoBlockContext } from '../define.js'
import { qualityTraceabilityBlock } from './index.js'

export const demos: Demo[] = [
  {
    name: 'default',
    label: '默认（五步溯源）',
    render: () =>
      qualityTraceabilityBlock.render(
        {
          title: '叮咚品控 安心溯源',
          steps: ['基地直采', '冷链直达', '入库质检', '严格分级', '安全配送'],
        },
        demoBlockContext('quality-traceability-demo'),
      ),
  },
  {
    // 边界：只有一步（真实数据 `product.traceability.steps` 的第一项）
    name: 'single-step',
    label: '单步溯源',
    render: () =>
      qualityTraceabilityBlock.render(
        { title: '叮咚品控 安心溯源', steps: ['基地直采'] },
        demoBlockContext('quality-traceability-single-step'),
      ),
  },
  {
    // 多状态：两步（真实数据的前两项）
    name: 'two-steps',
    label: '两步溯源',
    render: () =>
      qualityTraceabilityBlock.render(
        { title: '叮咚品控 安心溯源', steps: ['基地直采', '冷链直达'] },
        demoBlockContext('quality-traceability-two-steps'),
      ),
  },
  {
    // 多状态：三步（真实数据的前三项）
    name: 'three-steps',
    label: '三步溯源',
    render: () =>
      qualityTraceabilityBlock.render(
        { title: '叮咚品控 安心溯源', steps: ['基地直采', '冷链直达', '入库质检'] },
        demoBlockContext('quality-traceability-three-steps'),
      ),
  },
]
