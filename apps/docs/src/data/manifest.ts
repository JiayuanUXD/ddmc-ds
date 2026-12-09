// 「用到的设计变量」：读 `pnpm manifest` 生成的 dist-manifest/components.json（ui/biz 组件）与 blocks.json（楼层/骨架）。
// 运行时加载：构建期由 scripts/manifest-fields-plugin.ts 把两份清单裁成只带用到的字段、合成站点根目录下的 docs-manifest.json，
// 这里在第一次需要时才 fetch（useManifest），不进任何 JS chunk。清单还没生成时 available 为 false，页面提示先运行 `pnpm manifest`。
// 要用别的字段时，在 ManifestEntry 与那个插件的 pickManifestFields 里一起加上。
import { useEffect, useState } from 'react'

export interface ManifestTokenRef {
  path: string
  label: string
  cssVar: string
}

/** 文档站用到的字段（真实 JSON 里字段更多，见 packages/page/scripts/manifest.ts 的 ManifestEntry） */
export interface ManifestEntry {
  name: string
  label: string
  layer: string
  tokens: ManifestTokenRef[]
}

export interface ManifestData {
  /** 两份清单是否至少生成过一份；决定要不要提示「请先运行 pnpm manifest」 */
  available: boolean
  entries: ManifestEntry[]
}

export interface TokenUsage {
  name: string
  label: string
  layer: string
}

const EMPTY: ManifestData = { available: false, entries: [] }

let pending: Promise<ManifestData> | null = null

/** 加载清单（整站只请求一次；失败按「未生成」处理，下次再来会重试） */
export function loadManifest(): Promise<ManifestData> {
  if (pending) return pending
  const url = `${import.meta.env.BASE_URL}docs-manifest.json`
  pending = fetch(url)
    .then((res) => (res.ok ? (res.json() as Promise<ManifestData>) : EMPTY))
    .catch(() => EMPTY)
    .then((data) => {
      if (!data.available) pending = null
      return data
    })
  return pending
}

/** 组件里读清单：加载完成前返回 undefined */
export function useManifest(): ManifestData | undefined {
  const [data, setData] = useState<ManifestData>()
  useEffect(() => {
    let alive = true
    void loadManifest().then((loaded) => {
      if (alive) setData(loaded)
    })
    return () => {
      alive = false
    }
  }, [])
  return data
}

/** 某个组件/楼层/骨架用到的设计变量；没找到返回 undefined */
export function usedTokensIn(entries: readonly ManifestEntry[], contractName: string): ManifestTokenRef[] | undefined {
  return entries.find((e) => e.name === contractName)?.tokens
}

const usageIndexCache = new WeakMap<readonly ManifestEntry[], Map<string, TokenUsage[]>>()

/** 反向索引：某个设计变量被哪些组件/楼层/骨架用到；没有任何使用方返回 undefined。条目本身带着 label，不需要再查契约 */
export function usersOfTokenIn(entries: readonly ManifestEntry[], tokenPath: string): TokenUsage[] | undefined {
  let index = usageIndexCache.get(entries)
  if (!index) {
    index = new Map()
    for (const entry of entries) {
      for (const ref of entry.tokens) {
        const list = index.get(ref.path) ?? []
        list.push({ name: entry.name, label: entry.label, layer: entry.layer })
        index.set(ref.path, list)
      }
    }
    usageIndexCache.set(entries, index)
  }
  return index.get(tokenPath)
}
