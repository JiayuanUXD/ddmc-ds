// collectDocsIconNames / docsIconSubsetPlugin 的单元测试（阶段 3 任务 4 需求 5，文档站图标包）。
// 镜像 apps/export/test/icon-subset.test.ts 对 collectPageIconNames/iconSubsetPlugin 的测试结构
// （同一种"按文件路径整体替换 raw-svgs.ts"机制），但这里验证的是*整站*子集：只要真实仓库里任意
// 一处组件/楼层实现或示例、或 content/ 下的模拟数据用到了某个图标，就该出现在子集里。
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'
import { describe, expect, it } from 'vitest'
import { collectDocsIconNames, docsIconSubsetPlugin } from '../scripts/icon-subset.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

type LoadFn = (id: string) => string | null | undefined
type BuildEndFn = (error?: Error) => void

function callLoad(plugin: Plugin, id: string): string | null | undefined {
  return (plugin.load as unknown as LoadFn).call(plugin, id)
}

function callBuildEnd(plugin: Plugin, error?: Error): void {
  ;(plugin.buildEnd as unknown as BuildEndFn).call(plugin, error)
}

describe('collectDocsIconNames：文档站整站会用到的图标子集', () => {
  const icons = collectDocsIconNames(REPO_ROOT)

  it('包含各组件/楼层实现里直接用到的图标（Cell/NavBar/Sheet/AddToCartBar/CouponCard/MindBelt/ServiceBar 等）', () => {
    expect(icons).toContain('Right 2') // Cell、MindBelt、多个楼层的箭头
    expect(icons).toContain('Cart') // NavBar、AddToCartBar
    expect(icons).toContain('Close') // NavBar、Sheet
    expect(icons).toContain('Star') // AddToCartBar
    expect(icons).toContain('Down 2') // CouponCard
    expect(icons).toContain('Calendar') // product-summary
    expect(icons).toContain('Time Circle') // product-summary
    expect(icons).toContain('Info circle') // Cell
  })

  it('包含语义键映射到的真实图标名（service-bar 把 mock 语义键 "scale"/"shield" 映射成 Balance/Shield 1）', () => {
    expect(icons).toContain('Balance')
    expect(icons).toContain('Shield 1')
  })

  it('包含 Icon 组件自己 demos 里用到的图标——与 apps/export 的子集不同，文档站的预览会真的执行每个 demo', () => {
    expect(icons).toContain('Search')
    expect(icons).toContain('Heart')
    expect(icons).toContain('User')
    expect(icons).toContain('Location')
    expect(icons).toContain('Bell')
  })

  it('文档站自己用到的图标也在子集里（Copy 只出现在 apps/docs/src/pages/tokens/TokenRow.tsx）', () => {
    expect(icons).toContain('Copy')
    expect(icons).toContain('Search')
  })

  it('不包含 names.ts 生成清单里、但从没被任何真实用法引用的图标（排除 names.ts 本身生效，否则会是全部 199 个）', () => {
    expect(icons).not.toContain('Alarm clock')
    expect(icons).not.toContain('Bag 1')
  })

  it('子集体积合理：不为空，也远小于全量 199 个（整站子集比单页子集更大，但仍应是个小比例）', () => {
    expect(icons.length).toBeGreaterThan(0)
    expect(icons.length).toBeLessThan(100)
  })
})

describe('docsIconSubsetPlugin：load() 从未命中目标文件时必须让构建失败', () => {
  it('load() 只见过不匹配的路径时，buildEnd() 抛出提到文件名的中文报错', () => {
    const plugin = docsIconSubsetPlugin({ iconNames: ['Cart'] })
    expect(callLoad(plugin, '/repo/packages/ui/src/icon/raw-svgs-renamed.ts')).toBeNull()
    expect(() => callBuildEnd(plugin)).toThrowError(/raw-svgs\.ts/)
  })

  it('load() 命中过目标文件后，buildEnd() 不抛错，且产出的窄导入包含每个图标的 4 个尺寸', () => {
    const plugin = docsIconSubsetPlugin({ iconNames: ['Cart', 'Search'] })
    const result = callLoad(plugin, '/repo/packages/ui/src/icon/raw-svgs.ts')
    expect(result).toContain('./svg/Cart/12.svg')
    expect(result).toContain('./svg/Cart/16.svg')
    expect(result).toContain('./svg/Cart/24.svg')
    expect(result).toContain('./svg/Cart/32.svg')
    expect(result).toContain('./svg/Search/24.svg')
    expect(() => callBuildEnd(plugin)).not.toThrow()
  })

  it('构建因为其它原因失败时（buildEnd 收到 error），即使 load() 没命中过也不重复抛错', () => {
    const plugin = docsIconSubsetPlugin({ iconNames: ['Cart'] })
    expect(() => callBuildEnd(plugin, new Error('某处真正的构建错误'))).not.toThrow()
  })
})
