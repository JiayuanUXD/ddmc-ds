// runActions 的纯单元测试：8 种动作逐一验证。`toast`/`navigate` 会调用 `showToast`（来自
// `@ddmc-ds/ui` 主入口），在这里 mock 掉——不需要真实 DOM/antd-mobile，跑在 node 环境更快更稳定；
// `toast` 在真实设备容器里出现文字这件事，由 test/browser/page-view.test.tsx 做端到端验证。
import { describe, expect, it, vi } from 'vitest'

vi.mock('@ddmc-ds/ui', () => ({ showToast: vi.fn() }))

import { showToast } from '@ddmc-ds/ui'
import { runActions } from '../src/actions.js'
import type { ContentSource } from '../src/refs.js'
import type { PageConfig } from '../src/schema.js'

const content: ContentSource = { mocks: {}, assetUrl: () => undefined }

const config: PageConfig = {
  id: 'actions-fixture',
  title: '测试',
  dsVersion: '1.0.0',
  template: { type: 'page' },
  vars: { count: 0, flag: false },
  slots: { content: [] },
  overlays: { detail: { template: { type: 'sheet' }, slots: { content: [] } } },
  states: {
    boosted: { label: '加成', vars: { count: 100 }, patch: { x: { a: 1 } }, overlay: 'detail' },
    plain: { label: '朴素' },
    badOverlay: { label: '坏浮层状态', overlay: 'doesNotExist' },
  },
}

describe('runActions：set', () => {
  it('直接赋字面量', () => {
    const result = runActions([{ action: 'set', var: 'count', value: 5 }], { config, vars: { count: 0 }, content })
    expect(result.vars.count).toBe(5)
  })

  it('value 支持 $event 引用（动作参数里唯一合法使用 $event 的地方）', () => {
    const result = runActions([{ action: 'set', var: 'count', value: { $event: 'delta' } }], {
      config,
      vars: { count: 0 },
      content,
      event: { delta: 9 },
    })
    expect(result.vars.count).toBe(9)
  })

  it('不影响其它变量', () => {
    const result = runActions([{ action: 'set', var: 'count', value: 1 }], { config, vars: { count: 0, flag: true }, content })
    expect(result.vars.flag).toBe(true)
  })
})

describe('runActions：increment', () => {
  it('默认 +1', () => {
    const result = runActions([{ action: 'increment', var: 'count' }], { config, vars: { count: 1 }, content })
    expect(result.vars.count).toBe(2)
  })

  it('按 by 指定步长', () => {
    const result = runActions([{ action: 'increment', var: 'count', by: 5 }], { config, vars: { count: 1 }, content })
    expect(result.vars.count).toBe(6)
  })

  it('变量之前不存在时按 0 起算', () => {
    const result = runActions([{ action: 'increment', var: 'brandNew' }], { config, vars: {}, content })
    expect(result.vars.brandNew).toBe(1)
  })
})

describe('runActions：toggle', () => {
  it('取反', () => {
    expect(runActions([{ action: 'toggle', var: 'flag' }], { config, vars: { flag: false }, content }).vars.flag).toBe(true)
    expect(runActions([{ action: 'toggle', var: 'flag' }], { config, vars: { flag: true }, content }).vars.flag).toBe(false)
  })
})

describe('runActions：openOverlay / closeOverlay', () => {
  it('openOverlay 记录要打开的浮层名', () => {
    const result = runActions([{ action: 'openOverlay', overlay: 'detail' }], { config, vars: {}, content })
    expect(result.overlay).toBe('detail')
  })

  it('closeOverlay 用 null 表示关闭', () => {
    const result = runActions([{ action: 'closeOverlay' }], { config, vars: {}, content })
    expect(result.overlay).toBeNull()
  })

  it('没有 openOverlay/closeOverlay/setState 时 overlay 字段是 undefined（调用方应保持原样）', () => {
    const result = runActions([{ action: 'increment', var: 'count' }], { config, vars: { count: 0 }, content })
    expect(result.overlay).toBeUndefined()
  })
})

