// 交接 §5.5「卡片类容器渲染成 <button> 时，对齐和宽度都要显式写」的判据，只此一份（接手 T4 修复轮 1，评审 M-6：原来 blocks、biz 两份守卫各写一份）。
// 用它的守卫：packages/blocks/test/browser/card-buttons.test.tsx（全部楼层、全部变体，事件全部绑定）、
// packages/biz/test/browser/card-buttons.test.tsx（全部 biz 契约、全部变体，回调全部传上）。
// 只用 DOM API、不依赖任何包。放在 ui 的 test 目录，与同目录的 touch-target.ts 一样是给别的测试用的工具（不是测试文件，不会被收集）；
// biz、blocks 的浏览器测试按相对路径引用，依赖方向 ui ← biz ← blocks 不变。
//
// 卡片型按钮 = 按钮语义的元素（原生 <button> 不写 role 或写 role="button"，以及 [role="button"]；role 是 tab/radio/checkbox/switch 的
// <button> 是别的控件，不算）里含块级后代：计算 display 为 block/flex/grid/list-item 的 HTML 元素。svg 内部与 img/video/canvas 这类
// 替换元素不算——Tailwind 的 preflight 把 svg、img 一律设成 display:block，这不代表按钮里有块级排版。接手 T4 的诊断：按字面判据，
// 楼层里不合格的按钮会多 20 个，全是 tab/radio 控件与只装图片或图标的按钮
// （docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t04-guards/tdd/diag-card-literal-blocks.*）。
//
// 断言：
// (i) 计算后的 text-align 是 left/start；是 center 时按钮自己的 class 必须显式写 text-center——设计上居中的要写明，不许继承 <button> 默认的
//     居中。只认 class，内联 style 写 center 不算。
// (ii) 处于普通流（自身不是绝对/固定定位、不是行内元素，父元素 display 为 block 或纵向 flex）时，宽度等于父元素内容宽度（±1px），不许按
//     内容收缩；横排 flex、grid 格子里的只查 (i)。按设计固定宽度、在纵向 flex 里居中摆放的按钮登记在 FIXED_WIDTH_BUTTONS（逐条写出处），只查 (i)。
//     宽度只按传进来的那份渲染量——内容长到自己就占满一行的卡片，不写 w-full 也量不出来（见两份守卫的头注释）。

const BUTTON_SELECTOR = 'button:not([role]), button[role="button"], [role="button"]'
const BLOCK_DISPLAYS = new Set(['block', 'flex', 'grid', 'list-item'])
const REPLACED = new Set(['IMG', 'VIDEO', 'CANVAS', 'IFRAME', 'OBJECT', 'EMBED', 'INPUT', 'TEXTAREA', 'SELECT'])

/** 按设计固定宽度、在纵向 flex 里居中摆放的按钮（不是按内容收缩）：只查 (i)，不查 (ii) 的宽度。键是按钮的可访问名称，值写明出处。 */
const FIXED_WIDTH_BUTTONS: Record<string, string> = {
  查看榜单: 'Figma SqyZjJ4dOJ6cPnzsD5iDFP 12694:8644 / 12693:6064，搜索榜单按钮固定62×21，置于84px标题栏中居中，已由search-ranking-standard回归断言几何和居中',
  去翻牌: '今日疯抢的「去翻牌」按钮按设计固定 51×16，在 80 宽的纵向 flex 里居中（按钮宽 51，设计变量 today-frenzy.flip-btn-width）',
}

function isLayoutBlock(el: Element): boolean {
  if (!(el instanceof HTMLElement) || REPLACED.has(el.tagName) || el.closest('svg')) return false
  return BLOCK_DISPLAYS.has(getComputedStyle(el).display)
}

/** root 里每个卡片型按钮按 (i)(ii) 检查，返回不合格项的说明（没有问题返回空数组） */
export function cardButtonProblems(root: Element): string[] {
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
