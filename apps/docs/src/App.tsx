// 文档站外壳的路由表；`App` 本身不包 Router——由 `main.tsx`（真实应用，包 BrowserRouter）或测试
// （包 MemoryRouter）决定用哪种路由实现。组件/页面预览的 iframe 不再是这里的子路由，改用独立的
// 构建入口 `preview.html`/`main-preview.tsx`（见 src/preview/PreviewComponent.tsx 顶部注释）。
//
// 阶段 2 任务 7 需求 5：按路由懒加载（`React.lazy`）。Shell 本身（含 Sidebar/TopNav）
// 保持同步加载（原来还有首页 HomePage，2026-11-10 起 `/` 直接跳到快速入门的第一篇，首页已删）——它们只依赖轻量的 data/contracts.ts、data/pages.ts（构建期索引，不含
// antd-mobile/组件实现，也不含 data/content.ts 的全部 mock 与页面配置），本来就小，没有必要懒加载、
// 也不应该懒加载（侧边栏是每个页面都要立刻显示的外壳，懒加载反而会让首次进入任何页面都多一次
// 网络等待）。真正体积大的是各懒加载模块自己依赖的东西：TokensPage 拉普查/覆盖率数据与全部设计
// 变量；ComponentPage 拉 marked + 契约规则文档 + data/demos.ts（组件实现，含示例）；ComponentsOverview
// 拉全部缩略图的 ?url glob（data/thumbnails.ts）；PagesOverview 拉 @ddmc-ds/tokens 的 vars（缩略图按设备宽高摆放）
// ——这些都不应该在首次打开文档站首页时就下载。
import { Suspense, lazy } from 'react'
import type { ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { LoadErrorBoundary } from './layout/LoadErrorBoundary.js'
import { SECTIONS } from './layout/sections.js'
import type { SectionKey } from './layout/sections.js'
import { Shell } from './layout/Shell.js'

const ComponentPage = lazy(() => import('./pages/components/ComponentPage.js').then((m) => ({ default: m.ComponentPage })))
const ComponentsOverview = lazy(() => import('./pages/components/ComponentsOverview.js').then((m) => ({ default: m.ComponentsOverview })))
const PagePreview = lazy(() => import('./pages/pages/PagePreview.js').then((m) => ({ default: m.PagePreview })))
const PagesOverview = lazy(() => import('./pages/pages/PagesOverview.js').then((m) => ({ default: m.PagesOverview })))
const TokensPage = lazy(() => import('./pages/tokens/TokensPage.js').then((m) => ({ default: m.TokensPage })))
const CoveragePage = lazy(() => import('./pages/coverage/CoveragePage.js').then((m) => ({ default: m.CoveragePage })))
const GuidePage = lazy(() => import('./pages/guides/GuidePage.js').then((m) => ({ default: m.GuidePage })))
const StartPage = lazy(() => import('./pages/start/StartPage.js').then((m) => ({ default: m.StartPage })))

function RouteFallback() {
  return <p className="docs-text-body docs-fg-muted">加载中…</p>
}

/** 正文的按需 chunk 加载失败（最终评审 S14）：与组件页、指南页数据加载失败时同一句话 */
function RouteLoadFailed() {
  return (
    <p className="docs-text-body docs-fg-muted" role="alert">
      加载失败，请刷新页面重试。
    </p>
  )
}

function NotFoundPage() {
  return <p className="docs-text-body docs-fg-muted">没有找到这个页面。</p>
}

/** 没有总览页的栏目（快速入门、设计变量、指南）：地址删到栏目那一级（/start、/tokens、/guides）时，替换成栏目的第一页——就是栏目标签指向的地方
 * （最终评审 M7，原来显示「没有找到这个页面」）。用 replace，后退不会又回到这里被跳走；放在 ShellRoute 里，跳转时外壳不重新挂载。
 * 首页 `/` 也用它指向快速入门：打开文档站默认显示「简介」（设计负责人 2026-11-10，原来是一页写着栏目名的首页，已删） */
function SectionIndex({ sectionKey }: { sectionKey: SectionKey }) {
  const section = SECTIONS.find((s) => s.key === sectionKey)
  return section && section.to !== section.prefix ? <Navigate replace to={section.to} /> : <NotFoundPage />
}

/** 套一层 Suspense 再套 Shell：懒加载的正文组件在下载/解析完成前，外壳（导航、侧边栏）已经
 * 显示，只有正文区域显示「加载中…」，不是整页空白。所有路由（含首页与未找到页）都用它包正文——
 * 元素类型与位置一致，React 在路由切换时复用同一个外壳实例，不会因为从首页点到别的页面就重新挂载
 * 顶部栏、搜索与本页目录（它们的状态、监听不会中断）。
 * 正文的按需 chunk 加载失败时，错误边界把失败圈在正文里（最终评审 S14）：外壳照常，换页（地址变了）就复位。 */
function ShellRoute({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  return (
    <Shell>
      <LoadErrorBoundary resetKey={pathname} fallback={<RouteLoadFailed />}>
        <Suspense fallback={<RouteFallback />}>{children}</Suspense>
      </LoadErrorBoundary>
    </Shell>
  )
}

export function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <ShellRoute>
            <SectionIndex sectionKey="start" />
          </ShellRoute>
        }
      />
      <Route
        path="/start"
        element={
          <ShellRoute>
            <SectionIndex sectionKey="start" />
          </ShellRoute>
        }
      />
      {/* 快速入门（设计说明 2026-11-10）：正文是 Markdown 编译出来的组件，按 slug 按需加载，不进首屏 */}
      <Route
        path="/start/:slug"
        element={
          <ShellRoute>
            <StartPage />
          </ShellRoute>
        }
      />
      <Route
        path="/tokens"
        element={
          <ShellRoute>
            <SectionIndex sectionKey="tokens" />
          </ShellRoute>
        }
      />
      <Route
        path="/tokens/:category"
        element={
          <ShellRoute>
            <TokensPage />
          </ShellRoute>
        }
      />
      <Route
        path="/components"
        element={
          <ShellRoute>
            <ComponentsOverview />
          </ShellRoute>
        }
      />
      <Route path="/components/ProductImageTag" element={<Navigate replace to="/components" />} />
      <Route path="/components/QuantityControl" element={<Navigate replace to="/components/Stepper#example-shopping" />} />
      <Route
        path="/components/:name"
        element={
          <ShellRoute>
            <ComponentPage />
          </ShellRoute>
        }
      />
      <Route
        path="/pages"
        element={
          <ShellRoute>
            <PagesOverview />
          </ShellRoute>
        }
      />
      <Route
        path="/pages/:id"
        element={
          <ShellRoute>
            <PagePreview />
          </ShellRoute>
        }
      />
      <Route
        path="/guides"
        element={
          <ShellRoute>
            <SectionIndex sectionKey="guides" />
          </ShellRoute>
        }
      />
      {/* 指南（方案 §7.2）：正文是 MDX 编译出来的组件，按 slug 按需加载，不进首屏 */}
      <Route
        path="/guides/:slug"
        element={
          <ShellRoute>
            <GuidePage />
          </ShellRoute>
        }
      />
      {/* 覆盖率看板（阶段 4–5 修复波 Track 5.5，评审 I5）：总体方案 §7.3 与阶段 5 验收都要求有
          这一栏，此前 App.tsx 只有 4 条路由、查不到覆盖率。 */}
      <Route
        path="/coverage"
        element={
          <ShellRoute>
            <CoveragePage />
          </ShellRoute>
        }
      />
      <Route
        path="*"
        element={
          <ShellRoute>
            <NotFoundPage />
          </ShellRoute>
        }
      />
    </Routes>
  )
}
