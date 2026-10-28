// 单文件导出的查看器：顶部工具条（状态下拉、主题下拉、屏宽切换、楼层轮廓开关）+ 手机外壳里的 PageView。
// 手机外壳（设计负责人 2026-10-13 加，2026-10-14 改为 iPhone 16 Pro 外观、去掉顶部的灵动岛，@ddmc-ds/ui/device-shell）：与文档站页面详情、页面总览卡片同一个；
// 包在设备容器（PageView 里的 DeviceProvider「手机框」）外面，屏幕就是设备容器的大小，屏宽切到「375」时外壳跟着变窄。外壳是展示层，不改页面本身；
// 外壳直接包着 PageView（给页面套外壳上下文 InDeviceShell）。2026-10-28 起页面状态栏不再画灵动岛、外壳内外视觉一致，这里不用另外处理。
// 视口窄于 viewer.breakpoint-device-shell（外壳总宽加两侧留白，456）时不画外壳（评审 I1）：在手机上打开导出页，外壳会造成页面级横向滚动，
// 还会在真手机上再画一个假的圆角屏幕；窄视口里只显示设备容器（带原来的投影），与加外壳之前一样（状态栏不再画灵动岛，两种视口视觉一致）。
// 主题（组件暗黑模式 D5，计划 D5「查看器加一个深浅色切换（写 data-theme），默认跟随系统」）：跟随系统 / 浅色 / 深色，写在 <html> 上——
// 跟随系统时不写，tokens.css 的跟随系统块与组件的显示开关（蒙层、单色图层）按系统；浅色、深色写 data-theme，查看器自己的底与工具条也跟着变。
// 不记住选择（单个 HTML 文件，打开就是跟随系统）。
// 屏宽默认跟随参考机型 layout.screen.width（设计负责人 2026-09-30 决定 D-7 起为 390，按钮文字取自设计变量）；另留一个「375」
// （viewer.screen-width-375）作对照屏宽。
// 页面本身的数据（config/registry/mocks/assets）来自构建时生成的虚拟模块，查看器只负责交互态。
import { useEffect, useMemo, useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Button } from '@ddmc-ds/ui'
import { DeviceShell } from '@ddmc-ds/ui/device-shell'
import { PageView } from '@ddmc-ds/page'
import type { Issue } from '@ddmc-ds/page'
import { assets, config, mocks, registry } from 'virtual:ddmc-page'

/** 'device'：参考机型，跟随 layout.screen.width；'375'：对照屏宽（viewer.screen-width-375，见 viewer.css） */
type ScreenWidth = 'device' | '375'

/** 按钮文字：从页面上已经生效的设计变量读像素数（根节点上的取值，查看器切到 375 时只覆盖包着 PageView 的容器，不影响这里）。
 * 不 import values：token-lint 的 TL_VALUES 不许 apps 源码导入原始取值，而且会把整份取值打进每一页（实测每页多约 64 KB）；
 * 文档站 apps/docs/src/pages/pages/PagesOverview.tsx 读设备宽度也是这个做法。 */
function screenWidthLabel(cssVar: string): string {
  return String(Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue(cssVar)))
}

/** 视口宽度不小于这个 CSS 变量的取值时为 true：媒体查询里不能用 var()，运行时读变量拼查询，窗口宽度变了跟着变
 * （与文档站 apps/docs/src/layout/useMinWidth.ts 同样的做法；两个 app 互相不依赖，这里各写一份）。第一次渲染就按当前视口算，不先画一帧再切 */
