import type { ReactNode } from 'react'
import { z } from 'zod'
import { defineContract } from '../contract/index.js'
import { RADIUS_TOKEN_NAMES } from '../token-values.js'
import { squircleMeta } from './squircle.meta.js'

// TL_VALUES（阶段 2 任务 4 需求 3）只允许 packages/ui/src/token-values.ts 导入 values，
// 这里改从它导出的 RADIUS_TOKEN_NAMES 取阶梯名单，不再自己 `import { values }`。
const RADIUS_TOKENS = RADIUS_TOKEN_NAMES as [string, ...string[]]

export const squircleContract = defineContract({
  ...squircleMeta,
  label: '超椭圆',
  layer: 'ui',
  status: 'draft',
  summary: '平滑圆角（iOS 连续圆角）容器，按自身渲染尺寸裁切子内容',
  source: 'packages/ui/src/squircle',
  props: z.object({
    radius: z.enum(RADIUS_TOKENS).meta({
      label: '圆角',
      description: 'values.radius 中的阶梯名或用途名，如 "12"、"card"、"full"',
    }),
    smoothing: z
      .number()
      .min(0)
      .max(1)
      .optional()
      .meta({ label: '平滑度', description: '0~1，默认取 values.radius.smoothing' }),
    children: z.custom<ReactNode>().optional().meta({ label: '子节点' }),
  }),
})
