// 阶段 2 任务 7 修复轮 1（重要项 1 第 4 点，ruling P2-R7）：孤儿检查——遍历 tokens.json 里全部非
// app 层变量，断言每一条都「可达」：categoryRouteFor 给出一个类别路由，且这条变量确实出现在该
// 路由对应页面实际渲染的数据集合里（不只是"理论上映射到了某个路由名字"，而是"那个路由的页面
// 数据选择里真的有这条变量"，两者可能因为筛选条件漏改而不同步）。这条测试就是防止 data/tokens.ts
// 的 categoryRouteFor（分类映射）与各个 xxxTokens 筛选（实际渐染依据）今后重新出现分歧的回归网。
// 2026-10-09 舍弃「设计变量 · 组件值」页：组件值（tier: component）不再属于设计变量栏目的任何类别（categoryRouteFor 给
// undefined），它们在各组件页上能不能看到由 component-token-visibility.test.ts 守着；这里只管其余的非 app 层变量。
import { describe, expect, it } from 'vitest'
import tokensManifest from '@ddmc-ds/tokens/tokens.json'
import type { TokenEntry } from '../src/data/tokens.js'
import {
  blurTokens,
  categoryRouteFor,
  colorTokens,
  dimensionTokens,
  fontTokens,
  gradientTokens,
  layoutTokens,
  motionTokens,
  opacityTokens,
  radiusTokens,
  shadowTokens,
  sizeTokens,
  spacingTokens,
  typographyTokens,
  zTokens,
} from '../src/data/tokens.js'

const allTokens = tokensManifest.tokens as TokenEntry[]

/** 每个类别路由实际渲染的数据集合——与 TokensPage.tsx/SpacingScale.tsx/TypeScale.tsx 分发到的
 * 组件、以及那些组件各自从 data/tokens.ts 取用的数组一一对应；`color` 页同时渐染 colorTokens
 * （语义+原始色板）与 gradientTokens（见 ColorPalette.tsx），`spacing`/`typography` 页各自还有一节
 * 「原始值」（见 SpacingScale.tsx/TypeScale.tsx）。 */
const ROUTE_TOKEN_LISTS: Record<string, TokenEntry[]> = {
  color: [...colorTokens, ...gradientTokens],
  typography: [...typographyTokens, ...fontTokens],
  spacing: [...spacingTokens, ...dimensionTokens],
  size: sizeTokens,
  radius: radiusTokens,
  shadow: shadowTokens,
  opacity: opacityTokens,
  z: zTokens,
  blur: blurTokens,
  motion: motionTokens,
  layout: layoutTokens,
}

describe('设计变量：非 app 层、非组件值的变量都能在某个类别页找到（孤儿检查）', () => {
  it('tokens.json 里每一条非 app 层、非组件值的变量都有 categoryRouteFor，且确实出现在该路由对应页面实际渲染的数据集合里', () => {
    const nonApp = allTokens.filter((t) => t.tier !== 'app' && t.tier !== 'component')
    // 防止这条测试本身因为清单突然变空而"假通过"（没有变量可遍历，循环体一次都不执行）。2026-10-09 起不含组件值，
    // 剩下的语义值与原始值共 353 条（原来连组件值一起要求 > 400）。
    expect(nonApp.length).toBeGreaterThan(300)

    for (const token of nonApp) {
      const route = categoryRouteFor(token)
      expect(route, `${token.path}（tier: ${token.tier}）没有对应的类别路由——可能是新出现的顶层分段，data/tokens.ts 的 CATEGORY_ROUTE_BY_TOP_SEGMENT 需要补上`).toBeDefined()

      const list = ROUTE_TOKEN_LISTS[route!]
      expect(list, `categoryRouteFor 给出了未知路由 "${route}"，ROUTE_TOKEN_LISTS 需要补上这一项`).toBeDefined()
      expect(
        list!.some((t) => t.path === token.path),
        `${token.path} 的路由是 "${route}"，但没有出现在该类别页实际渐染的数据集合里——分类映射与页面筛选条件不同步`,
      ).toBe(true)
    }
  })

  it('组件值不属于设计变量栏目的任何类别（舍弃「组件值」页之后，它们只在各组件页上，见 component-token-visibility.test.ts）', () => {
    const componentTier = allTokens.filter((t) => t.tier === 'component')
    expect(componentTier.length).toBeGreaterThan(0)
    const routed = componentTier.filter((t) => categoryRouteFor(t) !== undefined).map((t) => `${t.path} → ${categoryRouteFor(t)}`)
    expect(routed).toEqual([])
  })

  it('app 层变量不参与上面的可达性要求（文档站/查看器自用值，不对外展示）', () => {
    const appTier = allTokens.filter((t) => t.tier === 'app')
    expect(appTier.length).toBeGreaterThan(0)
    for (const token of appTier) expect(categoryRouteFor(token)).toBeUndefined()
  })
})
