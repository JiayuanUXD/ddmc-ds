// 组件总览缩略图（方案 §5.1）：契约名 → 它第一个示例的截图基准图（相对仓库根）。路径规则与三个包的
// 截图完整性测试一致：packages/ui/test/screenshot-completeness.test.ts（antd 封装组件在
// screenshot-registry.ts 登记的文件里，其余在 components.test.tsx）、packages/biz 的 components.test.tsx、
// packages/blocks 的 blocks.test.tsx（骨架用 template-<注册表键> 前缀）。找不到图直接报错（方案 §13）。
//
// 每张图还量出组件内容的包围盒（设计负责人 2026-10-09：总览卡片里的组件在缩略区里水平、垂直居中，参照 HeroUI 文档站的组件总览）。
// 截图基准图是设备宽度的一条（或整屏），组件在里面靠左上；总览按包围盒把组件裁出来、居中（样式见 src/styles/overview.css）。
// 「内容」= 铺在浅色画布色 docs.color.stage 上之后与画布色不同的像素。总览把裁出来的组件放在这块画布上，所以与它同色的像素裁掉了也看不出差别。
// - 截图的白底与 docs.color.stage 只是同值、并不相关：基准图的白来自 Vitest 浏览器测试页面的默认背景（各包的截图用例没有给页面设底色），
//   docs.color.stage 是文档站自己的变量（今天都是 #FFFFFF）。两者要同值，内容才量得准；改 docs.color.stage 之前先看 test/shell-data.test.ts 的
//   「Button 只占设备宽度的一小段」与浏览器用例「小组件按真实尺寸显示」——不同值时整张截图都成了内容，这两条会红。
// - 判背景是像素「精确等于」画布色，不设容差，是有意的：近白的淡阴影、淡底色（比白暗一两级的卡片底、投影）也是画出来的东西，算内容，按它们居中是忠实的
//   （评审对照过容差 8：95 张里 16 张的包围盒会变小，淡阴影被裁掉）。不要为了「几何居中更紧」加容差。截图是无损 PNG，同一张图量出来的结果是确定的。
// - 整屏遮罩（Sheet、Dialog）、整屏的底色（ImageViewer、骨架）都与画布色不同，算内容，整屏完整显示、不会被裁掉；没有遮罩的浮层（Toast、Menu）只剩浮层本身。
//   截图就是整个设备框（layout.screen 的宽高）、内容从顶上起铺满整个宽度的标成整屏（fillsScreen），包围盒取整张图（Sheet 面板最底下几行与画布同色，
//   不能因此截掉），总览对它不再加画布留白（评审 Minor 5）。
// 用 sharp 解码（apps/export 已在用的同一个版本，只在构建期跑，不进产物）。
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import sharp from 'sharp'
import { tsImport } from 'tsx/esm/api'
import type { ThumbnailBox } from 'virtual:ddmc-thumbnails'
import type { Plugin } from 'vite'
import { loadNodeContracts } from './contracts-node.js'
import { extractDemoSources } from './demo-source.js'
import { createDepTracker } from './virtual-module-deps.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
export const THUMBNAILS_VIRTUAL_ID = 'virtual:ddmc-thumbnails'
const RESOLVED_ID = '\0' + THUMBNAILS_VIRTUAL_ID
const SCREENSHOT_SUFFIX = '-chromium-darwin.png'

