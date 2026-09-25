// 目录测试的浏览器部分（final-fix E2）：sheet 骨架内部是 ui 的 Sheet（antd-mobile Popup），会挂载到
// DeviceProvider 的设备容器，SSR 环境没有 document，渲染检查放在这里（真实浏览器，见
// ../catalog.test.ts 顶部注释）。"有没有示例"/"变体名是否匹配"两项已经在 ../catalog.test.ts 覆盖，
// 这里只做"渲染出 data-ddmc-template 标记"这一项。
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
