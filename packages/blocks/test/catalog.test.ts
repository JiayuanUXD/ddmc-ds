// 目录测试（final-fix E2）：同 packages/ui/test/catalog.test.ts 的做法，遍历本包真实的楼层/骨架
// 契约（blockContracts/templateContracts，节点安全入口）与示例（demos，主入口）。
//   (a) 每个契约至少一个示例；
//   (b) 每个变体都有同名示例；
//   (c) 每个示例渲染出携带这个契约观测标记的元素——楼层是 data-ddmc-block="<契约名>"，骨架是
//       data-ddmc-template="<注册表键，如 secondary/sheet>"（骨架契约名带 Template 后缀，注册表键
//       是去掉后缀、首字母小写后的短名，两者不一样，见 packages/blocks/src/define.ts 的
//       templateKeyOf）。
// sheet 骨架内部是 ui 的 Sheet（antd-mobile Popup，挂载依赖 DeviceProvider 的设备容器，没有
// DeviceProvider 时回退到 document.body），SSR 没有 document，渲染检查放在
// test/browser/catalog.test.tsx；(a)(b) 不需要渲染，sheet 骨架同样在这里覆盖。
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { blockContracts, templateContracts } from '../src/contracts.js'
import { demos } from '../src/index.js'

const PORTAL_BASED_TEMPLATE_KEYS = new Set(['sheet', 'dialog'])

const blockList = Object.values(blockContracts)
const templateEntries = Object.entries(templateContracts)

// 契约 v2 需求 4（状态示例覆盖改为按 states[].name；回调组件的示例要传回调）在
// packages/ui/test/catalog.test.ts、packages/biz/test/catalog.test.ts 里落地：这两条检查真正
// 起作用的地方是 ui/biz 组件（states/callbacks 是它们的概念）。楼层/骨架目前没有任何契约声明
// states 或 callbacks（楼层用 events + ctx.handler 表达交互，见 define.ts 顶部注释），在这里加同样
// 两个 describe 只会得到"没有任何 it()"的空测试套件（Vitest 视为失败），所以不在本文件重复。
// 楼层事件（含载荷）的覆盖见 test/blocks.test.tsx 的"契约：事件载荷"。

describe('楼层/骨架目录：每个契约至少一个示例', () => {
  for (const contract of blockList) {
    it(`${contract.name} 至少有一个示例`, () => {
      expect(demos[contract.name]?.length ?? 0, `${contract.name} 没有任何示例`).toBeGreaterThan(0)
    })
  }
  for (const [, contract] of templateEntries) {
    it(`${contract.name} 至少有一个示例`, () => {
      expect(demos[contract.name]?.length ?? 0, `${contract.name} 没有任何示例`).toBeGreaterThan(0)
    })
  }
})

describe('楼层/骨架目录：每个变体都有一个同名示例', () => {
  for (const contract of [...blockList, ...templateEntries.map(([, c]) => c)]) {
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

describe('楼层目录：每个示例渲染出 data-ddmc-block 观测标记（SSR）', () => {
  for (const contract of blockList) {
    for (const demo of demos[contract.name] ?? []) {
      it(`${contract.name} 的示例 "${demo.name}"`, () => {
        const html = renderToStaticMarkup(demo.render())
        expect(html, `${contract.name}/${demo.name} 应包含 data-ddmc-block="${contract.name}"`).toContain(`data-ddmc-block="${contract.name}"`)
        expect(html).toContain(`data-ddmc-version="${contract.version}"`)
      })
    }
  }
})

describe('骨架目录：每个示例渲染出 data-ddmc-template 观测标记（SSR；sheet 见浏览器目录测试）', () => {
  for (const [registryKey, contract] of templateEntries) {
    if (PORTAL_BASED_TEMPLATE_KEYS.has(registryKey)) continue
    for (const demo of demos[contract.name] ?? []) {
      it(`${contract.name}（注册表键 "${registryKey}"）的示例 "${demo.name}"`, () => {
        const html = renderToStaticMarkup(demo.render())
        expect(html, `${contract.name}/${demo.name} 应包含 data-ddmc-template="${registryKey}"`).toContain(`data-ddmc-template="${registryKey}"`)
        expect(html).toContain(`data-ddmc-version="${contract.version}"`)
      })
    }
  }
})