/** `onRead`：解析过的每个示例文件、确认存在的每张基准图，都回调一次它的绝对路径，供插件记下读过哪些文件（见 virtual-module-deps.ts） */
export async function resolveThumbnailPaths(repoRoot: string, onRead?: (file: string) => void): Promise<Record<string, string>> {
  const { all, templateKeyByName } = await loadNodeContracts()
  const registry = (await tsImport(pathToFileURL(join(repoRoot, 'packages/ui/test/screenshot-registry.ts')).href, import.meta.url)) as {
    ANTD_WRAPPER_SCREENSHOT_FILES: Record<string, string>
  }
  const result: Record<string, string> = {}
  for (const contract of all) {
    const kebab = contract.source.split('/').at(-1)!
    const demosFile = join(repoRoot, contract.source, `${kebab}.demos.tsx`)
    onRead?.(demosFile)
    const [first] = extractDemoSources(readFileSync(demosFile, 'utf8'), demosFile)
    if (!first) throw new Error(`${contract.name} 没有示例，无法生成缩略图`)
    const templateKey = templateKeyByName.get(contract.name)
    const rel =
      contract.layer === 'ui'
        ? `packages/ui/test/browser/__screenshots__/${registry.ANTD_WRAPPER_SCREENSHOT_FILES[contract.name] ?? 'components.test.tsx'}/${kebab}-${first.name}${SCREENSHOT_SUFFIX}`
        : contract.layer === 'biz'
          ? `packages/biz/test/browser/__screenshots__/components.test.tsx/${kebab}-${first.name}${SCREENSHOT_SUFFIX}`
          : `packages/blocks/test/browser/__screenshots__/blocks.test.tsx/${templateKey ? `template-${templateKey}` : kebab}-${first.name}${SCREENSHOT_SUFFIX}`
    const baseline = join(repoRoot, rel)
    if (!existsSync(baseline)) throw new Error(`${contract.name} 的缩略图基准图不存在：${rel}`)
    onRead?.(baseline)
    result[contract.name] = rel
  }
  return result
}

/** 总览放组件用的浅色画布的设计变量。与截图的白底只是同值（见文件顶部） */
const CANVAS_TOKEN_PATH = 'docs.color.stage'
/** 设备框（参考机型）的宽、高：整屏截图的尺寸 */
const SCREEN_TOKEN_PATHS = { width: 'layout.screen.width', height: 'layout.screen.height' } as const

interface Rgb {
  r: number
  g: number
  b: number
}

/** 包围盒本身（不含「是不是整屏」的判断） */
export type ContentBox = Omit<ThumbnailBox, 'fillsScreen'>

/** 读构建产物 packages/tokens/dist/tokens.json 里一个设计变量的取值 */
function readTokenValue(repoRoot: string, path: string, onRead?: (file: string) => void): unknown {
  const file = join(repoRoot, 'packages/tokens/dist/tokens.json')
  onRead?.(file)
  const manifest = JSON.parse(readFileSync(file, 'utf8')) as { tokens: { path: string; value: unknown }[] }
  return manifest.tokens.find((token) => token.path === path)?.value
}

/** 浅色画布色（docs.color.stage 的取值），只认 #RRGGBB */
export function readCanvasColor(repoRoot: string, onRead?: (file: string) => void): Rgb {
  const value = readTokenValue(repoRoot, CANVAS_TOKEN_PATH, onRead)
  const hex = typeof value === 'string' ? /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(value) : null
  if (!hex) throw new Error(`${CANVAS_TOKEN_PATH} 的取值不是 #RRGGBB，量不出缩略图的内容范围：${JSON.stringify(value)}`)
  const [r, g, b] = hex.slice(1).map((part) => parseInt(part, 16))
  return { r: r!, g: g!, b: b! }
}

/** 设备框的宽、高（layout.screen，整数像素） */
export function readScreenSize(repoRoot: string, onRead?: (file: string) => void): { width: number; height: number } {
  const read = (path: string) => {
    const value = readTokenValue(repoRoot, path, onRead)
    const px = typeof value === 'string' ? /^(\d+)px$/.exec(value) : null
    if (!px) throw new Error(`${path} 的取值不是整数像素，判断不了整屏截图：${JSON.stringify(value)}`)
    return Number(px[1])
  }
  return { width: read(SCREEN_TOKEN_PATHS.width), height: read(SCREEN_TOKEN_PATHS.height) }
}

