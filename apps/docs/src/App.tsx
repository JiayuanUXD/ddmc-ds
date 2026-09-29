// 文档站外壳的路由表；`App` 本身不包 Router——由 `main.tsx`（真实应用，包 BrowserRouter）或测试
// （包 MemoryRouter）决定用哪种路由实现。组件/页面预览的 iframe 不再是这里的子路由，改用独立的
// 构建入口 `preview.html`/`main-preview.tsx`（见 src/preview/PreviewComponent.tsx 顶部注释）。
//
// 阶段 2 任务 7 需求 5：按路由懒加载（`React.lazy`）。Shell 本身（含 Sidebar/TopNav）与
// OverviewPage 保持同步加载——它们只依赖轻量的 data/contracts.ts、data/pages.ts（构建期索引，不含
// antd-mobile/组件实现，也不含 data/content.ts 的全部 mock 与页面配置），本来就小，没有必要懒加载、
// 也不应该懒加载（侧边栏是每个页面都要立刻显示的外壳，懒加载反而会让首次进入任何页面都多一次
// 网络等待）。真正体积大的是各懒加载模块自己依赖的东西：TokensPage 拉普查/覆盖率数据与全部设计
// 变量；ComponentPage 拉 marked + 契约规则文档 + data/demos.ts（组件实现，含示例）——这些都不应该
// 在首次打开文档站首页时就下载。
import { Suspense, lazy } from 'react'
import type { ReactNode } from 'react'
import { Link, Route, Routes } from 'react-router'
import { allContracts } from './data/contracts.js'
import { allPageNav } from './data/pages.js'
import { Shell } from './layout/Shell.js'

const ComponentPage = lazy(() => import('./pages/components/ComponentPage.js').then((m) => ({ default: m.ComponentPage })))
const PagePreview = lazy(() => import('./pages/pages/PagePreview.js').then((m) => ({ default: m.PagePreview })))
const TokensPage = lazy(() => import('./pages/tokens/TokensPage.js').then((m) => ({ default: m.TokensPage })))
const CoveragePage = lazy(() => import('./pages/coverage/CoveragePage.js').then((m) => ({ default: m.CoveragePage })))

function RouteFallback() {
  return <p className="type-standard-14 docs-fg-muted">加载中…</p>
}

function OverviewPage() {
  const firstContract = allContracts[0]
  const firstPage = allPageNav[0]

  return (
    <div className="flex flex-col gap-16">
      <h1 className="type-header-24 docs-fg">叮咚设计系统</h1>
      <p className="type-standard-14 docs-fg-muted">
        叮咚买菜移动端设计系统文档站：设计变量、契约驱动的组件与楼层（带示例预览）、页面预览。
      </p>
      <ul className="flex flex-col gap-8">
        <li>
          <Link className="type-standard-14 docs-fg-accent" to="/tokens/color">
            浏览设计变量
          </Link>
        </li>
        {firstContract && (
          <li>
            <Link className="type-standard-14 docs-fg-accent" to={`/components/${firstContract.name}`}>
              浏览组件
            </Link>
          </li>
        )}
        {firstPage && (
          <li>
            <Link className="type-standard-14 docs-fg-accent" to={`/pages/${firstPage.id}`}>
              预览页面
            </Link>
          </li>
        )}
      </ul>
    </div>
  )
}

function NotFoundPage() {
  return <p className="type-standard-14 docs-fg-muted">没有找到这个页面。</p>
}

/** 套一层 Suspense 再套 Shell：懒加载的正文组件在下载/解析完成前，外壳（导航、侧边栏）已经
 * 显示，只有正文区域显示「加载中…」，不是整页空白。 */
function ShellRoute({ children }: { children: ReactNode }) {
  return (
    <Shell>
      <Suspense fallback={<RouteFallback />}>{children}</Suspense>
    </Shell>
  )
}

export function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <Shell>
            <OverviewPage />
          </Shell>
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
        path="/components/:name"
        element={
          <ShellRoute>
            <ComponentPage />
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
          <Shell>
            <NotFoundPage />
          </Shell>
        }
      />
    </Routes>
  )
}
