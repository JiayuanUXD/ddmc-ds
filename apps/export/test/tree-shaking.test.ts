// C1（final-fix-C）：per-page 打包不应该带上页面没用到的楼层。
//
// 回归证据：`templates/secondary/index.tsx` 曾经在模块顶层为了自己的示例（demos）直接 import
// ProductGallery/ProductSummary/PromoBar/ServiceBar/BottomActionBar 五个楼层 + 一张示例图片；
// `@ddmc-ds/blocks` 又没有声明 `sideEffects`，打包器不敢断定"没人用这些 import 的绑定"就可以把
// 对应模块整个摇掉（`defineBlock(...)` 是普通函数调用，无法被证明无副作用）。结果任何用到
// secondary 骨架的页面，哪怕自己的 page.json 只用了 secondary + BottomActionBar，也会把另外
// 5 个楼层的实现一起打包进产物。
//
// 用一个只用 secondary 骨架 + BottomActionBar 楼层的夹具页面验证：导出的单文件 HTML（vite-plugin-
// singlefile 把 JS 内联进 <script>，见 export.ts 的 analyzeHtml）不应该出现另外 7 个楼层的英文注册表
// 名（defineContract 的 name 字段）或中文名（label）——这两个都是写在 `<name>.contract.ts` 里的字符
// 串字面量，只要该楼层的模块被打进产物就会以原文出现在（压缩后的）JS 源码里，不需要真的执行到。
//
// 不检查 `data-ddmc-block="X"` 这个 DOM 属性字符串：产物是客户端渲染的单页应用，这个属性是运行时
// React 调 `createElement`/`setAttribute` 才拼出来的，静态文件文本里永远不会有这一整串连续字符——
// 无论摇树成不成功都测不出区别（曾经用它验证过：8 个楼层不分青红皂白全部"没找到"，包括确实用到、
// 不该摇掉的 BottomActionBar），弃用。
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { buildPage } from '../scripts/export.js'

const APP_ROOT = fileURLToPath(new URL('../', import.meta.url))
const FIXTURE_PAGE_ID = 'fixture-secondary-only'

/**
 * 只用 secondary 骨架 + BottomActionBar 楼层、没有任何 $mock/$asset/$var 引用的最小页面配置。
 * `buildPage` 的 repoRoot 参数本身就是"内容根目录"（`<repoRoot>/content/pages/<id>/page.json`），
 * 不需要另外传参——这里给它一个临时目录，只在里面放这一份 page.json：
 *   - `loadContent`（`packages/page/src/content-node.ts`）对不存在的 mocks/assets 目录直接返回
 *     "空但可用"，不会报错；
 *   - `collectPageIconNames`（`apps/export/scripts/icon-subset.ts`）不受这个临时目录没有
 *     `packages/{ui,biz,blocks}/src` 影响：组件目录索引现在直接从契约的 `source` 字段推导
 *     （`buildComponentDirIndex`，阶段 3 任务 3），不看 repoRoot 下这几个目录是否存在；读取某个
 *     目录源码文本时如果目录确实不存在（`readDirSourceText`/`readImplementationSourceText`，
 *     `packages/page/scripts/component-scan.ts`）都对 readdirSync 做了 try/catch，按"没有源码
 *     可读"处理——算出的图标子集会是空集，但这份夹具页面不需要图标渲染正确，只需要验证
 *     "不该出现的楼层没有被打进产物"，不受影响。
 *   - 楼层/骨架本身仍然从真实安装的 `@ddmc-ds/blocks` 包（workspace 依赖）解析，不受 repoRoot
 *     是假目录影响。
 */
function fixturePageConfig() {
  return {
    id: FIXTURE_PAGE_ID,
    title: '夹具：仅二级页骨架 + 底部加购栏',
    dsVersion: '0.1.0',
    template: { type: 'secondary', props: { header: 'standard', title: '夹具页' } },
    slots: {
      footer: [{ id: 'cta', type: 'BottomActionBar', props: {} }],
    },
  }
}

/** 不应该出现在导出产物里的其它 7 个楼层：注册表键（data-ddmc-block 的值）与中文名各查一遍。 */
const UNUSED_BLOCKS: Array<{ type: string; label: string }> = [
  { type: 'ProductGallery', label: '商品主图区' },
  { type: 'ProductSummary', label: '首屏信息区' },
  { type: 'PromoBar', label: '促销栏' },
  { type: 'ServiceBar', label: '服务栏' },
  { type: 'PriceEstimate', label: '预估价明细' },
  { type: 'PromoActivities', label: '优惠活动' },
  { type: 'CouponList', label: '优惠券列表区' },
]

describe('per-page 打包不应该带上页面没用到的楼层（C1）', () => {
  let fixtureRoot: string
  let outDir: string
  let html: string

  beforeAll(async () => {
    fixtureRoot = mkdtempSync(join(tmpdir(), 'ddmc-export-fixture-'))
    mkdirSync(join(fixtureRoot, 'content', 'pages', FIXTURE_PAGE_ID), { recursive: true })
    const pageFile = join(fixtureRoot, 'content', 'pages', FIXTURE_PAGE_ID, 'page.json')
    writeFileSync(pageFile, JSON.stringify(fixturePageConfig()))
    outDir = mkdtempSync(join(tmpdir(), 'ddmc-export-fixture-out-'))
    const result = await buildPage(fixtureRoot, APP_ROOT, FIXTURE_PAGE_ID, outDir)
    html = readFileSync(result.file, 'utf8')
  }, 60000)

  afterAll(() => {
    // 无论构建成功与否都清理，避免像 final-fix-C 报告里排查到的其它包那样在系统临时目录里堆积夹具目录
    if (fixtureRoot) rmSync(fixtureRoot, { recursive: true, force: true })
    if (outDir) rmSync(outDir, { recursive: true, force: true })
  })

  it('用到的 BottomActionBar 确实在产物里（正对照，排除"构建本身产出空内容"的误判）', () => {
    expect(html.includes('BottomActionBar')).toBe(true)
    expect(html.includes('底部加购栏')).toBe(true)
  })

  // 设计变量也按页裁剪（vars-treeshake.ts）：这一页用不到的组件，它们的变量名（JS 映射与 CSS 声明）一个都不该带上
  it('不带用不到的组件的设计变量（个人页页头、今日疯抢、文档站）', () => {
    expect(html.match(/--(profile-header|today-frenzy|docs)-[\w-]+/g) ?? []).toEqual([])
  })

  for (const { type, label } of UNUSED_BLOCKS) {
    // 用 .includes() 再包一层 expect(...).toBe(false)，而不是 expect(html).not.toContain(...)：
    // 断言失败时 vitest 只需要打印两个布尔值的 diff，不会把整份几百 KB 的单文件 HTML（内联了全部
    // JS/CSS）当成"实际值"整段打印出来。
    it(`不包含没用到的楼层「${type}」的注册表英文名`, () => {
      expect(html.includes(type)).toBe(false)
    })
    it(`不包含没用到的楼层「${type}」的中文名（${label}）`, () => {
      expect(html.includes(label)).toBe(false)
    })
  }
})
