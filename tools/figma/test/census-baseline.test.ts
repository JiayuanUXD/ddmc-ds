// 覆盖率基线不会悄悄变（解耦修复轮 1，评审 M-7）。
// 已提交的 governance/census/2026-09-26-proxy-5 是覆盖率基线：除了设计上下文，它还带着当时源码扫描的取值记录。
// 源码扫描功能已删除（与旧仓库解耦），之后重跑 `pnpm census proxy` 只会生成一个只有设计上下文的新目录；而
// `pnpm tokens:coverage` 不带 --census 时、以及文档站，都取「最新」的普查目录——新目录一提交，99.5%（1810/1819）、
// 例外 41 条这条基线就跟着变了。这里拦住：最新的普查目录必须就是基线；命令行在重跑后也会提示这一点。
// 真要换基线（比如拿到真实的 REST 普查），由设计负责人决定后同步改 COVERAGE_BASELINE_CENSUS。
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { COVERAGE_BASELINE_CENSUS, coverageBaselineNotice, findLatestCensusDir } from '../src/coverage.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

describe('覆盖率基线（已提交的代理普查）', () => {
  it('governance/census/ 下最新的普查目录就是基线 2026-09-26-proxy-5（新目录会让 tokens:coverage 与文档站改用它）', () => {
    expect(COVERAGE_BASELINE_CENSUS).toBe('2026-09-26-proxy-5')
    expect(findLatestCensusDir(join(REPO_ROOT, 'governance', 'census'))).toBe(COVERAGE_BASELINE_CENSUS)
  })

  it('重跑代理普查后的提示：写明新目录不是基线、要沿用基线就带 --census、不要提交新目录', () => {
    const notice = coverageBaselineNotice('governance/census/2026-10-09-proxy')
    expect(notice).toContain('governance/census/2026-10-09-proxy')
    expect(notice).toContain(COVERAGE_BASELINE_CENSUS)
    expect(notice).toContain(`pnpm tokens:coverage --census ${COVERAGE_BASELINE_CENSUS}`)
    expect(notice).toContain('不要提交')
  })

  it('输出目录就是基线目录本身时不提示', () => {
    expect(coverageBaselineNotice(`governance/census/${COVERAGE_BASELINE_CENSUS}`)).toBe('')
  })
})
