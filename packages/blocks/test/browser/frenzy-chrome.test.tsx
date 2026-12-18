import { expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { DeviceProvider } from '@ddmc-ds/ui'
import { FrenzyCategoryTabs } from '../../src/frenzy-deal-list/parts/frenzy-category-tabs/FrenzyCategoryTabs.js'
import { FrenzyHeader } from '../../src/frenzy-hero-header/parts/frenzy-header/FrenzyHeader.js'
import { FrenzyFlipEntry } from '../../src/frenzy-hero-header/parts/frenzy-flip-entry/FrenzyFlipEntry.js'

it('标题栏四个入口分别回调，购物车保留数量', async () => {
 const onBackPress = vi.fn(), onCartPress = vi.fn(), onSharePress = vi.fn(), onMorePress = vi.fn()
 const s = await render(<FrenzyHeader badge={{ count: 7 }} onBackPress={onBackPress} onCartPress={onCartPress} onSharePress={onSharePress} onMorePress={onMorePress} />)
 for (const name of ['返回', '购物车', '分享', '更多']) await s.getByRole('button', { name, exact: true }).click()
 for (const fn of [onBackPress, onCartPress, onSharePress, onMorePress]) expect(fn).toHaveBeenCalledExactlyOnceWith()
 expect(s.getByText('7', { exact: true })).toBeVisible()
})
it('翻牌入口的任务文案可替换，点击交由业务处理', async () => {
 const onActivityPress = vi.fn()
 const s = await render(<FrenzyFlipEntry message="还需浏览 15S 即可翻牌" onActivityPress={onActivityPress} />)
 expect(s.getByText('还需浏览 15S 即可翻牌')).toBeVisible()
 await s.getByRole('button', { name: '查看活动' }).click()
 expect(onActivityPress).toHaveBeenCalledExactlyOnceWith()
})
it('没有回调的标题栏与翻牌入口只展示', async () => {
 const s = await render(<div><FrenzyHeader /><FrenzyFlipEntry /></div>)
 expect(s.container.querySelectorAll('button')).toHaveLength(0)
})

it('分类展开面板跟随页面宽度，选择后关闭并回传分类', async () => {
 const onChange = vi.fn()
 const s = await render(<DeviceProvider><FrenzyCategoryTabs items={[{ key: 'all', label: '推荐' }, { key: 'fruit', label: '水果' }]} onChange={onChange} /></DeviceProvider>)
 const root = s.container.querySelector('[data-ddmc-component="FrenzyCategoryTabs"]') ?? s.container.querySelector('nav')!.parentElement!
 await s.getByRole('button', { name: '展开全部分类', exact: true }).click()
 const dialog = document.querySelector('[role="dialog"]')!
 expect(dialog.getBoundingClientRect().width).toBe(root.getBoundingClientRect().width)
 await s.getByRole('dialog').getByRole('button', { name: '水果', exact: true }).click()
 expect(onChange).toHaveBeenCalledExactlyOnceWith({ key: 'fruit' })
 expect(document.querySelector('[role="dialog"]')).toBeNull()
})
