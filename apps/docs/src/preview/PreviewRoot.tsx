// 独立预览入口（`preview.html`）的路由分发：按查询参数 `kind` 决定渲染 PreviewComponent 还是
// PreviewPage——这个入口只服务两种 iframe 内容，不需要 react-router 的路径匹配，一个查询参数
// 分支就够，见 PreviewComponent.tsx 顶部注释说明为什么这两个预览挪到独立构建入口。
import { useSearchParams } from 'react-router'
import { PreviewComponent } from './PreviewComponent.js'
import { PreviewPage } from './PreviewPage.js'

export function PreviewRoot() {
  const [searchParams] = useSearchParams()
  const kind = searchParams.get('kind')

  if (kind === 'component') return <PreviewComponent />
  if (kind === 'page') return <PreviewPage />
  return <p className="p-16 type-standard-14 text-secondary">缺少预览参数（kind=component 或 kind=page）。</p>
}
