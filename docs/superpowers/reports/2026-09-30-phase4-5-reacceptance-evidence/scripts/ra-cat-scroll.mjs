import { createRequire } from 'node:module'
const SP = '/private/tmp/claude-633476574/-Users-liujiayuan-App-ddmc-ds/970d4047-f7f3-477b-93c8-22f0aef12d92/scratchpad'
const WT = `${SP}/reaccept`
const require = createRequire(`${WT}/apps/export/package.json`)
const { chromium } = require('playwright')
const browser = await chromium.launch({ headless: true })
const p = await browser.newPage({ viewport: { width: 430, height: 900 } })
await p.route(/^https?:\/\//, (r) => r.abort('failed'))
await p.goto(`file://${WT}/dist-html/category.html`, { waitUntil: 'load' }); await p.waitForTimeout(500)
const pos = () => p.evaluate(() => {
  const h = document.querySelector('[data-ddmc-block="CategoryHeader"]').getBoundingClientRect().top
  const side = document.querySelector('[data-ddmc-block="CategoryView"] [role="tab"]').getBoundingClientRect().top
  const card = document.querySelector('[data-ddmc-block="CategoryView"] [data-ddmc-component="ProductCard"]')?.getBoundingClientRect().top
  return { header: Math.round(h), sidebarFirst: Math.round(side), firstCard: Math.round(card) }
})
console.log('before', JSON.stringify(await pos()))
const card = p.locator('[data-ddmc-block="CategoryView"] [data-ddmc-component="ProductCard"]').first()
const box = await card.boundingBox()
await p.mouse.move(box.x + 20, box.y + 20); await p.mouse.wheel(0, 400); await p.waitForTimeout(400)
console.log('after wheel on right list', JSON.stringify(await pos()))
await browser.close()
