// 总览页（/components）的网络请求实测：1440 × 900、1 倍像素，打开总览页、逐屏滚到底让懒加载的缩略图都请求，记下全部请求与其中的图片。
// 用法（vite preview 先开着，服务 pnpm docs:build 的产物）：node overview-network.mjs <端口> <输出 JSON 路径>
// 字节数是响应体的长度（未压缩；PNG 本身不再被 gzip），按地址去重。
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO_ROOT = fileURLToPath(new URL('../../../../../', import.meta.url))
const require = createRequire(join(REPO_ROOT, 'apps/docs/package.json'))
const { chromium } = require('playwright')
const [port, out] = process.argv.slice(2)
const base = `http://localhost:${port}`

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
const page = await context.newPage()
// 先打开首页，等首屏请求结束，之后只记进入总览页（客户端路由）带来的请求
await page.goto(`${base}/`)
await page.waitForLoadState('networkidle')
const requests = []
page.on('response', async (response) => {
  const url = response.url()
  const type = response.request().resourceType()
  let bytes = 0
  try {
    bytes = (await response.body()).length
  } catch {
    bytes = -1
  }
  requests.push({ url: url.replace(base, ''), type, status: response.status(), bytes })
})
await page.click('nav[aria-label="栏目"] a[href="/components"]')
await page.waitForSelector('a.docs-overview-card')
const height = await page.evaluate(() => document.documentElement.scrollHeight)
for (let y = 0; y <= height; y += 450) {
  await page.evaluate((v) => window.scrollTo(0, v), y)
  await page.waitForTimeout(80)
}
await page.waitForFunction(() => [...document.querySelectorAll('.docs-overview-thumb img')].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 60000 })
await page.waitForLoadState('networkidle')
const cards = await page.evaluate(() => document.querySelectorAll('a.docs-overview-card').length)
await browser.close()

const unique = new Map(requests.map((r) => [r.url, r]))
const all = [...unique.values()]
const images = all.filter((r) => r.type === 'image')
const scripts = all.filter((r) => r.type === 'script')
const result = {
  cards,
  requestCount: all.length,
  imageCount: images.length,
  imageBytes: images.reduce((sum, r) => sum + r.bytes, 0),
  scriptCount: scripts.length,
  scriptBytes: scripts.reduce((sum, r) => sum + r.bytes, 0),
  other: all.filter((r) => r.type !== 'image' && r.type !== 'script'),
  scripts,
  images,
}
writeFileSync(out, JSON.stringify(result, null, 2) + '\n')
console.log(JSON.stringify({ cards, requestCount: result.requestCount, imageCount: result.imageCount, imageBytes: result.imageBytes, scriptCount: result.scriptCount, scriptBytes: result.scriptBytes }, null, 2))
