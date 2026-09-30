// Re-acceptance exploration: open each exported page offline, dump interactive elements + overflow.
import { createRequire } from 'node:module'
import { mkdirSync, writeFileSync } from 'node:fs'
const SP = '/private/tmp/claude-633476574/-Users-liujiayuan-App-ddmc-ds/970d4047-f7f3-477b-93c8-22f0aef12d92/scratchpad'
const WT = `${SP}/reaccept`
const require = createRequire(`${WT}/apps/export/package.json`)
const { chromium } = require('playwright')
const pages = (process.argv[2] ?? 'home,category,cart,profile,product-detail,checkout,order-detail').split(',')
mkdirSync(`${SP}/ra-shots`, { recursive: true })
const browser = await chromium.launch({ headless: true })
const out = {}
for (const id of pages) {
  const ctx = await browser.newContext({ viewport: { width: 430, height: 900 }, deviceScaleFactor: 1 })
  const page = await ctx.newPage()
  const external = []
  await page.route(/^https?:\/\//, (r) => { external.push(r.request().url()); return r.abort('failed') })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  await page.goto(`file://${WT}/dist-html/${id}.html`, { waitUntil: 'load' })
  await page.waitForTimeout(600)
  const info = await page.evaluate(() => {
    const device = document.querySelector('[data-ddmc-device]') || document.querySelector('[data-ddmc-template]')?.parentElement
    const dRect = device ? device.getBoundingClientRect() : null
    const items = []
    const sel = 'button, a[href], input, [role="button"], [role="tab"], [role="radio"], [role="checkbox"], [role="switch"], [tabindex]:not([tabindex="-1"])'
    for (const el of document.querySelectorAll(sel)) {
      const r = el.getBoundingClientRect()
      if (r.width === 0 && r.height === 0) continue
      items.push({
        tag: el.tagName.toLowerCase(), role: el.getAttribute('role'), label: el.getAttribute('aria-label') || (el.textContent || '').trim().slice(0, 24),
        disabled: el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true',
        block: el.closest('[data-ddmc-block]')?.getAttribute('data-ddmc-block') ?? el.closest('[data-ddmc-template]')?.getAttribute('data-ddmc-template'),
        w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y),
      })
    }
    // overflow: any element wider than device or poking past its right edge (within blocks)
    const over = []
    if (dRect) {
      for (const el of document.querySelectorAll('[data-ddmc-block] *')) {
        const r = el.getBoundingClientRect()
        if (r.width > 0 && r.right > dRect.right + 0.5) {
          // skip elements inside horizontal scrollers
          let p = el.parentElement, scroller = false
          while (p && p !== device) { const s = getComputedStyle(p); if (/(auto|scroll|hidden)/.test(s.overflowX) && p.getBoundingClientRect().right <= dRect.right + 0.5) { scroller = true; break } p = p.parentElement }
          if (!scroller) over.push({ block: el.closest('[data-ddmc-block]').getAttribute('data-ddmc-block'), tag: el.tagName.toLowerCase(), right: Math.round(r.right), deviceRight: Math.round(dRect.right), w: Math.round(r.width), cls: (el.className?.baseVal ?? el.className ?? '').toString().slice(0, 60) })
        }
      }
    }
    const blocks = [...document.querySelectorAll('[data-ddmc-block]')].map((b) => b.getAttribute('data-ddmc-block'))
    return { device: dRect && { x: dRect.x, w: dRect.width, h: dRect.height }, blocks, items, over: over.slice(0, 15), overCount: over.length, imgs: [...document.images].map((i) => ({ ok: i.naturalWidth > 0, src: i.src.slice(0, 40) })).filter((i) => !i.ok) }
  })
  await page.screenshot({ path: `${SP}/ra-shots/${id}.png`, fullPage: true })
  out[id] = { ...info, external: external.slice(0, 5), errors: errors.slice(0, 5) }
  await ctx.close()
}
await browser.close()
writeFileSync(`${SP}/ra-logs/explore.json`, JSON.stringify(out, null, 1))
for (const [id, v] of Object.entries(out)) {
  console.log(`== ${id}: device=${JSON.stringify(v.device)} blocks=${v.blocks.join(',')} interactive=${v.items.length} overflowEls=${v.overCount} brokenImgs=${v.imgs.length} external=${v.external.length} errors=${v.errors.length}`)
}
