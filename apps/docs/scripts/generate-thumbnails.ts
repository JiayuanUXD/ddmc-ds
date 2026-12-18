// pnpm docs:thumbnails：重新生成组件总览的缩略图（apps/docs/src/thumbnails/，为什么这样做见 scripts/thumbnails.ts 顶部）。
//
// 起一个文档站的开发服务器（同一份 vite.config.ts，端口由系统分配，不占用常用端口，跑完就关），用 Playwright 的 Chromium（与 apps/export、
// 浏览器测试同一份依赖；不在这里安装浏览器）按设备框视口（layout.screen）、docs.overview-thumbnail-density 的设备像素比逐个打开取景页
// （scripts/thumbnail-capture/），对 #root 截透明背景的图（omitBackground）。连续两次截图一模一样才算画稳了（浮层的弹出动画是 JS 驱动的，
// 要等它停下）；动画关掉（animations: 'disabled'：有限的 CSS 动画直接跳到结束，无限循环的停在开头）。截好的图用 cropThumbnail 裁到组件内容，
// 写成 <契约名>.webp（有损画面 + 无损透明通道），最后写 manifest.json（总览页用）与 sources.json（生成记录），删掉不再对应任何契约的图。
// 组件暗黑模式 D5：每个示例再按 data-theme="dark" 截一张，同样裁切、写进 dark/（dark/manifest.json）；生成记录里记每张图的哈希与生成环境。
// 建议在 macOS 上生成（其他平台只警告，见 thumbnails.ts 的 assertThumbnailPlatform）。
//
// 示例或组件外观改了（各包的截图基准图跟着更新）之后要重跑，否则 test/thumbnails.test.ts 报缩略图过期；就地展示的浮层改了就地展示相关的文件也要重跑。
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { release } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import type { ConsoleMessage, Page } from 'playwright'
import { createServer } from 'vite'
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
  sha256,
  thumbnailDir,
} from './thumbnails.js'
import type { ThumbnailEntry, ThumbnailImageRecord, ThumbnailSourcesFile, ThumbnailTheme } from './thumbnails.js'

const APP_ROOT = fileURLToPath(new URL('../', import.meta.url))
const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
/** 取景页（相对 apps/docs，即开发服务器的根） */
const CAPTURE_PAGE = 'scripts/thumbnail-capture/index.html'
/** 等画面稳定：最多截几次、两次之间隔多久（毫秒）；取景页没有就绪时最多打开几次。都是等待的节奏，不是设计取值 */
const STABLE_ATTEMPTS = 40
const STABLE_INTERVAL_MS = 100
const OPEN_ATTEMPTS = 3

/** 打开一个示例的取景页，等它就绪（字体、图片都加载完）。偶尔一次没就绪（开发服务器按需转换模块时卡住）就重开，几次都不行才报错，带上页面报错 */
async function openCapturePage(page: Page, url: string, what: string): Promise<void> {
  const problems: string[] = []
  const onConsole = (message: ConsoleMessage) => {
    if (message.type() === 'error') problems.push(message.text())
  }
  const onPageError = (error: Error) => problems.push(error.message)
  page.on('console', onConsole)
  page.on('pageerror', onPageError)
  try {
    for (let attempt = 1; ; attempt++) {
      try {
        await page.goto(url)
        // 取景页先等一次鼠标按下再渲染示例（原因见 thumbnail-capture/main.tsx）：在左上角的空白处点一下
        await page.waitForFunction(() => 'thumbnailWaiting' in document.documentElement.dataset || 'thumbnailError' in document.documentElement.dataset)
        if (await page.evaluate(() => 'thumbnailWaiting' in document.documentElement.dataset)) await page.mouse.click(0, 0)
        await page.waitForFunction(() => 'thumbnailReady' in document.documentElement.dataset || 'thumbnailError' in document.documentElement.dataset)
        break
      } catch (error) {
        if (attempt >= OPEN_ATTEMPTS) throw new Error(`${what}的取景页打开 ${attempt} 次都没有就绪：${(error as Error).message}\n页面报错：${problems.join('\n') || '（无）'}`)
        console.warn(`${what}的取景页第 ${attempt} 次没有就绪，重新打开`)
      }
    }
  } finally {
    page.off('console', onConsole)
    page.off('pageerror', onPageError)
  }
  const error = await page.evaluate(() => document.documentElement.dataset.thumbnailError)
  if (error !== undefined) throw new Error(error)
}

/** 打开一个示例的取景页，截到画面稳定为止，返回透明背景的截图（Playwright 截的 PNG）。theme 是 dark 时示例按暗黑模式渲染 */
async function capture(page: Page, base: string, name: string, demo: string, theme: ThumbnailTheme): Promise<Buffer> {
  const url = new URL(CAPTURE_PAGE, base)
  url.search = new URLSearchParams({ name, demo, ...(theme === 'dark' ? { theme } : {}) }).toString()
  await openCapturePage(page, url.href, `${name}（示例 ${demo}${theme === 'dark' ? '，暗色' : ''}）`)
  const root = page.locator('#root')
  let previous: Buffer | undefined
  for (let attempt = 0; attempt < STABLE_ATTEMPTS; attempt++) {
    const shot = await root.screenshot({ omitBackground: true, animations: 'disabled' })
    if (previous?.equals(shot)) return shot
    previous = shot
    await page.waitForTimeout(STABLE_INTERVAL_MS)
  }
  throw new Error(`${name}（示例 ${demo}）连续截了 ${STABLE_ATTEMPTS} 次，画面一直在变，没有稳定下来`)
}

