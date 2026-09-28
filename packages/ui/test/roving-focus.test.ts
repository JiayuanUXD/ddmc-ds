import { describe, expect, it } from 'vitest'
import { nextEnabledIndex, wrapIndex } from '../src/behavior/roving-focus.js'

// 单一来源：Tabs/TabBar/Menu 的 wrapIndex、SelectButton 的 nextEnabledIndex 三份拷贝收口到这一个
// 模块（final-review.md minor「3 份 wrapIndex 拷贝」）。各组件文件继续按原签名/原路径重新导出这两个
// 函数（`tabs/Tabs.ts`/`tab-bar/TabBar.ts`/`menu/Menu.ts`/`select-button/SelectButton.ts`），既有单测
// 不需要改一行就能验证"重新导出的还是同一份实现"；这里额外对共享模块本身做一遍同样的边界数学测试，
// 防止以后有人直接改这个模块、却不小心改坏了某个只在别处（`useRovingFocus`）才会触发的分支。
describe('wrapIndex（纯函数：方向键移动、越界回绕，无禁用概念）', () => {
  it('向后移动一步', () => {
    expect(wrapIndex(4, 0, 1)).toBe(1)
  })
  it('向前移动一步', () => {
    expect(wrapIndex(4, 1, -1)).toBe(0)
  })
  it('越界时向后回绕到第一个', () => {
    expect(wrapIndex(4, 3, 1)).toBe(0)
  })
  it('越界时向前回绕到最后一个', () => {
    expect(wrapIndex(4, 0, -1)).toBe(3)
  })
  it('长度为 0 时返回 -1', () => {
    expect(wrapIndex(0, 0, 1)).toBe(-1)
  })
})

describe('nextEnabledIndex（纯函数：方向键跳过禁用项、越界回绕）', () => {
  it('跳过中间的禁用项', () => {
    expect(nextEnabledIndex([false, true, false], 0, 1)).toBe(2)
  })
  it('反向也跳过禁用项', () => {
    expect(nextEnabledIndex([false, true, false], 2, -1)).toBe(0)
  })
  it('越界回绕到启用项', () => {
    expect(nextEnabledIndex([false, false, false, true], 3, 1)).toBe(0)
  })
  it('全部禁用时原地不动', () => {
    expect(nextEnabledIndex([true, true, true], 1, 1)).toBe(1)
  })
  it('相邻项已启用时不用继续跳', () => {
    expect(nextEnabledIndex([true, false, true], 1, 1)).toBe(1)
    expect(nextEnabledIndex([true, false, true], 1, -1)).toBe(1)
  })
})
