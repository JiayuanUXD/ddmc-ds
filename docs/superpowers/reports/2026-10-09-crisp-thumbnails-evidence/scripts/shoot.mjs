// 改前改后截图：1440 宽，浅色、深色各一张总览页局部（「基础组件」前三行九张卡片），再按 2 倍像素（模拟 2 倍屏）截按钮、标签两张卡片的缩略区，
// 并把按钮缩略区中间一块按最近邻放大 4 倍，看得清像素。
// 用法（vite preview 或开发服务器先开着）：node shoot.mjs <输出目录> <前缀 before|after> <端口>
// 输出：playwright 直接写的 PNG（无损）；放大图由 sharp 按最近邻放大后写成无损 PNG（只给 compressionLevel，不开调色板量化）
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO_ROOT = fileURLToPath(new URL('../../../../../', import.meta.url))
const require = createRequire(join(REPO_ROOT, 'apps/docs/package.json'))
const { chromium } = require('playwright')
const sharp = require('sharp')
const [outDir, prefix, port] = process.argv.slice(2)
mkdirSync(outDir, { recursive: true })
const base = `http://localhost:${port}`
const ROWS = 3

async function openOverview(browser, theme, deviceScaleFactor) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor, colorScheme: theme })
  await context.addInitScript((t) => window.localStorage.setItem('ddmc-docs:theme', t), theme)
  const page = await context.newPage()
  await page.goto(`${base}/components`)
  await page.waitForSelector('a.docs-overview-card')
  const height = await page.evaluate(() => document.documentElement.scrollHeight)
  for (let y = 0; y <= height; y += 450) {
    await page.evaluate((v) => window.scrollTo(0, v), y)
    await page.waitForTimeout(60)
  }
  await page.waitForFunction(() => [...document.querySelectorAll('.docs-overview-thumb img')].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 60000 })
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(300)
  return { context, page }
}

const browser = await chromium.launch()
for (const theme of ['light', 'dark']) {
  // 总览页局部：第一个分组标题到第三行卡片底部，正文列左右各多带 24
  const { context, page } = await openOverview(browser, theme, 1)
  const clip = await page.evaluate((rows) => {
    const section = document.querySelector('.docs-overview-section')
    const cards = [...section.querySelectorAll('a.docs-overview-card')]
    const columns = getComputedStyle(cards[0].parentElement).gridTemplateColumns.split(' ').length
    const last = cards[Math.min(cards.length, rows * columns) - 1].getBoundingClientRect()
    const head = section.querySelector('h2').getBoundingClientRect()
    const grid = cards[0].parentElement.getBoundingClientRect()
    const pad = 24
    return { x: grid.left - pad, y: head.top + window.scrollY - pad, width: grid.width + 2 * pad, height: last.bottom - head.top + 2 * pad }
  }, ROWS)
  await page.screenshot({ path: join(outDir, `${prefix}-overview-${theme}.png`), clip, fullPage: true })
  await context.close()

  // 2 倍像素下的按钮、标签缩略区
  const zoom = await openOverview(browser, theme, 2)
  for (const name of ['Button', 'Tag']) {
    const thumb = zoom.page.locator(`[data-docs-article] a.docs-overview-card[href="/components/${name}"] .docs-overview-thumb`)
    await thumb.scrollIntoViewIfNeeded()
    await zoom.page.waitForTimeout(200)
    await thumb.screenshot({ path: join(outDir, `${prefix}-zoom-${name.toLowerCase()}-${theme}.png`) })
  }
  await zoom.context.close()
}
await browser.close()

// 按钮缩略区（2 倍像素截图）正中 120 × 60 的一块按最近邻放大 4 倍
for (const theme of ['light', 'dark']) {
  const file = join(outDir, `${prefix}-zoom-button-${theme}.png`)
  const { width, height } = await sharp(file).metadata()
  const [w, h] = [120, 60]
  await sharp(file)
    .extract({ left: Math.round((width - w) / 2), top: Math.round((height - h) / 2), width: w, height: h })
    .resize({ width: w * 4, height: h * 4, kernel: 'nearest' })
    .png({ compressionLevel: 9 })
    .toFile(join(outDir, `${prefix}-zoom-button-${theme}-x4.png`))
}
console.log('done')
