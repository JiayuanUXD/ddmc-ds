// fix round 1 item 2（阶段 3 任务 4 review Important #1）：文档站的零缺失图标安全网。
//
// apps/export 已经对导出产物做了同样的「零个 data-ddmc-icon-missing」断言
// （apps/export/test/export.test.ts）：那边的图标子集插件按页算出窄子集，替换掉 Icon 组件全量
// glob 的唯一来源 raw-svgs.ts，导出产物里如果出现这个标记，说明子集算漏了。文档站有等价的机制
// （apps/docs/scripts/icon-subset.ts 的 docsIconSubsetPlugin/collectDocsIconNames），但此前没有
// 等价的安全网——collectDocsIconNames 是纯静态字符串扫描，任何运行时才拼出来的图标名（不是整段
// 字面量）都不会被它扫到，静态子集一旦漏算，文档站渲染时只会安静地退化成缺失占位，不会有任何报错。
//
// 这份测试要求真实的 docsIconSubsetPlugin 在这份测试自己的 Vite 流水线里生效——不是重新实现一份
// 子集限制逻辑，而是直接复用生产环境用的同一个插件实例（vitest.config.ts 的 "icon-safety-net"
// project，传给它的 iconNames 就是真实的 collectDocsIconNames() 结果）。真实渲染文档站会展示的
// 全部内容：
//   - data/demos.ts 的 allDemos——跨 ui/biz/blocks 三层合并的示例，含骨架与楼层（ComponentPage
//     「示例」区、PreviewComponent iframe 实际渲染的正是这份数据）；
//   - content/pages 下的全部页面配置 × 全部声明状态（PreviewPage/PagePreview 实际渲染的正是
//     data/content.ts 的 pageSummaries + pageRegistry）。
// 断言渲染结果里零个 data-ddmc-icon-missing。
//
// 非空判定见同目录的 icon-safety-net-counterproof.test.tsx：同一份 allDemos 的 Icon「basic」示例，
// 换一个真的从真实子集里剔除了一个已知会用到的图标（Cart）的子集，证明这套机制真的会在该场景下
// 报警，不是环境凑巧一直全绿。
import { PageView } from '@ddmc-ds/page'
import type { Issue } from '@ddmc-ds/page/core'
import { DeviceProvider } from '@ddmc-ds/ui'
import { describe, expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { contentSource } from '../src/data/content-source.js'
import { pageSummaries } from '../src/data/content.js'
import { allDemos, pageRegistry } from '../src/data/demos.js'

/** [data-ddmc-icon-missing] 可能出现在挂载容器之外（Sheet/Toast 等经 getDeviceContainer() 挂到
 * 设备容器，没有 DeviceProvider 时回退到 document.body，都不在 vitest-browser-react 自己那个
 * render() 挂载用的容器 div 内部）——统一查整个 document.body，不用 screen.container，否则会漏看
 * 传送门（portal）挂出去的内容。 */
function missingIconMarkers(): string[] {
  return [...document.body.querySelectorAll('[data-ddmc-icon-missing]')].map((el) => el.getAttribute('data-ddmc-icon-missing') ?? '')
}

function failOnIssue(issue: Issue): void {
  throw new Error(`[icon-safety-net] 页面预览触发了不期望的 Issue：${issue.code} ${issue.path} ${issue.message}`)
}

/** Icon 组件自己「未知图标的占位兜底」示例（icon.demos.tsx 的 unknown-fallback）故意渲染一个不存在
 * 的图标名（'__demo_unknown__'），用来在文档里展示缺失占位长什么样——这是全部示例里唯一"应该"
 * 出现 data-ddmc-icon-missing 的一个，不是 collectDocsIconNames 漏算了它（'__demo_unknown__'
 * 根本不在 ICON_NAMES 里，静态扫描或运行时注册都不可能让它变成一个真实图标）。按 "契约名/示例名"
 * 登记这一个已知例外，断言改成"恰好等于这个例外列表"而不是直接跳过——既不会让这个示例污染安全网
 * （每次运行都失败），也不会因为跳过整个示例而漏查它可能同时错误引用的*其它*图标。 */
const INTENTIONAL_MISSING_ICON_MARKERS: Record<string, string[]> = {
  'Icon/unknown-fallback': ['__demo_unknown__/24'],
}

describe('文档站图标子集安全网：真实 docsIconSubsetPlugin 子集下，全部示例零缺失图标（Icon 自己演示占位兜底的那一个示例除外，见上方注释）', () => {
  for (const [contractName, demos] of Object.entries(allDemos)) {
    for (const demo of demos) {
      it(`${contractName} / ${demo.name}`, async () => {
        const screen = await render(<DeviceProvider>{demo.render()}</DeviceProvider>)
        const expected = INTENTIONAL_MISSING_ICON_MARKERS[`${contractName}/${demo.name}`] ?? []
        expect(missingIconMarkers()).toEqual(expected)
        await screen.unmount()
      })
    }
  }
})

describe('文档站图标子集安全网：真实子集下，页面预览（含全部声明状态）零缺失图标', () => {
  for (const summary of pageSummaries) {
    const stateNames = ['', ...Object.keys(summary.config.states ?? {})]
    for (const stateName of stateNames) {
      it(`${summary.id}${stateName ? ` #state=${stateName}` : '（默认态）'}`, async () => {
        const screen = await render(
          <PageView
            config={summary.config}
            registry={pageRegistry}
            content={contentSource}
            state={stateName || undefined}
            onIssue={failOnIssue}
          />,
        )
        expect(missingIconMarkers()).toEqual([])
        await screen.unmount()
      })
    }
  }
})
