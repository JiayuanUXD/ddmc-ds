// 交接 §5.5（接手 T3 新增）「卡片类容器渲染成 <button> 时，对齐和宽度都要显式写」的守卫（接手 T4，主会话裁定第 6 条），biz 这一半；
// 楼层那一半在 packages/blocks/test/browser/card-buttons.test.tsx。什么算卡片型按钮、(i) 对齐与 (ii) 铺满怎么判，只写在共享模块
// packages/ui/test/card-buttons.ts 里（接手 T4 修复轮 1，评审 M-6：原来两份守卫各写一份）。
//
// 对象：biz 全部契约的全部变体，契约 callbacks 里的回调全部传上（OptionalPressable 因此都渲染成 <button>）。组件渲染进一个参考机型宽度减左右
// 页边距的容器（与 biz 截图示例的容器同一算法：layout.screen.width − 2 × space.page.gutter）。(ii) 只按示例自带的内容量宽度（修复轮 1，评审 M-1）；
// 反证：去掉 AddToCartBar 主按钮的 fullWidth，铺满一臂报「按内容收缩了」（证据 t04-guards/fix1/counterproof/）。
import type { ComponentType } from 'react'
import { values, vars } from '@ddmc-ds/tokens'
import { DeviceProvider } from '@ddmc-ds/ui'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { cardButtonProblems } from '../../../ui/test/card-buttons.js'
import * as biz from '../../src/index.js'
import { contracts } from '../../src/index.js'

// 参考机型（layout.screen；设计负责人 2026-09-30 决定 D-7 起为 390×844）：视口一律从设计变量取，不写死数字（守卫：tools/structure/test/device-viewport.test.ts）
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }
const CONTENT_WIDTH = `calc(${vars.layout.screen.width} - 2 * ${vars.space.page.gutter})`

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