function useMinWidth(cssVar: string): boolean {
  const query = useMemo(() => {
    const value = getComputedStyle(document.documentElement).getPropertyValue(cssVar).trim()
    return value ? `(min-width: ${value})` : null
  }, [cssVar])
  const [matches, setMatches] = useState(() => (query ? window.matchMedia(query).matches : true))

  useEffect(() => {
    if (!query) return
    const media = window.matchMedia(query)
    const onChange = () => setMatches(media.matches)
    onChange()
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [query])

  return matches
}

const content = { mocks, assetUrl: (path: string) => assets[path] }

/** 主题：'system' 不写 data-theme（跟随系统） */
type ThemeChoice = 'system' | 'light' | 'dark'
const THEME_OPTIONS: { value: ThemeChoice; label: string }[] = [
  { value: 'system', label: '跟随系统' },
  { value: 'light', label: '浅色' },
  { value: 'dark', label: '深色' },
]

/** `#state=<名>`：hash 只有这一种用途，直接整体当作 `state=` 的值读（需要时再 decode） */
function readStateFromHash(): string | undefined {
  const raw = window.location.hash.replace(/^#/, '')
  const match = /^state=(.*)$/.exec(raw)
  return match ? decodeURIComponent(match[1]) : undefined
}

function handleIssue(issue: Issue): void {
  // 导出前 export.ts 已经用同一套校验器跑过 validatePage，正常情况下这里不会被触发；
  // 保留一个可见的兜底，而不是静默吞掉运行时才暴露出来的问题（如未声明状态名等）。
  console.error(`[ddmc-export] ${issue.code} ${issue.path} ${issue.message}`)
}

export function Viewer() {
  const [stateName, setStateName] = useState<string | undefined>(() => readStateFromHash())
  const [screenWidth, setScreenWidth] = useState<ScreenWidth>('device')
  const [screenWidths] = useState<{ value: ScreenWidth; label: string }[]>(() => [
    { value: '375', label: screenWidthLabel('--viewer-screen-width-375') },
    { value: 'device', label: screenWidthLabel('--layout-screen-width') },
  ])
  const [showOutline, setShowOutline] = useState(false)
  const [theme, setTheme] = useState<ThemeChoice>('system')
  const showShell = useMinWidth('--viewer-breakpoint-device-shell')

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'system') delete root.dataset.theme
    else root.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    const onHashChange = () => setStateName(readStateFromHash())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const handleStateChange = (next: string) => {
    window.location.hash = next ? `state=${encodeURIComponent(next)}` : ''
    setStateName(next || undefined)
  }

  const stateEntries = Object.entries(config.states ?? {})

  const screen = (
    <div
      data-viewer-screen={screenWidth === '375' ? '375' : undefined}
      data-ddmc-outline={showOutline ? '' : undefined}
      className={showShell ? undefined : 'shadow-level-2'}
    >
      <PageView config={config} registry={registry} content={content} state={stateName} onIssue={handleIssue} />
    </div>
  )

  return (
    <div data-viewer-root className="flex min-h-screen flex-col items-center gap-16 bg-page py-16">
      <div data-viewer-toolbar className="flex w-full flex-wrap items-center justify-center gap-24 bg-card px-16" style={{ height: vars.viewer.toolbarHeight }}>
        <label className="flex items-center gap-6 type-standard-12 text-secondary">
          状态
          <select
            className="rounded-8 border border-default bg-card px-9 py-4 type-standard-12 text-primary"
            value={stateName ?? ''}
            onChange={(e) => handleStateChange(e.target.value)}
          >
            <option value="">默认</option>
            {stateEntries.map(([name, state]) => (
              <option key={name} value={name}>
                {state.label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-6 type-standard-12 text-secondary">
          主题
          <select
            className="rounded-8 border border-default bg-card px-9 py-4 type-standard-12 text-primary"
            value={theme}
            onChange={(e) => setTheme(e.target.value as ThemeChoice)}
          >
            {THEME_OPTIONS.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-center gap-6">
          <span className="type-standard-12 text-secondary">屏宽</span>
          {screenWidths.map(({ value, label }) => (
            <Button key={value} size="small" variant={screenWidth === value ? 'primary' : 'secondary'} onPress={() => setScreenWidth(value)}>
              {label}
            </Button>
          ))}
        </div>

        <Button size="small" variant={showOutline ? 'primary' : 'secondary'} onPress={() => setShowOutline((v) => !v)}>
          楼层轮廓
        </Button>
      </div>

      {/* 宽视口：设备容器装在手机外壳里。原来这一层带 shadow-level-2 的投影（手机框浮在查看器底上），套了外壳以后它在屏幕里面、被屏幕的圆角裁掉，
          看不见，由外壳的黑色机身与深灰边缘区分开查看器的底。窄视口（不画外壳）：投影照旧。跨过断点时外壳加上或去掉，页面会重新挂载（状态在地址的 #state= 里，不丢） */}
      {showShell ? <DeviceShell>{screen}</DeviceShell> : screen}
    </div>
  )
}
