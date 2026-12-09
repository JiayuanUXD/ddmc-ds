// 组件总览缩略图（方案 §5.1）：每个契约一张，画的是它的第一个示例。
//
// 设计负责人 2026-10-09 第二次调整（「卡片上的组件有些模糊」「去掉组件的白色背景」）之前，缩略图直接用各包浏览器测试的截图基准图：1 倍像素、白底，
// 文档站在构建期量出组件内容的包围盒，把组件从白底里裁出来、垫在一块浅色画布上显示——小组件按真实尺寸显示，2 倍屏上每个像素被放大成 2 × 2，看着发虚。
// 现在改成单独出一份缩略图：`pnpm docs:thumbnails`（scripts/generate-thumbnails.ts）用 Playwright 按设计变量 docs.overview-thumbnail-density 的设备像素比、
// 透明背景（omitBackground）渲染每个契约的第一个示例，用这里的 cropThumbnail 裁到组件内容，提交在 apps/docs/src/thumbnails/：
// - <契约名>.webp：透明背景、裁到组件内容的缩略图。无损 WebP（不是 PNG）：同样无损、带透明通道，字节约为无损 PNG 的一半
//   （95 张实测 4.63 MB → 2.33 MB），总览页的图片总字节与原来 1 倍像素的截图基准图相当；
// - manifest.json：总览页用的数据（每张图的 CSS 尺寸、是不是整屏），由 src/data/thumbnails.ts 引入；
// - sources.json：生成记录（出图设置、生成环境、取的哪个示例、示例源码与截图基准图的哈希、每张 webp 自己的哈希、像素尺寸），不进产物，
//   只给 test/thumbnails.test.ts 判断缩略图有没有过期：示例改了、组件外观变了（各包的截图测试会逼着更新截图基准图），没重新生成就失败；
//   图被单独改过、换过（没经过生成脚本）也失败。
// - dark/：暗色缩略图（组件暗黑模式 D5，主会话补充说明 D5-notes.md 裁定 2）——同一个示例在 data-theme="dark" 下的渲染，同样的密度、透明背景、裁切与无损 WebP，
//   清单是 dark/manifest.json；生成记录里每条的 dark 记它对应的暗色截图基准图（<浅色名>-dark-chromium-darwin.png，D4）与哈希。总览页按外壳当前的主题只加载一套。
//
// 过期判断的局限（缩略图评审 Minor）：示例源码的哈希只覆盖第一个示例自己的代码（demos.tsx 里那一个示例函数），示例引入的组件实现、它们的依赖、设计变量
// 都不在哈希里。组件外观变了靠截图基准图的哈希间接发现（各包的截图测试会逼着更新基准图）；只在 3 倍像素、或只在透明区域（基准图是不透明的白底或页面底）
// 才看得出来的变化，基准图不变，这里也就发现不了——改了这类东西要自己重跑 pnpm docs:thumbnails。
// 只在 macOS 上生成（assertThumbnailPlatform）：截图基准图是 macOS 上的 Chromium 截的（文件名 -chromium-darwin），字体与抗锯齿随平台变，
// 别的平台生成的缩略图与基准图不是同一套像素；生成环境（平台、处理器、系统版本、Playwright 与 Chromium 版本）记在 sources.json 里。
//
// 示例怎么渲染与截图基准图一致（packages/*/test/browser 的截图循环）：参考机型视口（layout.screen）、示例外面包一层 line-height: 0 的 div、对这个 div 截图。
// 例外（设计负责人 2026-10-14「弹窗组件画布内的设备和透明遮罩去掉，仅保留弹窗本身即可」「其他浮层组件也一起改」）：Dialog、Sheet、Toast、Menu 的示例在取景页里
// 套上「浮层就地展示」（清单 src/preview/in-place-overlays.ts，见 thumbnail-capture/main.tsx），缩略图只有组件自己画的东西，截图基准图仍是真实的整屏浮层。
// 所以就地展示的代码改了，截图基准图不变、单靠它发现不了缩略图过期（评审 Minor 4）：这四条另外登记就地展示相关文件的哈希（inPlaceHashes，文件见 inPlaceSourceFiles）。
// 所以截图基准图仍是每个契约第一个示例的出处登记，这里按三个包截图完整性测试的同一套路径规则找到它（只用来算哈希）：
// packages/ui/test/screenshot-completeness.test.ts（antd 封装组件在 screenshot-registry.ts 登记的文件里，其余在 components.test.tsx）、
// packages/biz 的 components.test.tsx、packages/blocks 的 blocks.test.tsx（骨架用 template-<注册表键> 前缀）。找不到直接报错（方案 §13）。
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import sharp from 'sharp'
import { tsImport } from 'tsx/esm/api'
import { inPlaceCanvasOf } from '../src/preview/in-place-overlays.js'
import { loadNodeContracts } from './contracts-node.js'
import { extractDemoSources } from './demo-source.js'

