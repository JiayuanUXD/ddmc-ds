// 路由表：`/preview/...` 两条 iframe 路由独立于外壳渲染；其余路由都套一层 Shell（顶部导航 + 侧边栏 +
// 正文）。`App` 本身不包 Router——由 `main.tsx`（真实应用，包 BrowserRouter）或测试（包 MemoryRouter）
// 决定用哪种路由实现。
import { Link, Route, Routes } from 'react-router'
import { pageSummaries } from './data/content.js'
import { allContracts } from './data/registry.js'
import { Shell } from './layout/Shell.js'
import { ComponentPage } from './pages/components/ComponentPage.js'
import { PagePreview } from './pages/pages/PagePreview.js'
import { TokensPage } from './pages/tokens/TokensPage.js'
import { PreviewComponent } from './preview/PreviewComponent.js'
import { PreviewPage } from './preview/PreviewPage.js'

function OverviewPage() {
  const firstContract = allContracts[0]
  const firstPage = pageSummaries[0]

  return (
    <div className="flex flex-col gap-16">
      <h1 className="type-header-24 text-primary">叮咚设计系统</h1>
      <p className="type-standard-14 text-secondary">
        叮咚买菜移动端设计系统文档站：设计变量、契约驱动的组件与楼层（带示例预览）、页面预览。
      </p>
      <ul className="flex flex-col gap-8">
        <li>
          <Link className="type-standard-14 text-brand" to="/tokens/color">
            浏览设计变量
          </Link>
        </li>
        {firstContract && (
          <li>
            <Link className="type-standard-14 text-brand" to={`/components/${firstContract.name}`}>
              浏览组件
            </Link>
          </li>
        )}
        {firstPage && (
          <li>
            <Link className="type-standard-14 text-brand" to={`/pages/${firstPage.id}`}>
              预览页面
            </Link>
          </li>
        )}
      </ul>
    </div>
  )
}

function NotFoundPage() {
  return <p className="type-standard-14 text-secondary">没有找到这个页面。</p>
}

export function App() {
  return (
    <Routes>
      <Route path="/preview/component/:name/:demo" element={<PreviewComponent />} />
      <Route path="/preview/page/:id" element={<PreviewPage />} />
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
          <Shell>
            <TokensPage />
          </Shell>
        }
      />
      <Route
        path="/components/:name"
        element={
          <Shell>
            <ComponentPage />
          </Shell>
        }
      />
      <Route
        path="/pages/:id"
        element={
          <Shell>
            <PagePreview />
          </Shell>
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
