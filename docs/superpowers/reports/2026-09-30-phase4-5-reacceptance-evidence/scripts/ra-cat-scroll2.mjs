import { createRequire } from 'node:module'
const SP = '/private/tmp/claude-633476574/-Users-liujiayuan-App-ddmc-ds/970d4047-f7f3-477b-93c8-22f0aef12d92/scratchpad'
const WT = `${SP}/reaccept`
const require = createRequire(`${WT}/apps/export/package.json`)
const { chromium } = require('playwright')
const browser = await chromium.launch({ headless: true })
for (const vh of [900, 1100]) {
const p = await browser.newPage({ viewport: { width: 430, height: vh } })
await p.route(/^https?:\/\//, (r) => r.abort('failed'))
await p.goto(`file://${WT}/dist-html/category.html`, { waitUntil: 'load' }); await p.waitForTimeout(500)
const info = await p.evaluate(() => {
  const out = []
  const view = document.querySelector('[data-ddmc-block="CategoryView"]')
  let el = view
  while (el) { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); out.push(`anc ${el.tagName} oy=${s.overflowY} h=${Math.round(r.height)} sh=${el.scrollHeight} ch=${el.clientHeight}`); el = el.parentElement; if (out.length > 8) break }
  for (const e of view.querySelectorAll('*')) { const s = getComputedStyle(e); if (/(auto|scroll)/.test(s.overflowY)) out.push(`inner ${e.tagName} oy=${s.overflowY} sh=${e.scrollHeight} ch=${e.clientHeight} h=${Math.round(e.getBoundingClientRect().height)}`) }
  return { docScroll: document.scrollingElement.scrollHeight + '/' + innerHeight, out }
})
console.log('viewport', vh, JSON.stringify(info, null, 1))
const card = p.locator('[data-ddmc-block="CategoryView"] [data-ddmc-component="ProductCard"]').first()
const box = await card.boundingBox()
await p.mouse.move(box.x + 20, box.y + 20); await p.mouse.wheel(0, 400); await p.waitForTimeout(400)
console.log(' after wheel:', await p.evaluate(() => { const r = [...document.querySelectorAll('[data-ddmc-block="CategoryView"] *')].filter((e) => /(auto|scroll)/.test(getComputedStyle(e).overflowY)).map((e) => e.scrollTop); return 'inner scrollTops=' + r.join(',') + ' window.scrollY=' + scrollY }))
await p.close()
}
await browser.close()
