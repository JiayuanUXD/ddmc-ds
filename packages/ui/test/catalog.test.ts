// 组件目录测试（final-fix E2）：遍历本包真实的契约与示例注册表（`contracts`/`demos`，@ddmc-ds/ui
// 主入口），而不是像 contracts.test.ts 那样只抽查名单——三件事：
//   (a) 每个契约至少有一个示例；
//   (b) 每个变体都有一个同名（Demo.name === variant.name）的示例；
//   (c) 每个示例渲染出携带这个契约观测标记（data-ddmc-component + data-ddmc-version）的元素。
// (c) 用 renderToStaticMarkup（SSR，不需要真实 DOM）——Sheet/Toast 内部是 antd-mobile 的
// Popup/Toast，Dialog/Menu 是自研组件但同样用 createPortal 把内容传送到设备容器（task-10-report.md），
// 四者都依赖 DeviceProvider 的容器，没有 DeviceProvider 时回退到 `document.body`，SSR 环境没有
// `document`，这四个契约的渲染检查放在 test/browser/catalog.test.tsx（真实浏览器）。
// (a)(b) 是纯数据检查，不需要渲染，这四个契约同样在这里覆盖，不需要挪到浏览器测试。
import { isValidElement } from 'react'
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { contracts, demos } from '../src/index.js'

const PORTAL_BASED = new Set(['Sheet', 'Toast', 'Dialog', 'Menu', 'ImageViewer'])

/**
 * 递归收集一棵 React 元素树里、任意层级上取值为函数的 prop 名集合（契约 v2 需求 4：回调组件的
 * 示例要传回调）。在 `demo.render()` 返回的元素对象上直接读 `.props`——这一步发生在真正渲染
 * （`renderToStaticMarkup`）之前，元素还是普通的 `{ type, props }` 对象，函数类型的 prop（如
 * `onPress={() => {}}`）原样保留在 `.props` 上，不需要真的挂载到 DOM 就能检查"这个示例到底有没有
 * 传某个回调"。只往 `props.children` 里递归：demo 的内容都是通过 JSX 子节点组合出来的
 * （如 `<div><Button onPress={...}>…</Button></div>`），不需要遍历其余 props。
 */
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
      expect(list?.length ?? 0, `${contract.name} 没有任何示例（demos 里缺这个键，或数组为空）`).toBeGreaterThan(0)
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

describe('组件目录：回调组件的示例传了回调（阶段 1 已有约定，契约 v2 需求 4）', () => {
  for (const contract of contracts) {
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

describe('组件目录：每个示例渲染出携带契约观测标记的元素（SSR；Sheet/Toast 见浏览器目录测试）', () => {
  for (const contract of contracts) {
    if (PORTAL_BASED.has(contract.name)) continue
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
