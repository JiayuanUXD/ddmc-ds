// 路由地址表 layout/routes.ts 与 App.tsx 的路由表一致（跟进计划 F5 开头，F4 评审 Minor 5）：App.tsx 为了首屏入口不涨照旧写字面路径，
// 指南里的站内链接靠 routes.ts 判断是不是路由，两边漏改一边就会让指南里的链接走错路（该走路由的整页刷新，或者不是路由的进了「未找到」）。
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ROUTE_PATHS, isAppRoute } from '../src/layout/routes.js'

const appSource = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')

describe('路由地址表', () => {
  it('与 App.tsx 的 <Route path="…"> 逐条一致（兜底的 * 除外）', () => {
    const appPaths = [...appSource.matchAll(/<Route\s+path="([^"]+)"/g)].map((m) => m[1]!).filter((path) => path !== '*')
    expect(appPaths.length, '前提：App.tsx 里认得出路由').toBeGreaterThan(5)
    expect([...Object.values(ROUTE_PATHS)].sort()).toEqual([...appPaths].sort())
  })

  it.each([
    ['/', true],
    ['/tokens/color', true],
    ['/components/Button', true],
    ['/guides/page-config', true],
    ['/start', true],
    ['/start/quick-start', true],
    ['/start/quick-start/extra', false],
    ['/coverage', true],
    ['/preview.html', false],
    ['/third-party-notices.txt', false],
    ['/components/Button/extra', false],
  ])('isAppRoute(%s) = %s', (path, expected) => {
    expect(isAppRoute(path)).toBe(expected)
  })
})
