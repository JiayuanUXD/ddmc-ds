import { createRequire } from 'node:module'
const SP = '/private/tmp/claude-633476574/-Users-liujiayuan-App-ddmc-ds/970d4047-f7f3-477b-93c8-22f0aef12d92/scratchpad'
const WT = `${SP}/reaccept`
const require = createRequire(`${WT}/apps/export/package.json`)
const { chromium } = require('playwright')
const browser = await chromium.launch({ headless: true })
const p = await browser.newPage({ viewport: { width: 430, height: 900 } })
await p.route(/^https?:\/\//, (r) => r.abort('failed'))
await p.goto(`file://${WT}/dist-html/cart.html`, { waitUntil: 'load' }); await p.waitForTimeout(500)
const radios = p.locator('button[role="radio"]')
const st = async () => p.evaluate(() => [...document.querySelectorAll('button[role="radio"]')].map((b) => `${b.getAttribute('aria-label')}=${b.getAttribute('aria-checked')}`).join(' ; ') + ' || settle=' + document.querySelector('[data-ddmc-block="CartSettleBar"]').innerText.replace(/\s+/g, ''))
console.log('before:', await st())
await radios.nth(0).click(); await p.waitForTimeout(400)
console.log('after item0 click:', await st(), '| toast:', await p.evaluate(() => document.querySelector('.adm-toast-main')?.textContent))
await p.waitForTimeout(2200)
await radios.nth(2).click(); await p.waitForTimeout(400)
console.log('after 全选 click:', await st(), '| toast:', await p.evaluate(() => document.querySelector('.adm-toast-main')?.textContent))
await browser.close()
