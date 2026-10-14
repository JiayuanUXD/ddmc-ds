// 组件总览缩略图（方案 §5.1；设计负责人 2026-10-09 第二次调整起是单独生成的透明缩略图）：每个契约一张 <契约名>.webp（无损 WebP），画的是它的第一个示例，
// 透明背景、裁到组件内容、按设计变量 docs.overview-thumbnail-density 的像素密度出图，由 pnpm docs:thumbnails 生成、提交在 ../thumbnails/
// （做法见 scripts/thumbnails.ts 顶部；是否与契约、示例对得上、有没有过期，由 test/thumbnails.test.ts 守着）。
// - manifest.json：每张图的 CSS 尺寸（组件的真实尺寸）与是不是整屏，总览卡片按它把组件居中、等比缩到放得下（样式见 styles/overview.css）。
//   同目录的 sources.json 是生成记录，这里不引入，不进产物。
// - ?url&no-inline 是有意的：Vite 默认把 4 KB 以下的图内联成 base64 写进 JS，曾让总览页 chunk 涨到 366 kB；不内联后每张图都是带哈希的独立文件，
//   浏览器只在卡片靠近视口时请求（img 是 loading="lazy"）。开发服务器里地址后面会多一段 ?no-inline，只是文字上的差别。
// - glob 是 eager 的，只收这个目录里的 WebP（每个契约一张）。原来 glob 的是各包全部截图基准图（265 张，约 3.7 MB 进 dist，只有 95 张被卡片引用）。
// 组件暗黑模式 D5（主会话补充说明 D5-notes.md 裁定 2）：每个契约还有一张暗色缩略图（../thumbnails/dark/，同一套生成，清单是 dark/manifest.json）。
// 两套的地址都只是字符串（?url&no-inline），总览页按外壳当前的主题只把其中一套放进 <img>，浏览器只请求那一套；切换主题时才请求另一套。
import manifest from '../thumbnails/manifest.json'
import darkManifest from '../thumbnails/dark/manifest.json'

/** 总览卡片上的一张缩略图：图的地址、组件的真实尺寸（CSS 像素）、是不是整屏 */
export interface Thumbnail {
  src: string
  width: number
  height: number
  /** 内容占满整个设备框（ImageViewer、骨架；浮层在取景页里就地展示，不是整屏）：本身就是一块屏幕，四周不另加留白 */
  fillsScreen: boolean
}

const urls = import.meta.glob('../thumbnails/*.webp', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
}) as Record<string, string>

const darkUrls = import.meta.glob('../thumbnails/dark/*.webp', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
}) as Record<string, string>

const entries = manifest as Record<string, Omit<Thumbnail, 'src'>>
const darkEntries = darkManifest as Record<string, Omit<Thumbnail, 'src'>>

/** 一个契约在某个主题下的缩略图（默认浅色）：浅色在 ../thumbnails/，暗色在 ../thumbnails/dark/ */
export function thumbnailOf(contractName: string, theme: 'light' | 'dark' = 'light'): Thumbnail | undefined {
  const [table, srcs, dir] = theme === 'dark' ? [darkEntries, darkUrls, '../thumbnails/dark'] : [entries, urls, '../thumbnails']
  // 只认清单自己的键（Object.hasOwn），与 preview/PreviewComponent.tsx 同一写法
  if (!Object.hasOwn(table, contractName)) return undefined
  const src = srcs[`${dir}/${contractName}.webp`]
  return src ? { src, ...table[contractName]! } : undefined
}
