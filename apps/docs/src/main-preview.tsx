// `preview.html` 的入口：独立于 `main.tsx`（文档站外壳）的构建入口，只挂载 PreviewRoot（按
// `?kind=component|page` 分发到 PreviewComponent/PreviewPage）。两个 iframe 路由
// （ComponentPage/PagePreview 的示例预览）都指向这个入口，不再是文档站外壳 SPA 内的
// `/preview/...` 子路由——见 src/preview/PreviewComponent.tsx 顶部注释说明原因（独立入口不含
// 任何 `React.lazy`，从根上避开 Vitest 浏览器模式下动态 import 经全新页面导航时的
// `wrapDynamicImport` 报错）；这也顺带保证了懒加载路由需求（阶段 2 任务 7 需求 5）的另一半：
// 文档站外壳的入口 chunk 完全不会因为这两个预览路由而牵连到 antd-mobile/组件实现——
// 它们现在属于另一个 HTML 入口，从 Rollup 的角度是完全独立的构建产物。
//
// 任务 9b：这个入口引入的一切都必须是静态引入（没有 React.lazy、没有动态 import()）。外壳排队加载预览 iframe，名额在 iframe 的
// load 事件时让给下一个（src/hooks/usePreviewLoadSlot.ts）；load 要等静态引入的整个模块图下载、执行完才触发，按需加载的请求
// 却在 load 之后，不受排队约束。test/preview-entry.test.ts 在构建产物里守着这一点。
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './docs.css'
import { PreviewErrorBoundary } from './preview/PreviewErrorBoundary.js'
import { PreviewRoot } from './preview/PreviewRoot.js'
import { syncPreviewTheme } from './preview/preview-theme.js'

// 组件暗黑模式 D5：预览根节点跟着外壳的深浅色（首次绘制前 preview.html 的脚本已经写过一次，这里接着盯外壳的切换），见 preview/preview-theme.ts。
// 盯外壳用的观察者在预览 pagehide 时自己断开（整体评审 I1：不断开的话 iframe 移除后整个预览环境回收不掉），这里不用保留停止函数
const stopThemeSync = syncPreviewTheme()
import.meta.hot?.dispose(stopThemeSync)

const container = document.getElementById('root')
if (!container) throw new Error('找不到挂载点 #root')

const previewRoot = import.meta.hot?.data.previewRoot ?? createRoot(container)
if (import.meta.hot) import.meta.hot.data.previewRoot = previewRoot
previewRoot.render(
  <BrowserRouter>
    <PreviewErrorBoundary><PreviewRoot /></PreviewErrorBoundary>
  </BrowserRouter>,
)
