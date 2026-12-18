// 组件总览缩略图（设计负责人 2026-10-09 第二次调整：卡片上的组件不清楚、去掉组件外围的白色背景）。
// 缩略图不再直接用各包 1 倍像素的截图基准图，改由 `pnpm docs:thumbnails`（scripts/generate-thumbnails.ts）按设计变量 docs.overview-thumbnail-density
// 的像素密度、透明背景渲染每个契约的第一个示例，裁到组件内容的包围盒，提交在 apps/docs/src/thumbnails/。
// 组件暗黑模式 D5（主会话补充说明 D5-notes.md 裁定 2）起每个契约还有一张暗色缩略图（dark/<契约名>.webp，同样 3 倍、透明、无损，取自同一个示例在
// data-theme="dark" 下的渲染，对应暗色截图基准图），总览页按外壳当前的主题只加载其中一套。
// 这里守着这几件事：
// 1. 缩略图与契约、示例一一对应，且不过期——生成时记下了第一个示例的源码与它（浅色、暗色）截图基准图的哈希，示例或组件外观（截图基准图）改了没重新生成就失败；
//    每张 webp 自己的哈希也记下来，图被单独改过、换过（没经过生成脚本）也失败；生成环境（平台、Playwright 与 Chromium 版本）记在生成记录里，只在 macOS 上生成；
// 2. 产物本身（深浅两套）：无损 WebP、带透明通道、裁到内容、像素尺寸 = CSS 尺寸 × 密度（太高的按高度上限缩小）；
// 3. 裁切算法（cropThumbnail）本身，用画出来的小图核对。
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { describe, expect, it, vi } from 'vitest'
import { loadNodeContracts } from '../scripts/contracts-node.js'
import { extractDemoSources } from '../scripts/demo-source.js'
import {
  THUMBNAIL_EXTENSION,
  THUMBNAIL_MANIFEST_FILE,
  THUMBNAIL_SOURCES_FILE,
  THUMBNAIL_THEMES,
  THUMBNAILS_DIR,
  assertThumbnailPlatform,
  cropThumbnail,
  readThumbnailSettings,
  resolveThumbnailSources,
  thumbnailDir,
} from '../scripts/thumbnails.js'
import type { ThumbnailEntry, ThumbnailSettings, ThumbnailSourcesFile, ThumbnailTheme } from '../scripts/thumbnails.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
const DIR = join(REPO_ROOT, THUMBNAILS_DIR)
/** 暗色缩略图在缩略图目录下的 dark/（组件暗黑模式 D5） */
const DARK_DIR = join(DIR, 'dark')
const dirOf = (theme: ThumbnailTheme) => join(REPO_ROOT, thumbnailDir(theme))
/** 一套缩略图在生成记录里的那一条：浅色是记录本身，暗色是记录里的 dark */
const recordOf = (sources: ThumbnailSourcesFile, name: string, theme: ThumbnailTheme) =>
  theme === 'light' ? sources.thumbnails[name]! : sources.thumbnails[name]!.dark
const REGENERATE = '运行 pnpm docs:thumbnails 重新生成'

function readJson<T>(file: string): T {
  expect(existsSync(file), `${file} 不存在，${REGENERATE}`).toBe(true)
  return JSON.parse(readFileSync(file, 'utf8')) as T
}

const sha256 = (data: string | Buffer) => createHash('sha256').update(data).digest('hex')

/** WebP（RIFF 容器）里各个块的类型：从第 12 字节起，每块是 4 字节类型、4 字节长度（小端）、数据（奇数长度补一个字节） */
function webpChunks(file: Buffer): string[] {
  expect(file.toString('latin1', 0, 4) + file.toString('latin1', 8, 12), '是 RIFF / WEBP 文件').toBe('RIFFWEBP')
  const chunks: string[] = []
  for (let offset = 12; offset + 8 <= file.length; ) {
    const size = file.readUInt32LE(offset + 4)
    chunks.push(file.toString('latin1', offset, offset + 4))
    offset += 8 + size + (size % 2)
  }
  return chunks
}

