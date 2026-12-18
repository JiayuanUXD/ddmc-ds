// 深浅色取值规则（方案 §4）：读写本地存储、跟随系统、存储不可用时的回落；首绘前脚本与 theme.ts 一致。
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it, vi } from 'vitest'
import { previewThemeFor, syncPreviewTheme } from '../src/preview/preview-theme.js'
import { DARK_QUERY, readThemeMode, resolveTheme, THEME_STORAGE_KEY, writeThemeMode } from '../src/theme/theme.js'
import type { ThemeEnvironment } from '../src/theme/theme.js'

function memoryEnv(initial: string | null, prefersDark = false): ThemeEnvironment & { saved: Map<string, string> } {
  const saved = new Map<string, string>()
  if (initial !== null) saved.set(THEME_STORAGE_KEY, initial)
  return {
    saved,
    storage: { getItem: (key) => saved.get(key) ?? null, setItem: (key, value) => void saved.set(key, value) },
    prefersDark: () => prefersDark,
  }
}

const throwingEnv: ThemeEnvironment = {
  storage: {
    getItem: () => {
      throw new Error('denied')
    },
    setItem: () => {
      throw new Error('denied')
    },
  },
  prefersDark: () => true,
}

describe('深浅色取值规则', () => {
  it('没存过或存了不认识的值：跟随系统', () => {
    expect(readThemeMode(memoryEnv(null))).toBe('system')
    expect(readThemeMode(memoryEnv('purple'))).toBe('system')
  })

  it('存过的值原样读回；写入后能读到', () => {
    const env = memoryEnv('dark')
    expect(readThemeMode(env)).toBe('dark')
    writeThemeMode(env, 'light')
    expect(env.saved.get(THEME_STORAGE_KEY)).toBe('light')
  })

  it('跟随系统时按系统配色解析，显式选择时忽略系统配色', () => {
    expect(resolveTheme('system', memoryEnv(null, true))).toBe('dark')
    expect(resolveTheme('system', memoryEnv(null, false))).toBe('light')
    expect(resolveTheme('light', memoryEnv(null, true))).toBe('light')
  })

  it('本地存储读写都抛异常：读回跟随系统，写入静默失败', () => {
    expect(readThemeMode(throwingEnv)).toBe('system')
    expect(() => writeThemeMode(throwingEnv, 'dark')).not.toThrow()
  })

  it('index.html 的首绘前脚本与 theme.ts 用同一个存储键和媒体查询', () => {
    const html = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8')
    expect(html).toContain(`'${THEME_STORAGE_KEY}'`)
    expect(html).toContain(`'${DARK_QUERY}'`)
  })

  it('index.html 的首绘前脚本把选择（浅色、深色、跟随系统）也记在 <html data-theme-mode> 上（组件暗黑模式 D5：预览 iframe 读它）', () => {
    const html = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8')
    expect(html).toContain('document.documentElement.dataset.themeMode = mode')
  })
})

// 组件暗黑模式 D5（主会话补充说明 D5-notes.md 裁定 2）：预览 iframe（preview.html）的根节点按外壳的选择写 data-theme——
// 外壳选浅色、深色就照写，跟随系统就不写（预览自己跟随系统，与外壳按系统解析的结果相同）；单独打开、没有外壳时不写。
describe('预览 iframe 的主题', () => {
  it('内嵌宿主节点不能被原生观察时仍能启动、同步主题并清理计时器', () => {
    vi.useFakeTimers()
    const disconnect = vi.fn()
    vi.stubGlobal('MutationObserver', class {
      observe() { throw new TypeError('parameter 1 is not of type Node') }
      disconnect = disconnect
    })
    const root = { dataset: {} as Record<string, string> }
    const host = { dataset: { theme: 'dark', themeMode: 'dark' } }
    const win = {
      document: { documentElement: root },
      parent: { document: { documentElement: host } },
      setInterval, clearInterval,
      addEventListener: vi.fn(), removeEventListener: vi.fn(),
    } as unknown as Window
    try {
      const stop = syncPreviewTheme(win)
      expect(root.dataset.theme).toBe('dark')
      host.dataset.theme = 'light'
      vi.advanceTimersByTime(250)
      expect(root.dataset.theme).toBe('light')
      stop()
      expect(vi.getTimerCount()).toBe(0)
      expect(disconnect).toHaveBeenCalledOnce()
    } finally {
      vi.unstubAllGlobals()
      vi.useRealTimers()
    }
  })
  const HOSTS = [
    undefined,
    {},
    { theme: 'dark', themeMode: 'dark' },
    { theme: 'light', themeMode: 'light' },
    { theme: 'dark', themeMode: 'system' },
    { theme: 'light', themeMode: 'system' },
    // 宿主只写了 data-theme、没写选择（测试里直接改 <html data-theme>，或别的宿主）：照 data-theme
    { theme: 'dark' },
    { theme: 'light' },
    { theme: 'purple', themeMode: 'purple' },
  ] as const

  it('previewThemeFor：浅色、深色照写；跟随系统、没有外壳、认不出的值都不写', () => {
    expect(HOSTS.map((host) => previewThemeFor(host))).toEqual([undefined, undefined, 'dark', 'light', undefined, undefined, 'dark', 'light', undefined])
  })

  const previewHtml = readFileSync(fileURLToPath(new URL('../preview.html', import.meta.url)), 'utf8')

  it('preview.html 的根节点带 data-docs-preview（外壳的正文样式按它排除预览）', () => {
    expect(previewHtml).toMatch(/<html [^>]*data-docs-preview[\s>]/)
  })

  it('preview.html 的首绘前脚本与 previewThemeFor 结果一致：逐个外壳状态执行一遍脚本比对；跨源读不到外壳时不写、不报错；没有外壳（单独打开）时不写', () => {
    const inline = [...previewHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]!)
    expect(inline, '首绘前脚本只有一段').toHaveLength(1)
    const run = (parent: 'self' | 'cross-origin' | Record<string, string>) => {
      const root = { dataset: {} as Record<string, string> }
      const win: Record<string, unknown> = {}
      win.parent =
        parent === 'self'
          ? win
          : parent === 'cross-origin'
            ? {
                get document(): never {
                  throw new Error('SecurityError')
                },
              }
            : { document: { documentElement: { dataset: parent } } }
      new Function('window', 'document', inline[0]!)(win, { documentElement: root })
      return root.dataset.theme
    }
    for (const host of HOSTS.filter((h) => h !== undefined)) expect(run({ ...host }), JSON.stringify(host)).toBe(previewThemeFor(host))
    expect(run('self'), '单独打开').toBeUndefined()
    expect(run('cross-origin'), '跨源').toBeUndefined()
  })
})
