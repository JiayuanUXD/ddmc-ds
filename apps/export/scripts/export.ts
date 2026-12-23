// 单文件 HTML 导出：逐页构建，写 dist-html/<id>.html、每页的第三方许可声明 dist-html/<id>.third-party-notices.txt（接手整修 B）
// 与 dist-html/index.html 索引，打印体积；
// 单页超过 2.2 MB（D-5，见下面 MAX_BYTES）时报错退出，并列出各部分（JS/CSS/图片/其它）的占用。
// 英文标识符，按本仓库的架构（@ddmc-ds/page/core 校验、per-page registry、JPEG 压缩）实现。
//
// 用法：pnpm export [页面 id...]（不传则导出 content/pages/ 下全部页面）
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import { values } from '@ddmc-ds/tokens'
import react from '@vitejs/plugin-react'
import { build } from 'vite'
import type { Logger } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { pruneHtmlCustomProperties, type CssVariableReport } from './css-variables.js'
import { collectPageIconNames, iconSubsetPlugin } from './icon-subset.js'
import { imageCompressPlugin } from './images.js'
import { ddmcPagePlugin, planPage } from './page-plugin.js'
import { tabAssetSubsetPlugin } from './tab-asset-subset.js'
import { varsTreeShakePlugin } from './vars-treeshake.js'
// 第三方许可声明（接手整修 B 第 3 项）：复用文档站的生成脚本（按构建模块图与 CSS 横幅取包、读包自带的许可证全文），只换开头说明
import { NOTICES_FILE_NAME, thirdPartyNoticesPlugin } from '@ddmc-ds/third-party-notices'

// vite-node/tsx 默认不设 NODE_ENV，vite build 沿用未设值会打进 React 开发版
process.env.NODE_ENV = 'production'

/** apps/export/scripts/ 向上 2 层是 apps/export/（应用根目录），再上一层是仓库根目录 */
const APP_ROOT = fileURLToPath(new URL('../', import.meta.url))
const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
const OUT_DIR = join(REPO_ROOT, 'dist-html')
// 单文件体积预算 2.2 MB：设计负责人 2026-09-30 决定（复验收报告 §1.1 D-5；原为 2 MB，修复波首页迁到 PrimaryTemplate 后实测 2125 KB 超出旧预算）。
const MAX_BYTES = 2.2 * 1024 * 1024

export interface HtmlBreakdown {
  totalBytes: number
  jsBytes: number
  cssBytes: number
  imageBytes: number
  imageCount: number
  otherBytes: number
}

function byteLength(s: string): number {
  return Buffer.byteLength(s, 'utf8')
}

/**
 * 单文件产物体积拆解：vite-plugin-singlefile 把 CSS 内联进 <style>、JS（含我们的图片压缩插件
 * 产出的 data URL 字符串字面量）内联进 <script>。CSS/图片各自求和，JS 再减去图片部分得到
 * "纯逻辑代码"的占用，方便判断超预算时该从哪里下手。
 */
export function analyzeHtml(html: string): HtmlBreakdown {
  const totalBytes = byteLength(html)
  const styleText = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('')
  const scriptText = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('')
  const dataUris = scriptText.match(/data:image\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]+/gi) ?? []
  const imageBytes = dataUris.reduce((sum, uri) => sum + byteLength(uri), 0)
  const cssBytes = byteLength(styleText)
  const jsBytes = byteLength(scriptText) - imageBytes
  const otherBytes = totalBytes - cssBytes - byteLength(scriptText)
  return { totalBytes, jsBytes, cssBytes, imageBytes, imageCount: dataUris.length, otherBytes }
}

/** 拦截任何外部 HTTP/HTTPS 资源链接（C3 离线守卫） */
export function assertNoRemoteAssets(html: string, pageId: string): void {
  const matches = [...html.matchAll(/(?:src|href)=["'](https?:\/\/[^"']+)["']|url\(["']?(https?:\/\/[^"')]+)["']?\)/gi)]
  const badUrls = matches
    .map((m) => m[1] ?? m[2])
    .filter((url): url is string => Boolean(url && !url.startsWith('http://www.w3.org/') && !url.startsWith('https://react.dev/') && !url.startsWith('https://json-schema.org/')))
  if (badUrls.length > 0) {
    throw new Error(`页面「${pageId}」导出产物包含远程资源链接（${badUrls.join('、')}），不满足 100% 离线自闭环要求`)
  }
}

/** 导出页旁边的第三方许可声明文件名：每页一份，和 `<id>.html` 放在同一个目录（单文件 HTML 被单独转发时，声明按页面 id 找得到） */
export function noticesFileName(pageId: string): string {
  return `${pageId}.${NOTICES_FILE_NAME}`
}

