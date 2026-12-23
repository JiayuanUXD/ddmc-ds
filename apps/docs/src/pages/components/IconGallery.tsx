// fix round 1 item 1（阶段 3 任务 4 裁决 5 / P3-R7）：Icon 组件页的全部图标图库。docs-only——不是
// ui 示例（不放进 packages/ui 的 *.demos.tsx，不产生 ui 截图基准），只给文档站自己的 Icon 组件页用，
// 放在 apps/docs/src 下。
//
// 放置位置：挂在 ComponentPage.tsx（文档站外壳正文区域）而不是设备宽度（layout.screen.width，390）的组件预览 iframe——
// 见 ComponentPage.tsx 里引用本组件的地方的注释；这里只说明为什么图库要在外壳里自己注册全量图标集：
// ComponentPage（文档站外壳，main 构建入口）与 PreviewComponent（组件预览 iframe，preview 构建入口）
// 是两个完全独立的构建产物/文档/JS 模块实例（各自的 `@ddmc-ds/ui` Icon 模块内部查表互不相通），
// 只有在外壳文档里注册，本组件渲染的 Icon 才查得到。iframe 那一侧不注册全量图标（任务 9b 去掉了：
// 预览入口不能有按需加载，见 PreviewComponent.tsx 顶部注释；Icon 的示例只用到图标子集里的图标）。
//
// 只有这个组件会触发下面两个动态 import()：`@ddmc-ds/ui/icon-registry`、
// `@ddmc-ds/ui/icon-registry-all` 都是 Rollup 的动态导入边界，只有真的挂载 IconGallery（也就是
// 真的打开 Icon 组件页）才会请求它们各自的 chunk；其它组件页的 ComponentPage 正文完全不引用
// IconGallery 挂载路径之外的任何东西，不会连带下载全量图标——用 `pnpm docs:build` 的产物验证：
// 其它组件页共享的 chunk 体积不变，全量图标只出现在独立的、按需请求的 chunk 里（见本轮修复报告）。
import { Icon, ICON_NAMES } from '@ddmc-ds/ui'
import type { IconSize } from '@ddmc-ds/ui'
import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'

const SIZES: readonly IconSize[] = [12, 16, 24, 32]

/**
 * 渲染前把全量图标集异步注册进 Icon 组件内部查表（packages/ui/src/icon/rules.md「内部扩展点」一节：
 * 唯一合法用途是文档站的 Icon 组件页，渲染*之前*注册，Icon 组件自己的渲染路径全程同步不变）。
 * 这是文档站外壳正文（main 构建入口）里的注册，只对外壳文档里的 Icon 生效。
 */
function useFullIconSetRegistered(): boolean {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const [{ registerIconSvgs }, { loadAllSvgsRaw }] = await Promise.all([
        import('@ddmc-ds/ui/icon-registry'),
        import('@ddmc-ds/ui/icon-registry-all'),
      ])
      const svgs = await loadAllSvgsRaw()
      if (cancelled) return
      registerIconSvgs(svgs)
      setReady(true)
    })()
    return () => {
      cancelled = true
    }
  }, [])

  return ready
}

/** 默认展示的尺寸：24 是最常用的一档（Icon 的默认尺寸）。 */
const DEFAULT_SIZE: IconSize = 24

export function IconGallery() {
  const ready = useFullIconSetRegistered()
  const [size, setSize] = useState<IconSize>(DEFAULT_SIZE)
  // 抽屉与首页券弹窗专用关闭素材仅有设计提供的 24px 版本。
  const availableNames = ICON_NAMES.filter((name) => ((name !== 'Sheet Close' && name !== 'Coupon Close') || size === 24) && (name !== 'Close filled' || size === 16))
  const buttons = useRef<(HTMLButtonElement | null)[]>([])

  // WAI-ARIA radiogroup：Tab 只停在选中项，方向键移动并立即生效（与顶栏的深浅色切换一致）。
  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown'
    const backward = event.key === 'ArrowLeft' || event.key === 'ArrowUp'
    if (!forward && !backward) return
    event.preventDefault()
    const current = SIZES.indexOf(size)
    const next = (current + (forward ? 1 : -1) + SIZES.length) % SIZES.length
    setSize(SIZES[next]!)
    buttons.current[next]?.focus()
  }

  // 图库要等全量图标集真正注册完成才渲染——渲染早了会先短暂闪出一批缺失占位（size 相同、不塌陷
  // 布局，但视觉上是错的），不符合裁决 5「无闪烁」的要求。加载中只是一句文案，不是骨架屏：这个
  // 效果只在极慢网络下才会被人看到，不值得为了一个骨架屏引入新的截图基准维护成本。
  if (!ready) {
    return <p className="type-standard-14 docs-fg-muted">图标集加载中…</p>
  }

  return (
    <div className="flex flex-col gap-16">
      <div className="flex items-center gap-12">
        <span className="shrink-0 type-standard-12 docs-fg-muted">尺寸</span>
        <div role="radiogroup" aria-label="图标尺寸" className="docs-segmented" onKeyDown={onKeyDown}>
          {SIZES.map((option, index) => (
            <button
              key={option}
              ref={(el) => {
                buttons.current[index] = el
              }}
              type="button"
              role="radio"
              aria-checked={size === option}
              aria-label={`${option} 尺寸`}
              tabIndex={size === option ? 0 : -1}
              className="docs-segmented-item type-standard-12"
              onClick={() => setSize(option)}
            >
              {option}
            </button>
          ))}
        </div>
        <span className="type-standard-12 docs-fg-subtle">共 {availableNames.length} 个图标</span>
      </div>

      <ul className="docs-icon-grid">
        {availableNames.map((name) => (
          <li key={name} className="docs-icon-cell" tabIndex={0} aria-label={name}>
            <Icon name={name} size={size} />
            <span className="docs-icon-cell-name type-standard-11" aria-hidden="true">
              {name}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
