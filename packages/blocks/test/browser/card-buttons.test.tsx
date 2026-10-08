// 交接 §5.5（接手 T3 新增）「卡片类容器渲染成 <button> 时，对齐和宽度都要显式写」的守卫（接手 T4，主会话裁定第 6 条），楼层这一半；
// biz 那一半在 packages/biz/test/browser/card-buttons.test.tsx。什么算卡片型按钮、(i) 对齐与 (ii) 铺满怎么判，只写在共享模块
// packages/ui/test/card-buttons.ts 里（接手 T4 修复轮 1，评审 M-6：原来两份守卫各写一份）。
//
// 对象：blocks 全部楼层的全部变体，事件全部绑定（demoBlockContext 让 OptionalPressable 都渲染成 <button>）。
//
// (ii) 只按示例自带的内容量宽度（修复轮 1，评审 M-1）：内容长到自己就占满一行的卡片，不写 w-full 也是整宽，这里量不出它们的铺满回归——
// Faq（长回答）、PromoBar、ServiceBar、QualityTraceability 的铺满由 packages/blocks/test/browser/blocks.test.tsx:228 一组用短文案量宽度的用例守：
// :244 PromoBar、:251 ServiceBar、:260 QualityTraceability、:267 Faq。
// 反证（证据 docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t04-guards/）：撤掉接手 T2 给 Faq、SoulRecipe 加的 text-left/w-full，
// 对齐一臂失败（counterproof/1-*）；去掉 CategoryHeader 搜索条的 w-full，铺满一臂报「按内容收缩了」（fix1/counterproof/）。
import { values } from '@ddmc-ds/tokens'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { cardButtonProblems } from '../../../ui/test/card-buttons.js'
import { blocks, contracts, demoBlockContext, templateContracts } from '../../src/index.js'

// 参考机型（layout.screen；设计负责人 2026-09-30 决定 D-7 起为 390×844）：视口一律从设计变量取，不写死数字（守卫：tools/structure/test/device-viewport.test.ts）
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }

const TEMPLATE_CONTRACT_NAMES = new Set(Object.values(templateContracts).map((t) => t.name))
const blockContracts = contracts.filter((c) => !TEMPLATE_CONTRACT_NAMES.has(c.name))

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
        expect(cardButtonProblems(screen.container), `${contract.name}（变体 ${variant.name}）的卡片型按钮不合格`).toEqual([])
      })
    }
  }
})
