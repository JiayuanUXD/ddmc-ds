// 交接 §5.5（接手 T3 新增）「卡片类容器渲染成 <button> 时，对齐和宽度都要显式写」的守卫（接手 T4，主会话裁定第 6 条），biz 这一半。
// 楼层的同名守卫与完整说明在 packages/blocks/test/browser/card-buttons.test.tsx，判定逻辑两处一致（各包测试自成一体，不跨包引用测试文件）。
//
// 对象：biz 全部契约的全部变体，契约 callbacks 里的回调全部传上（OptionalPressable 因此都渲染成 <button>）。卡片型按钮 = 按钮语义的
// 元素（原生 <button> 或 role="button"；tab/radio/checkbox/switch 不算）里含块级后代（svg 内部与 img 等替换元素不算，理由见楼层那份）。
// 断言：(i) 计算后的 text-align 是 left/start，若是 center，按钮自己的 class 必须显式写 text-center；(ii) 处于普通流（自身不是绝对/固定
// 定位，父元素 display 为 block 或纵向 flex）时宽度等于父元素内容宽度（±1px）；横排 flex、grid 格子里的只查 (i)；按设计固定宽度的
// 登记在 FIXED_WIDTH_BUTTONS（逐条写出处），只查 (i)。
// 组件渲染进一个参考机型宽度减左右页边距的容器（与 biz 截图示例的容器同一算法：layout.screen.width − 2 × space.page.gutter）。
import type { ComponentType } from 'react'
import { values, vars } from '@ddmc-ds/tokens'
import { DeviceProvider } from '@ddmc-ds/ui'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import * as biz from '../../src/index.js'
import { contracts } from '../../src/index.js'

// 参考机型（layout.screen；设计负责人 2026-09-30 决定 D-7 起为 390×844）：视口一律从设计变量取，不写死数字（守卫：tools/structure/test/device-viewport.test.ts）
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }
const CONTENT_WIDTH = `calc(${vars.layout.screen.width} - 2 * ${vars.space.page.gutter})`

const BUTTON_SELECTOR = 'button:not([role]), button[role="button"], [role="button"]'
const BLOCK_DISPLAYS = new Set(['block', 'flex', 'grid', 'list-item'])
const REPLACED = new Set(['IMG', 'VIDEO', 'CANVAS', 'IFRAME', 'OBJECT', 'EMBED', 'INPUT', 'TEXTAREA', 'SELECT'])

/** 按设计固定宽度、在纵向 flex 里居中摆放的按钮（不是按内容收缩）：只查 (i)，不查 (ii) 的宽度。键是按钮的可访问名称，值写明出处。 */
const FIXED_WIDTH_BUTTONS: Record<string, string> = {
  去翻牌: '今日疯抢的「去翻牌」按钮按设计固定 51×16，在 80 宽的纵向 flex 里居中（ddds src/components/今日疯抢/今日疯抢.tsx:53 容器 alignItems center、:65 width 51；设计变量 today-frenzy.flip-btn-width）',
}

function isLayoutBlock(el: Element): boolean {
  if (!(el instanceof HTMLElement) || REPLACED.has(el.tagName) || el.closest('svg')) return false
  return BLOCK_DISPLAYS.has(getComputedStyle(el).display)
}

/** 找出 root 里的卡片型按钮并逐个检查 (i)(ii)；返回不合格项（与 packages/blocks/test/browser/card-buttons.test.tsx 的 checkCardButtons 一致） */
function cardButtonProblems(root: Element): string[] {
  const problems: string[] = []
  for (const button of root.querySelectorAll<HTMLElement>(BUTTON_SELECTOR)) {
    if (![...button.querySelectorAll('*')].some(isLayoutBlock)) continue
    const rect = button.getBoundingClientRect()
    if (rect.width === 0 && rect.height === 0) continue
    const label = (button.getAttribute('aria-label') || button.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 24)
    const style = getComputedStyle(button)
    const classes = (button.getAttribute('class') ?? '').split(/\s+/)
    const align = style.textAlign
    const parent = button.parentElement!
    const parentStyle = getComputedStyle(parent)
    const outOfFlow = style.position === 'absolute' || style.position === 'fixed'
    const parentIsColumnFlex = /flex/.test(parentStyle.display) && parentStyle.flexDirection.startsWith('column')
    // 按钮自己是行内元素（display: inline，如 IngredientNutrition 配料表里的行内片段）时不查 (ii)：行内盒随文字折行，没有可以「撑满」的宽度
    const inNormalFlow = !outOfFlow && style.display !== 'inline' && (parentStyle.display === 'block' || parentIsColumnFlex)
    if (!(align === 'left' || align === 'start' || (align === 'center' && classes.includes('text-center')))) {
      problems.push(`「${label}」text-align 是 ${align}${align === 'center' ? '（继承自 <button> 默认值，class 里没有显式的 text-center）' : ''}`)
    }
    if (inNormalFlow && !(label in FIXED_WIDTH_BUTTONS)) {
      const contentWidth = parent.clientWidth - Number.parseFloat(parentStyle.paddingLeft) - Number.parseFloat(parentStyle.paddingRight)
      if (Math.abs(rect.width - contentWidth) > 1) {
        problems.push(`「${label}」宽 ${rect.width.toFixed(1)}px，父元素（${parentStyle.display}${parentIsColumnFlex ? ' 纵向' : ''}）内容宽 ${contentWidth.toFixed(1)}px——按内容收缩了`)
      }
    }
  }
  return problems
}

describe('交接 §5.5：业务组件里以 <button> 渲染的卡片显式写对齐与宽度（全部契约、全部变体、回调全部传上）', () => {
  for (const contract of contracts) {
    const Component = (biz as unknown as Record<string, ComponentType<Record<string, unknown>>>)[contract.name]
    const callbacks = Object.fromEntries((contract.callbacks ?? []).map((cb) => [cb.name, () => {}]))
    for (const variant of contract.variants ?? []) {
      it(`${contract.name}／${variant.name}`, async () => {
        expect(Component, `${contract.name} 没有同名导出`).toBeTruthy()
        await page.viewport(DEVICE.width, DEVICE.height)
        const screen = await render(
          <DeviceProvider>
            <div style={{ width: CONTENT_WIDTH }}>
              <Component {...(variant.props ?? {})} {...callbacks} />
            </div>
          </DeviceProvider>,
        )
        expect(cardButtonProblems(screen.container), `${contract.name}（变体 ${variant.name}）的卡片型按钮不合格`).toEqual([])
      })
    }
  }
})
