// 接手 T1（交接 §4.3、跟进计划 F7-D9）：Vitest 浏览器模式失败时会在 __screenshots__ 下留 <用例名>-1.png，
// 修复波曾把 11 张这样的失败截图提交进库。基准图一律以 -chromium-darwin.png 结尾。
import { execFileSync, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
const git = (...args: string[]) => execFileSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8' })
const FAILURE_SHOT = /\/__screenshots__\/.+-\d+\.png$/

describe('截图：失败截图不入库，基准图不被忽略（交接 §4.3）', () => {
  it('没有被跟踪的失败截图（*-1.png、*-2.png…）', () => {
    const tracked = git('ls-files', '-z').split('\0').filter(Boolean)
    expect(tracked.filter((f) => FAILURE_SHOT.test(`/${f}`))).toEqual([])
  })

  it('没有任何被跟踪的截图落在忽略规则里（规则不能误伤 *-chromium-darwin.png 基准图）', () => {
    const ignoredTracked = git('ls-files', '-z', '--cached', '--ignored', '--exclude-standard')
      .split('\0')
      .filter((f) => f.includes('__screenshots__'))
    expect(ignoredTracked).toEqual([])
  })

  it('忽略规则覆盖失败截图、不覆盖基准图', () => {
    const exitOf = (p: string) => spawnSync('git', ['check-ignore', '--no-index', '-q', p], { cwd: REPO_ROOT }).status
    expect(exitOf('packages/ui/test/browser/__screenshots__/a.test.tsx/b-1.png')).toBe(0)
    expect(exitOf('packages/ui/test/browser/__screenshots__/a.test.tsx/b-12.png')).toBe(0)
    expect(exitOf('packages/ui/test/browser/__screenshots__/a.test.tsx/b-chromium-darwin.png')).toBe(1)
  })
})
