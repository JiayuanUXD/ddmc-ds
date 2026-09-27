// 组件目录测试的浏览器部分（final-fix E2）：Sheet/Toast 内部是 antd-mobile 的 Popup/Toast，会挂载到
// DeviceProvider 的设备容器（没有 DeviceProvider 时回退到 document.body），SSR 环境没有 document，
// 渲染检查放在这里（真实浏览器，见 ../catalog.test.ts 顶部注释）。"有没有示例"/"变体名是否匹配"两项
// 不需要渲染，已经在 ../catalog.test.ts 覆盖，这里只做"渲染出契约标记"这一项。
import { describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { contracts, demos } from '../../src/index.js'

const PORTAL_BASED = ['Sheet', 'Toast', 'Dialog', 'Menu', 'ImageViewer'] as const

describe('组件目录（浏览器）：Sheet/Toast/Dialog/Menu/ImageViewer 的每个示例渲染出携带契约观测标记的元素', () => {
  for (const name of PORTAL_BASED) {
    const contract = contracts.find((c) => c.name === name)!
    for (const demo of demos[name] ?? []) {
      it(`${name} 的示例 "${demo.name}"`, async () => {
        await render(<>{demo.render()}</>)
        const marked = document.querySelector(`[data-ddmc-component="${name}"]`)
        expect(marked, `${name}/${demo.name} 应渲染出带 data-ddmc-component="${name}" 的元素`).not.toBeNull()
        expect(marked!.getAttribute('data-ddmc-version')).toBe(contract.version)
      })
    }
  }
})
