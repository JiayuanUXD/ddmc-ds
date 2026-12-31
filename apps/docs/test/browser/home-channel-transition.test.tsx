import { MemoryRouter, useLocation } from 'react-router'
import { expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { PreviewPage } from '../../src/preview/PreviewPage.js'

function Location() {
  return <output data-testid="location">{useLocation().search}</output>
}

function parseMatrixX(transform: unknown): number | null {
  if (typeof transform !== 'string' || !transform || transform === 'none') return null
  const matrix = new DOMMatrix(transform)
  return matrix.m41
}

it('首页改版频道 Tab 切换时下划线先以直线平滑位移，到位后再弯折成微笑弧线', async () => {
  const original = document.startViewTransition.bind(document)
  const readyStates: Array<{
    types?: string[] | null
    ok: boolean
    indicatorFromX: number | null
    indicatorToX: number | null
    straightDuringMove: boolean
    error?: string
  }> = []

  const spy = vi.spyOn(document, 'startViewTransition').mockImplementation(((arg: Parameters<Document['startViewTransition']>[0]) => {
    const types = typeof arg === 'object' && arg && 'types' in arg ? arg.types : undefined
    const transition = original(arg)
    void transition.ready.then(
      () => {
        const indicatorAnim = document
          .getAnimations()
          .find((anim) => (anim.effect as KeyframeEffect | null)?.pseudoElement === '::view-transition-group(home-channel-indicator)')
        const frames = (indicatorAnim?.effect as KeyframeEffect | undefined)?.getKeyframes() ?? []
        const firstTransform = frames[0]?.transform
        const lastTransform = frames[frames.length - 1]?.transform
        const indicatorEl = document.querySelector('[data-part="home-channel-indicator"]')
        const computedContent = indicatorEl ? getComputedStyle(indicatorEl).content : ''
        const decodedContent = (() => {
          try {
            return decodeURIComponent(computedContent)
          } catch {
            return computedContent
          }
        })()
        readyStates.push({
          types,
          ok: true,
          indicatorFromX: parseMatrixX(firstTransform),
          indicatorToX: parseMatrixX(lastTransform),
          straightDuringMove: decodedContent.includes('tab-indicator-straight') || decodedContent.includes('2.50001'),
        })
      },
      (err: unknown) =>
        readyStates.push({
          types,
          ok: false,
          indicatorFromX: null,
          indicatorToX: null,
          straightDuringMove: false,
          error: String(err),
        }),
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

      const record = readyStates[index]!
      expect(record.ok, record.error).toBe(true)
      expect(record.types).toEqual([step.expectedType])
      expect(record.straightDuringMove, `切到「${step.tab}」移动阶段应使用直线下划线`).toBe(true)
      expect(record.indicatorFromX, `第 ${index + 1} 步应捕获下划线起点位移`).not.toBeNull()
      expect(record.indicatorToX, `第 ${index + 1} 步应捕获下划线终点位移`).not.toBeNull()
      const deltaX = record.indicatorToX! - record.indicatorFromX!
      if (step.expectedType === 'channel-forward') {
        expect(deltaX, `向右切到「${step.tab}」时下划线应向右位移`).toBeGreaterThan(30)
      } else {
        expect(deltaX, `向左切到「${step.tab}」时下划线应向左位移`).toBeLessThan(-30)
      }

      // 移动结束后先进入到位弯折阶段，再自动清理交还静态微笑弧线
      await expect.poll(() => document.documentElement.dataset.channelTransition).toBeUndefined()
      await expect.poll(() => document.documentElement.dataset.channelIndicatorSettle).toBeUndefined()
      await expect.poll(() => document.querySelector('[data-part="home-channel-indicator-bend"]')).toBeNull()
    }
  } finally {
    spy.mockRestore()
  }
})
