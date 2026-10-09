// 组件总览缩略图地址（方案 §5.1）：thumbnailPaths 给出每个契约第一张示例基准图的仓库相对路径，这里用同一批 PNG 的
// ?url glob 换成构建后的地址（比让插件逐个生成绝对路径 import 简单可靠，代为决定，见验收记录）。
// - 只收基准图：模式以 scripts/thumbnails-plugin.ts 的 SCREENSHOT_SUFFIX（-chromium-darwin.png）结尾，Vitest 失败时留下的
//   *-1.png 截图不会被带进 dist，产物内容不随本地遗留文件变化。
// - ?url&no-inline 是有意的：Vite 默认把 4 KB 以下的图内联成 base64 写进 JS，这批基准图里有 131 张，总览页 chunk 曾因此涨到
//   366 kB（gzip 211 kB），其中约 240 KB 是没有任何卡片显示的图。不内联后每张图都是带哈希的独立文件，chunk 只有约 59 kB
//   （gzip 8.5 kB）。开发服务器里地址后面会多一段 ?no-inline，只是文字上的差别。
// - glob 是 eager 的：dist 里带着匹配到的全部基准图（265 张，内容相同的合并后 250 个文件、约 3.7 MB），但它们不进首屏
//   （总览页按需加载），浏览器也只请求页面上引用到的那些（img 是 loading="lazy"，靠近视口才请求）。
// - thumbnailBoxes 是每张图里组件内容的包围盒（构建期量好，见 scripts/thumbnails-plugin.ts），总览卡片按它把组件裁出来、居中（设计负责人 2026-10-09）。
import { thumbnailBoxes, thumbnailPaths } from 'virtual:ddmc-thumbnails'
import type { ThumbnailBox } from 'virtual:ddmc-thumbnails'

export type { ThumbnailBox }

const urls = import.meta.glob('../../../../packages/*/test/browser/__screenshots__/**/*-chromium-darwin.png', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
}) as Record<string, string>

export function thumbnailUrl(contractName: string): string | undefined {
  const rel = thumbnailPaths[contractName]
  return rel ? urls[`../../../../${rel}`] : undefined
}

export function thumbnailBox(contractName: string): ThumbnailBox | undefined {
  return thumbnailBoxes[contractName]
}
