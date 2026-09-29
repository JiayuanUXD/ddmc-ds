// 深浅色取值规则（方案 §4）：读写本地存储、跟随系统、存储不可用时的回落；首绘前脚本与 theme.ts 一致。
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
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
})
