import { createRequire } from 'node:module'
const SP = '/private/tmp/claude-633476574/-Users-liujiayuan-App-ddmc-ds/970d4047-f7f3-477b-93c8-22f0aef12d92/scratchpad'
const WT = `${SP}/reaccept`
const require = createRequire(`${WT}/apps/export/package.json`)
const { chromium } = require('playwright')
const browser = await chromium.launch({ headless: true })
for (const id of ['home','category','cart','profile','product-detail','checkout','order-detail']) {
  const p = await browser.newPage({ viewport: { width: 430, height: 900 } })
  await p.route(/^https?:\/\//, (r) => r.abort('failed'))
  await p.goto(`file://${WT}/dist-html/${id}.html`, { waitUntil: 'load' }); await p.waitForTimeout(400)
  const r = await p.evaluate(() => {
    const comps = [...new Set([...document.querySelectorAll('[data-ddmc-component]')].map((e) => e.getAttribute('data-ddmc-component')))]
    const has941 = document.body.innerText.includes('9:41')
    return { sb: comps.filter((c) => /Status|Island|NavBar|TabBar/i.test(c)), has941 }
  })
  console.log(id, JSON.stringify(r))
  await p.close()
}
await browser.close()
