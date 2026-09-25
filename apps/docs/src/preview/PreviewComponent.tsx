// 路由 `/preview/component/:name/:demo`：iframe 里渲染的组件示例，独立于文档站外壳（组件样式与
// 文档站外壳样式互不影响），在 DeviceProvider 里按 375 宽渲染。
import { DeviceProvider } from '@ddmc-ds/ui'
import { useParams } from 'react-router'
import { allDemos } from '../data/registry.js'

export function PreviewComponent() {
  const { name, demo: demoName } = useParams<{ name: string; demo: string }>()
  const demo = name ? allDemos[name]?.find((d) => d.name === demoName) : undefined

  return <DeviceProvider>{demo ? demo.render() : <p className="p-16 type-standard-14 text-secondary">未找到示例。</p>}</DeviceProvider>
}
