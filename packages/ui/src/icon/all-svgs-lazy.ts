// 全量图标的懒加载版本（阶段 3 任务 4 需求 5）：本文件整体只能通过一次动态 import()（见下）触发
// 下载，因此本文件内部的 glob 可以放心用 `eager: true`——"懒"体现在"谁来 import 这个模块"这一层
// （只有 `@ddmc-ds/ui/icon-registry-all` 这一个深路径；唯一的调用方是文档站外壳里 Icon 组件页的「全部图标」
// 图库 apps/docs/src/pages/components/IconGallery.tsx，只在渲染图库时才会触发。组件预览 iframe 不加载它：
// 预览入口不能有按需加载，见 apps/docs/src/main-preview.tsx 与 apps/docs/test/preview-entry.test.ts），
// 不需要再靠"每个 SVG 各自一次按需 import()"重复表达一次懒加载。
//
// Track F（final-review.md minor "The Icon gallery produces 680 lazy chunks; one would do"）：
// 这里原来跟 raw-svgs.ts 一样用 `import.meta.glob('./svg/**/*.svg', {...})`，但没有
// `eager: true`——Vite 因此把 207 个图标 × 4 个尺寸拆成约 680 个各自独立的按需 import() 模块，
// 构建产物变成 680 个体积在 2-10KB 之间的小 chunk 文件（浏览器打开图库那一刻要并发发 680 个
// HTTP 请求，而不是 1 个）。改成 `eager: true` 后，这些 SVG 内容在本模块自己的 chunk 里被静态
// 内联/打包成一份，Rollup 只产出 1 个 all-svgs-lazy chunk——外层"是否下载"的懒加载时机完全不变
// （这个模块本身仍然只在真正需要时才被 import 一次），只是内部不再画蛇添足地把已经"懒"过一层的
// 内容再拆成几百份。
const ALL_SVGS_EAGER = import.meta.glob('./svg/**/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

/** 返回与 raw-svgs.ts 的 RAW_SVGS 同样形状的记录（"./svg/<name>/<size>.svg" → 文件内容），直接喂给
 * registerIconSvgs。保持 async 签名（即使内部已经是同步取值）：调用方（现在只有文档站的
 * IconGallery.tsx）是 `await loadAllSvgsRaw()`，触发真正下载的是模块本身的动态 import()，
 * 不是这个函数——改成同步返回值不会让调用方提前拿到数据，只会让这个函数自己的签名与调用方的
 * 期望不一致，因此不必要地改动调用方。 */
export async function loadAllSvgsRaw(): Promise<Record<string, string>> {
  return ALL_SVGS_EAGER
}
