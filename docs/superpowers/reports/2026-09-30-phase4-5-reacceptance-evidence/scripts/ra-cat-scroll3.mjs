import { createRequire } from 'node:module'
const SP = '/private/tmp/claude-633476574/-Users-liujiayuan-App-ddmc-ds/970d4047-f7f3-477b-93c8-22f0aef12d92/scratchpad'
const WT = `${SP}/reaccept`
const require = createRequire(`${WT}/apps/export/package.json`)
const { chromium } = require('playwright')
const browser = await chromium.launch({ headless: true })
const p = await browser.newPage({ viewport: { width: 430, height: 1100 } })
await p.route(/^https?:\/\//, (r) => r.abort('failed'))
await p.goto(`file://${WT}/dist-html/category.html`, { waitUntil: 'load' }); await p.waitForTimeout(500)
const r = await p.evaluate(() => {
  const view = document.querySelector('[data-ddmc-block="CategoryView"]')
  const clip = view.parentElement.parentElement // oy=hidden 733
  const cb = clip.getBoundingClientRect()
  const tabbar = document.querySelector('[data-ddmc-component="TabBar"]').getBoundingClientRect()
  const cards = [...view.querySelectorAll('[data-ddmc-component="ProductCard"]')].map((c) => { const b = c.getBoundingClientRect(); return { title: c.innerText.split('\n')[0].slice(0, 12), top: Math.round(b.top), bottom: Math.round(b.bottom) } })
  const side = [...view.querySelectorAll('[role="tab"]')].map((t) => ({ t: t.innerText.trim(), bottom: Math.round(t.getBoundingClientRect().bottom) }))
  return { clipTop: Math.round(cb.top), clipBottom: Math.round(cb.bottom), tabbarTop: Math.round(tabbar.top), cards, sideLast: side.slice(-3) }
})
console.log(JSON.stringify(r, null, 1))
await browser.close()
