// 深浅色分段切换（方案 §3.1）：照 HeroUI 顶部栏右侧的图标分段控件——太阳（浅色）、月亮（深色）、显示器（跟随系统），三项都只有图标。
// 图标是 lucide 的 sun、moon、airplay，与 heroui.com 用的是同一套（跟进计划 F2、R1，见 icons/DocsIcon.tsx）；尺寸照实测（方案 §14）：容器内边距 4、
// 全圆角，切换项 26 × 26、内边距 6，图标 14 × 14，画成实心（DocsIcon 的 filled，HeroUI 也是给这三个图标加 fill）。原来叮咚图标库没有太阳/月亮图标，只好用文字，现在换成图标。
// 文字只作为可访问名称（aria-label，读屏与测试都按「浅色 / 深色 / 跟随系统」找）。不加 title：它与 aria-label 重复，无障碍树里每个 radio 会多出一个
// 与名称相同的描述，读屏可能把名字读两遍（F2 评审 M1）；HeroUI 这三个按钮也只有 aria-label，没有悬停提示。
// WAI-ARIA radiogroup：Tab 只停在选中项，方向键移动并立即生效。
import { Airplay, Moon, Sun } from 'lucide-react'
import { useEffect, useRef, useSyncExternalStore } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { DocsIcon } from '../icons/DocsIcon.js'
import type { DocsIconComponent } from '../icons/DocsIcon.js'
import { applyTheme, DARK_QUERY, resolveTheme } from './theme.js'
import type { ThemeMode } from './theme.js'
import { getThemeMode, setThemeMode, subscribeThemeMode, themeEnvironment } from './theme-store.js'

const OPTIONS: { mode: ThemeMode; label: string; icon: DocsIconComponent }[] = [
  { mode: 'light', label: '浅色', icon: Sun },
  { mode: 'dark', label: '深色', icon: Moon },
  { mode: 'system', label: '跟随系统', icon: Airplay },
]

/** 当前选择存在 theme-store 的内存单例里，用到它的组件都订阅同一份：控件重新挂载、同时挂着多个切换
 * 控件，选择都不会丢，也不会各说各话（本地存储不可用时同样成立）。 */
export function useThemeMode(): [ThemeMode, (mode: ThemeMode) => void] {
  const mode = useSyncExternalStore(subscribeThemeMode, getThemeMode)

  useEffect(() => {
    const env = themeEnvironment()
    applyTheme(resolveTheme(mode, env), document.documentElement, mode)
    if (mode !== 'system') return
    const media = window.matchMedia(DARK_QUERY)
    const onChange = () => applyTheme(resolveTheme('system', env), document.documentElement, mode)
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
          aria-label={option.label}
          tabIndex={mode === option.mode ? 0 : -1}
          className="docs-segmented-item"
          onClick={() => setMode(option.mode)}
        >
          <DocsIcon icon={option.icon} size={14} filled />
        </button>
      ))}
    </div>
  )
}