/** 缩略图目录（相对仓库根） */
export const THUMBNAILS_DIR = 'apps/docs/src/thumbnails'
/** 总览页用的数据：契约名 → ThumbnailEntry */
export const THUMBNAIL_MANIFEST_FILE = 'manifest.json'
/** 生成记录：ThumbnailSourcesFile */
export const THUMBNAIL_SOURCES_FILE = 'sources.json'
/** 缩略图文件的扩展名：<契约名>.webp（无损 WebP） */
export const THUMBNAIL_EXTENSION = '.webp'
/** 缩略图的 WebP 编码参数 */
export const THUMBNAIL_WEBP_OPTIONS = { quality: 85, alphaQuality: 100, smartSubsample: true, effort: 6 } as const
const SCREENSHOT_SUFFIX = '-chromium-darwin.png'
/** 暗色截图基准图：浅色名后加 -dark（组件暗黑模式 D4 的 286 张） */
const DARK_SCREENSHOT_SUFFIX = '-dark-chromium-darwin.png'

/** 深浅两套缩略图（组件暗黑模式 D5） */
export const THUMBNAIL_THEMES = ['light', 'dark'] as const
export type ThumbnailTheme = (typeof THUMBNAIL_THEMES)[number]

/** 一套缩略图所在的目录（相对仓库根）：浅色在缩略图目录本身，暗色在它下面的 dark/ */
export function thumbnailDir(theme: ThumbnailTheme): string {
  return theme === 'dark' ? `${THUMBNAILS_DIR}/dark` : THUMBNAILS_DIR
}

/** 建议在 macOS 上生成（其他平台只警告、不再拒绝）：截图基准图是 macOS 上的 Chromium 截的，字体与抗锯齿随平台变（见顶部「过期判断的局限」后一段） */
export function assertThumbnailPlatform(platform: string): void {
  if (platform !== 'darwin') {
    console.warn(`缩略图建议在 macOS 上生成（当前平台 ${platform}）：截图基准图是 macOS 上的 Chromium 截的（-chromium-darwin），别的平台字体与抗锯齿略有不同，生成的缩略图与基准图可能有细微差别；实际平台记在 sources.json 的 environment 里`)
  }
}

/** 总览页用的一张缩略图：组件内容的 CSS 尺寸（真实尺寸，整数 CSS 像素；图的像素是它乘以密度，太高的按高度上限缩小），是不是整屏 */
export interface ThumbnailEntry {
  width: number
  height: number
  /** 内容占满整个设备框（ImageViewer、骨架；Dialog、Sheet 等浮层在取景页里就地展示，不是整屏）：本身就是一块屏幕 */
  fillsScreen: boolean
}

/** 出图设置，都取自设计变量 */
export interface ThumbnailSettings {
  /** 设备像素比（docs.overview-thumbnail-density）：1 个 CSS 像素出几个图像像素 */
  density: number
  /** 高度上限（docs.overview-thumbnail-height，CSS 像素）：比它高的组件只会缩小显示，像素高按它乘以密度出图 */
  maxHeight: number
  /** 设备框（layout.screen，CSS 像素）：渲染示例的视口 */
  screen: { width: number; height: number }
}

/** 一张缩略图的出处：第一个示例与它的截图基准图（都相对仓库根），以及两者的 sha256；暗色缩略图对应同一个示例的暗色截图基准图。
 * 就地展示的浮层另有 inPlaceHashes：就地展示相关文件（相对仓库根）→ sha256，见 inPlaceSourceFiles */
export interface ThumbnailSource {
  demo: string
  demoFile: string
  baseline: string
  demoHash: string
  baselineHash: string
  darkBaseline: string
  darkBaselineHash: string
  inPlaceHashes?: Record<string, string>
}

/** 就地展示相关、每个浮层共用的文件（相对仓库根）：清单本身、读上下文的模块、Provider 模块、就地展示的样式表、设备容器（按内容定高的分支） */
export const IN_PLACE_COMMON_FILES = [
  'apps/docs/src/preview/in-place-overlays.ts',
  'packages/ui/src/device/overlay-in-place-context.ts',
  'packages/ui/src/device/overlay-in-place.tsx',
  'packages/ui/src/device/overlay-in-place.css',
  'packages/ui/src/device/DeviceProvider.tsx',
] as const

/** 就地展示的契约的缩略图还取决于哪些文件：共用的那几个，加组件自己的源文件（就地展示的分支所在，<source>/<契约名>.tsx）；不是就地展示的契约返回 undefined */
export function inPlaceSourceFiles(contract: { name: string; source: string }): string[] | undefined {
  if (!inPlaceCanvasOf(contract.name)) return undefined
  return [...IN_PLACE_COMMON_FILES, `${contract.source}/${contract.name}.tsx`]
}