describe('runActions：toast / navigate', () => {
  it('toast 调用 showToast(text)', () => {
    vi.mocked(showToast).mockClear()
    runActions([{ action: 'toast', text: '已加入购物车' }], { config, vars: {}, content })
    expect(showToast).toHaveBeenCalledWith('已加入购物车')
  })

  it('navigate 调用 showToast("将跳转到 <to>")（需求 3）', () => {
    vi.mocked(showToast).mockClear()
    runActions([{ action: 'navigate', to: 'home' }], { config, vars: {}, content })
    expect(showToast).toHaveBeenCalledWith('将跳转到 home')
  })

  it('navigate 的 to 可以取事件载荷 { $event: "page" }（整体评审 I-1：一级页 Tab 按点到的 Tab 跳页），提示「将跳转到 <载荷值>」', () => {
    vi.mocked(showToast).mockClear()
    const result = runActions([{ action: 'navigate', to: { $event: 'page' } }], { config, vars: {}, content, event: { key: 'category', page: 'category' } })
    expect(result.error).toBeUndefined()
    expect(showToast).toHaveBeenCalledWith('将跳转到 category')
  })

  it('navigate 的 $event 取不到非空字符串：不弹提示，error.code 是 E_ACTION_TARGET', () => {
    vi.mocked(showToast).mockClear()
    const result = runActions([{ action: 'navigate', to: { $event: 'page' } }], { config, vars: {}, content, event: { key: 'category' } })
    expect(showToast).not.toHaveBeenCalled()
    expect(result.error?.code).toBe('E_ACTION_TARGET')
  })
})

describe('runActions：setState', () => {
  it('vars 重置为初始值+状态 vars，patch 与 overlay 一并给出', () => {
    const result = runActions([{ action: 'setState', state: 'boosted' }], { config, vars: { count: 999, flag: true }, content })
    expect(result.vars).toEqual({ count: 100, flag: false })
    expect(result.patch).toEqual({ x: { a: 1 } })
    expect(result.overlay).toBe('detail')
  })

  it('状态没有声明 overlay 时用 null（整体重置，不保留原先打开的浮层）', () => {
    const result = runActions([{ action: 'setState', state: 'plain' }], { config, vars: { count: 999 }, content })
    expect(result.overlay).toBeNull()
  })
})

