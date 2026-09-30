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
  const card = document.querySelectorAll('[data-ddmc-block="CategoryView"] [data-ddmc-component="ProductCard"]')[4]
  const chain = []
  let e = card.parentElement
  while (e && chain.length < 12) { const s = getComputedStyle(e); const b = e.getBoundingClientRect(); chain.push(`${e.tagName}${e.getAttribute('data-ddmc-block') ? '[' + e.getAttribute('data-ddmc-block') + ']' : ''} oy=${s.overflowY} top=${Math.round(b.top)} bottom=${Math.round(b.bottom)} sh=${e.scrollHeight} ch=${e.clientHeight} flex=${s.flex} minH=${s.minHeight} h=${s.height}`); e = e.parentElement }
  const sc = [...document.querySelectorAll('*')].filter((x) => /(auto|scroll)/.test(getComputedStyle(x).overflowY) && x.contains(card))
  const tried = sc.map((x) => { x.scrollTop = 300; return `${x.tagName} sh=${x.scrollHeight} ch=${x.clientHeight} scrollTop->${x.scrollTop}` })
  return { chain, tried }
})
console.log(JSON.stringify(r, null, 1))
await browser.close()