/** 生成环境（缩略图评审 Minor）：平台、处理器、系统版本、Playwright 与 Chromium 的版本 */
export interface ThumbnailEnvironment {
  platform: string
  arch: string
  osRelease: string
  playwright: string
  chromium: string
}

/** 生成记录里一张图：对应的截图基准图与哈希、图的像素尺寸、图本身的 sha256 */
export interface ThumbnailImageRecord {
  baseline: string
  baselineHash: string
  pixelWidth: number
  pixelHeight: number
  webpHash: string
}

/** sources.json 的内容：每个契约一条，浅色那一张的记录在条目本身（与 D5 之前的字段相同，另加 webpHash），暗色那一张在 dark */
export interface ThumbnailSourcesFile {
  settings: ThumbnailSettings
  environment: ThumbnailEnvironment
  thumbnails: Record<string, ThumbnailImageRecord & { demo: string; demoHash: string; dark: ThumbnailImageRecord; inPlaceHashes?: Record<string, string> }>
}

export const sha256 = (data: string | Buffer) => createHash('sha256').update(data).digest('hex')

/** 契约名 → 它第一个示例的出处（示例名、示例文件、浅色与暗色截图基准图，以及它们的哈希） */
export async function resolveThumbnailSources(repoRoot: string): Promise<Record<string, ThumbnailSource>> {
  const { all, templateKeyByName } = await loadNodeContracts()
  const registry = (await tsImport(pathToFileURL(join(repoRoot, 'packages/ui/test/screenshot-registry.ts')).href, import.meta.url)) as {
    ANTD_WRAPPER_SCREENSHOT_FILES: Record<string, string>
  }
  const result: Record<string, ThumbnailSource> = {}
  for (const contract of all) {
    const kebab = contract.source.split('/').at(-1)!
    const demoFile = `${contract.source}/${kebab}.demos.tsx`
    const [first] = extractDemoSources(readFileSync(join(repoRoot, demoFile), 'utf8'), demoFile)
    if (!first) throw new Error(`${contract.name} 没有示例，无法生成缩略图`)
    const templateKey = templateKeyByName.get(contract.name)
    const baseline =
      contract.layer === 'ui'
        ? `packages/ui/test/browser/__screenshots__/${registry.ANTD_WRAPPER_SCREENSHOT_FILES[contract.name] ?? 'components.test.tsx'}/${kebab}-${first.name}${SCREENSHOT_SUFFIX}`
        : contract.layer === 'biz'
          ? `packages/biz/test/browser/__screenshots__/components.test.tsx/${kebab}-${first.name}${SCREENSHOT_SUFFIX}`
          : `packages/blocks/test/browser/__screenshots__/blocks.test.tsx/${templateKey ? `template-${templateKey}` : kebab}-${first.name}${SCREENSHOT_SUFFIX}`
    if (!existsSync(join(repoRoot, baseline))) throw new Error(`${contract.name} 的截图基准图不存在：${baseline}`)
    const darkBaseline = baseline.slice(0, -SCREENSHOT_SUFFIX.length) + DARK_SCREENSHOT_SUFFIX
    if (!existsSync(join(repoRoot, darkBaseline))) throw new Error(`${contract.name} 的暗色截图基准图不存在：${darkBaseline}`)
    const inPlaceFiles = inPlaceSourceFiles(contract)
    for (const file of inPlaceFiles ?? []) if (!existsSync(join(repoRoot, file))) throw new Error(`${contract.name} 的就地展示文件不存在：${file}`)
    result[contract.name] = {
      demo: first.name,
      demoFile,
      baseline,
      demoHash: sha256(first.code),
      baselineHash: sha256(readFileSync(join(repoRoot, baseline))),
      darkBaseline,
      darkBaselineHash: sha256(readFileSync(join(repoRoot, darkBaseline))),
      ...(inPlaceFiles ? { inPlaceHashes: Object.fromEntries(inPlaceFiles.map((file) => [file, sha256(readFileSync(join(repoRoot, file)))])) } : {}),
    }
  }
  return result
}

/** 读构建产物 packages/tokens/dist/tokens.json 里一个设计变量的取值 */
function readTokenValue(repoRoot: string, path: string): unknown {
  const manifest = JSON.parse(readFileSync(join(repoRoot, 'packages/tokens/dist/tokens.json'), 'utf8')) as { tokens: { path: string; value: unknown }[] }
  return manifest.tokens.find((token) => token.path === path)?.value
}

