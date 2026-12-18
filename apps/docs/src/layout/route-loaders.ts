// 路由正文的按需 chunk 加载函数：App.tsx 用它们做 React.lazy，侧边栏在悬停/聚焦目录项时用同一批函数提前下载，
// 点击后 chunk 已在缓存里，不再出现「加载中…」。import() 同一个模块只会下载一次，重复调用无额外开销。
export const loadComponentPage = () => import('../pages/components/ComponentPage.js').then((m) => ({ default: m.ComponentPage }))
export const loadComponentsOverview = () => import('../pages/components/ComponentsOverview.js').then((m) => ({ default: m.ComponentsOverview }))
export const loadPagePreview = () => import('../pages/pages/PagePreview.js').then((m) => ({ default: m.PagePreview }))
export const loadPagesOverview = () => import('../pages/pages/PagesOverview.js').then((m) => ({ default: m.PagesOverview }))
export const loadTokensPage = () => import('../pages/tokens/TokensPage.js').then((m) => ({ default: m.TokensPage }))
export const loadCoveragePage = () => import('../pages/coverage/CoveragePage.js').then((m) => ({ default: m.CoveragePage }))
export const loadGuidePage = () => import('../pages/guides/GuidePage.js').then((m) => ({ default: m.GuidePage }))
export const loadStartPage = () => import('../pages/start/StartPage.js').then((m) => ({ default: m.StartPage }))

/** 地址 → 对应页面的加载函数；认不出的地址返回 undefined */
function loaderFor(path: string): (() => Promise<unknown>) | undefined {
  if (path === '/components') return loadComponentsOverview
  if (path.startsWith('/components/')) return loadComponentPage
  if (path === '/pages') return loadPagesOverview
  if (path.startsWith('/pages/')) return loadPagePreview
  if (path.startsWith('/tokens/')) return loadTokensPage
  if (path === '/coverage') return loadCoveragePage
  if (path.startsWith('/guides/')) return loadGuidePage
  if (path.startsWith('/start/')) return loadStartPage
  return undefined
}

/** 提前下载某个地址对应的页面 chunk；失败静默（真正导航时按原流程报错） */
export function prefetchRoute(path: string): void {
  loaderFor(path)?.().catch(() => {})
}
