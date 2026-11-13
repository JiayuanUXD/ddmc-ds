// 文档站整套测试的并发配置（vitest.config.ts 里「并发与顺序」一节）：守着两件事，改回去会让整页加载类用例在机器忙时偶发超时。
//
// 1. node 的 "unit" project 里有真实的 `vite build`（build-lazy、build-css、icon-gallery-chunk、preview-entry、component-markdown、llms 等，
//    每条 8～35 秒、吃满 CPU）。它们与浏览器测试同时开跑时，浏览器标签页里「第一个整页加载 /components/Button 的用例」抢不到 CPU，
//    要等十几秒（CI 上 15.7～16.1 秒超时）。unit 的 sequence.groupOrder 必须大于浏览器类 project 的，排在它们之后。
// 2. 浏览器类 project 默认开「核数 − 1」个标签页（14 核机器上是 13 个），13 个标签页同时冷加载整个文档站应用（每个约 250 个模块），
//    第一个用例承担全部冷启动。并发标签页数有上限（BROWSER_MAX_WORKERS）。同一 groupOrder 的 project 的 maxWorkers 必须相同，否则 Vitest 报错。
// 排查记录与实测数据见合并请求；复现办法见 vitest.config.ts 里的说明。
import { describe, expect, it } from 'vitest'
import vitestConfig from '../vitest.config.js'

interface ProjectShape {
  test?: { name?: string; maxWorkers?: number; sequence?: { groupOrder?: number }; browser?: { enabled?: boolean } }
}

const projects = (vitestConfig.test?.projects ?? []).filter((project): project is ProjectShape => typeof project === 'object' && project !== null)
const unit = projects.find((project) => project.test?.name === 'unit')
const browsers = projects.filter((project) => project.test?.browser?.enabled)

/** 浏览器类 project 同时打开的标签页数上限：14 核机器上默认是 13；4 是在 14 核机器上加压实测过的取值，见合并请求 */
const MAX_BROWSER_TABS = 4

describe('文档站测试的并发配置', () => {
  it('前提：找得到 unit project 和全部四个浏览器类 project', () => {
    expect(unit, 'unit project').toBeDefined()
    expect(browsers.map((project) => project.test?.name).sort()).toEqual(['browser', 'icon-safety-net', 'icon-safety-net-counterproof', 'system-dark'])
  })

  it('unit（含真实 vite build 的测试）排在浏览器类 project 之后，不与它们抢 CPU', () => {
    const unitOrder = unit?.test?.sequence?.groupOrder ?? 0
    for (const project of browsers) {
      expect(unitOrder, `unit 要晚于 ${project.test?.name}`).toBeGreaterThan(project.test?.sequence?.groupOrder ?? 0)
    }
  })

  it(`浏览器类 project 同时打开的标签页不超过 ${MAX_BROWSER_TABS} 个，并且彼此相同（同一 groupOrder 的 maxWorkers 必须一致）`, () => {
    for (const project of browsers) {
      const workers = project.test?.maxWorkers
      expect(workers, `${project.test?.name} 的 maxWorkers`).toBeDefined()
      expect(workers!, `${project.test?.name} 的 maxWorkers 不超过上限`).toBeLessThanOrEqual(MAX_BROWSER_TABS)
    }
    expect(new Set(browsers.map((project) => project.test?.maxWorkers)).size, '四个浏览器类 project 的 maxWorkers 相同').toBe(1)
  })
})