/** 一张截图里组件内容的包围盒（原图像素坐标）：先把图铺在画布色上（有透明像素也按画布上看到的颜色算），与画布色精确相等以外的像素围成的矩形
 * （不设容差，淡阴影也算内容，见文件顶部）。整张图都是画布色（什么也没画出来）时退回整张图 */
export async function measureContentBox(file: string, canvas: Rgb): Promise<ContentBox> {
  const { data, info } = await sharp(file).flatten({ background: canvas }).toColourspace('srgb').raw().toBuffer({ resolveWithObject: true })
  const { width, height, channels } = info
  let [x0, y0, x1, y1] = [width, height, -1, -1]
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * channels
      if (data[i] === canvas.r && data[i + 1] === canvas.g && data[i + 2] === canvas.b) continue
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
    }
  }
  if (x1 < 0) return { imageWidth: width, imageHeight: height, x: 0, y: 0, width, height }
  return { imageWidth: width, imageHeight: height, x: x0, y: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 }
}

/** 整屏：截图就是整个设备框，内容从顶上起铺满整个宽度（遮罩、页面底）。这时包围盒取整张图 */
export function toThumbnailBox(box: ContentBox, screen: { width: number; height: number }): ThumbnailBox {
  const fillsScreen = box.imageWidth === screen.width && box.imageHeight === screen.height && box.x === 0 && box.y === 0 && box.width === box.imageWidth
  return fillsScreen ? { ...box, x: 0, y: 0, width: box.imageWidth, height: box.imageHeight, fillsScreen } : { ...box, fillsScreen }
}

/** 契约名 → 它那张缩略图里组件内容的包围盒。`paths` 是 resolveThumbnailPaths 的结果；`onRead` 同上（这里多读一个 tokens.json） */
export async function resolveThumbnailBoxes(
  repoRoot: string,
  paths: Record<string, string>,
  onRead?: (file: string) => void,
): Promise<Record<string, ThumbnailBox>> {
  const canvas = readCanvasColor(repoRoot, onRead)
  const screen = readScreenSize(repoRoot, onRead)
  const entries = await Promise.all(
    Object.entries(paths).map(async ([name, rel]) => [name, toThumbnailBox(await measureContentBox(join(repoRoot, rel), canvas), screen)] as const),
  )
  return Object.fromEntries(entries)
}

export function thumbnailsPlugin(): Plugin {
  const deps = createDepTracker()
  return {
    name: 'ddmc-docs-thumbnails',
    resolveId(id) {
      if (id === THUMBNAILS_VIRTUAL_ID) return RESOLVED_ID
    },
    async load(id) {
      if (id !== RESOLVED_ID) return
      // 开发服务器：解析过的每个示例文件、每张基准图（连同量包围盒时读的 tokens.json）记下来，在下面的 transform() 里登记为依赖（为什么不在
      // 这里登记，见 virtual-module-deps.ts），改动后这个虚拟模块重新求值。
      // 已知限制：开发服务器运行期间新增的契约（连同它的示例文件、基准图）不会被算进来，还没有被登记，
      // 需要重启开发服务器。契约源码（*.contract.ts 与骨架注册表，经 loadNodeContracts() 读）和
      // packages/ui/test/screenshot-registry.ts 也不在登记范围内：改了契约名、骨架注册表键或 antd 封装组件的截图文件登记，
      // 同样要重启开发服务器。
      const { paths, boxes } = await deps.track(async (record) => {
        const paths = await resolveThumbnailPaths(REPO_ROOT, record)
        return { paths, boxes: await resolveThumbnailBoxes(REPO_ROOT, paths, record) }
      })
      return `export const thumbnailPaths = ${JSON.stringify(paths)}\nexport const thumbnailBoxes = ${JSON.stringify(boxes)}\n`
    },
    transform(_code, id) {
      if (id === RESOLVED_ID) deps.register(this)
    },
  }
}