describe('runActions：动作失败不抛异常，用 error 字段上报（fix round 1 #2）', () => {
  it('set 的 value 引用了不存在的 $mock：不抛异常，error.code 是 E_MOCK_MISSING', () => {
    const result = runActions([{ action: 'set', var: 'count', value: { $mock: 'missing.a' } }], { config, vars: { count: 0 }, content })
    expect(result.error).toBeDefined()
    expect(result.error!.index).toBe(0)
    expect(result.error!.code).toBe('E_MOCK_MISSING')
    expect(result.vars.count).toBe(0)
  })

  it('set 的 value 引用了不存在的 $asset：error.code 是 E_ASSET_MISSING', () => {
    const result = runActions([{ action: 'set', var: 'count', value: { $asset: 'missing.png' } }], { config, vars: { count: 0 }, content })
    expect(result.error?.code).toBe('E_ASSET_MISSING')
  })

  it('set 的 value 引用了未声明的 $var：error.code 是 E_VAR_UNKNOWN', () => {
    const result = runActions([{ action: 'set', var: 'count', value: { $var: 'undeclared' } }], { config, vars: { count: 0 }, content })
    expect(result.error?.code).toBe('E_VAR_UNKNOWN')
  })

  it('setState 指向未声明的状态：不抛异常，error.code 是 E_STATE_UNKNOWN', () => {
    const result = runActions([{ action: 'setState', state: 'doesNotExist' }], { config, vars: { count: 0 }, content })
    expect(result.error).toBeDefined()
    expect(result.error!.index).toBe(0)
    expect(result.error!.code).toBe('E_STATE_UNKNOWN')
    // 失败的 setState 不产生任何效果：vars 保持调用前的样子，不是"重置到一半"的中间态
    expect(result.vars).toEqual({ count: 0 })
    expect(result.patch).toBeUndefined()
    expect(result.overlay).toBeUndefined()
  })

  it('openOverlay 指向未声明的浮层：不抛异常，error.code 是 E_ACTION_TARGET，浮层不会被打开', () => {
    const result = runActions([{ action: 'openOverlay', overlay: 'doesNotExist' }], { config, vars: {}, content })
    expect(result.error).toBeDefined()
    expect(result.error!.index).toBe(0)
    expect(result.error!.code).toBe('E_ACTION_TARGET')
    expect(result.overlay).toBeUndefined()
  })

  it('setState 指向的状态本身声明了一个不存在的浮层：不抛异常，error.code 是 E_STATE_OVERLAY（final-fix D5），整个 setState 视为失败（不是"vars 生效、浮层没打开"的中间态）', () => {
    const result = runActions([{ action: 'setState', state: 'badOverlay' }], { config, vars: { count: 0 }, content })
    expect(result.error).toBeDefined()
    expect(result.error!.index).toBe(0)
    expect(result.error!.code).toBe('E_STATE_OVERLAY')
    expect(result.vars).toEqual({ count: 0 })
    expect(result.patch).toBeUndefined()
    expect(result.overlay).toBeUndefined()
  })

  it('成功执行时 error 是 undefined', () => {
    const result = runActions([{ action: 'increment', var: 'count' }], { config, vars: { count: 0 }, content })
    expect(result.error).toBeUndefined()
  })

  it('序列中途失败：出错动作之前的效果保留，出错动作及之后的动作都不执行', () => {
    const result = runActions(
      [
        { action: 'increment', var: 'count' }, // 生效：count 0 → 1
        { action: 'set', var: 'count', value: { $mock: 'missing.a' } }, // 失败，停在这里
        { action: 'increment', var: 'count' }, // 不应该执行
      ],
      { config, vars: { count: 0 }, content },
    )
    expect(result.vars.count).toBe(1)
    expect(result.error?.index).toBe(1)
  })
})

describe('runActions：按顺序执行', () => {
  it('setState 之后的动作在新状态基础上继续生效', () => {
    const result = runActions(
      [
        { action: 'setState', state: 'boosted' },
        { action: 'increment', var: 'count' },
      ],
      { config, vars: { count: 999 }, content },
    )
    expect(result.vars.count).toBe(101)
  })

  it('setState 之前的动作会被状态重置覆盖', () => {
    const result = runActions(
      [
        { action: 'increment', var: 'count', by: 50 },
        { action: 'setState', state: 'boosted' },
      ],
      { config, vars: { count: 0 }, content },
    )
    expect(result.vars.count).toBe(100)
  })
})

describe('runActions：navigate 回调', () => {
  it('传入 onNavigate 时调用回调且不弹默认 toast', () => {
    vi.mocked(showToast).mockClear()
    const onNavigate = vi.fn()
    const result = runActions(
      [{ action: 'navigate', to: 'product-detail' }],
      { config, vars: {}, content, onNavigate },
    )
    expect(result.error).toBeUndefined()
    expect(onNavigate).toHaveBeenCalledWith('product-detail')
    expect(showToast).not.toHaveBeenCalled()
  })

  it('未传 onNavigate 时保持原有 showToast 行为', () => {
    vi.mocked(showToast).mockClear()
    const result = runActions(
      [{ action: 'navigate', to: 'cart' }],
      { config, vars: {}, content },
    )
    expect(result.error).toBeUndefined()
    expect(showToast).toHaveBeenCalledWith('将跳转到 cart')
  })
})


it('返回动作向宿主传递返回意图，保留无来源时的兜底目标', () => {
  const onNavigate = vi.fn()
  const result = runActions([{ action: 'navigate', to: 'coupons', back: true }], { config, vars: {}, content, onNavigate })
  expect(result.error).toBeUndefined()
  expect(onNavigate).toHaveBeenCalledWith('coupons', { back: true })
})
