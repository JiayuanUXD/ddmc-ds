import { expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import { SelectButtonOption } from '../../src/select-button/SelectButtonOption.js'
import { SelectButton } from '../../src/select-button/SelectButton.js'

it.each(['radio', 'checkbox'] as const)('默认选中勾形：%s复用原稿，圆点18、画布24及44热区保留', async role => {
  const press = vi.fn()
  const screen = await render(<div className="p-24"><SelectButtonOption state="selected" selectionMode={role === 'checkbox' ? 'multiple' : 'single'} aria-label="测试选择" onPress={press} /></div>)
  const control = screen.getByRole(role, { name: '测试选择' }).element()
  const mark = control.querySelector<HTMLElement>('[aria-hidden]')!
  const image = mark.querySelector<HTMLImageElement>('img')!
  await vi.waitFor(() => expect(image.complete && image.naturalWidth > 0).toBe(true))
  const rect = control.getBoundingClientRect(), circle = mark.getBoundingClientRect(), asset = image.getBoundingClientRect()
  expect([rect.width, rect.height]).toEqual([24, 24])
  expect([circle.width, circle.height]).toEqual([18, 18])
  expect([asset.width, asset.height]).toEqual([24, 24])
  expect(Math.abs(asset.x - rect.x)).toBeLessThan(0.01)
  expect(Math.abs(asset.y - rect.y)).toBeLessThan(0.01)
  for (const delta of [-21, 21]) expect(control.contains(document.elementFromPoint(rect.x + 12 + delta, rect.y + 12))).toBe(true)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 24
  const context = canvas.getContext('2d')!
  context.drawImage(image, 0, 0)
  const pixel = (x: number, y: number) => [...context.getImageData(x, y, 1, 1).data]
  expect(pixel(6, 12)).toEqual([0, 183, 64, 255])
  // 新原稿短勾：左上笔画有白像素（不同抗锯齿下可能略微混合绿色），旧长勾向下延伸的位置应当是纯绿色。
  const strokePixel = pixel(8, 11)
  expect(strokePixel[0]).toBeGreaterThan(200)
  expect(strokePixel[2]).toBeGreaterThan(200)
  expect(pixel(12, 16)).toEqual([0, 183, 64, 255])
  await screen.getByRole(role, { name: '测试选择' }).click()
  await userEvent.keyboard(' ')
  expect(press).toHaveBeenCalledTimes(2)
})

it('默认选中勾形：选项组与独立原子复用同一图形', async () => {
  const screen = await render(<SelectButton options={[{ value: 'a', label: '选项一' }]} defaultValue="a" aria-label="测试组" onChange={vi.fn()} />)
  const image = screen.getByRole('radio').element().querySelector<HTMLImageElement>('img')!
  await vi.waitFor(() => expect(image.complete && image.naturalWidth > 0).toBe(true))
  expect(image.naturalWidth).toBe(24)
  await expect.element(screen.getByRole('radio')).toHaveAttribute('aria-checked', 'true')
})
