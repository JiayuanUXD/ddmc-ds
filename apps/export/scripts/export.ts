// 单文件 HTML 导出：逐页构建，写 dist-html/<id>.html 与 dist-html/index.html 索引，打印体积；
// 单页超过 2 MB 时报错退出，并列出各部分（JS/CSS/图片/其它）的占用。
// 参考只读的 ~/App/ddds/scripts/build-html.ts、scripts/html-index.ts 重写：英文标识符，
// 按本仓库的新架构（@ddmc-ds/page/core 校验、per-page registry、JPEG 压缩）实现。
//
// 用法：pnpm export [页面 id...]（不传则导出 content/pages/ 下全部页面）
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { build } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { imageCompressPlugin } from './images.js'
import { ddmcPagePlugin, planPage } from './page-plugin.js'

// vite-node/tsx 默认不设 NODE_ENV，vite build 沿用未设值会打进 React 开发版
process.env.NODE_ENV = 'production'

/** apps/export/scripts/ 向上 2 层是 apps/export/（应用根目录），再上一层是仓库根目录 */
const APP_ROOT = fileURLToPath(new URL('../', import.meta.url))
const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
const OUT_DIR = join(REPO_ROOT, 'dist-html')
const MAX_BYTES = 2 * 1024 * 1024
const MAX_EDGE = 750
const JPEG_QUALITY = 80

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

export interface PageBuildResult {
  id: string
  title: string
  file: string
  breakdown: HtmlBreakdown
}

/**
 * 构建单个页面：校验 + 规划（planPage，失败时抛出中文错误，见 page-plugin.ts）、
 * 用一次性的临时目录跑 vite build（root 固定为 apps/export，virtual:ddmc-page 按 plan 生成），
 * 把 vite-plugin-singlefile 产出的单文件 HTML 复制到 outDir/<id>.html。
 */
export async function buildPage(repoRoot: string, appRoot: string, pageId: string, outDir: string): Promise<PageBuildResult> {
  const plan = planPage(repoRoot, pageId)
  const tmpDir = mkdtempSync(join(tmpdir(), 'ddmc-export-build-'))
  try {
    await build({
      root: appRoot,
      configFile: false,
      logLevel: 'warn',
      plugins: [
        react(),
        tailwindcss(),
        ddmcPagePlugin({ repoRoot, plan }),
        imageCompressPlugin({ maxEdge: MAX_EDGE, quality: JPEG_QUALITY }),
        viteSingleFile(),
      ],
      build: { outDir: tmpDir, emptyOutDir: true },
    })
    const html = readFileSync(join(tmpDir, 'index.html'), 'utf8')
    mkdirSync(outDir, { recursive: true })
    const file = join(outDir, `${pageId}.html`)
    writeFileSync(file, html)
    return { id: pageId, title: plan.config.title, file, breakdown: analyzeHtml(html) }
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

/** 目录页：纯静态 HTML，链接到每个导出的页面；不计入体积预算（只有 <id>.html 才算） */
function renderIndexHtml(results: PageBuildResult[]): string {
  const rows = results
    .map(
      (r) => `<a class="card" href="./${encodeURIComponent(r.id)}.html">
  <div class="name">${esc(r.title)}</div>
  <div class="id">${esc(r.id)}</div>
</a>`,
    )
    .join('\n')
  return `<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>叮咚设计系统 · 页面导出</title>
<style>
body{margin:0;font-family:'PingFang SC',-apple-system,sans-serif;background:#F5F5F5;color:#1A1A1A}
main{max-width:640px;margin:0 auto;padding:32px 16px}
h1{font-size:20px;margin:0 0 24px}
.grid{display:grid;gap:12px}
.card{display:block;background:#fff;border-radius:12px;padding:16px;text-decoration:none;color:inherit}
.name{font-size:16px;font-weight:600}
.id{font-size:12px;color:#808080;margin-top:4px}
</style></head><body><main>
<h1>叮咚设计系统 · 页面导出</h1>
<div class="grid">${rows}</div>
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
        `图片 ${formatKb(r.breakdown.imageBytes)}（${r.breakdown.imageCount} 张）· 其它 ${formatKb(r.breakdown.otherBytes)}`,
    )
  }
  console.log(failed ? '\n❌ 导出未通过体积预算' : `\n✅ 导出完成：${OUT_DIR}`)
  return failed ? 1 : 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit(await main(process.argv.slice(2)))
}
