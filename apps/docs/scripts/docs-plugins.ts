// 文档站自己的构建期数据插件清单（虚拟模块、查询后缀）。vite.config.ts 与 vitest.config.ts 的每个
// project 共用这一份，后续任务只在这里追加，不用改四处配置。
import type { PluginOption } from 'vite'
import { blockUsagePlugin } from './block-usage-plugin.js'
import { demoSourcePlugin } from './demo-source.js'
import { navIndexPlugin } from './nav-index-plugin.js'
import { searchIndexPlugin } from './search-index-plugin.js'
import { thumbnailsPlugin } from './thumbnails-plugin.js'

export function docsDataPlugins(): PluginOption[] {
  return [navIndexPlugin(), demoSourcePlugin(), thumbnailsPlugin(), blockUsagePlugin(), searchIndexPlugin()]
}
