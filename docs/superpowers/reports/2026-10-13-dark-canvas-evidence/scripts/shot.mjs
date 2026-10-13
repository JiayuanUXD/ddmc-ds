import { chromium } from '/Users/liujiayuan/App/ddmc-ds/.claude/worktrees/dark-canvas/apps/docs/node_modules/playwright/index.mjs'

const OUT = process.argv[2]
const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 1280, height: 960 }, deviceScaleFactor: 2, colorScheme: 'light' })
const page = await ctx.newPage()
await page.goto('http://127.0.0.1:5191/components/Button', { waitUntil: 'networkidle' })
await page.getByRole('radio', { name: '深色' }).click()
await page.locator('iframe[title="组件预览"]').first().waitFor()
const frame = await (await page.locator('iframe[title="组件预览"]').first().elementHandle()).contentFrame()
await frame.waitForSelector('[data-ddmc-component="Button"]')
await page.waitForTimeout(800)
const info = await page.evaluate(() => {
  const stage = document.querySelector('.docs-example-preview')
  const device = document.querySelector('.docs-preview-device')
  const cs = (e) => getComputedStyle(e).backgroundColor
  return { stage: cs(stage), device: cs(device), theme: document.documentElement.dataset.theme }
})
console.log('after', JSON.stringify(info))
const card = page.locator('.docs-example-preview').first()
await card.scrollIntoViewIfNeeded()
await card.screenshot({ path: `${OUT}/after-dark-button-usage.png` })

// before: 这次修改之前深色画布取页面底 #0C0C0C（token 值就是它），在 <html> 上覆盖这一个变量复现
await page.evaluate(() => document.documentElement.style.setProperty('--docs-color-preview-canvas', '#0C0C0C'))
await page.waitForTimeout(200)
const before = await page.evaluate(() => getComputedStyle(document.querySelector('.docs-preview-device')).backgroundColor)
console.log('before', before)
await card.screenshot({ path: `${OUT}/before-dark-button-usage.png` })
await browser.close()
