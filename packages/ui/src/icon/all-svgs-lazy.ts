// 全量图标的懒加载版本（阶段 3 任务 4 需求 5）：与 raw-svgs.ts 同样的目录 glob，但不 eager——
// Vite 把每个匹配到的 SVG 各自拆成一个按需 import() 的模块，本文件本身在被 import 时也不会立刻
// 把 199×4 个 SVG 的内容都下载下来，只有真正调用 loadAllSvgsRaw() 才会触发。
//
// 故意用一个跟 raw-svgs.ts 不同的文件名（不叫 raw-svgs.ts）：apps/export 的图标子集插件
// （apps/export/scripts/icon-subset.ts）按文件路径匹配 "/icon/raw-svgs.ts" 来整体替换成窄导入，
// 这个匹配只认那一个文件名；本文件是另一个独立的模块，插件不会碰它，也不需要碰——导出构建从来
// 不会需要"全量图标"这个概念，只有文档站的 Icon 组件预览页需要。
//
// 只能通过 "@ddmc-ds/ui/icon-registry-all" 这个深路径导入（不进公开桶，见 registry.ts 顶部注释
// 与 rules.md「内部扩展点」一节），配合 registerIconSvgs 使用：文档站在渲染 Icon 组件预览页
// *之前* await 这个函数、把结果喂给 registerIconSvgs，全程发生在渲染之前，Icon 组件本身的渲染
// 路径不受影响（同步、不因为这个模块的存在而改变）。
const ALL_SVGS_LAZY = import.meta.glob('./svg/**/*.svg', { query: '?raw', import: 'default' }) as Record<string, () => Promise<string>>

/** 触发全部图标的按需加载，返回与 raw-svgs.ts 的 RAW_SVGS 同样形状的记录（"./svg/<name>/<size>.svg"
 * → 文件内容），直接喂给 registerIconSvgs。并发加载（Promise.all），不是逐个等待。 */
export async function loadAllSvgsRaw(): Promise<Record<string, string>> {
  const entries = await Promise.all(Object.entries(ALL_SVGS_LAZY).map(async ([path, load]) => [path, await load()] as const))
  return Object.fromEntries(entries)
}
