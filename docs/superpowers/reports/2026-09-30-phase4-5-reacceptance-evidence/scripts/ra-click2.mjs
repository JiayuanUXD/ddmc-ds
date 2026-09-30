import { createRequire } from 'node:module'
const SP = '/private/tmp/claude-633476574/-Users-liujiayuan-App-ddmc-ds/970d4047-f7f3-477b-93c8-22f0aef12d92/scratchpad'
const WT = `${SP}/reaccept`
const require = createRequire(`${WT}/apps/export/package.json`)
const { chromium } = require('playwright')
const browser = await chromium.launch({ headless: true })
async function open(id) {
  const page = await browser.newPage({ viewport: { width: 430, height: 900 } })
  await page.route(/^https?:\/\//, (r) => r.abort('failed'))
  await page.goto(`file://${WT}/dist-html/${id}.html`, { waitUntil: 'load' })
  await page.waitForTimeout(500)
  return page
}
// cart: screenshot item group before/after clicking +
{
  const p = await open('cart')
  const g = p.locator('[data-ddmc-block="CartItemGroup"]')
  await g.screenshot({ path: `${SP}/ra-shots/cart-group-before.png` })
  await p.locator('[data-ddmc-block="CartItemGroup"] button[aria-label^="增加"]').first().click()
  await p.waitForTimeout(400)
  await g.screenshot({ path: `${SP}/ra-shots/cart-group-after-plus.png` })
  const html = await p.locator('[data-ddmc-block="CartItemGroup"] [data-ddmc-component="QuantityControl"]').first().evaluate((e) => e.outerHTML.slice(0, 600)).catch(() => 'no QuantityControl marker')
  console.log('QC html:', html)
  await p.close()
}
// profile: click member card, screenshot full page
{
  const p = await open('profile')
  await p.locator('[data-ddmc-block="ProfileHeader"] button').nth(2).click()
  await p.waitForTimeout(800)
  await p.screenshot({ path: `${SP}/ra-shots/profile-after-member-click.png` })
  const dialogs = await p.evaluate(() => [...document.querySelectorAll('[role="dialog"], .adm-popup, [data-ddmc-template="sheet"], [data-ddmc-template]')].map((d) => `${d.getAttribute('role') || ''}|${d.getAttribute('data-ddmc-template') || d.className?.toString().slice(0, 30)}|h=${Math.round(d.getBoundingClientRect().height)}|${d.textContent.trim().slice(0, 40)}`))
  console.log('profile dialogs:', dialogs)
  await p.close()
}
// order-detail: click 联系骑士, screenshot
{
  const p = await open('order-detail')
  await p.locator('[data-ddmc-block="OrderTimeline"] button:has-text("联系骑士")').click()
  await p.waitForTimeout(800)
  await p.screenshot({ path: `${SP}/ra-shots/order-after-rider.png` })
  await p.close()
}
// category: header click, screenshot header before/after
{
  const p = await open('category')
  const h = p.locator('[data-ddmc-block="CategoryHeader"]')
  await h.screenshot({ path: `${SP}/ra-shots/cat-header-before.png` })
  await p.locator('[data-ddmc-block="CategoryHeader"] button:has-text("肉禽蛋")').first().click()
  await p.waitForTimeout(400)
  await h.screenshot({ path: `${SP}/ra-shots/cat-header-after.png` })
  const v = p.locator('[data-ddmc-block="CategoryView"]')
  const before = await v.innerText()
  await p.locator('[data-ddmc-block="CategoryView"] [role="tab"]').nth(2).click()
  await p.waitForTimeout(400)
  const after = await v.innerText()
  console.log('category view text changed after sidebar click:', before !== after)
  console.log('AFTER:', after.replace(/\s+/g, ' ').slice(0, 300))
  await p.close()
}
await browser.close()
