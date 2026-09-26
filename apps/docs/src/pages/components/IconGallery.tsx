// fix round 1 item 1（阶段 3 任务 4 裁决 5 / P3-R7）：Icon 组件页的全部图标图库。docs-only——不是
// ui 示例（不放进 packages/ui 的 *.demos.tsx，不产生 ui 截图基准），只给文档站自己的 Icon 组件页用，
// 放在 apps/docs/src 下。
//
// 放置位置：挂在 ComponentPage.tsx（文档站外壳正文区域）而不是 375 宽的组件预览 iframe——
// 见 ComponentPage.tsx 里引用本组件的地方的注释；这里只说明为什么图库自己需要重新注册一次全量
// 图标集，不能复用 PreviewComponent.tsx 已经注册的那一份：ComponentPage（文档站外壳，main 构建
// 入口）与 PreviewComponent（组件预览 iframe，preview 构建入口）是两个完全独立的构建产物/文档/
// JS 模块实例（各自的 `@ddmc-ds/ui` Icon 模块内部查表互不相通），iframe 那份注册只影响 iframe
// 自己文档里的 Icon 实例，对外壳文档里本组件渲染的 Icon 完全没有作用，必须各自注册一次。
//
// 只有这个组件会触发下面两个动态 import()：`@ddmc-ds/ui/icon-registry`、
// `@ddmc-ds/ui/icon-registry-all` 都是 Rollup 的动态导入边界，只有真的挂载 IconGallery（也就是
// 真的打开 Icon 组件页）才会请求它们各自的 chunk；其它组件页的 ComponentPage 正文完全不引用
// IconGallery 挂载路径之外的任何东西，不会连带下载全量图标——用 `pnpm docs:build` 的产物验证：
// 其它组件页共享的 chunk 体积不变，全量图标只出现在独立的、按需请求的 chunk 里（见本轮修复报告）。
import { Icon, ICON_NAMES } from '@ddmc-ds/ui'
import type { IconSize } from '@ddmc-ds/ui'
import { useEffect, useMemo, useState } from 'react'

const SIZES: readonly IconSize[] = [12, 16, 24, 32]

/**
 * 渲染前把全量图标集异步注册进 Icon 组件内部查表——与
 * apps/docs/src/preview/PreviewComponent.tsx 的 useLoadFullIconSetForIconPreview 同一套机制
 * （见该文件顶部注释、packages/ui/src/icon/rules.md「内部扩展点」一节：唯一合法用途是文档站的
 * Icon 组件预览场景，渲染*之前*注册，Icon 组件自己的渲染路径全程同步不变）。这里是文档站外壳
 * 正文（main 构建入口）自己的一份注册，不是 iframe（preview 构建入口）那一份。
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

/** 图标名是否匹配搜索词：不区分大小写的子串匹配，与 apps/docs/src/data/tokens.ts 的
 * searchTokens、TokenSearch 的用户可见行为保持一致的心智模型（都是"包含即命中"）。 */
function matchesQuery(name: string, query: string): boolean {
  return name.toLowerCase().includes(query)
}

export function IconGallery() {
  const ready = useFullIconSetRegistered()
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? ICON_NAMES.filter((name) => matchesQuery(name, q)) : ICON_NAMES
  }, [query])

  // 图库要等全量图标集真正注册完成才渲染——渲染早了会先短暂闪出一批缺失占位（size 相同、不塌陷
  // 布局，但视觉上是错的），不符合裁决 5「无闪烁」的要求。加载中只是一句文案，不是骨架屏：这个
  // 效果只在极慢网络下才会被人看到，不值得为了一个骨架屏引入新的截图基准维护成本。
  if (!ready) {
    return <p className="type-standard-14 text-secondary">图标集加载中…</p>
  }

  return (
    <div className="flex flex-col gap-16">
      <label className="flex w-full flex-1 items-center gap-8">
        <span className="shrink-0 type-standard-12 text-secondary">搜索</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜索图标名称"
          className="w-full rounded-8 border border-default bg-card px-9 py-4 type-standard-12 text-primary"
        />
      </label>

      <p className="type-standard-12 text-tertiary">共 {filtered.length} 个图标</p>

      {filtered.length === 0 ? (
        <p className="type-standard-14 text-secondary">没有找到匹配「{query}」的图标。</p>
      ) : (
        <ul className="flex flex-wrap gap-12">
          {filtered.map((name) => (
            <li key={name} className="flex flex-col items-center gap-8 rounded-8 border border-default p-12">
              <div className="flex items-end gap-8">
                {SIZES.map((size) => (
                  <Icon key={size} name={name} size={size} />
                ))}
              </div>
              <span className="type-standard-11 text-secondary">{name}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
