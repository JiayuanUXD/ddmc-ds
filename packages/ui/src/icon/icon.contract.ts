import { z } from 'zod'
import { defineContract } from '../contract/index.js'
import { ICON_NAMES } from './names.js'
import { iconMeta } from './icon.meta.js'

export const iconContract = defineContract({
  ...iconMeta,
  label: '图标',
  layer: 'ui',
  status: 'draft',
  summary: '所有需要图标的场景必须使用的统一图标组件，按图标名与尺寸渲染内置 SVG',
  source: 'packages/ui/src/icon',
  props: z.object({
    name: z.enum(ICON_NAMES as unknown as [string, ...string[]]).meta({
      label: '图标名',
      description: '对应 src/icon/svg/ 下的目录名，共 207 个',
    }),
    size: z
      .union([z.literal(11), z.literal(12), z.literal(14), z.literal(16), z.literal(24), z.literal(32)])
      .meta({ label: '尺寸', description: '默认 24；11 为 Cart 原生尺寸，14 用于 Cart 及导购加减图标' }),
  }),
})
