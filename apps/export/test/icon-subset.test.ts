// collectPageIconNames 的单元测试（fix round 1 #2）：给 product-detail 算出的图标子集，应该
// 包含它的楼层/骨架源码、它们渲染到的 ui/biz 组件闭包、以及模拟数据里真实出现的图标名；
// 不应该包含只在 Icon 组件自己的示例（icon.demos.tsx）或其它组件示例文件里出现、
// 页面实际渲染路径永远不会用到的图标——否则"子集"就失去了意义。
// 用包含关系断言（而不是要求恰好等于某个集合）：这样测试不会因为将来给某个楼层新增一处不影响
// 结论的图标用法就跟着碎掉，但仍然能捕获"某个明确应该在的图标被漏掉"或"明显不该在的示例图标
// 混进来"这两类真正的回归。
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { collectPageIconNames } from '../scripts/icon-subset.js'
import { planPage } from '../scripts/page-plugin.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

describe('collectPageIconNames（product-detail）', () => {
  const plan = planPage(REPO_ROOT, 'product-detail')
  const icons = collectPageIconNames(REPO_ROOT, plan)

  it('包含楼层/骨架自己源码里直接用到的图标', () => {
    expect(icons).toContain('Right 2') // product-gallery/product-summary/promo-bar/service-bar 都直接用到
    expect(icons).toContain('Calendar') // product-summary
    expect(icons).toContain('Time Circle') // product-summary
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
    expect(icons).not.toContain('Search')
    expect(icons).not.toContain('Heart')
    expect(icons).not.toContain('User')
    expect(icons).not.toContain('Location')
  })

  it('子集体积合理：不为空，也远小于全量 199 个', () => {
    expect(icons.length).toBeGreaterThan(0)
    expect(icons.length).toBeLessThan(60)
  })
})
