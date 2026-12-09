// 目录测试的浏览器部分（final-fix E2）：sheet、dialog 骨架内部依赖 createPortal 挂载到 DeviceProvider 的设备容器，
// SSR 环境没有 document，渲染检查放在这里（真实浏览器，见 ../catalog.test.ts 顶部注释）。
import { describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { templateContracts } from '../../src/contracts.js'
import { demos } from '../../src/index.js'

describe('骨架目录（浏览器）：sheet 的每个示例渲染出 data-ddmc-template="sheet"', () => {
  const contract = templateContracts.sheet!
  for (const demo of demos[contract.name] ?? []) {
    it(`示例 "${demo.name}"`, async () => {
      await render(<>{demo.render()}</>)
      const marked = document.querySelector('[data-ddmc-template="sheet"]')
      expect(marked, `sheet/${demo.name} 应渲染出带 data-ddmc-template="sheet" 的元素`).not.toBeNull()
      expect(marked!.getAttribute('data-ddmc-version')).toBe(contract.version)
    })
  }
})

describe('骨架目录（浏览器）：dialog 的每个示例渲染出 data-ddmc-template="dialog"', () => {
  const contract = templateContracts.dialog!
  for (const demo of demos[contract.name] ?? []) {
    it(`示例 "${demo.name}"`, async () => {
      await render(<>{demo.render()}</>)
      const marked = document.querySelector('[data-ddmc-template="dialog"]')
      expect(marked, `dialog/${demo.name} 应渲染出带 data-ddmc-template="dialog" 的元素`).not.toBeNull()
      expect(marked!.getAttribute('data-ddmc-version')).toBe(contract.version)
    })
  }
})
