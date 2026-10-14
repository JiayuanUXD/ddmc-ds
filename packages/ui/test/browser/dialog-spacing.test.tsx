// 弹窗（Dialog）文字区上下留白（设计负责人 2026-10-14：「弹窗标题看上去没有垂直居中，优化一下」）。
//
// Figma An7YbG0EWIpL2ha3r1Wd0B 3873:17915 的 8 个变体：文字区上内边距 32，文字区与按钮行之间是卡片自动布局的间距 32
// （读数见 docs/superpowers/reports/2026-10-14-dialog-preview-evidence/figma/）；实现原来只有上面的 32，文字贴着按钮行上边线，整体偏上。
// 每个示例结构（只有正文、标题 + 正文、带输入框、双按钮堆叠、多按钮、正文可滚动）、文档画布里的就地展示、没有按钮的写法都量：文字区上、下留白都是 space.32。
//
// 断言的是几何事实，不是类名。独立文件：overlays.test.tsx 是截图循环所在的大文件，这里不截图。
import { values } from '@ddmc-ds/tokens'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { DeviceProvider } from '../../src/device/index.js'
import { OverlayInPlace } from '../../src/device/overlay-in-place.js'
import { Dialog } from '../../src/dialog/Dialog.js'
import { dialogDemos } from '../../src/dialog/index.js'

// 参考机型（layout.screen，D-7 起 390×844）：尺寸一律从设计变量取，不写死数字（守卫：tools/structure/test/device-viewport.test.ts）
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }
/** 文字区上下留白：Figma 文字区上内边距 32、文字区与按钮行之间 32（space.32） */
const TEXT_GAP = Number.parseFloat(values.space['32'])

const cardIn = (root: ParentNode) => root.querySelector<HTMLElement>('[data-ddmc-component="Dialog"]')

/** 卡片里文字区的上下留白：上 = 文字区第一块内容上沿 − 卡片上沿；下 = 按钮行上沿（没有按钮时是卡片下沿）− 文字区最后一块内容下沿 */
function textGaps(card: HTMLElement): { top: number; bottom: number } {
  const [content, actions] = [...card.children] as HTMLElement[]
  const first = content!.firstElementChild!.getBoundingClientRect()
  // 文字区里最后一块占位置的内容（输入类示例的视觉隐藏 label 是绝对定位，不占位置，跳过）
  const flow = [...content!.children].filter((el) => getComputedStyle(el).position !== 'absolute')
  const last = flow.at(-1)!.getBoundingClientRect()
  const cardRect = card.getBoundingClientRect()
  const below = actions ? actions.getBoundingClientRect().top : cardRect.bottom
  return { top: first.top - cardRect.top, bottom: below - last.bottom }
}

describe('文字区上下留白（Figma An7YbG0EWIpL2ha3r1Wd0B 3873:17915：文字区上内边距 32，文字区与按钮行之间 32）', () => {
  for (const demo of dialogDemos) {
    it(`${demo.name}（${demo.label}）：文字区上、下留白都是 space.32`, async () => {
      await page.viewport(DEVICE.width, DEVICE.height)
      const screen = await render(<>{demo.render()}</>)
      await expect.poll(() => cardIn(document)).not.toBeNull()
      const gaps = textGaps(cardIn(document)!)
      expect(gaps.top, '文字区上留白').toBeCloseTo(TEXT_GAP, 1)
      expect(gaps.bottom, '文字区下沿到按钮行上沿').toBeCloseTo(TEXT_GAP, 1)
      await screen.unmount()
    })
  }

  it('就地展示（文档画布）时一样：反馈类示例文字区上、下留白都是 space.32', async () => {
    const feedback = dialogDemos.find((demo) => demo.name === 'feedback')!
    const screen = await render(<OverlayInPlace>{feedback.render()}</OverlayInPlace>)
    const gaps = textGaps(cardIn(screen.container)!)
    expect(gaps).toEqual({ top: TEXT_GAP, bottom: TEXT_GAP })
  })

  it('没有按钮时：文字到卡片下沿也是 space.32，与上留白相等', async () => {
    const screen = await render(
      <DeviceProvider>
        <Dialog visible description="纯提示，没有操作按钮" onClose={() => {}} />
      </DeviceProvider>,
    )
    await expect.poll(() => cardIn(document)).not.toBeNull()
    const gaps = textGaps(cardIn(document)!)
    expect(gaps.top).toBeCloseTo(TEXT_GAP, 1)
    expect(gaps.bottom).toBeCloseTo(TEXT_GAP, 1)
    await screen.unmount()
  })
})
