// 「设计变量」栏目全部类别 +「普查与覆盖」的中文名，唯一定义（阶段 2 任务 7 修复轮 1，
// minor 3.1）：此前 Sidebar.tsx（侧边栏顺序）、TokensPage.tsx（页面标题）、TokenSearch.tsx（搜索
// 结果的类别标签，原来还比另外两处少了 coverage）各自维护一份内容相近但不完全相同的 Record/数组，
// 新增一个类别（当时是「组件值」）要同步改三处、容易漏改。现在都从这里派生（TokenSearch.tsx 随设计变量页的页内搜索
// 2026-10-14 删掉，设计负责人要求「去掉组件页面内的搜索」；现在用到它的是 Sidebar.tsx 与 TokensPage.tsx）。
// 「组件值」类别（/tokens/component）2026-10-09 舍弃（设计负责人同意：与各组件页的「设计变量」一节重复），
// 旧地址由 pages/tokens/TokensPage.tsx 的 RETIRED_CATEGORY_REDIRECTS 替换跳转到组件总览（放在按需加载的页面里，首屏入口不增加）。
//
// 单独成一个文件、不放进 data/tokens.ts：Sidebar/TopNav 是常驻外壳（不懒加载，需求 5），只需要
// 这份类别中文名列表，不需要 data/tokens.ts 里其它任何东西——而 data/tokens.ts 会 `import
// tokensManifest from '@ddmc-ds/tokens/tokens.json'`（494 条变量，含大量描述文字，体积不小）。
// 之前误把这份列表放进 data/tokens.ts 让 Sidebar 改成从那里 import，结果把整份 tokens.json 从
// "只被懒加载的 TokensPage 用到"变成"常驻外壳也要用到"，被 Rollup 提升进首屏入口的
// modulepreload 列表，首屏体积从约 454KB 涨到 844KB（build-lazy.test.ts 当场测出来）——
// 与 data/contracts.ts vs data/demos.ts 拆分是同一类教训（见 data/contracts.ts 顶部注释），
// 这里直接从一开始就避免同样的问题，不是先犯错再拆分。
export interface TokenCategoryMeta {
  category: string
  label: string
}

/** 顺序即 Sidebar 展示顺序。「普查与覆盖」严格来说不是一组设计变量（data/tokens.ts 的
 * categoryRouteFor 不会指向它，它读的是普查覆盖率报告，不是逐条变量），但复用同一份
 * "类别 → 中文名"展示需求，一并放在这里。 */
export const TOKEN_CATEGORIES: TokenCategoryMeta[] = [
  { category: 'color', label: '颜色' },
  { category: 'typography', label: '文字' },
  { category: 'spacing', label: '间距' },
  { category: 'size', label: '尺寸' },
  { category: 'radius', label: '圆角' },
  { category: 'shadow', label: '阴影' },
  { category: 'opacity', label: '透明度' },
  { category: 'z', label: '层级' },
  { category: 'blur', label: '模糊' },
  { category: 'motion', label: '动效' },
  { category: 'layout', label: '版式' },
  { category: 'coverage', label: '普查与覆盖' },
]

export const TOKEN_CATEGORY_LABELS: Record<string, string> = Object.fromEntries(TOKEN_CATEGORIES.map((c) => [c.category, c.label]))
