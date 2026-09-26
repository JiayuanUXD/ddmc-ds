// `preview.html` 的入口：独立于 `main.tsx`（文档站外壳）的构建入口，只挂载 PreviewRoot（按
// `?kind=component|page` 分发到 PreviewComponent/PreviewPage）。两个 iframe 路由
// （ComponentPage/PagePreview 的示例预览）都指向这个入口，不再是文档站外壳 SPA 内的
// `/preview/...` 子路由——见 src/preview/PreviewComponent.tsx 顶部注释说明原因（独立入口不含
// 任何 `React.lazy`，从根上避开 Vitest 浏览器模式下动态 import 经全新页面导航时的
// `wrapDynamicImport` 报错）；这也顺带保证了懒加载路由需求（阶段 2 任务 7 需求 5）的另一半：
// 文档站外壳的入口 chunk 完全不会因为这两个预览路由而牵连到 antd-mobile/组件实现——
// 它们现在属于另一个 HTML 入口，从 Rollup 的角度是完全独立的构建产物。
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './docs.css'
import { PreviewRoot } from './preview/PreviewRoot.js'

const container = document.getElementById('root')
if (!container) throw new Error('找不到挂载点 #root')

createRoot(container).render(
  <BrowserRouter>
    <PreviewRoot />
  </BrowserRouter>,
)
