import { createRequire } from 'node:module'
const SP = '/private/tmp/claude-633476574/-Users-liujiayuan-App-ddmc-ds/970d4047-f7f3-477b-93c8-22f0aef12d92/scratchpad'
const WT = `${SP}/reaccept`
const require = createRequire(`${WT}/apps/export/package.json`)
const { chromium } = require('playwright')
const browser = await chromium.launch({ headless: true })
const p = await browser.newPage({ viewport: { width: 430, height: 900 }, deviceScaleFactor: 2 })
await p.route(/^https?:\/\//, (r) => r.abort('failed'))
await p.goto(`file://${WT}/dist-html/home.html`, { waitUntil: 'load' }); await p.waitForTimeout(600)
await p.screenshot({ path: `${SP}/ra-shots/home-top-zoom.png`, clip: { x: 27, y: 88, width: 376, height: 140 } })
const info = await p.evaluate(() => {
  const sb = document.querySelector('[data-ddmc-component="StatusBar"]')
  const r = sb?.getBoundingClientRect()
  const cs = sb ? getComputedStyle(sb) : null
  return { statusBar: !!sb, rect: r && [r.x, r.y, r.width, r.height].map(Math.round), color: cs?.color, visibility: cs?.visibility, opacity: cs?.opacity, di: !!document.querySelector('[data-ddmc-component="DynamicIsland"], [class*="island" i]') }
})
console.log(JSON.stringify(info))
await browser.close()
