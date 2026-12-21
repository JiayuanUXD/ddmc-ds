import { z } from 'zod'
/** 由同一页面变量同时驱动骨架与搜索页头，避免状态栏和搜索区使用不同头图。 */
export const searchAppearanceSchema = z.enum(['plain', 'dome', 'campaign-light', 'campaign-dark']).meta({
  label: '搜索头部样式', description: '常规、穹顶、浅色活动头图、深色活动头图；与系统深浅主题独立',
})
export type SearchAppearance = z.infer<typeof searchAppearanceSchema>