export interface PageBuildResult {
  id: string
  title: string
  file: string
  /** 这一页的第三方许可声明（`outDir/<id>.third-party-notices.txt`，接手整修 B） */
  noticesFile: string
  breakdown: HtmlBreakdown
  /** 本页图标子集的图标数量（fix round 1 #2），供 CLI 打印与测试断言"远小于全量 199 个" */
  iconCount: number
  /** vite build 期间打印的每一条日志（info/warn/error），用于断言不再出现
   * "externalized for browser compatibility"（fix round 1 #1）；同时也会照常打到标准输出，
   * 不会让原有的构建可见性变差 */
  buildLogs: string[]
  /** 只内联用到的 CSS 变量（组件暗黑模式 D5，见 css-variables.ts）：原来声明过的、原来就悬空的、删掉的名字与字节数 */
  cssVariables: CssVariableReport
}

/** 把 vite build 的每一条日志既收集起来（供断言）又照常打印（保留 CLI 下的可见性） */
function createCapturingLogger(): { logger: Logger; logs: string[] } {
  const logs: string[] = []
  const record = (msg: string): void => {
    logs.push(msg)
    console.log(msg)
  }
  const logger: Logger = {
    info: (msg) => record(msg),
    warn: (msg) => record(msg),
    warnOnce: (msg) => record(msg),
    error: (msg) => record(msg),
    hasWarned: false,
    hasErrorLogged: () => false,
    clearScreen: () => {},
  }
  return { logger, logs }
}

/**
 * 构建单个页面：校验 + 规划（planPage，失败时抛出中文错误，见 page-plugin.ts）、算出本页图标子集
 * （collectPageIconNames，见 icon-subset.ts）、用一次性的临时目录跑 vite build（root 固定为
 * apps/export，virtual:ddmc-page 按 plan 生成，Icon 组件全量 glob 换成本页子集），把
 * vite-plugin-singlefile 产出的单文件 HTML 复制到 outDir/<id>.html。
 */
export async function buildPage(repoRoot: string, appRoot: string, pageId: string, outDir: string): Promise<PageBuildResult> {
  const plan = planPage(repoRoot, pageId)
  const iconNames = collectPageIconNames(repoRoot, plan)
  const tmpDir = mkdtempSync(join(tmpdir(), 'ddmc-export-build-'))
  const { logger, logs } = createCapturingLogger()
  try {
    await build({
      root: appRoot,
      configFile: false,
      customLogger: logger,
      plugins: [
        react(),
        tailwindcss(),
        ddmcPagePlugin({ repoRoot, plan }),
        iconSubsetPlugin({ iconNames }),
        // 放在图片压缩之前：用不到的超市吉祥物直接换成空串
        tabAssetSubsetPlugin(plan.config),
        imageCompressPlugin(),
        varsTreeShakePlugin(),
        // 放在 viteSingleFile 之前：它在 generateBundle 里把 JS/CSS 内联进 HTML，声明要在那之前看到各个 chunk 的模块图与 CSS 横幅
        thirdPartyNoticesPlugin({
          name: 'ddmc-export-third-party-notices',
          cssModuleBanners: true,
          header: {
            product: `DDMC exported page "${pageId}" (叮咚设计系统页面导出：${plan.config.title})`,
            generator: 'apps/export/scripts/export.ts, reusing tools/third-party-notices',
            artifact: `${pageId}.html`,
          },
        }),
        viteSingleFile(),
      ],
      build: { outDir: tmpDir, emptyOutDir: true },
    })
    // 组件暗黑模式 D5：删掉产物里没用到的 CSS 变量声明（css-variables.ts），再做离线检查、写盘、算体积
    const { html, report: cssVariables } = pruneHtmlCustomProperties(readFileSync(join(tmpDir, 'index.html'), 'utf8'))
    assertNoRemoteAssets(html, pageId)
    const builtNotices = join(tmpDir, NOTICES_FILE_NAME)
    if (!existsSync(builtNotices)) throw new Error(`页面「${pageId}」的构建产物里没有第三方许可声明（${NOTICES_FILE_NAME}）`)
    mkdirSync(outDir, { recursive: true })
    const file = join(outDir, `${pageId}.html`)
    writeFileSync(file, html)
    const noticesFile = join(outDir, noticesFileName(pageId))
    writeFileSync(noticesFile, readFileSync(builtNotices, 'utf8'))
    return { id: pageId, title: plan.config.title, file, noticesFile, breakdown: analyzeHtml(html), iconCount: iconNames.length, buildLogs: logs, cssVariables }
  } finally {
    rmSync(tmpDir, { recursive: true, force: true })
  }
}

/** content/pages/<id>/page.json 存在的每个直接子目录算一个页面，id 取目录名 */
export function discoverPageIds(repoRoot: string): string[] {
  const pagesDir = join(repoRoot, 'content', 'pages')
  if (!existsSync(pagesDir)) return []
  return readdirSync(pagesDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(pagesDir, entry.name, 'page.json')))
    .map((entry) => entry.name)
    .sort()
}

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

