// 交接 §5.5（接手 T3 新增）「卡片类容器渲染成 <button> 时，对齐和宽度都要显式写」的守卫（接手 T4，主会话裁定第 6 条）。
// biz 的同名守卫在 packages/biz/test/browser/card-buttons.test.tsx，判定逻辑两处一致（各包测试自成一体，不跨包引用测试文件）。
//
// 对象：blocks 全部楼层的全部变体，事件全部绑定（demoBlockContext 让 OptionalPressable 都渲染成 <button>）。页面上每个
// 「卡片型」按钮——按钮语义的元素（原生 <button> 或 role="button"；tab/radio/checkbox/switch 这类另有控件语义的不算）里含
// 块级后代（计算 display 为 block/flex/grid/list-item 的 HTML 元素）。两处收窄，都写在 isLayoutBlock 里：
// - svg 及其内部、img/video/canvas 这类替换元素不算：Tailwind 的 preflight 把 svg、img 一律设成 display:block，这不是按钮里有
//   块级排版——按字面算，每个只有图标的按钮都会被当成卡片（接手 T4 实测的对照数字见任务报告）；
// - 其余块级后代都算，包括因绝对定位被「块化」的角标。
// 断言：(i) 按钮计算后的 text-align 是 left/start；若是 center，按钮自己的 class 里必须显式写 text-center（设计上居中的卡片要写明，
// 不许继承 <button> 的默认居中）。(ii) 按钮若处于普通流里（自身不是绝对/固定定位，父元素 display 为 block，或父元素是纵向 flex），
// 宽度要等于父元素内容宽度（±1px）——不许按内容收缩；处于横排 flex、grid 格子里的不查宽度，只查 (i)。按设计固定宽度、在纵向 flex 里
// 居中摆放的按钮（不是按内容收缩）登记在 FIXED_WIDTH_BUTTONS，逐条写出处，只查 (i)。
// 反证（主会话裁定第 6 条）：在临时副本里撤掉接手 T2 修复轮给 Faq、SoulRecipe 加的 text-left/w-full，这道守卫必须失败——日志在
// docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t04-guards/counterproof/。
import { values } from '@ddmc-ds/tokens'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { blocks, contracts, demoBlockContext, templateContracts } from '../../src/index.js'

// 参考机型（layout.screen；设计负责人 2026-09-30 决定 D-7 起为 390×844）：视口一律从设计变量取，不写死数字（守卫：tools/structure/test/device-viewport.test.ts）
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }

const TEMPLATE_CONTRACT_NAMES = new Set(Object.values(templateContracts).map((t) => t.name))
const blockContracts = contracts.filter((c) => !TEMPLATE_CONTRACT_NAMES.has(c.name))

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

export interface CardButtonReport {
  cards: string[]
  problems: string[]
}

/** 找出 root 里的卡片型按钮并逐个检查 (i)(ii)；返回每个卡片的简述与不合格项 */
export function checkCardButtons(root: Element): CardButtonReport {
  const cards: string[] = []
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
    cards.push(`「${label}」text-align=${align}${inNormalFlow ? '，普通流' : '，横排/格子/绝对定位'}`)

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
  return { cards, problems }
}

describe('交接 §5.5：楼层里以 <button> 渲染的卡片显式写对齐与宽度（全部楼层、全部变体、事件全部绑定）', () => {
  it('参与守卫的楼层都声明了变体', () => {
    expect(blockContracts.filter((c) => (c.variants ?? []).length === 0).map((c) => c.name)).toEqual([])
  })

  for (const contract of blockContracts) {
    for (const variant of contract.variants ?? []) {
      it(`${contract.name}／${variant.name}`, async () => {
        await page.viewport(DEVICE.width, DEVICE.height)
        const block = blocks[contract.name]!
        const props = block.props.parse(variant.props ?? {})
        const screen = await render(<>{block.render(props, demoBlockContext(`${contract.name}-${variant.name}-card`))}</>)
        const { problems } = checkCardButtons(screen.container)
        expect(problems, `${contract.name}（变体 ${variant.name}）的卡片型按钮不合格`).toEqual([])
      })
    }
  }
})
