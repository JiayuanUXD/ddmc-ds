import { MemoryRouter, useLocation } from 'react-router'
import { expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { PreviewPage } from '../../src/preview/PreviewPage.js'

function Location() {
  return <output data-testid="location">{useLocation().search}</output>
}

it('首页改版频道 Tab 连续切换时每次都稳定触发方向性视图过渡并正常落定', async () => {
  const original = document.startViewTransition.bind(document)
  const readyStates: Array<{ types?: string[] | null; ok: boolean; error?: string }> = []
  const spy = vi.spyOn(document, 'startViewTransition').mockImplementation(((arg: Parameters<Document['startViewTransition']>[0]) => {
    const types = typeof arg === 'object' && arg && 'types' in arg ? arg.types : undefined
    const transition = original(arg)
    void transition.ready.then(
      () => readyStates.push({ types, ok: true }),
      (err: unknown) => readyStates.push({ types, ok: false, error: String(err) }),
    )
    return transition
  }) as Document['startViewTransition'])

  try {
    const screen = await render(
      <MemoryRouter initialEntries={['/preview.html?kind=page&id=home-v2']}>
        <PreviewPage />
        <Location />
      </MemoryRouter>,
    )

    const steps = [
      { tab: '新品', expectedId: 'home-new-arrivals', expectedType: 'channel-forward' },
      { tab: '超市', expectedId: 'home-supermarket', expectedType: 'channel-forward' },
      { tab: '品质之爱', expectedId: 'home-quality-love', expectedType: 'channel-forward' },
      { tab: '超市', expectedId: 'home-supermarket', expectedType: 'channel-backward' },
      { tab: '推荐', expectedId: 'home-v2', expectedType: 'channel-backward' },
    ] as const

    for (const [index, step] of steps.entries()) {
      await screen.getByRole('tab', { name: step.tab, exact: true }).click()
      await expect.element(screen.getByTestId('location')).toHaveTextContent(`id=${step.expectedId}`)
      await expect.poll(() => readyStates.length).toBe(index + 1)
      expect(readyStates[index]).toEqual({ types: [step.expectedType], ok: true })
      await expect.poll(() => document.documentElement.dataset.channelTransition).toBeUndefined()
    }
  } finally {
    spy.mockRestore()
  }
})
