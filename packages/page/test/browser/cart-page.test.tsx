// 新购物车穷举默认页的真实交互。固定金额来自页面示例报价，而非复制购物车计算实现。
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import type { RenderResult } from 'vitest-browser-react'
import { renderRealPage } from './real-page.js'

function bar(screen:RenderResult){return screen.container.querySelector('[data-ddmc-block="CartSettleBar"]')!}
function total(screen:RenderResult){return bar(screen).querySelector('[data-ddmc-component="Price"]')?.textContent??''}
function line(screen:RenderResult,id:string){const el=screen.container.querySelector(`[data-cart-line-id="${id}"]`);if(!el)throw Error(`缺商品行 ${id}`);return el}
function checkbox(screen:RenderResult,id:string){return page.elementLocator(line(screen,id).querySelector('[role="checkbox"]')!)}
function plus(screen:RenderResult,id:string){return page.elementLocator(line(screen,id).querySelector('button[aria-label^="增加"]')!)}
function all(screen:RenderResult){return screen.getByRole('checkbox',{name:'全选购物车所有商品'})}
function badge(screen:RenderResult){return screen.getByRole('tab',{name:/购物车/}).element().querySelector('[data-ddmc-component="Badge"]')?.textContent}
function exchange(screen:RenderResult){return screen.container.querySelector('[data-ddmc-block="CartExchange"]')?.textContent??''}

describe('新版购物车：跨楼层选择、数量、结算与换购资格',()=>{
 it('默认是穷举页：普通商品和换购报价合计153.20，赠品不计费，失效区位于最后',async()=>{
  const screen=await renderRealPage('cart')
  await expect.poll(()=>total(screen)).toBe('¥153.20')
  expect(badge(screen)).toBe('8')
  expect(bar(screen).textContent).toContain('去结算(7)')
  expect(screen.container.querySelectorAll('[role="radio"]')).toHaveLength(0)
  expect(screen.container.querySelector('[data-ddmc-block="CartExchange"]')).not.toBeNull()
  expect(screen.container.textContent).toContain('失效商品6件')
 })
 it('组合装数量2→3：合计增加8.90，勾选取消后扣除该行三件的26.70',async()=>{
  const screen=await renderRealPage('cart');await expect.poll(()=>total(screen)).toBe('¥153.20')
  await plus(screen,'order-gift-parent').click();await expect.poll(()=>total(screen)).toBe('¥162.10');expect(badge(screen)).toBe('9')
  await checkbox(screen,'order-gift-parent').click();await expect.poll(()=>total(screen)).toBe('¥135.40')
  await expect.element(checkbox(screen,'order-gift-parent')).toHaveAttribute('aria-checked','false');expect(badge(screen)).toBe('9')
 })
 it('全选、取消全选：所有可结算行同步，零元时结算禁用；无效品保持不可选',async()=>{
  const screen=await renderRealPage('cart');await all(screen).click();await expect.element(all(screen)).toHaveAttribute('aria-checked','true')
  await all(screen).click();await expect.poll(()=>total(screen)).toBe('¥0.00')
  expect(bar(screen).querySelector('button[disabled]')).not.toBeNull()
  expect(screen.container.querySelectorAll('[role="checkbox"][aria-checked="true"]')).toHaveLength(0)
 })
 it('换购39元：仅选两件8.90商品还差21.20；加至5件达标，降回4件还差3.40且资格收回',async()=>{
  const screen=await renderRealPage('cart');await all(screen).click();await all(screen).click()
  await checkbox(screen,'order-gift-parent').click();await expect.poll(()=>exchange(screen)).toContain('还差21.2元')
  for(let i=0;i<3;i++)await plus(screen,'order-gift-parent').click()
  await expect.poll(()=>exchange(screen)).toContain('更多换购')
  expect(exchange(screen)).not.toContain('还差')
  await page.elementLocator(line(screen,'order-gift-parent').querySelector('button[aria-label^="减少"]')!).click()
  await expect.poll(()=>exchange(screen)).toContain('还差3.4元')
 })
 it('穷举中的失效区可清空，其他商品与金额保留',async()=>{
  const screen=await renderRealPage('cart');await expect.poll(()=>total(screen)).toBe('¥153.20')
  await screen.getByRole('button',{name:'清空失效商品'}).click()
  await expect.poll(()=>screen.container.textContent?.includes('失效商品6件')).toBe(false)
  expect(total(screen)).toBe('¥153.20')
 })
 it('空态全选不可操作，推荐加购后商品进入同一购物车列表并参与结算',async()=>{
  const screen=await renderRealPage('cart','empty');await expect.element(all(screen)).toHaveAttribute('aria-disabled','true')
  await screen.getByRole('button',{name:'加入购物车'}).first().click()
  await expect.poll(()=>screen.container.querySelectorAll('[data-cart-line-id^="added-"]').length).toBe(1)
  await expect.poll(()=>total(screen)).not.toBe('¥0.00')
 })
})
