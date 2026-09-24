import { z } from 'zod'
import { defineContract } from '../contract/index.js'
import { ICON_NAMES } from './names.js'

export const iconContract = defineContract({
  name: 'Icon',
  label: '图标',
  layer: 'ui',
  version: '1.0.0',
  status: 'stable',
  summary: '所有需要图标的场景必须使用的统一图标组件，按图标名与尺寸渲染内置 SVG',
  props: z.object({
    name: z.enum(ICON_NAMES as unknown as [string, ...string[]]).meta({
      label: '图标名',
      description: '对应 src/icon/svg/ 下的目录名，共 199 个',
    }),
    size: z
      .union([z.literal(12), z.literal(16), z.literal(24), z.literal(32)])
      .meta({ label: '尺寸', description: '默认 24' }),
    className: z.string().optional().meta({
      label: '类名',
      description: '设计变量颜色工具类，如 icon-primary；不传则继承父元素 currentColor',
    }),
  }),
})
