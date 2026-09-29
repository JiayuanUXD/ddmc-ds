// 深浅色分段切换（方案 §3.1）：照 HeroUI 顶部栏右侧的三段切换。叮咚图标库没有太阳/月亮图标，
// 按规则不自造图标，用文字「浅色 / 深色 / 跟随系统」（代为决定，见验收记录）。
// WAI-ARIA radiogroup：Tab 只停在选中项，方向键移动并立即生效。
import { useEffect, useRef, useSyncExternalStore } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { applyTheme, DARK_QUERY, resolveTheme } from './theme.js'
import type { ThemeMode } from './theme.js'
import { getThemeMode, setThemeMode, subscribeThemeMode, themeEnvironment } from './theme-store.js'

const OPTIONS: { mode: ThemeMode; label: string }[] = [
  { mode: 'light', label: '浅色' },
  { mode: 'dark', label: '深色' },
  { mode: 'system', label: '跟随系统' },
]

/** 当前选择存在 theme-store 的内存单例里，用到它的组件都订阅同一份：换页时顶栏重新挂载、同时挂着
 * 多个切换控件，选择都不会丢，也不会各说各话（本地存储不可用时同样成立）。 */
export function useThemeMode(): [ThemeMode, (mode: ThemeMode) => void] {
  const mode = useSyncExternalStore(subscribeThemeMode, getThemeMode)

  useEffect(() => {
    const env = themeEnvironment()
    applyTheme(resolveTheme(mode, env))
    if (mode !== 'system') return
    const media = window.matchMedia(DARK_QUERY)
    const onChange = () => applyTheme(resolveTheme('system', env))
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [mode])

  return [mode, setThemeMode]
}

export function ThemeToggle() {
  const [mode, setMode] = useThemeMode()
  const buttons = useRef<(HTMLButtonElement | null)[]>([])

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown'
    const backward = event.key === 'ArrowLeft' || event.key === 'ArrowUp'
    if (!forward && !backward) return
    event.preventDefault()
    const current = OPTIONS.findIndex((o) => o.mode === mode)
    const next = (current + (forward ? 1 : -1) + OPTIONS.length) % OPTIONS.length
    setMode(OPTIONS[next]!.mode)
    buttons.current[next]?.focus()
  }

  return (
    <div role="radiogroup" aria-label="配色" className="docs-segmented" onKeyDown={onKeyDown}>
      {OPTIONS.map((option, index) => (
        <button
          key={option.mode}
          ref={(el) => {
            buttons.current[index] = el
          }}
          type="button"
          role="radio"
          aria-checked={mode === option.mode}
          tabIndex={mode === option.mode ? 0 : -1}
          className="docs-segmented-item docs-text-label"
          onClick={() => setMode(option.mode)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
