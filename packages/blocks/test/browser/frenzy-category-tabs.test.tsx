import { describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { page, userEvent } from 'vitest/browser'
import { DeviceProvider } from '@ddmc-ds/ui'
import { FrenzyCategoryTabs } from '../../src/frenzy-deal-list/parts/frenzy-category-tabs/FrenzyCategoryTabs.js'
const items = [{ key: 'all', label: '推荐' }, { key: 'fruit', label: '水果鲜花' }]
describe('疯抢分类', () => {
 it('只读时不产生假按钮', async () => {
  const s = await render(<FrenzyCategoryTabs items={items} value="all" />)
  expect(s.container.querySelectorAll('button')).toHaveLength(0)
 })
 it('展开后选择分类，发出真实分类键并收起面板', async () => {
  const onChange = vi.fn()
  const s = await render(<DeviceProvider><FrenzyCategoryTabs items={items} onChange={onChange} /></DeviceProvider>)
  await s.getByRole('button', { name: '展开全部分类' }).click()
  await expect.element(page.getByRole('dialog')).toBeInTheDocument()
  await page.getByRole('dialog').getByRole('button', { name: '水果鲜花' }).click()
  expect(onChange).toHaveBeenCalledExactlyOnceWith({ key: 'fruit' })
  await expect.element(page.getByRole('dialog')).not.toBeInTheDocument()
  await expect.element(s.getByRole('button', { name: '水果鲜花', exact: true })).toHaveAttribute('aria-pressed', 'true')
 })
 it('Escape 关闭并将焦点还给展开入口', async () => {
  const s = await render(<DeviceProvider><FrenzyCategoryTabs items={items} onChange={() => {}} /></DeviceProvider>)
  const button = s.getByRole('button', { name: '展开全部分类' })
  await button.click()
  await expect.element(page.getByRole('dialog')).toBeInTheDocument()
  await userEvent.keyboard('{Escape}')
  await expect.element(page.getByRole('dialog')).not.toBeInTheDocument()
  await expect.element(button).toHaveFocus()
 })
})
