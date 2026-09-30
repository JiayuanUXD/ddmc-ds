// 页面配置：`content/pages/*/page.json` 经 `import.meta.glob` 在构建时静态收集，供页面预览按 id 取完整配置。
// （外壳的左侧目录、页面总览、搜索用的是构建期的轻量页面索引 data/pages.ts，不经过这里。）不用 `@ddmc-ds/page/node`
// 的 `loadContent`——那是 node-only（用 node:fs），文档站是浏览器应用，改用 Vite 的 `import.meta.glob` 做等价的事。
//
// 本模块只给页面预览用：按需加载的页面预览路由（pages/pages/PagePreview.tsx）与独立构建入口 preview.html
// （preview/PreviewPage.tsx）。文档站外壳（Sidebar/TopNav/App）不再引用它——外壳的页面清单来自构建期索引
// data/pages.ts（virtual:ddmc-nav-index 的 pageNav），test/shell-imports.test.ts 守着这一点。下面两条轻量约束
// 原本是为外壳首屏写的（外壳曾经同步引用本模块），现在只是不让页面预览的按需 chunk 变重：
// - 只用 `@ddmc-ds/page/core` 的**类型**，不 import 任何运行时代码。阶段 2 任务 7 修过一版"从主入口
//   导入会把 antd-mobile 拖进首屏"；阶段 4–5 修复波 Track 7（I6）又发现 `pageConfigSchema` 会把 zod
//   的完整校验机制（core/classic/json-schema 处理器，首屏实测约 16 万字节 renderedLength）拖进来——
//   首屏只需要 id 与标题，完整校验交给懒加载的页面预览（PagePreview.tsx / PreviewPage.tsx）。
// - mocks/assets 的 URL 表也搬去了 `content-source.ts`：`content/assets/**` 的 eager `?url` glob 会把
//   150+ 个资产的 URL/内联 data URI 写进模块体（实测 +104 KB），只有页面预览入口需要它。
import type { PageConfig } from '@ddmc-ds/page/core'

const pageModules = import.meta.glob('../../../../content/pages/*/page.json', { eager: true, import: 'default' }) as Record<
  string,
  unknown
>

/** 取 glob key 里 marker 之后的部分（如 "…/content/pages/home/page.json" → "home/page.json"）；
 * 用子串查找而不是数固定几层 "../"，不用在每次调整目录深度时同步改这里 */
function keyAfter(path: string, marker: string): string {
  const idx = path.indexOf(marker)
  return idx === -1 ? path : path.slice(idx + marker.length)
}

/** 首屏级的最低限度检查：是对象，且 id/title 是字符串。完整 schema 校验（pageConfigSchema）需要
 * zod，放在懒加载的页面预览里做，不为了导航栏的标题把这套机制打进首屏。 */
function isPageConfigShallow(raw: unknown): raw is PageConfig {
  if (typeof raw !== 'object' || raw === null) return false
  const v = raw as { id?: unknown; title?: unknown }
  return typeof v.id === 'string' && typeof v.title === 'string'
}

export interface PageSummary {
  id: string
  config: PageConfig
}

/** 全部页面配置，id 取自 content/pages/<id>/page.json 的目录名；单个页面解析失败时跳过并打印提示，
 * 不让文档站因某一页 JSON 有问题而整体起不来 */
export const pageSummaries: PageSummary[] = Object.entries(pageModules)
  .map(([path, raw]) => {
    const id = keyAfter(path, 'content/pages/').split('/')[0]!
    if (!isPageConfigShallow(raw)) {
      console.error(`[docs] 页面配置结构不合法（缺 id/title）：${id}`)
      return null
    }
    return { id, config: raw }
  })
  .filter((s): s is PageSummary => s !== null)
  .sort((a, b) => a.id.localeCompare(b.id))

export function findPage(id: string): PageConfig | undefined {
  return pageSummaries.find((s) => s.id === id)?.config
}
