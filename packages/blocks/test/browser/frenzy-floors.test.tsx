import { describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { blocks, demoBlockContext, type BlockContext } from '../../src/index.js'
const product = { image: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', title: '测试商品', price: '11.8' }
describe('疯抢楼层事件', () => {
 for (const name of ['FrenzyFlashSale', 'FrenzyMindPrice'] as const) {
  it(`${name} 的商品与购买事件分别携带商品序号`, async () => {
   const block = blocks[name], emit = vi.fn()
   const s = await render(block.render(block.props.parse({ products: [product] }), demoBlockContext('test', emit)))
   await s.getByRole('button', { name: '查看测试商品' }).first().click()
   expect(emit).toHaveBeenCalledWith('productPress', { index: 0 })
   emit.mockClear()
   await s.getByRole('button', { name: name === 'FrenzyMindPrice' ? '加购测试商品' : '抢购测试商品' }).click()
   expect(emit).toHaveBeenCalledExactlyOnceWith('buyPress', { index: 0 })
  })
  it(`${name} 无事件绑定时保留只读商品`, async () => {
   const block = blocks[name]
   const ctx: BlockContext = { ...demoBlockContext('readonly'), handler: () => undefined }
   const s = await render(block.render(block.props.parse({ products: [product] }), ctx))
   expect(s.container.querySelectorAll('button')).toHaveLength(0)
  })
 }
})
