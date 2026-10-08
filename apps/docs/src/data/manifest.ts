// 「用到的设计变量」：读 `pnpm manifest` 生成的 dist-manifest/components.json（ui/biz 组件）与
// blocks.json（楼层/骨架），两者是同一个条目形状（见 packages/page/scripts/manifest.ts 的
// ManifestEntry），只是覆盖的层不同。两个文件都是构建产物、git 忽略、可能还没生成——用
// `import.meta.glob` 读取，匹配不到文件时得到空对象而不是报错，文档站在没运行过 `pnpm manifest`
// 时也能正常构建/展示，只是提示先运行它。
// 只读用到的字段（跟进计划 F6）：glob 带查询后缀 ?docs-fields，构建期由 scripts/manifest-fields-plugin.ts 把每个条目裁成下面
// ManifestEntry 的几个字段——清单里的 rules 全文、propsSchema、variants 等不进产物（整份读进来时这个按需 chunk 约 0.90 MB）。
// 要用别的字段时，在 ManifestEntry 与那个插件的 pickManifestFields 里一起加上。
// 后缀的出处是那个插件的 MANIFEST_FIELDS_QUERY；import.meta.glob 的参数必须是字面量，这里只能照抄，test/manifest-fields-plugin.test.ts 检查两者一致。
export interface ManifestTokenRef {
  path: string
  label: string
  cssVar: string
}

/** 文档站用到的字段（真实 JSON 里字段更多，如 rules/propsSchema/variants——见 packages/page/scripts/manifest.ts 的
 * ManifestEntry）；构建期只留这几个（scripts/manifest-fields-plugin.ts） */
export interface ManifestEntry {
  name: string
  label: string
  layer: string
  tokens: ManifestTokenRef[]
}

const componentsManifest = import.meta.glob('../../../../dist-manifest/components.json', {
  eager: true,
  query: '?docs-fields',
  import: 'default',
}) as Record<string, ManifestEntry[]>

const blocksManifest = import.meta.glob('../../../../dist-manifest/blocks.json', {
  eager: true,
  query: '?docs-fields',
  import: 'default',
}) as Record<string, ManifestEntry[]>

/** 两份清单是否至少生成过一份；决定要不要提示「请先运行 pnpm manifest」 */
export const manifestAvailable = Object.keys(componentsManifest).length > 0 || Object.keys(blocksManifest).length > 0

const allEntries: ManifestEntry[] = [...Object.values(componentsManifest).flat(), ...Object.values(blocksManifest).flat()]

/** 某个组件/楼层/骨架用到的设计变量；清单缺失或没找到都返回 undefined，调用方按 manifestAvailable 决定提示文案 */
export function usedTokensFor(contractName: string): ManifestTokenRef[] | undefined {
  return allEntries.find((e) => e.name === contractName)?.tokens
}

/** 反向索引：某个设计变量被哪些组件/楼层/骨架用到（阶段 2 任务 7 需求 2「使用它的组件与楼层」）。
 * 直接复用 allEntries 里每条已经带着的 label（组件/楼层自己的中文名），不需要再跨模块查一次
 * contracts——manifest 条目本身就同时是"设计变量的使用方清单"和"组件的中文名清单"。
 * 用 Map 懒建索引（首次调用才建），而不是模块顶层立即建：manifestAvailable 为 false 时
 * allEntries 是空数组，建一次索引成本也几乎为零，这里只是避免在清单缺失、调用方从不查询时
 * 多做一次无意义的遍历。 */
export interface TokenUsage {
  name: string
  label: string
  layer: string
}

let usageIndexCache: Map<string, TokenUsage[]> | null = null

function usageIndex(): Map<string, TokenUsage[]> {
  if (usageIndexCache) return usageIndexCache
  const map = new Map<string, TokenUsage[]>()
  for (const entry of allEntries) {
    for (const ref of entry.tokens) {
      const list = map.get(ref.path) ?? []
      list.push({ name: entry.name, label: entry.label, layer: entry.layer })
      map.set(ref.path, list)
    }
  }
  usageIndexCache = map
  return map
}

/** 使用了某个设计变量的组件/楼层/骨架列表；清单缺失或没有任何使用方都返回 undefined，
 * 调用方按 manifestAvailable 决定提示文案（与 usedTokensFor 的约定一致） */
export function usersOfToken(tokenPath: string): TokenUsage[] | undefined {
  return usageIndex().get(tokenPath)
}
