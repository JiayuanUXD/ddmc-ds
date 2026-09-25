// 组件目录测试（final-fix E2）：遍历本包真实的契约与示例注册表（`contracts`/`demos`，@ddmc-ds/ui
// 主入口），而不是像 contracts.test.ts 那样只抽查名单——三件事：
//   (a) 每个契约至少有一个示例；
//   (b) 每个变体都有一个同名（Demo.name === variant.name）的示例；
//   (c) 每个示例渲染出携带这个契约观测标记（data-ddmc-component + data-ddmc-version）的元素。
// (c) 用 renderToStaticMarkup（SSR，不需要真实 DOM）——Sheet/Toast 内部是 antd-mobile 的
// Popup/Toast，挂载依赖 DeviceProvider 的容器，没有 DeviceProvider 时回退到 `document.body`，
// SSR 环境没有 `document`，这两个契约的渲染检查放在 test/browser/catalog.test.tsx（真实浏览器）。
// (a)(b) 是纯数据检查，不需要渲染，这两个契约同样在这里覆盖，不需要挪到浏览器测试。
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { contracts, demos } from '../src/index.js'

const PORTAL_BASED = new Set(['Sheet', 'Toast'])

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
