// 用法：node shoot.mjs <输出目录> <前缀 before|after> [端口]
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
const require = createRequire('/Users/liujiayuan/App/ddmc-ds/.claude/worktrees/docs-preview-polish/apps/docs/package.json')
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
