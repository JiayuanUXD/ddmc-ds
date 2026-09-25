// 「用到的设计变量」：读 `pnpm manifest` 生成的 dist-manifest/components.json（ui/biz 组件）与
// blocks.json（楼层/骨架），两者是同一个条目形状（见 packages/page/scripts/manifest.ts 的
// ManifestEntry），只是覆盖的层不同。两个文件都是构建产物、git 忽略、可能还没生成——用
// `import.meta.glob` 读取，匹配不到文件时得到空对象而不是报错，文档站在没运行过 `pnpm manifest`
// 时也能正常构建/展示，只是提示先运行它。
export interface ManifestTokenRef {
  path: string
  label: string
  cssVar: string
}

interface ManifestEntry {
  name: string
  tokens: ManifestTokenRef[]
}

const componentsManifest = import.meta.glob('../../../../dist-manifest/components.json', {
  eager: true,
  import: 'default',
}) as Record<string, ManifestEntry[]>

const blocksManifest = import.meta.glob('../../../../dist-manifest/blocks.json', {
  eager: true,
  import: 'default',
}) as Record<string, ManifestEntry[]>

/** 两份清单是否至少生成过一份；决定要不要提示「请先运行 pnpm manifest」 */
export const manifestAvailable = Object.keys(componentsManifest).length > 0 || Object.keys(blocksManifest).length > 0

const allEntries: ManifestEntry[] = [...Object.values(componentsManifest).flat(), ...Object.values(blocksManifest).flat()]

/** 某个组件/楼层/骨架用到的设计变量；清单缺失或没找到都返回 undefined，调用方按 manifestAvailable 决定提示文案 */
export function usedTokensFor(contractName: string): ManifestTokenRef[] | undefined {
  return allEntries.find((e) => e.name === contractName)?.tokens
}