/** 设计变量清单里一个变量的取值（独立读 tokens.json，不经过被测的 readThumbnailSettings） */
function tokenValue(path: string): unknown {
  const manifest = JSON.parse(readFileSync(join(REPO_ROOT, 'packages/tokens/dist/tokens.json'), 'utf8')) as { tokens: { path: string; value: unknown }[] }
  return manifest.tokens.find((t) => t.path === path)?.value
}

describe('缩略图与契约、示例一一对应且不过期', () => {
  it('总览用的清单与生成记录，键恰好都是全部契约名', async () => {
    const { all } = await loadNodeContracts()
    const names = all.map((c) => c.name).sort()
    const manifest = readJson<Record<string, ThumbnailEntry>>(join(DIR, THUMBNAIL_MANIFEST_FILE))
    const sources = readJson<ThumbnailSourcesFile>(join(DIR, THUMBNAIL_SOURCES_FILE))
    expect(Object.keys(manifest).sort(), `总览清单与契约不一致，${REGENERATE}`).toEqual(names)
    expect(Object.keys(sources.thumbnails).sort(), `生成记录与契约不一致，${REGENERATE}`).toEqual(names)
    // 暗黑模式 D5：暗色缩略图的清单也恰好是全部契约名
    const darkManifest = readJson<Record<string, ThumbnailEntry>>(join(DARK_DIR, THUMBNAIL_MANIFEST_FILE))
    expect(Object.keys(darkManifest).sort(), `暗色缩略图的总览清单与契约不一致，${REGENERATE}`).toEqual(names)
  })

  it('每个契约一张 <契约名>.webp，缩略图目录里没有多余的图（也没有别的格式的图）', async () => {
    const { all } = await loadNodeContracts()
    expect(THUMBNAIL_EXTENSION).toBe('.webp')
    const images = readdirSync(DIR).filter((f) => /\.(png|webp|jpe?g|avif|gif)$/.test(f)).sort()
    expect(images).toEqual(all.map((c) => `${c.name}.webp`).sort())
  })

  it('暗色缩略图：dark/ 里每个契约一张 <契约名>.webp，没有多余的图（也没有别的格式的图）', async () => {
    const { all } = await loadNodeContracts()
    expect(thumbnailDir('dark')).toBe(`${THUMBNAILS_DIR}/dark`)
    const images = readdirSync(DARK_DIR).filter((f) => /\.(png|webp|jpe?g|avif|gif)$/.test(f)).sort()
    expect(images).toEqual(all.map((c) => `${c.name}.webp`).sort())
  })

  it('每张缩略图取自它的第一个示例；示例源码与截图基准图的哈希与生成时一致（改了没重新生成就失败）', async () => {
    const { all } = await loadNodeContracts()
    const recorded = readJson<ThumbnailSourcesFile>(join(DIR, THUMBNAIL_SOURCES_FILE)).thumbnails
    const current = await resolveThumbnailSources(REPO_ROOT)
    for (const contract of all) {
      // 第一个示例与它的源码哈希由测试独立算一遍，不只信 resolveThumbnailSources
      const kebab = contract.source.split('/').at(-1)!
      const demosFile = join(REPO_ROOT, contract.source, `${kebab}.demos.tsx`)
      const [first] = extractDemoSources(readFileSync(demosFile, 'utf8'), demosFile)
      expect(current[contract.name]!.demo, `${contract.name} 的缩略图示例`).toBe(first!.name)
      expect(current[contract.name]!.demoHash, `${contract.name} 的示例源码哈希`).toBe(sha256(first!.code))
      expect(current[contract.name]!.baselineHash, `${contract.name} 的截图基准图哈希`).toBe(sha256(readFileSync(join(REPO_ROOT, current[contract.name]!.baseline))))
      const { demo, baseline, demoHash, baselineHash, inPlaceHashes } = recorded[contract.name]! as ThumbnailSourcesFile['thumbnails'][string] & { inPlaceHashes?: Record<string, string> }
      expect({ demo, baseline, demoHash, baselineHash, inPlaceHashes }, `${contract.name} 的缩略图过期了（第一个示例、示例源码、截图基准图或就地展示的代码变了），${REGENERATE}`).toEqual({
        demo: current[contract.name]!.demo,
        baseline: current[contract.name]!.baseline,
        demoHash: current[contract.name]!.demoHash,
        baselineHash: current[contract.name]!.baselineHash,
        inPlaceHashes: (current[contract.name] as { inPlaceHashes?: Record<string, string> }).inPlaceHashes,
      })
    }
  })

  // 评审 Minor 4（2026-10-14）：就地展示的四个浮层（Dialog、Sheet、Toast、Menu）在取景页里套「浮层就地展示」，缩略图画的是就地展示的样子，
  // 而登记的截图基准图是真实的整屏浮层——就地展示的代码改了，截图基准图不变，单靠它发现不了缩略图过期。这四条另外登记就地展示相关文件的 sha256：
  // 清单本身、读上下文的模块、Provider 模块、就地展示的样式表、设备容器（按内容定高的分支），以及组件自己的源文件（就地展示的分支所在）。
  // 文件清单在这里独立写一遍，不只信生成脚本
  it('就地展示的四个浮层另外登记就地展示相关文件的哈希（改了没重新生成就失败）；其余契约没有这一项', async () => {
    const { all } = await loadNodeContracts()
    const recorded = readJson<ThumbnailSourcesFile>(join(DIR, THUMBNAIL_SOURCES_FILE)).thumbnails as Record<string, { inPlaceHashes?: Record<string, string> }>
    const IN_PLACE = ['Dialog', 'Sheet', 'Toast', 'Menu']
    const COMMON = [
      'apps/docs/src/preview/in-place-overlays.ts',
      'packages/ui/src/device/overlay-in-place-context.ts',
      'packages/ui/src/device/overlay-in-place.tsx',
      'packages/ui/src/device/overlay-in-place.css',
      'packages/ui/src/device/DeviceProvider.tsx',
    ]
    for (const contract of all) {
      const entry = recorded[contract.name]!
      if (!IN_PLACE.includes(contract.name)) {
        expect(entry.inPlaceHashes, `${contract.name} 不是就地展示的浮层，不登记`).toBeUndefined()
        continue
      }
      const files = [...COMMON, `${contract.source}/${contract.name}.tsx`].sort()
      expect(Object.keys(entry.inPlaceHashes ?? {}).sort(), `${contract.name} 登记的就地展示文件，${REGENERATE}`).toEqual(files)
      for (const file of files) expect(entry.inPlaceHashes![file], `${contract.name}：${file} 的哈希，${REGENERATE}`).toBe(sha256(readFileSync(join(REPO_ROOT, file))))
    }
  })

  // 暗黑模式 D5：暗色缩略图对应同一个示例的暗色截图基准图（浅色名后加 -dark，D4 的 286 张），它的哈希同样记在生成记录里
  it('暗色缩略图取自同一个示例的暗色截图基准图（<浅色名>-dark-chromium-darwin.png），哈希与生成时一致（组件暗色外观改了没重新生成就失败）', async () => {
    const { all } = await loadNodeContracts()
    const recorded = readJson<ThumbnailSourcesFile>(join(DIR, THUMBNAIL_SOURCES_FILE)).thumbnails
    const current = await resolveThumbnailSources(REPO_ROOT)
    for (const contract of all) {
      const { baseline, darkBaseline, darkBaselineHash } = current[contract.name]!
      expect(darkBaseline, `${contract.name} 的暗色截图基准图`).toBe(baseline.replace(/-chromium-darwin\.png$/, '-dark-chromium-darwin.png'))
      expect(existsSync(join(REPO_ROOT, darkBaseline)), `${darkBaseline} 不存在`).toBe(true)
      expect(darkBaselineHash).toBe(sha256(readFileSync(join(REPO_ROOT, darkBaseline))))
      const { baseline: recordedBaseline, baselineHash } = recorded[contract.name]!.dark
      expect({ baseline: recordedBaseline, baselineHash }, `${contract.name} 的暗色缩略图过期了（暗色截图基准图变了），${REGENERATE}`).toEqual({ baseline: darkBaseline, baselineHash: darkBaselineHash })
    }
  })

  // 缩略图评审 Minor：每张 webp 的哈希记进生成记录。示例与截图基准图的哈希只说明「生成时用的是哪份示例、哪张基准图」，图本身被单独改过、换过
  // （没经过 pnpm docs:thumbnails）它们看不出来
  it('生成记录里每张 webp（浅色、暗色）的 sha256 与文件一致（图被单独改过、换过就失败）', () => {
    const sources = readJson<ThumbnailSourcesFile>(join(DIR, THUMBNAIL_SOURCES_FILE))
    for (const theme of THUMBNAIL_THEMES) {
      for (const name of Object.keys(sources.thumbnails)) {
        const file = join(dirOf(theme), `${name}${THUMBNAIL_EXTENSION}`)
        expect(recordOf(sources, name, theme).webpHash, `${theme} ${name} 的 webp 哈希，${REGENERATE}`).toBe(sha256(readFileSync(file)))
      }
    }
  })

  // 缩略图评审 Minor：截图基准图是 macOS 上的 Chromium 截的（文件名 -chromium-darwin），字体渲染随平台变，换了平台生成的缩略图与基准图对不上
  it('生成记录写明生成环境（平台、处理器、系统版本、Playwright 与 Chromium 版本）', () => {
    const { environment } = readJson<ThumbnailSourcesFile>(join(DIR, THUMBNAIL_SOURCES_FILE))
    expect(environment.platform).toMatch(/\S/)
    for (const key of ['arch', 'osRelease', 'playwright', 'chromium'] as const) expect(environment[key], `生成环境的 ${key}`).toMatch(/\S/)
    expect(environment.playwright, 'Playwright 的版本号').toMatch(/^\d+\.\d+\.\d+/)
    expect(environment.chromium, 'Chromium 的版本号').toMatch(/^\d+\.\d+\.\d+\.\d+$/)
  })

  it('不在 macOS 上只警告、不拒绝生成（assertThumbnailPlatform）', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(() => assertThumbnailPlatform('darwin')).not.toThrow()
    expect(warn).not.toHaveBeenCalled()
    for (const platform of ['linux', 'win32']) expect(() => assertThumbnailPlatform(platform), platform).not.toThrow()
    expect(warn).toHaveBeenCalledTimes(2)
    warn.mockRestore()
  })

  it('生成时的像素密度、高度上限、设备框就是现在的设计变量（docs.overview-thumbnail-density、docs.overview-thumbnail-height、layout.screen）', () => {
    const px = (path: string) => {
      const value = tokenValue(path)
      expect(value, path).toMatch(/^\d+px$/)
      return parseFloat(String(value))
    }
    const expected: ThumbnailSettings = {
      density: tokenValue('docs.overview-thumbnail-density') as number,
      maxHeight: px('docs.overview-thumbnail-height'),
      screen: { width: px('layout.screen.width'), height: px('layout.screen.height') },
    }
    expect(Number.isInteger(expected.density) && expected.density >= 2, '像素密度是不小于 2 的整数（2 倍屏上不放大像素）').toBe(true)
    expect(readThumbnailSettings(REPO_ROOT)).toEqual(expected)
    expect(readJson<ThumbnailSourcesFile>(join(DIR, THUMBNAIL_SOURCES_FILE)).settings, `设计变量改了，${REGENERATE}`).toEqual(expected)
  })
})

