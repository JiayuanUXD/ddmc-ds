// 深色下看不清的卡片：逐张截总览卡片（缩略区加名称），浅色、深色左右并排，2 倍像素，拼成一张对照图，另存每张深色单图。
// 用法（vite preview 或开发服务器先开着）：node dark-cards.mjs <端口> <输出目录> <契约名…>
// 输出：<输出目录>/<契约名>-dark.png（深色单图）与 <输出目录>/sheet.png（每行一个契约：左浅色、右深色），都是无损 PNG
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO_ROOT = fileURLToPath(new URL('../../../../../', import.meta.url))
const require = createRequire(join(REPO_ROOT, 'apps/docs/package.json'))
const { chromium } = require('playwright')
const sharp = require('sharp')
const [port, outDir, ...names] = process.argv.slice(2)
mkdirSync(outDir, { recursive: true })
const GAP = 16

const browser = await chromium.launch()
const shots = { light: {}, dark: {} }
for (const theme of ['light', 'dark']) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: theme })
  await context.addInitScript((t) => window.localStorage.setItem('ddmc-docs:theme', t), theme)
  const page = await context.newPage()
  await page.goto(`http://localhost:${port}/components`)
  await page.waitForSelector('a.docs-overview-card')
  for (const name of names) {
    const card = page.locator(`[data-docs-article] a.docs-overview-card[href="/components/${name}"]`)
    await card.scrollIntoViewIfNeeded()
    await page.waitForFunction((n) => {
      const img = document.querySelector(`[data-docs-article] a.docs-overview-card[href="/components/${n}"] img`)
      return img && img.complete && img.naturalWidth > 0
    }, name)
    // 卡片滚到视口正中，免得吸顶的顶部栏盖住
    await card.evaluate((element) => element.scrollIntoView({ block: 'center' }))
    await page.waitForTimeout(150)
    shots[theme][name] = await card.screenshot()
    if (theme === 'dark') await sharp(shots[theme][name]).png({ compressionLevel: 9 }).toFile(join(outDir, `${name}-dark.png`))
  }
  await context.close()
}
await browser.close()

// 对照图：每行左浅色、右深色，行间、列间留 GAP，底色取中性灰，看得出两张卡片的边界
const metas = await Promise.all(names.map((name) => sharp(shots.light[name]).metadata()))
const cellWidth = Math.max(...metas.map((m) => m.width))
const rowHeights = metas.map((m) => m.height)
const width = GAP * 3 + cellWidth * 2
const height = GAP * (names.length + 1) + rowHeights.reduce((a, b) => a + b, 0)
const composites = []
let top = GAP
names.forEach((name, i) => {
  composites.push({ input: shots.light[name], left: GAP, top }, { input: shots.dark[name], left: GAP * 2 + cellWidth, top })
  top += rowHeights[i] + GAP
})
await sharp({ create: { width, height, channels: 3, background: { r: 128, g: 128, b: 128 } } })
  .composite(composites)
  .png({ compressionLevel: 9 })
  .toFile(join(outDir, 'sheet.png'))
console.log('done')