async function main(): Promise<void> {
  assertThumbnailPlatform(process.platform)
  const settings = readThumbnailSettings(REPO_ROOT)
  const sources = await resolveThumbnailSources(REPO_ROOT)
  for (const theme of THUMBNAIL_THEMES) mkdirSync(join(REPO_ROOT, thumbnailDir(theme)), { recursive: true })

  const server = await createServer({
    root: APP_ROOT,
    configFile: join(APP_ROOT, 'vite.config.ts'),
    // 不要热更新的 WebSocket（ws: false）：生成期间不改文件，用不上；连接偶尔断开时客户端会重载页面，截图就等不到就绪
    server: { host: '127.0.0.1', port: 0, ws: false },
    // 依赖预打包只扫取景页：它要的就是示例与组件实现。默认会扫两个构建入口（外壳与预览），外壳引用的缩略图清单在第一次生成之前还不存在
    optimizeDeps: { entries: [CAPTURE_PAGE] },
    logLevel: 'warn',
    clearScreen: false,
  })
  await server.listen()
  const base = server.resolvedUrls?.local[0]
  const browser = await chromium.launch()
  try {
    if (!base) throw new Error('开发服务器没有给出本机地址')
    const context = await browser.newContext({ viewport: settings.screen, deviceScaleFactor: settings.density })
    const page = await context.newPage()
    const manifests: Record<ThumbnailTheme, Record<string, ThumbnailEntry>> = { light: {}, dark: {} }
    const images: Record<ThumbnailTheme, Record<string, Omit<ThumbnailImageRecord, 'baseline' | 'baselineHash'>>> = { light: {}, dark: {} }
    const bytes: Record<ThumbnailTheme, number> = { light: 0, dark: 0 }
    for (const name of Object.keys(sources).sort()) {
      const { demo } = sources[name]!
      for (const theme of THUMBNAIL_THEMES) {
        const { webp, entry, pixelWidth, pixelHeight } = await cropThumbnail(await capture(page, base, name, demo, theme), settings)
        writeFileSync(join(REPO_ROOT, thumbnailDir(theme), `${name}${THUMBNAIL_EXTENSION}`), webp)
        manifests[theme][name] = entry
        images[theme][name] = { pixelWidth, pixelHeight, webpHash: sha256(webp) }
        bytes[theme] += webp.length
        console.log(`${name}（${demo}，${theme === 'dark' ? '暗色' : '浅色'}）：${entry.width}×${entry.height}${entry.fillsScreen ? '（整屏）' : ''}，${pixelWidth}×${pixelHeight} 像素，${webp.length} 字节`)
      }
    }
    for (const theme of THUMBNAIL_THEMES) {
      const dir = join(REPO_ROOT, thumbnailDir(theme))
      // 删掉不再对应任何契约的图（包括换成 WebP 之前的 .png）
      for (const file of readdirSync(dir)) {
        if (/\.(png|webp)$/.test(file) && !(file.endsWith(THUMBNAIL_EXTENSION) && Object.hasOwn(manifests[theme], file.slice(0, -THUMBNAIL_EXTENSION.length)))) rmSync(join(dir, file))
      }
      writeFileSync(join(dir, THUMBNAIL_MANIFEST_FILE), `${JSON.stringify(manifests[theme], null, 2)}\n`)
    }
    const playwrightVersion = (JSON.parse(readFileSync(createRequire(import.meta.url).resolve('playwright/package.json'), 'utf8')) as { version: string }).version
    const record: ThumbnailSourcesFile = {
      settings,
      environment: { platform: process.platform, arch: process.arch, osRelease: release(), playwright: playwrightVersion, chromium: browser.version() },
      thumbnails: Object.fromEntries(
        Object.keys(manifests.light).map((name) => {
          const { demo, baseline, demoHash, baselineHash, darkBaseline, darkBaselineHash, inPlaceHashes } = sources[name]!
          // 就地展示的浮层另记就地展示相关文件的哈希（评审 Minor 4，见 thumbnails.ts 的 inPlaceSourceFiles）
          return [
            name,
            { demo, baseline, demoHash, baselineHash, ...images.light[name]!, dark: { baseline: darkBaseline, baselineHash: darkBaselineHash, ...images.dark[name]! }, ...(inPlaceHashes ? { inPlaceHashes } : {}) },
          ]
        }),
      ),
    }
    writeFileSync(join(REPO_ROOT, THUMBNAILS_DIR, THUMBNAIL_SOURCES_FILE), `${JSON.stringify(record, null, 2)}\n`)
    console.log(`共 ${Object.keys(manifests.light).length} 个契约：浅色 ${bytes.light} 字节，暗色 ${bytes.dark} 字节，写在 ${THUMBNAILS_DIR}/ 与 ${thumbnailDir('dark')}/`)
  } finally {
    await browser.close()
    await server.close()
  }
}

main().catch((error: unknown) => {
  console.error(error)
  process.exit(1)
})
