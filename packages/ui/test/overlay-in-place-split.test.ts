// 「浮层就地展示」只给文档画布用（评审 Minor 1、2，2026-10-14）：
// 1. 业务页面、导出页面不带就地展示的样式——这些规则放在 device/overlay-in-place.css，只由子路径模块 device/overlay-in-place.tsx（Provider）引入；
//    组件与 DeviceProvider 只引入读上下文的 device/overlay-in-place-context.ts（createContext 与 useOverlayInPlace），不引入 Provider 模块，
//    组件自己的样式表（sheet.css、toast.css）里没有就地展示的规则。原来这些规则写在组件样式表里，每个导出页都带上（Sheet 约 490、Toast 约 170 字节压缩后）。
// 2. 组件的 rules.md 会进组件清单的 rules 字段与组件页「使用规则」：不写就地展示的导入路径与机制（机制在组件头注释与 apps/docs/README.md 里）。
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const SRC = fileURLToPath(new URL('../src/', import.meta.url))
const read = (rel: string) => readFileSync(join(SRC, rel), 'utf8')
/** 一个源文件里所有 import 的模块路径（import … from '…'、import '…'） */
const importsOf = (rel: string) => [...read(rel).matchAll(/^import\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]/gm)].map((m) => m[1]!)

const READERS = ['device/DeviceProvider.tsx', 'dialog/Dialog.tsx', 'sheet/Sheet.tsx', 'toast/Toast.tsx', 'menu/Menu.tsx']

describe('就地展示的样式只随 Provider 模块进入文档画布', () => {
  it('组件与 DeviceProvider 只引入读上下文的模块（overlay-in-place-context），不引入 Provider 模块（overlay-in-place）', () => {
    for (const file of READERS) {
      const imports = importsOf(file)
      expect(imports.filter((p) => /overlay-in-place-context\.js$/.test(p)), `${file} 读上下文`).toHaveLength(1)
      expect(imports.filter((p) => /overlay-in-place\.(js|tsx)$/.test(p)), `${file} 不引入 Provider 模块`).toEqual([])
    }
  })

  it('Provider 模块引入就地展示的样式表 overlay-in-place.css，上下文本身来自读上下文的模块', () => {
    const imports = importsOf('device/overlay-in-place.tsx')
    expect(imports).toContain('./overlay-in-place.css')
    expect(imports).toContain('./overlay-in-place-context.js')
    expect(importsOf('device/overlay-in-place-context.ts').some((p) => p.endsWith('.css')), '读上下文的模块不带样式').toBe(false)
  })

  it('就地展示的规则（.ddmc-sheet-in-place、.ddmc-toast-in-place）只在 overlay-in-place.css 里，组件样式表里没有', () => {
    const css = read('device/overlay-in-place.css')
    for (const cls of ['.ddmc-sheet-in-place', '.ddmc-toast-in-place']) expect(css, cls).toContain(cls)
    for (const file of ['sheet/sheet.css', 'toast/toast.css']) expect(read(file), file).not.toMatch(/in-place/)
  })
})

describe('组件的使用规则不写就地展示的导入路径与机制', () => {
  it.each(['dialog', 'sheet', 'menu', 'toast'])('%s/rules.md 不出现 overlay-in-place、OverlayInPlace', (dir) => {
    const rules = read(`${dir}/rules.md`)
    expect(rules).not.toMatch(/overlay-in-place|OverlayInPlace|in-place/i)
  })
})
