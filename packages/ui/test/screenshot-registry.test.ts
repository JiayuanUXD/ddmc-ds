// Track F 控制器追加范围：ANTD_WRAPPER_SCREENSHOT_FILES 曾经是一份手写的 Record<契约名, 文件名>，
// 同时承担"这是不是 antd 封装组件"与"截图循环具体在哪个文件"两件事——前者其实已经是契约自己的
// `base` 字段（如 'antd-mobile/Popup'）能回答的问题，不需要在这里重复声明一次真假。这里守卫的是：
// 登记表跟契约的 base 字段不会不知不觉地脱节（新增/移除一个 antd 封装组件时，如果忘了同步这张表，
// 这条测试会直接报错，而不是像 fix-wave-report.md Track E 记录的那样"静默产生一张冗余截图"）。
import { describe, expect, it } from 'vitest'
import { contracts } from '../src/contracts.js'
import { ANTD_BASE_CONTRACT_NAMES, ANTD_WRAPPER_SCREENSHOT_FILES } from './screenshot-registry.js'

// 自研、从不声明 antd-mobile base，但历史上与真正的 antd 封装组件共享同一个专属测试文件
// （overlays.test.tsx，按"浮层类组件"场景归堆，不是按"是不是 antd 封装"分类）——见
// task-10-report.md 的 antd-vs-自研决策与 fix-wave-report.md Track E 第 1 节。这两项不可能从
// base 字段派生，是仅剩的、必须手写的登记。
const NON_ANTD_EXCEPTIONS = new Set(['Dialog', 'Menu'])

describe('ANTD_BASE_CONTRACT_NAMES：从契约的 base 字段派生"是不是 antd 封装"', () => {
  it('派生结果与真实契约逐一核对（当前 5 个：Sheet/Toast/ImageViewer/Swiper/InfiniteScroll）', () => {
    const expected = contracts.filter((c) => c.base?.startsWith('antd-mobile/')).map((c) => c.name)
    expect([...ANTD_BASE_CONTRACT_NAMES].sort()).toEqual(expected.sort())
    expect(expected.length).toBeGreaterThanOrEqual(5)
  })
})

describe('ANTD_WRAPPER_SCREENSHOT_FILES 与契约 base 字段的一致性守卫', () => {
  it('每一个真正声明了 antd-mobile base 的契约都在登记表里有文件位置——新增一个 antd 封装组件、忘了登记会在这里报错', () => {
    const missing = [...ANTD_BASE_CONTRACT_NAMES].filter((name) => !(name in ANTD_WRAPPER_SCREENSHOT_FILES))
    expect(missing, `以下 antd 封装组件在 screenshot-registry.ts 里缺少登记：${missing.join('、')}`).toEqual([])
  })

  it('登记表里非 Dialog/Menu 的条目，契约必须真的声明了 antd-mobile base——防止 base 改名/移除后登记表没跟着清理', () => {
    const byName = new Map(contracts.map((c) => [c.name, c]))
    for (const name of Object.keys(ANTD_WRAPPER_SCREENSHOT_FILES)) {
      if (NON_ANTD_EXCEPTIONS.has(name)) continue
      const contract = byName.get(name)
      expect(contract?.base?.startsWith('antd-mobile/'), `${name} 登记在 screenshot-registry.ts 里，但契约没有 antd-mobile base，登记可能已过期`).toBe(
        true,
      )
    }
  })

  it('Dialog/Menu 是已知例外：自研组件，确实没有声明 antd-mobile base（如果它们以后真的开始包 antd，需要把它们从例外名单移到派生名单）', () => {
    const byName = new Map(contracts.map((c) => [c.name, c]))
    for (const name of NON_ANTD_EXCEPTIONS) {
      expect(byName.get(name)?.base, `${name} 不应该声明 antd-mobile base（记录中的自研组件）`).toBeUndefined()
    }
  })

  it('登记表仍然只服务既有的 7 个契约（5 个派生 + 2 个例外），没有出现第三类未分类条目', () => {
    const keys = Object.keys(ANTD_WRAPPER_SCREENSHOT_FILES)
    for (const key of keys) {
      expect(ANTD_BASE_CONTRACT_NAMES.has(key) || NON_ANTD_EXCEPTIONS.has(key), `${key} 既不是派生出的 antd 封装，也不在已知例外名单里`).toBe(true)
    }
  })
})