/**
 * 目录页：纯静态 HTML，链接到每个导出的页面；不计入体积预算（只有 <id>.html 才算）。
 * 这份 HTML 不经过 Tailwind/PostCSS 管线（构建脚本直接拼字符串写盘，不是某一页的 Vite 产物），
 * 用不了 Tailwind 工具类，样式改从 `@ddmc-ds/tokens` 的 `values`（解析后的字面量，不是
 * `var(--x)` 引用）取值拼进 `<style>`，不再手写十六进制颜色/裸像素（全局规则：颜色必须引用
 * token）。`main` 的 640px 最大宽度是这个目录页自己的排版取舍，不对应任何设计变量——本设计系统
 * 只有移动端设备宽度（`values.layout.screen.width`）与文档站内容宽度（`values.docs.
 * contentMaxWidth`，840px）两个现成宽度，都不是同一回事，硬套一个数值不同的变量反而失真。
 */
export function renderIndexHtml(results: PageBuildResult[]): string {
  const rows = results
    .map(
      (r) => `<a class="card" href="./${encodeURIComponent(r.id)}.html">
  <div class="name">${esc(r.title)}</div>
  <div class="id">${esc(r.id)}</div>
</a>`,
    )
    .join('\n')
  // 整修 B 评审 Minor-3：每页旁边的第三方许可声明在目录页上列出来（卡片本身是链接，声明链接放在网格下面，不嵌套 <a>）
  const notices = results
    .map((r) => `<a href="./${encodeURIComponent(r.id)}.${NOTICES_FILE_NAME}">${esc(r.title)}</a>`)
    .join('、')
  return `<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>叮咚设计系统 · 页面导出</title>
<style>
body{margin:0;font-family:${values.font.family.base};background:${values.color.bg.page};color:${values.color.text.primary}}
main{max-width:640px;margin:0 auto;padding:${values.space['32']} ${values.space['16']}}
h1{font-size:${values.font.size['20']};margin:0 0 ${values.space['24']}}
.grid{display:grid;gap:${values.space['12']}}
.card{display:block;background:${values.color.bg.card};border-radius:${values.radius.card};padding:${values.space['16']};text-decoration:none;color:inherit}
.name{font-size:${values.font.size['16']};font-weight:${values.font.weight.semibold}}
.id{font-size:${values.font.size['12']};color:${values.color.text.tertiary};margin-top:${values.space['4']}}
</style></head><body><main>
<h1>叮咚设计系统 · 页面导出</h1>
<div class="grid">${rows}</div>
<p class="id">第三方许可声明（每页打包进去的第三方代码的版权与许可证全文）：${notices}</p>
</main></body></html>`
}

function formatKb(bytes: number): string {
  return `${(bytes / 1024).toFixed(0)} KB`
}

export async function main(argv: string[]): Promise<number> {
  const ids = argv.length > 0 ? argv : discoverPageIds(REPO_ROOT)
  if (ids.length === 0) {
    console.log(`没有找到页面（${join(REPO_ROOT, 'content', 'pages')}）。`)
    return 0
  }

  rmSync(OUT_DIR, { recursive: true, force: true })
  mkdirSync(OUT_DIR, { recursive: true })

  const results: PageBuildResult[] = []
  for (const id of ids) {
    try {
      const result = await buildPage(REPO_ROOT, APP_ROOT, id, OUT_DIR)
      results.push(result)
      console.log(`✓ ${id}.html`)
    } catch (e) {
      console.error(`\n❌ ${e instanceof Error ? e.message : String(e)}`)
      return 1
    }
  }

  writeFileSync(join(OUT_DIR, 'index.html'), renderIndexHtml(results))

  console.log('\n预算检查：')
  let failed = false
  for (const r of results) {
    const ok = r.breakdown.totalBytes <= MAX_BYTES
    if (!ok) failed = true
    const headroom = `${ok ? '余量' : '超出'} ${formatKb(Math.abs(MAX_BYTES - r.breakdown.totalBytes))}`
    console.log(`  ${ok ? '✅' : '❌'} ${r.id}.html  ${formatKb(r.breakdown.totalBytes)} / ${formatKb(MAX_BYTES)}（${headroom}）`)
    console.log(
      `     JS ${formatKb(r.breakdown.jsBytes)} · CSS ${formatKb(r.breakdown.cssBytes)} · ` +
        `图片 ${formatKb(r.breakdown.imageBytes)}（${r.breakdown.imageCount} 张）· 其它 ${formatKb(r.breakdown.otherBytes)} · ` +
        `图标 ${r.iconCount} 个 · 删掉没用到的 CSS 变量声明 ${r.cssVariables.removed.length} 个（${r.cssVariables.removedBytes} 字节）`,
    )
  }
  console.log(failed ? '\n❌ 导出未通过体积预算' : `\n✅ 导出完成：${OUT_DIR}`)
  return failed ? 1 : 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit(await main(process.argv.slice(2)))
}
