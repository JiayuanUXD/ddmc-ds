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
]
