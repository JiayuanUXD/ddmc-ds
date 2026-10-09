// 改前改后截图：组件页示例区（/components/Button 示例第一张卡片）与组件总览整页，1440 宽，浅色、深色各一张。
// 用法（开发服务器先开着）：node shoot.mjs <输出目录> <前缀 before|after> [端口，默认 5191]
// 输出就是 playwright 直接写的 PNG（无损、不量化），用 lossless-png.mjs 原样复制进证据目录并核对
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
// 仓库根按本文件的位置解析（docs/superpowers/reports/<证据目录>/scripts/ 往上五级），playwright 从文档站的依赖里取，不写死工作树路径
const REPO_ROOT = fileURLToPath(new URL('../../../../../', import.meta.url))
const require = createRequire(join(REPO_ROOT, 'apps/docs/package.json'))
const { chromium } = require('playwright')
const [outDir, prefix, port = '5191'] = process.argv.slice(2)
mkdirSync(outDir, { recursive: true })
const base = `http://localhost:${port}`
const browser = await chromium.launch()
for (const theme of ['light', 'dark']) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, colorScheme: theme })
  await context.addInitScript((t) => window.localStorage.setItem('ddmc-docs:theme', t), theme)
  const page = await context.newPage()
  // 组件页示例区：Button 的第一个示例（预览 + 代码）
  await page.goto(`${base}/components/Button`)
  const example = page.locator('.docs-example-preview').nth(1).locator('..')
  await example.scrollIntoViewIfNeeded()
  await page.waitForFunction(() => {
    const frames = [...document.querySelectorAll('.docs-example-preview iframe')].slice(0, 2)
    return frames.length === 2 && frames.every((f) => f.getBoundingClientRect().height > 0 && f.contentDocument?.querySelector('#root')?.childElementCount)
  }, null, { timeout: 30000 })
  await page.waitForTimeout(800)
  await example.screenshot({ path: `${outDir}/${prefix}-component-example-${theme}.png` })
  // 总览页：整页，先滚一遍让懒加载的缩略图都加载
  await page.goto(`${base}/components`)
  await page.waitForSelector('a.docs-overview-card')
  for (let y = 0; y < 20000; y += 600) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(60) }
  await page.waitForFunction(() => [...document.querySelectorAll('.docs-overview-thumb img')].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 30000 })
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(300)
  await page.screenshot({ path: `${outDir}/${prefix}-overview-${theme}.png`, fullPage: true })
  await context.close()
}
await browser.close()
console.log('done')
