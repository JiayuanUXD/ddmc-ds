// 接手 T4：卡片型按钮审计（主会话裁定第 6 条「报告里列出审计结果」）。与守卫 packages/blocks/test/browser/card-buttons.test.tsx 用同样的
// 判据找出全部楼层、全部变体里的卡片型按钮，逐个写出：计算后的 text-align、class 里写的对齐、宽度写法、所处位置、宽度。
// 用法（跑完删掉临时文件与输出，不入库）：
//   cp <本文件> packages/blocks/test/browser/zz-tmp-audit.test.tsx
//   pnpm --filter @ddmc-ds/blocks exec vitest run --project browser test/browser/zz-tmp-audit.test.tsx
//   输出写在 packages/blocks/zz-audit-out.tsv（制表符分隔），移走后删除 zz-tmp-audit.test.tsx
import { values } from '@ddmc-ds/tokens'
import { it } from 'vitest'
import { commands, page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { blocks, contracts, demoBlockContext, templateContracts } from '../../src/index.js'
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }
const T = new Set(Object.values(templateContracts).map((t) => t.name))
const BUTTON_SELECTOR = 'button:not([role]), button[role="button"], [role="button"]'
const BLOCK_DISPLAYS = new Set(['block', 'flex', 'grid', 'list-item'])
const REPLACED = new Set(['IMG', 'VIDEO', 'CANVAS', 'IFRAME', 'OBJECT', 'EMBED', 'INPUT', 'TEXTAREA', 'SELECT'])
const isLayoutBlock = (el: Element) => el instanceof HTMLElement && !REPLACED.has(el.tagName) && !el.closest('svg') && BLOCK_DISPLAYS.has(getComputedStyle(el).display)
it('audit', async () => {
  const rows: string[] = ['楼层\t变体\t元素\t可访问名称\t计算 text-align\t对齐写法\t宽度写法\t所处位置\t宽(px)']
  for (const c of contracts.filter((x) => !T.has(x.name))) {
    for (const v of c.variants ?? []) {
      await page.viewport(DEVICE.width, DEVICE.height)
      const screen = await render(<>{blocks[c.name]!.render(blocks[c.name]!.props.parse(v.props ?? {}), demoBlockContext('a'))}</>)
      for (const b of screen.container.querySelectorAll<HTMLElement>(BUTTON_SELECTOR)) {
        if (![...b.querySelectorAll('*')].some(isLayoutBlock)) continue
        const r = b.getBoundingClientRect(); if (r.width === 0 && r.height === 0) continue
        const cs = getComputedStyle(b); const ps = getComputedStyle(b.parentElement!)
        const label = (b.getAttribute('aria-label') || b.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 24)
        const cls = (b.getAttribute('class') ?? '').split(/\s+/)
        const alignCls = cls.filter((x) => /^text-(left|center|right|start|end)$/.test(x)).join(' ') || (b.style.textAlign ? `style:${b.style.textAlign}` : '（无）')
        const widthCls = cls.filter((x) => /^w-/.test(x)).join(' ') || (b.style.width ? 'style:width' : '—')
        const flow = cs.position === 'absolute' || cs.position === 'fixed' ? '绝对定位' : ps.display === 'block' ? '普通流（父 block）' : /flex/.test(ps.display) && ps.flexDirection.startsWith('column') ? '普通流（父纵向 flex）' : /grid/.test(ps.display) ? 'grid 格子' : `横排（父 ${ps.display}）`
        rows.push(`${c.name}\t${v.name}\t${b.tagName.toLowerCase()}${b.getAttribute('role') ? `[role=${b.getAttribute('role')}]` : ''}\t${label}\t${cs.textAlign}\t${alignCls}\t${widthCls}\t${flow}\t${Math.round(r.width)}`)
      }
      await screen.unmount()
    }
  }
  await commands.writeFile('./zz-audit-out.tsv', rows.join('\n') + '\n')
})
