// Re-acceptance click-through of exported pages (offline). Logs state before/after each action.
import { createRequire } from 'node:module'
import { writeFileSync } from 'node:fs'
const SP = '/private/tmp/claude-633476574/-Users-liujiayuan-App-ddmc-ds/970d4047-f7f3-477b-93c8-22f0aef12d92/scratchpad'
const WT = `${SP}/reaccept`
const require = createRequire(`${WT}/apps/export/package.json`)
const { chromium } = require('playwright')
const browser = await chromium.launch({ headless: true })
const log = []
const L = (...a) => { const s = a.join(' '); log.push(s); console.log(s) }

async function open(id) {
  const page = await browser.newPage({ viewport: { width: 430, height: 900 } })
  await page.route(/^https?:\/\//, (r) => r.abort('failed'))
  await page.goto(`file://${WT}/dist-html/${id}.html`, { waitUntil: 'load' })
  await page.waitForTimeout(500)
  return page
}
async function toasts(page) {
  await page.waitForTimeout(350)
  return page.evaluate(() => [...document.querySelectorAll('.adm-toast-main, [role="alert"], [role="status"], [class*="toast" i]')].map((e) => e.textContent.trim()).filter(Boolean).slice(-1).join(' | '))
}
async function sheetOpen(page) {
  return page.evaluate(() => [...document.querySelectorAll('[role="dialog"]')].filter((d) => d.getBoundingClientRect().height > 0).map((d) => d.textContent.trim().slice(0, 80)).join(' | '))
}
const text = (page, sel) => page.evaluate((s) => [...document.querySelectorAll(s)].map((e) => e.textContent.trim()).join(' / '), sel)

// ---- cart ----
{
  const p = await open('cart')
  const settle = '[data-ddmc-block="CartSettleBar"]'
  const qtySel = '[data-ddmc-block="CartItemGroup"] input, [data-ddmc-block="CartItemGroup"] [aria-live], [data-ddmc-block="CartItemGroup"] [role="spinbutton"]'
  L('== cart')
  L(' settle before:', await text(p, settle))
  L(' qty before:', await p.evaluate((s) => [...document.querySelectorAll(s)].map((e) => e.value ?? e.textContent).join(','), qtySel))
  const plus = p.locator('[data-ddmc-block="CartItemGroup"] button[aria-label^="增加"]').first()
  L(' plus label:', await plus.getAttribute('aria-label'))
  await plus.click()
  L(' toast after +:', await toasts(p))
  L(' qty after +:', await p.evaluate((s) => [...document.querySelectorAll(s)].map((e) => e.value ?? e.textContent).join(','), qtySel))
  L(' settle after +:', await text(p, settle))
  const cbs = p.locator('[data-ddmc-block="CartItemGroup"] [role="checkbox"], [data-ddmc-block="CartItemGroup"] input[type="checkbox"]')
  L(' checkbox count:', await cbs.count())
  if (await cbs.count()) {
    const first = cbs.nth(1)
    L(' checkbox[1] before:', await first.getAttribute('aria-checked'), await first.evaluate((e) => e.checked))
    await first.click({ force: true })
    L(' toast after check:', await toasts(p))
    L(' checkbox[1] after:', await first.getAttribute('aria-checked'), await first.evaluate((e) => e.checked))
    L(' settle after check:', await text(p, settle))
  }
  const all = p.locator(`${settle} [role="checkbox"], ${settle} input[type="checkbox"], ${settle} button:has-text("全选")`).first()
  if (await all.count()) { await all.click({ force: true }); L(' toast after 全选:', await toasts(p)); L(' settle after 全选:', await text(p, settle)) }
  const tab = p.locator('[role="tab"]:has-text("分类")').first()
  L(' tab 分类 selected before:', await tab.getAttribute('aria-selected'))
  await tab.click(); await p.waitForTimeout(200)
  L(' tab 分类 selected after:', await tab.getAttribute('aria-selected'))
  await p.close()
}
// ---- category ----
{
  const p = await open('category')
  L('== category')
  const headerSel = '[data-ddmc-block="CategoryHeader"] [aria-selected="true"], [data-ddmc-block="CategoryHeader"] [aria-pressed="true"], [data-ddmc-block="CategoryHeader"] [aria-current="true"]'
  L(' header selected before:', await text(p, headerSel))
  const hItem = p.locator('[data-ddmc-block="CategoryHeader"] button:has-text("肉禽蛋"), [data-ddmc-block="CategoryHeader"] [role="tab"]:has-text("肉禽蛋")').first()
  L(' header item found:', await hItem.count())
  if (await hItem.count()) { await hItem.click(); L(' toast after header click:', await toasts(p)); L(' header selected after:', await text(p, headerSel)) }
  const side = p.locator('[data-ddmc-block="CategoryView"] [role="tab"]')
  L(' sidebar tabs:', await side.count(), '| selected before:', await text(p, '[data-ddmc-block="CategoryView"] [role="tab"][aria-selected="true"]'))
  const productsBefore = await text(p, '[data-ddmc-block="CategoryView"] [data-ddmc-component="ProductCard"] h3, [data-ddmc-block="CategoryView"] [data-ddmc-component="ProductCard"] [class*="line-clamp"]')
  if (await side.count() > 1) { await side.nth(2).click(); L(' toast after sidebar click:', await toasts(p)) }
  L(' sidebar selected after:', await text(p, '[data-ddmc-block="CategoryView"] [role="tab"][aria-selected="true"]'))
  const productsAfter = await text(p, '[data-ddmc-block="CategoryView"] [data-ddmc-component="ProductCard"] h3, [data-ddmc-block="CategoryView"] [data-ddmc-component="ProductCard"] [class*="line-clamp"]')
  L(' product list changed:', productsBefore !== productsAfter, '| after:', productsAfter.slice(0, 80))
  const all = p.locator('[data-ddmc-block="CategoryHeader"] button[aria-label*="全部"], [data-ddmc-block="CategoryHeader"] button:has-text("全部")').first()
  if (await all.count()) { await all.click(); L(' sheet after 全部:', await sheetOpen(p)) }
  await p.close()
}
// ---- home ----
{
  const p = await open('home')
  L('== home')
  const badge = async () => p.evaluate(() => { const t = [...document.querySelectorAll('[role="tab"]')].find((e) => e.textContent.includes('购物车')); return t ? t.textContent.trim() : '(no tab)' })
  L(' cart tab before:', await badge())
  const add = p.locator('[data-ddmc-block="ProductWaterfall"] button[aria-label*="购物车"], [data-ddmc-block="ProductWaterfall"] button[aria-label*="加购"]').first()
  L(' add found:', await add.count(), await add.getAttribute('aria-label').catch(() => ''))
  if (await add.count()) { await add.click(); L(' toast after add:', await toasts(p)); L(' cart tab after:', await badge()) }
  const tab = p.locator('[role="tab"]:has-text("分类")').first()
  await tab.click(); await p.waitForTimeout(200)
  L(' tab 分类 selected after click:', await tab.getAttribute('aria-selected'))
  await p.close()
}
// ---- checkout ----
{
  const p = await open('checkout')
  L('== checkout')
  for (const [name, sel] of [
    ['address', '[data-ddmc-block="CheckoutAddressDelivery"] button >> nth=0'],
    ['corridor buttons', '[data-ddmc-block="OrderItemCorridor"] button'],
  ]) {
    const loc = p.locator(sel)
    const n = await loc.count()
    for (let i = 0; i < Math.min(n, 5); i++) {
      const b = loc.nth(i)
      const label = (await b.getAttribute('aria-label')) || (await b.textContent())
      await b.click({ force: true })
      L(` click ${name}[${i}] "${(label || '').trim().slice(0, 30)}": toast=${await toasts(p)} sheet=${(await sheetOpen(p)).slice(0, 60)}`)
      await p.keyboard.press('Escape'); await p.waitForTimeout(250)
    }
  }
  await p.close()
}
// ---- order-detail ----
{
  const p = await open('order-detail')
  L('== order-detail')
  const loc = p.locator('[data-ddmc-block="OrderActionBar"] button, [data-ddmc-block="OrderTimeline"] button')
  const n = await loc.count()
  for (let i = 0; i < n; i++) {
    const b = loc.nth(i)
    const label = (await b.getAttribute('aria-label')) || (await b.textContent())
    const box = await b.boundingBox()
    await b.click({ force: true })
    L(` click [${i}] "${(label || '').trim().slice(0, 30)}" (${Math.round(box.width)}x${Math.round(box.height)}): toast=${await toasts(p)} sheet=${(await sheetOpen(p)).slice(0, 70)}`)
    await p.keyboard.press('Escape'); await p.waitForTimeout(250)
  }
  // state select
  const sel = p.locator('select').first()
  const opts = await sel.evaluate((s) => [...s.options].map((o) => o.value + ':' + o.textContent))
  L(' state options:', opts.join(', '))
  for (const o of opts) {
    const v = o.split(':')[0]
    await sel.selectOption(v); await p.waitForTimeout(300)
    L(`  state ${o}: timeline="${(await text(p, '[data-ddmc-block="OrderTimeline"]')).slice(0, 40)}" actions="${(await text(p, '[data-ddmc-block="OrderActionBar"]')).slice(0, 60)}"`)
  }
  await p.close()
}
// ---- profile ----
{
  const p = await open('profile')
  L('== profile')
  const loc = p.locator('[data-ddmc-block="ProfileHeader"] button')
  const n = await loc.count()
  for (let i = 0; i < n; i++) {
    const b = loc.nth(i)
    const label = (await b.getAttribute('aria-label')) || (await b.textContent())
    await b.click({ force: true })
    L(` click header[${i}] "${(label || '').trim().slice(0, 30)}": toast=${await toasts(p)} sheet=${(await sheetOpen(p)).slice(0, 70)}`)
    await p.keyboard.press('Escape'); await p.waitForTimeout(250)
  }
  await p.close()
}
// ---- keyboard focus ring sample (cart + order-detail) ----
for (const id of ['cart', 'order-detail', 'home']) {
  const p = await open(id)
  let noRing = 0, total = 0
  const samples = []
  for (let i = 0; i < 25; i++) {
    await p.keyboard.press('Tab'); await p.waitForTimeout(40)
    const f = await p.evaluate(() => {
      const e = document.activeElement
      if (!e || e === document.body) return null
      const s = getComputedStyle(e)
      const ring = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || (s.boxShadow && s.boxShadow !== 'none')
      const before = getComputedStyle(e, '::before'); const after = getComputedStyle(e, '::after')
      const pseudo = [before, after].some((x) => (x.outlineStyle !== 'none' && parseFloat(x.outlineWidth) > 0) || (x.boxShadow && x.boxShadow !== 'none'))
      return { label: e.getAttribute('aria-label') || e.textContent.trim().slice(0, 16), ring: ring || pseudo, inBlock: !!e.closest('[data-ddmc-block],[data-ddmc-template]') }
    })
    if (!f || !f.inBlock) continue
    total++; if (!f.ring) { noRing++; samples.push(f.label) }
  }
  L(`== focus ${id}: focused ${total} in-page elements, without visible ring: ${noRing} ${samples.slice(0, 6).join(' ; ')}`)
  await p.close()
}
await browser.close()
writeFileSync(`${SP}/ra-logs/click-through.txt`, log.join('\n') + '\n')
