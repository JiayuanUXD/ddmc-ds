// 组件目录测试（final-fix E2）：同 packages/ui/test/catalog.test.ts 的做法，遍历本包真实的
// contracts/demos。biz 层没有任何组件依赖 antd-mobile 的 portal（Sheet/Toast 是 ui 层的），
// 全部可以用 renderToStaticMarkup（SSR）验证，不需要单独的浏览器目录测试文件。
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { contracts, demos } from '../src/index.js'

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
