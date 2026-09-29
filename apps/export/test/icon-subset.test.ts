// collectPageIconNames 的单元测试（fix round 1 #2）：给 product-detail 算出的图标子集，应该
// 包含它的楼层/骨架源码、它们渲染到的 ui/biz 组件闭包、以及模拟数据里真实出现的图标名；
// 不应该包含只在 Icon 组件自己的示例（icon.demos.tsx）或其它组件示例文件里出现、
// 页面实际渲染路径永远不会用到的图标——否则"子集"就失去了意义。
// 用包含关系断言（而不是要求恰好等于某个集合）：这样测试不会因为将来给某个楼层新增一处不影响
// 结论的图标用法就跟着碎掉，但仍然能捕获"某个明确应该在的图标被漏掉"或"明显不该在的示例图标
// 混进来"这两类真正的回归。
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'
import { describe, expect, it } from 'vitest'
import { collectPageIconNames, iconSubsetPlugin } from '../scripts/icon-subset.js'
import { planPage } from '../scripts/page-plugin.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

// iconSubsetPlugin 的 load/buildEnd 在源码里都写成方法简写（普通函数），不是 vite 的 Plugin 类型
// 也允许的 `{ handler, order }` 对象形式——直接 `.call(plugin, ...)` 调用即可，不需要处理那一种形状。
// `Plugin['load']`/`['buildEnd']` 的类型是"函数 | { handler: 函数 }"的联合，与这里"就是普通函数"
// 的类型没有足够重叠，tsc 要求先转成 unknown 再转（而不是直接转），这里的两段 `as unknown as`
// 就是做这件事，不是绕过类型检查偷懒。
type LoadFn = (id: string) => string | null | undefined
type BuildEndFn = (error?: Error) => void

function callLoad(plugin: Plugin, id: string): string | null | undefined {
  return (plugin.load as unknown as LoadFn).call(plugin, id)
}

function callBuildEnd(plugin: Plugin, error?: Error): void {
  ;(plugin.buildEnd as unknown as BuildEndFn).call(plugin, error)
}

describe('collectPageIconNames（product-detail）', () => {
  const plan = planPage(REPO_ROOT, 'product-detail')
  const icons = collectPageIconNames(REPO_ROOT, plan)

  it('包含楼层/骨架自己源码里直接用到的图标', () => {
    expect(icons).toContain('Right 2') // product-gallery/product-summary/promo-bar/service-bar 都直接用到
    expect(icons).toContain('Calendar') // product-summary
    expect(icons).toContain('Time Circle') // product-summary
    expect(icons).toContain('Search') // ingredient-nutrition
    expect(icons).toContain('User') // soul-recipe
  })

  it('包含通过组件闭包（ui/biz）间接用到的图标', () => {
    expect(icons).toContain('Cart') // NavBar（secondary 骨架）与 AddToCartBar（BottomActionBar）
    expect(icons).toContain('Close') // NavBar 的返回态之一 / Sheet 的关闭按钮
    expect(icons).toContain('Star') // AddToCartBar 收藏图标
    expect(icons).toContain('Down 2') // CouponCard 展开箭头
  })

  it('包含服务承诺行数据映射到的真实图标名（service-bar 把 mock 的 "scale"/"shield" 映射成 Balance/Shield 1）', () => {
    expect(icons).toContain('Balance')
    expect(icons).toContain('Shield 1')
  })

  it('不包含只在 Icon 组件自己 demos 里出现、页面实际不会渲染到的图标', () => {
    expect(icons).not.toContain('Bell')
    expect(icons).not.toContain('Heart')
    expect(icons).not.toContain('Location')
  })

  it('子集体积合理：不为空，也远小于全量 199 个', () => {
    expect(icons.length).toBeGreaterThan(0)
    expect(icons.length).toBeLessThan(60)
  })
})

// C3（final-fix-C）：iconSubsetPlugin 靠 `id.endsWith('/icon/raw-svgs.ts')` 匹配目标文件——如果这个
// 文件被改名或挪动，匹配从此再也不会命中，`load()` 变成永远返回 null 的空操作，Vite 会退回正常解析
// 磁盘上真实的 raw-svgs.ts（全量 796 个 SVG：199 个图标 × 4 个尺寸），子集机制从"生效但算错了"退化
// 成"完全没生效"，而且不会有任何报错或警告——静默变成一个功能上跑得通、体积却回到最大的构建。
// 加一个 buildEnd：构建正常结束但 load() 全程没被目标文件命中过时，直接报错中止。
describe('iconSubsetPlugin：load() 从未命中目标文件时必须让构建失败（C3）', () => {
  it('load() 只见过不匹配的路径（模拟 raw-svgs.ts 改名/挪动）时，buildEnd() 抛出提到文件名的中文报错', () => {
    const plugin = iconSubsetPlugin({ iconNames: ['Cart'] })
    expect(callLoad(plugin, '/repo/packages/ui/src/icon/raw-svgs-renamed.ts')).toBeNull()
    expect(() => callBuildEnd(plugin)).toThrowError(/raw-svgs\.ts/)
  })

  it('从未调用过 load() 就直接 buildEnd() 也抛错（同样说明目标文件没有被打包工具访问到）', () => {
    const plugin = iconSubsetPlugin({ iconNames: ['Cart'] })
    expect(() => callBuildEnd(plugin)).toThrowError(/raw-svgs\.ts/)
  })

  it('load() 命中过目标文件后，buildEnd() 不抛错（正常路径）', () => {
    const plugin = iconSubsetPlugin({ iconNames: ['Cart'] })
    expect(callLoad(plugin, '/repo/packages/ui/src/icon/raw-svgs.ts')).not.toBeNull()
    expect(() => callBuildEnd(plugin)).not.toThrow()
  })

  it('构建因为其它原因失败时（buildEnd 收到 error），即使 load() 没命中过也不重复抛错，不掩盖原始错误', () => {
    const plugin = iconSubsetPlugin({ iconNames: ['Cart'] })
    const originalError = new Error('某处真正的构建错误')
    expect(() => callBuildEnd(plugin, originalError)).not.toThrow()
  })
})
