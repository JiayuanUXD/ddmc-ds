// fix round 1 item 2 反证：icon-safety-net.test.tsx 断言"真实子集下零缺失"，本文件证明这条断言不是
// 因为测试环境凑巧永远全绿。用的还是真实 docsIconSubsetPlugin，但故意从真实 collectDocsIconNames()
// 结果里剔除一个已知会被 Icon 组件自己「basic」示例用到的图标（"Cart"，同时也是 NavBar/AddToCartBar
// 用到的真实图标，见 apps/docs/test/icon-subset.test.ts 里对 collectDocsIconNames 的断言），复用
// 与主测试完全相同的渲染路径（同一个 allDemos、同一个 demo.render()）：
//   1. 被剔除的 Cart（size 24）确实出现 data-ddmc-icon-missing；
//   2. 同一个示例里其它没被剔除的图标（Search/Bell/User/Heart，同样是 size 24）不受影响——证明
//      子集限制精确命中我们剔除的那一个条目，不是环境整体损坏导致的全灭（也不是"随便什么图标名
//      都会报缺失"这种更弱、更可疑的断言）。
// 见 vitest.config.ts 的 "icon-safety-net-counterproof" project：与 "icon-safety-net" 唯一的区别
// 就是传给 docsIconSubsetPlugin 的 iconNames 少了 "Cart" 这一个名字，其它（插件本身、Vite 流水线）
// 完全相同。
//
// 预期的控制台告警（阶段 4–5 接手 T4 修复轮 1 查明，评审「观察」）：跑这个 project 时日志里会出现一行
// `[console.warn] [Icon] 未找到图标：name="Cart" size=24`——这是本文件故意制造的缺失触发的（Icon.tsx 找不到图标时
// 告警），不是哪里用了不存在的图标名。单独跑 `pnpm --filter @ddmc-ds/docs exec vitest run --project
// icon-safety-net-counterproof` 只出现这一行；跑 "icon-safety-net" project 只出现 Icon「unknown-fallback」示例故意用的
// `name="__demo_unknown__"` 那一行（见 icon-safety-net.test.tsx）。证据：docs/superpowers/reports/
// 2026-09-30-phase4-5-takeover-evidence/t04-guards/fix1/icon-warning/。
import { DeviceProvider } from '@ddmc-ds/ui'
import { describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { allDemos } from '../src/data/demos.js'

describe('反证：从真实子集里剔除 Cart 后，Icon「basic」示例应该报出缺失，且只报出这一个', () => {
  it('Cart/24 出现 data-ddmc-icon-missing；Search/Bell/User/Heart（同一示例，同为 size 24）不受影响', async () => {
    const basicDemo = allDemos.Icon?.find((d) => d.name === 'basic')
    if (!basicDemo) {
      throw new Error('Icon 组件的「basic」示例不存在，这份反证的前提已经不成立，需要先检查 icon.demos.tsx 是否被重命名/删除')
    }

    const screen = await render(<DeviceProvider>{basicDemo.render()}</DeviceProvider>)

    const missing = [...document.body.querySelectorAll('[data-ddmc-icon-missing]')].map((el) => el.getAttribute('data-ddmc-icon-missing'))
    expect(missing).toEqual(['Cart/24'])

    await screen.unmount()
  })
})