// 暗黑模式 D5：深浅两套逐套核对（浅色那一套的断言与原来相同）
describe.each(THUMBNAIL_THEMES)('缩略图产物（%s）：透明背景、裁到组件内容、按密度出图', (theme) => {
  // 无损：WebP 的图像数据块是 VP8L（无损编码，透明通道在里面）；有损编码是「VP8 」块，有损带透明还会多一个 ALPH 块。
  // 透明通道：组件铺满自己包围盒的（通栏的条、整块的卡片）每个像素都不透明，编码器不写透明通道，这时核对像素确实都不透明
  it('每张都是无损 WebP，带透明通道（组件铺满包围盒、没有一个透明像素的除外）；像素尺寸 = CSS 尺寸 × 密度，比高度上限高的按上限缩小，宽高比不变；CSS 尺寸是整数', async () => {
    const manifest = readJson<Record<string, ThumbnailEntry>>(join(dirOf(theme), THUMBNAIL_MANIFEST_FILE))
    const sources = readJson<ThumbnailSourcesFile>(join(DIR, THUMBNAIL_SOURCES_FILE))
    const { settings } = sources
    for (const [name, entry] of Object.entries(manifest)) {
      const file = readFileSync(join(dirOf(theme), `${name}.webp`))
      const meta = await sharp(file).metadata()
      expect(meta.format, name).toBe('webp')
      if (!meta.hasAlpha) {
        const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
        let transparent = 0
        for (let i = 3; i < data.length; i += info.channels) if (data[i] !== 255) transparent++
        expect(transparent, `${name} 没有透明通道，那每个像素都应该不透明`).toBe(0)
      }
      expect(webpChunks(file), `${name} 要是有损画面编码（VP8 图像块，体积约为无损的一半）`).toEqual(expect.arrayContaining(['VP8 ']))
      expect(webpChunks(file), `${name} 不能是无损编码（VP8L）`).not.toContain('VP8L')
      expect(Number.isInteger(entry.width) && Number.isInteger(entry.height), `${name} 的 CSS 尺寸 ${entry.width}×${entry.height}`).toBe(true)
      expect({ width: meta.width, height: meta.height }, `${name} 的像素尺寸与生成记录一致`).toEqual({ width: recordOf(sources, name, theme).pixelWidth, height: recordOf(sources, name, theme).pixelHeight })
      const shownHeight = Math.min(entry.height, settings.maxHeight)
      expect(meta.height, `${name} 的像素高`).toBe(shownHeight * settings.density)
      if (entry.height <= settings.maxHeight) expect(meta.width, `${name} 的像素宽`).toBe(entry.width * settings.density)
      else expect(Math.abs(meta.width! / meta.height! - entry.width / entry.height), `${name} 按高度上限缩小后宽高比不变`).toBeLessThan(1 / meta.height!)
    }
  })

  // 整屏的取整张设备框（见下面算法用例「整屏」），最底下可以是透明的，不查下边
  it('裁到组件内容：每张图四条边最外一个 CSS 像素宽的带子里都有不透明的像素（不留透明的空边；整屏的不查下边）', async () => {
    const manifest = readJson<Record<string, ThumbnailEntry>>(join(dirOf(theme), THUMBNAIL_MANIFEST_FILE))
    for (const [name, entry] of Object.entries(manifest)) {
      const { data, info } = await sharp(join(dirOf(theme), `${name}.webp`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
      const band = Math.ceil(info.height / entry.height)
      const alphaAt = (x: number, y: number) => data[(y * info.width + x) * 4 + 3]!
      const anyIn = (x0: number, y0: number, x1: number, y1: number) => {
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (alphaAt(x, y) > 0) return true
        return false
      }
      expect(anyIn(0, 0, info.width, band), `${name} 上边`).toBe(true)
      if (!entry.fillsScreen) expect(anyIn(0, info.height - band, info.width, info.height), `${name} 下边`).toBe(true)
      expect(anyIn(0, 0, band, info.height), `${name} 左边`).toBe(true)
      expect(anyIn(info.width - band, 0, info.width, info.height), `${name} 右边`).toBe(true)
    }
  })

  // 原来在 shell-data.test.ts（按截图基准图量包围盒），截图基准图换成透明背景的缩略图后搬到这里，判断相同：
  // 内容占满设备框的（ImageViewer、五个骨架）是整屏，别的不是；小组件只占设备宽度的一小段。
  // 带整屏遮罩的浮层（Dialog、Sheet）原来也是整屏；设计负责人 2026-10-14 起取景页给浮层套上「浮层就地展示」，只剩组件本身（见下一条）
  it('整屏的恰好是 ImageViewer 与五个骨架，CSS 尺寸就是设备框；小组件只占设备宽度的一小段', () => {
    const manifest = readJson<Record<string, ThumbnailEntry>>(join(dirOf(theme), THUMBNAIL_MANIFEST_FILE))
    const { settings } = readJson<ThumbnailSourcesFile>(join(DIR, THUMBNAIL_SOURCES_FILE))
    const fills = Object.entries(manifest).filter(([, entry]) => entry.fillsScreen).map(([name]) => name).sort()
    expect(fills).toEqual(['DialogTemplate', 'ImageViewer', 'PrimaryTemplate', 'SearchTemplate', 'SecondaryTemplate', 'SheetTemplate'])
    for (const name of fills) expect({ width: manifest[name]!.width, height: manifest[name]!.height }, `${name} 是整个设备框`).toEqual(settings.screen)
    for (const name of ['Dialog', 'Sheet', 'Toast', 'Menu', 'Button', 'HomeHeader', 'RichTextDetail']) expect(manifest[name]!.fillsScreen, `${name} 不是整屏`).toBe(false)
    expect(manifest.Button!.width, 'Button 只占设备宽度的一小段').toBeLessThan(settings.screen.width / 2)
    expect(manifest.Menu!.width, 'Menu 只剩菜单本身').toBeLessThan(settings.screen.width / 2)
  })

  // 设计负责人 2026-10-14「弹窗组件画布内的设备和透明遮罩去掉，仅保留弹窗本身即可」，同日「其他浮层组件也一起改」：「全部组件」页浮层的缩略图只剩组件自己画的东西
  // （取景页套上「浮层就地展示」）——Dialog 是弹窗卡片（宽 dialog.width），Sheet 是半屏面板（宽仍是设备宽，矮于一屏），Toast 是气泡、Menu 是三角箭头 + 菜单卡片（都只占设备宽度的一小段）
  it('浮层只剩组件本身：Dialog 宽 dialog.width、高按设计变量算，Sheet 宽 = 设备宽且矮于一屏、Toast 与 Menu 窄于半个设备宽；像素尺寸遵循密度与高度上限', async () => {
    const manifest = readJson<Record<string, ThumbnailEntry>>(join(dirOf(theme), THUMBNAIL_MANIFEST_FILE))
    const sources = readJson<ThumbnailSourcesFile>(join(DIR, THUMBNAIL_SOURCES_FILE))
    const { settings } = sources
    const px = (path: string) => parseFloat(String(tokenValue(path)))
    expect(manifest.Dialog!.width, 'Dialog 只剩弹窗卡片，宽 dialog.width').toBe(px('dialog.width'))
    expect(manifest.Dialog!.height, 'Dialog 只剩弹窗卡片，矮于半屏').toBeLessThan(settings.screen.height / 2)
    // 卡片高按设计变量算（缩略图取第一个示例 feedback：只有一行正文、一个全宽按钮）：文字区上下留白 space.32 × 2（设计负责人 2026-10-14「弹窗标题看上去没有垂直居中」，
    // Figma An7YbG0EWIpL2ha3r1Wd0B 3873:17915 文字区与按钮行之间 32）+ 正文一行（dialog.description-strong 的行高）+ 按钮行（上下内边距 space.12 × 2 +
    // dialog.button-text 的行高 + 上边线 size.0-5）；不是整数时裁切按 CSS 像素向外取整
    const lineHeight = (path: string) => parseFloat((tokenValue(path) as { lineHeight: string }).lineHeight)
    expect(sources.thumbnails.Dialog!.demo, '缩略图取第一个示例 feedback（下面的卡片高按它的结构算）').toBe('feedback')
    const cardHeight = Math.ceil(px('space.32') * 2 + lineHeight('dialog.description-strong') + px('space.12') * 2 + lineHeight('dialog.button-text') + px('size.0-5'))
    expect(manifest.Dialog!.height, 'Dialog 的卡片高（文字区上下各留 space.32）').toBe(cardHeight)
    expect(manifest.Sheet!.width, 'Sheet 只剩半屏面板，宽仍是设备宽').toBe(settings.screen.width)
    expect(manifest.Sheet!.height, 'Sheet 只剩半屏面板，矮于一屏').toBeLessThan(settings.screen.height)
    for (const name of ['Toast', 'Menu']) expect(manifest[name]!.width, `${name} 只剩组件本身`).toBeLessThan(settings.screen.width / 2)
    for (const name of ['Dialog', 'Sheet', 'Toast', 'Menu']) {
      const meta = await sharp(join(dirOf(theme), `${name}.webp`)).metadata()
      const entry = manifest[name]!
      const height = Math.min(entry.height, settings.maxHeight) * settings.density
      const width = Math.round(entry.width * height / entry.height)
      expect({ width: meta.width, height: meta.height }, `${name} 的像素尺寸遵循密度与缩略图高度上限`).toEqual({ width, height })
    }
  })
})

// ── 裁切算法 ─────────────────────────────────────────────────────────────────────────────
// 截图是透明背景（omitBackground）：完全透明的像素是背景，其余（包括淡阴影这样的半透明像素）都是组件画出来的东西。
describe('裁切算法 cropThumbnail', () => {
  type Rgba = { r: number; g: number; b: number; alpha: number }
  const RED: Rgba = { r: 255, g: 0, b: 0, alpha: 1 }
  const CLEAR: Rgba = { r: 0, g: 0, b: 0, alpha: 0 }
  /** 测试用的设置：密度 3、高度上限 20、设备框 10 × 30（CSS 像素） */
  const SETTINGS: ThumbnailSettings = { density: 3, maxHeight: 20, screen: { width: 10, height: 30 } }

  /** 画一张透明底的 PNG 截图（像素坐标），上面几块别的颜色 */
  async function draw(width: number, height: number, blocks: { left: number; top: number; width: number; height: number; color: Rgba }[], base: Rgba = CLEAR) {
    const composites = await Promise.all(
      blocks.map(async (b) => ({
        input: await sharp({ create: { width: b.width, height: b.height, channels: 4, background: b.color } }).png().toBuffer(),
        left: b.left,
        top: b.top,
      })),
    )
    return sharp({ create: { width, height, channels: 4, background: base } }).composite(composites).png().toBuffer()
  }

  async function alphaOf(image: Buffer) {
    const { data, info } = await sharp(image).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    return { at: (x: number, y: number) => data[(y * info.width + x) * 4 + 3]!, width: info.width, height: info.height }
  }

  it('不透明像素围成的矩形按 CSS 像素向外对齐；两块分开的内容合成一个包围盒', async () => {
    const shot = await draw(30, 15, [
      { left: 4, top: 3, width: 2, height: 2, color: RED },
      { left: 16, top: 7, width: 5, height: 4, color: RED },
    ])
    const result = await cropThumbnail(shot, SETTINGS)
    // 像素包围盒 x 4..20、y 3..10，按 3 个像素一格向外对齐成 x 3..20、y 3..11：CSS 6 × 3
    expect(result.entry).toEqual({ width: 6, height: 3, fillsScreen: false })
    expect({ width: result.pixelWidth, height: result.pixelHeight }).toEqual({ width: 18, height: 9 })
    const alpha = await alphaOf(result.webp)
    expect({ width: alpha.width, height: alpha.height }).toEqual({ width: 18, height: 9 })
    expect(alpha.at(0, 0), '对齐时多出来的边是透明的').toBe(0)
    expect(alpha.at(1, 0), '第一块内容在裁出来的图里挪到 (1, 0)').toBe(255)
    expect(alpha.at(17, 7), '第二块内容的右下角').toBe(255)
    expect(alpha.at(17, 8), '对齐时多出来的最后一行是透明的').toBe(0)
  })

  it('半透明的像素（淡阴影）也是内容，完全透明的才是背景', async () => {
    const faint: Rgba = { r: 0, g: 0, b: 0, alpha: 0.02 }
    const shot = await draw(30, 15, [
      { left: 6, top: 6, width: 3, height: 3, color: RED },
      { left: 21, top: 9, width: 3, height: 3, color: faint },
    ])
    const result = await cropThumbnail(shot, SETTINGS)
    expect(result.entry).toEqual({ width: 6, height: 2, fillsScreen: false })
  })

  it('什么也没画出来（整张透明）时报错，不出一张空图', async () => {
    await expect(cropThumbnail(await draw(30, 15, []), SETTINGS)).rejects.toThrow(/没有画出任何东西/)
  })

  it('宽高不是密度整数倍的截图：贴边的内容向外补透明像素，CSS 尺寸仍是整数', async () => {
    const shot = await draw(31, 16, [{ left: 27, top: 12, width: 4, height: 4, color: RED }])
    const result = await cropThumbnail(shot, SETTINGS)
    expect(result.entry).toEqual({ width: 2, height: 2, fillsScreen: false })
    const alpha = await alphaOf(result.webp)
    expect({ width: alpha.width, height: alpha.height }).toEqual({ width: 6, height: 6 })
    expect(alpha.at(3, 3), '原图的内容').toBe(255)
    expect(alpha.at(5, 5), '补出来的像素是透明的').toBe(0)
  })

  it('整屏：截图就是整个设备框、内容从顶上起铺满宽度的取整张图（最底下几行透明也不截掉），比高度上限高的按上限缩小，CSS 尺寸仍是设备框', async () => {
    const shot = await draw(30, 90, [{ left: 0, top: 0, width: 30, height: 80, color: RED }])
    const result = await cropThumbnail(shot, SETTINGS)
    expect(result.entry).toEqual({ width: 10, height: 30, fillsScreen: true })
    // 30 高超过上限 20：像素高 = 20 × 3 = 60，宽按比例 30 × 60 / 90 = 20
    expect({ width: result.pixelWidth, height: result.pixelHeight }).toEqual({ width: 20, height: 60 })
  })

  it('截图是整个设备框、内容只在右上角的（没有遮罩的浮层）只裁出内容，不是整屏', async () => {
    const shot = await draw(30, 90, [{ left: 18, top: 6, width: 12, height: 9, color: RED }])
    const result = await cropThumbnail(shot, SETTINGS)
    expect(result.entry).toEqual({ width: 4, height: 3, fillsScreen: false })
  })

  it('不是整屏、但比高度上限高的：像素高按上限缩小，CSS 尺寸是原来的', async () => {
    const shot = await draw(30, 75, [{ left: 0, top: 0, width: 30, height: 75, color: RED }])
    const result = await cropThumbnail(shot, SETTINGS)
    expect(result.entry).toEqual({ width: 10, height: 25, fillsScreen: false })
    expect({ width: result.pixelWidth, height: result.pixelHeight }).toEqual({ width: 24, height: 60 })
  })
})
