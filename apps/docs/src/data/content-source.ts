// 页面内容源：mocks + assets 的 URL 表，供 `PageView` 解析 `$mock`/`$asset` 引用。
//
// 为什么单独一个模块（阶段 4–5 修复波 Track 7，I6）：
// 本模块的两个 `import.meta.glob` 都是 `eager: true`——每个匹配到的文件都是一个模块，asset 的
// `?url` 结果（小于 `build.assetsInlineLimit` 的会内联成 base64 data URI，其余是产物 URL）会被
// 直接写进模块体。阶段 4–5 把 153 个本地离线资产搬进 `content/assets/**` 之后，这些模块全都落进
// 了文档站外壳的首屏入口（`apps/docs/test/build-lazy.test.ts` 实测 +104 KB，触发首屏预算守卫失败）。
//
// 这些数据只有页面预览（`preview.html` 这个**独立构建入口**，见 PreviewPage.tsx）需要。文档站外壳
// 的侧边栏/首页只需要页面 id 与标题，来自构建期索引 `data/pages.ts`（外壳不再引用 `content.ts`，
// 页面配置也只有页面预览用）。所以拆到本模块，让 asset URL 表只出现在预览入口的产物里，不进入外壳首屏。
import type { ContentSource } from '@ddmc-ds/page/core'

const mockModules = import.meta.glob('../../../../content/mocks/*.json', { eager: true, import: 'default' }) as Record<string, unknown>
const assetModules = import.meta.glob('../../../../content/assets/**', { eager: true, query: '?url', import: 'default' }) as Record<
  string,
  string
>

/** 取 glob key 里 marker 之后的部分（如 "…/content/assets/product/x.jpg" → "product/x.jpg"）；
 * 用子串查找而不是数固定几层 "../"，不用在每次调整目录深度时同步改这里（与 content.ts 的 keyAfter 同规则） */
function keyAfter(path: string, marker: string): string {
  const idx = path.indexOf(marker)
  return idx === -1 ? path : path.slice(idx + marker.length)
}

const mocks: Record<string, unknown> = {}
for (const [path, value] of Object.entries(mockModules)) {
  const name = keyAfter(path, 'content/mocks/').replace(/\.json$/, '')
  mocks[name] = value
}

const assetUrls = new Map<string, string>()
for (const [path, url] of Object.entries(assetModules)) {
  assetUrls.set(keyAfter(path, 'content/assets/'), url)
}

/** 页面预览需要的 ContentSource：mocks 已按文件名分组好，assetUrl 查表返回 Vite 处理后的 URL */
export const contentSource: ContentSource = {
  mocks,
  assetUrl: (path) => assetUrls.get(path),
}
