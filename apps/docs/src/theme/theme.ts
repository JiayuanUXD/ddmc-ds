// 文档站深浅色（方案 §4）：只作用于文档站外壳，组件预览 iframe 永远浅色。
// 取值规则抽成纯函数，读写本地存储、系统配色都经 ThemeEnvironment 注入，node 里可测。
export type ThemeMode = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'

/** 与 apps/docs/index.html 首绘前脚本里的字面量保持一致（test/theme.test.ts 核对） */
export const THEME_STORAGE_KEY = 'ddmc-docs:theme'
export const DARK_QUERY = '(prefers-color-scheme: dark)'

const MODES: readonly ThemeMode[] = ['light', 'dark', 'system']

export interface ThemeEnvironment {
  storage: Pick<Storage, 'getItem' | 'setItem'> | undefined
  prefersDark: () => boolean
}

export function readThemeMode(env: ThemeEnvironment): ThemeMode {
  try {
    const raw = env.storage?.getItem(THEME_STORAGE_KEY)
    return MODES.includes(raw as ThemeMode) ? (raw as ThemeMode) : 'system'
  } catch {
    return 'system'
  }
}

export function writeThemeMode(env: ThemeEnvironment, mode: ThemeMode): void {
  try {
    env.storage?.setItem(THEME_STORAGE_KEY, mode)
  } catch {
    // 本地存储不可用（隐私模式、被禁用）：只是记不住选择，当前页面照常切换
  }
}

export function resolveTheme(mode: ThemeMode, env: ThemeEnvironment): ResolvedTheme {
  if (mode === 'system') return env.prefersDark() ? 'dark' : 'light'
  return mode
}

export function applyTheme(resolved: ResolvedTheme, root: HTMLElement = document.documentElement): void {
  root.dataset.theme = resolved
}

export function browserThemeEnvironment(): ThemeEnvironment {
  let storage: ThemeEnvironment['storage']
  try {
    storage = window.localStorage
  } catch {
    storage = undefined
  }
  return { storage, prefersDark: () => window.matchMedia(DARK_QUERY).matches }
}
