// 补充截图（最终代码，不注入样式）：骨架示例（PrimaryTemplate 的用法预览）与页面预览，浅色、深色各一张，1440 宽
// 用法（开发服务器开在 5191 端口）：node supplement.mjs <输出目录>
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
// 仓库根按本文件的位置解析（docs/superpowers/reports/<证据目录>/scripts/ 往上五级），playwright 从文档站的依赖里取，不写死工作树路径
const REPO_ROOT = fileURLToPath(new URL('../../../../../', import.meta.url))
const require = createRequire(join(REPO_ROOT, 'apps/docs/package.json'))
const { chromium } = require('playwright')
const [outDir] = process.argv.slice(2)
const browser = await chromium.launch()
for (const theme of ['light', 'dark']) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, colorScheme: theme })
  await context.addInitScript((t) => window.localStorage.setItem('ddmc-docs:theme', t), theme)
  const page = await context.newPage()
  await page.goto('http://localhost:5191/components/PrimaryTemplate')
  const stage = page.locator('.docs-example-preview').first()
  await stage.scrollIntoViewIfNeeded()
  await page.waitForFunction(() => document.querySelector('.docs-example-preview iframe')?.contentDocument?.querySelector('#root')?.childElementCount, null, { timeout: 30000 })
  await page.waitForTimeout(1500)
  // 顶部栏是吸顶的，元素截图时会盖住上沿：先把舞台滚到顶部栏下面再按页面坐标截
  await page.evaluate(() => { const el = document.querySelector('.docs-example-preview'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 120) })
  await page.waitForTimeout(300)
  await page.screenshot({ path: `${outDir}/template-example-after-${theme}.png` })
  await page.goto('http://localhost:5191/pages')
  const first = await page.locator('a[href^="/pages/"]').first().getAttribute('href')
  await page.goto(`http://localhost:5191${first}`)
  await page.waitForFunction(() => document.querySelector('.docs-page-frame iframe')?.contentDocument?.querySelector('#root')?.childElementCount, null, { timeout: 30000 })
  await page.waitForTimeout(1500)
  await page.evaluate(() => { const el = document.querySelector('.docs-page-frame'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 120) })
  await page.waitForTimeout(300)
  await page.screenshot({ path: `${outDir}/page-preview-after-${theme}.png` })
  await context.close()
}
await browser.close()
