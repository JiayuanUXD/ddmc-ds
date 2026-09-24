import type { ReactNode } from 'react'
import { values } from '@ddmc-ds/tokens'
import { z } from 'zod'
import { defineContract } from '../contract/index.js'

const RADIUS_TOKENS = Object.keys(values.radius).filter((key) => key !== 'smoothing') as [string, ...string[]]

export const squircleContract = defineContract({
  name: 'Squircle',
  label: '超椭圆',
  layer: 'ui',
  version: '1.0.0',
  status: 'stable',
  summary: '平滑圆角（iOS 连续圆角）容器，按自身渲染尺寸裁切子内容',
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
    className: z.string().optional().meta({ label: '类名' }),
    children: z.custom<ReactNode>().optional().meta({ label: '子节点' }),
  }),
})
