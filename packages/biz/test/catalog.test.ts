// 组件目录测试（final-fix E2）：同 packages/ui/test/catalog.test.ts 的做法，遍历本包真实的
// contracts/demos。biz 层没有任何组件依赖 antd-mobile 的 portal（Sheet/Toast 是 ui 层的），
// 全部可以用 renderToStaticMarkup（SSR）验证，不需要单独的浏览器目录测试文件。
import { isValidElement } from 'react'
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { contracts, demos } from '../src/index.js'

// 同 packages/ui/test/catalog.test.ts 的做法：在 demo.render() 返回的元素对象（渲染前）上直接找
// 函数类型的 prop，不需要真的挂载到 DOM。
function collectFunctionPropNames(node: ReactNode, found: Set<string>): void {
  if (Array.isArray(node)) {
    for (const child of node) collectFunctionPropNames(child, found)
    return
  }
  if (!isValidElement(node)) return
  const props = (node.props ?? {}) as Record<string, unknown>
  for (const [key, value] of Object.entries(props)) {
    if (typeof value === 'function') found.add(key)
  }
  collectFunctionPropNames((props as { children?: ReactNode }).children, found)
}

describe('组件目录：每个契约至少一个示例', () => {
  for (const contract of contracts) {
    it(`${contract.name} 至少有一个示例`, () => {
      const list = demos[contract.name]
      expect(list?.length ?? 0, `${contract.name} 没有任何示例`).toBeGreaterThan(0)
    })
  }
})

describe('组件目录：每个变体都有一个同名示例', () => {
  for (const contract of contracts) {
    for (const variant of contract.variants ?? []) {
      it(`${contract.name} 的变体 "${variant.name}" 有同名示例`, () => {
        const list = demos[contract.name] ?? []
        expect(
          list.some((d) => d.name === variant.name),
          `${contract.name} 缺少名为 "${variant.name}" 的示例；已有示例：${list.map((d) => d.name).join('、') || '（无）'}`,
        ).toBe(true)
      })
    }
  }
})

describe('组件目录：每个状态都有一个同名示例（契约 v2 需求 4：states[].name）', () => {
  for (const contract of contracts) {
    for (const state of contract.states ?? []) {
      it(`${contract.name} 的状态 "${state.name}" 有同名示例`, () => {
        const list = demos[contract.name] ?? []
        expect(
          list.some((d) => d.name === state.name),
          `${contract.name} 缺少名为 "${state.name}" 的示例；已有示例：${list.map((d) => d.name).join('、') || '（无）'}`,
        ).toBe(true)
      })
    }
  }
})

// 品质之爱组件页展示静态样式，实际入口、商品操作由页面和专门的交互测试覆盖。
const STATIC_PREVIEW_COMPONENTS = new Set(['DingdongFeatures', 'QualityProductCard'])

describe('组件目录：回调组件的示例传了回调（阶段 1 已有约定，契约 v2 需求 4）', () => {
  for (const contract of contracts) {
    if (STATIC_PREVIEW_COMPONENTS.has(contract.name)) continue
    for (const callback of contract.callbacks ?? []) {
      it(`${contract.name} 的回调 "${callback.name}" 至少被一个示例传入`, () => {
        const list = demos[contract.name] ?? []
        const passedCallbacks = new Set<string>()
        for (const demo of list) collectFunctionPropNames(demo.render(), passedCallbacks)
        expect(
          passedCallbacks.has(callback.name),
          `${contract.name} 的全部示例都没有传入回调 "${callback.name}"；应至少有一个示例演示这个回调的可交互效果`,
        ).toBe(true)
      })
    }
  }
})

describe('品质之爱目录：静态示例无可点击按钮', () => {
  for (const name of STATIC_PREVIEW_COMPONENTS) {
    for (const demo of demos[name] ?? []) {
      it(`${name} 的示例 "${demo.name}"`, () => {
        expect(renderToStaticMarkup(demo.render())).not.toContain('<button')
      })
    }
  }
})

describe('组件目录：每个示例渲染出携带契约观测标记的元素（SSR）', () => {
  for (const contract of contracts) {
    for (const demo of demos[contract.name] ?? []) {
      it(`${contract.name} 的示例 "${demo.name}"`, () => {
        const html = renderToStaticMarkup(demo.render())
        expect(html, `${contract.name}/${demo.name} 渲染结果应包含 data-ddmc-component="${contract.name}"`).toContain(
          `data-ddmc-component="${contract.name}"`,
        )
        expect(html).toContain(`data-ddmc-version="${contract.version}"`)
      })
    }
  }
})
