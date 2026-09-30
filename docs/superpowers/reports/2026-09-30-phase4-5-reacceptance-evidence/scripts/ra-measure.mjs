import { createRequire } from 'node:module'
const SP = '/private/tmp/claude-633476574/-Users-liujiayuan-App-ddmc-ds/970d4047-f7f3-477b-93c8-22f0aef12d92/scratchpad'
const WT = `${SP}/reaccept`
const require = createRequire(`${WT}/apps/export/package.json`)
const { chromium } = require('playwright')
const browser = await chromium.launch({ headless: true })
for (const id of ['order-detail', 'checkout']) {
  const page = await browser.newPage({ viewport: { width: 430, height: 900 } })
  await page.route(/^https?:\/\//, (r) => r.abort('failed'))
  await page.goto(`file://${WT}/dist-html/${id}.html`, { waitUntil: 'load' })
  await page.waitForTimeout(400)
  const res = await page.evaluate(() => {
    const dev = document.querySelector('[data-ddmc-block]').closest('[data-ddmc-template]')
    const d = dev.getBoundingClientRect()
    return [...document.querySelectorAll('[data-ddmc-block]')].map((b) => {
      const inner = b.firstElementChild || b
      const r = inner.getBoundingClientRect(), rb = b.getBoundingClientRect()
      const clipAnc = (() => { let p = b.parentElement; while (p) { const s = getComputedStyle(p); if (s.overflowX !== 'visible') return `${p.tagName}.${s.overflowX} right=${Math.round(p.getBoundingClientRect().right - d.x)}`; p = p.parentElement } return '' })()
      return `${b.getAttribute('data-ddmc-block')}: block[${Math.round(rb.left - d.x)}..${Math.round(rb.right - d.x)}] inner[${Math.round(r.left - d.x)}..${Math.round(r.right - d.x)}] w=${Math.round(r.width)} deviceW=${Math.round(d.width)} clip=${clipAnc}`
    })
  })
  console.log('==', id); res.forEach((l) => console.log('  ' + l))
  await page.close()
}
await browser.close()