/** 出图设置：像素密度、高度上限、设备框，都取自设计变量 */
export function readThumbnailSettings(repoRoot: string): ThumbnailSettings {
  const px = (path: string) => {
    const value = readTokenValue(repoRoot, path)
    const match = typeof value === 'string' ? /^(\d+)px$/.exec(value) : null
    if (!match) throw new Error(`${path} 的取值不是整数像素，生成不了缩略图：${JSON.stringify(value)}`)
    return Number(match[1])
  }
  const density = readTokenValue(repoRoot, 'docs.overview-thumbnail-density')
  if (typeof density !== 'number' || !Number.isInteger(density) || density < 1) {
    throw new Error(`docs.overview-thumbnail-density 的取值不是正整数，生成不了缩略图：${JSON.stringify(density)}`)
  }
  return {
    density,
    maxHeight: px('docs.overview-thumbnail-height'),
    screen: { width: px('layout.screen.width'), height: px('layout.screen.height') },
  }
}

/** 裁出来的一张缩略图：无损 WebP 数据、总览页用的 CSS 尺寸、像素尺寸 */
export interface CroppedThumbnail {
  webp: Buffer
  entry: ThumbnailEntry
  pixelWidth: number
  pixelHeight: number
}

/**
 * 把一张透明背景的截图（按 settings.density 的设备像素比截的，原图像素坐标）裁成缩略图：
 * 1. 组件内容 = 不透明度不为 0 的像素（淡阴影这样的半透明像素也算，是画出来的东西）；它们围成的矩形按 CSS 像素（density 个像素一格）向外对齐，
 *    CSS 尺寸是整数，贴边时向外补透明像素。整张都透明（什么也没画出来）直接报错，不出一张空图；
 * 2. 整屏：截图就是整个设备框（settings.screen）、内容从顶上起铺满整个宽度（整屏遮罩、页面底）的，取整张图（最底下几行透明也不截掉）；
 * 3. 比高度上限（settings.maxHeight）高的按上限乘以密度的像素高缩小（宽按比例），它们在总览里只会缩小显示，多出来的像素用不上；CSS 尺寸仍是原来的。
 */
export async function cropThumbnail(screenshot: Buffer, settings: ThumbnailSettings): Promise<CroppedThumbnail> {
  const d = settings.density
  const { data, info } = await sharp(screenshot).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const { width, height, channels } = info
  let [x0, y0, x1, y1] = [width, height, -1, -1]
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * channels + 3] === 0) continue
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
    }
  }
  if (x1 < 0) throw new Error('截图里没有画出任何东西（整张都是透明的），不生成空的缩略图')
  // 按 CSS 像素向外对齐：[left, right)、[top, bottom) 都是 d 的整数倍
  let [left, top, right, bottom] = [Math.floor(x0 / d) * d, Math.floor(y0 / d) * d, Math.ceil((x1 + 1) / d) * d, Math.ceil((y1 + 1) / d) * d]
  const isScreen = width === settings.screen.width * d && height === settings.screen.height * d
  const fillsScreen = isScreen && left === 0 && top === 0 && right === width
  if (fillsScreen) [left, top, right, bottom] = [0, 0, width, height]
  const cssWidth = (right - left) / d
  const cssHeight = (bottom - top) / d
  // 截图本身的宽高不是 d 的整数倍时，对齐后可能超出原图：先裁原图里有的部分，再在右、下补透明像素
  const inside = { left, top, width: Math.min(right, width) - left, height: Math.min(bottom, height) - top }
  let image = sharp(data, { raw: { width, height, channels } })
    .extract(inside)
    .extend({ right: right - left - inside.width, bottom: bottom - top - inside.height, background: { r: 0, g: 0, b: 0, alpha: 0 } })
  let [pixelWidth, pixelHeight] = [right - left, bottom - top]
  if (cssHeight > settings.maxHeight) {
    // extract/extend 与 resize 在同一条流水线里先后顺序不由调用顺序决定，先落成像素再缩小
    const cropped = await image.raw().toBuffer({ resolveWithObject: true })
    pixelHeight = settings.maxHeight * d
    pixelWidth = Math.round((cropped.info.width * pixelHeight) / cropped.info.height)
    image = sharp(cropped.data, { raw: { width: cropped.info.width, height: cropped.info.height, channels: cropped.info.channels } }).resize({
      width: pixelWidth,
      height: pixelHeight,
      fit: 'fill',
    })
  }
  // 有损 WebP 画面（quality 85）+ 无损透明通道（alphaQuality 100）：透明边界与裁切判断不受影响，体积约为无损的一半
  const webp = await image.webp(THUMBNAIL_WEBP_OPTIONS).toBuffer()
  return { webp, entry: { width: cssWidth, height: cssHeight, fillsScreen }, pixelWidth, pixelHeight }
}
