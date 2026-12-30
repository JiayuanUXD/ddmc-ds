// 路由 `/pages/:id`：页面预览——手机外壳里的预览 iframe（指向独立预览入口 preview.html）+ 外部状态切换。
// 切换状态会改写 iframe 的地址（`&state=`），预览走一次干净的整体重挂载，与单文件导出查看器的
// 做法一致。iframe 目标不再是文档站外壳 SPA 内的子路由，见 src/preview/PreviewComponent.tsx
// 顶部注释说明原因。
// 手机外壳（设计负责人 2026-10-13 加，2026-10-14 改为 iPhone 16 Pro 外观、去掉顶部的灵动岛，@ddmc-ds/ui/device-shell）：与页面总览卡片、导出查看器同一个；
// 组件页的示例预览不加。外壳加在屏幕外面，iframe 仍是参考机型的整宽整高。预览地址带 shell=1：外壳画在这份文档里、页面在 iframe 里，
// 由地址告诉预览页「在外壳的屏幕里」（外壳上下文；2026-10-28 起状态栏不再画灵动岛、外壳内外视觉一致，地址的写法见 src/preview/page-preview-src.ts）。
// 「状态」下拉框用文档站共用的 DocsSelect（设计负责人 2026-10-14「下拉框的样式修复一下」，原来是浏览器自带外观的原生 <select>）。
import { vars } from '@ddmc-ds/tokens'
import { DeviceShell } from '@ddmc-ds/ui/device-shell'
import { Link, useParams, useSearchParams } from 'react-router'
import { DocsSelect } from '../../controls/DocsSelect.js'
import { findPage } from '../../data/content.js'
import { findContract } from '../../data/contracts.js'
import { pagePreviewSrc } from '../../preview/page-preview-src.js'

export function PagePreview() {
  const { id } = useParams<{ id: string }>()
  const config = id ? findPage(id) : undefined
  // 状态跟随地址，刷新或分享链接时保留选择；默认状态仍使用下拉框的默认项。
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedState = searchParams.get('state') ?? ''
  const stateName = requestedState !== config?.defaultState && config?.states?.[requestedState] ? requestedState : ''

  if (!config || !id) {
    return <p className="docs-text-body docs-fg-muted">未找到页面「{id}」。</p>
  }

  const stateEntries = Object.entries(config.states ?? {})
  const src = pagePreviewSrc({ id, state: stateName, inShell: true })

  return (
    <div className="flex flex-col gap-24">
      <header>
        <h1 className="docs-text-h1 docs-fg">{config.title}</h1>
        <p className="docs-page-lead docs-text-nav docs-fg-muted">
          页面 id：{config.id} · 设计系统版本 {config.dsVersion}
        </p>
      </header>

      {id === 'quality-love' && (
        <nav aria-label="品质之爱组件预览" className="flex flex-wrap items-center gap-8">
          <span className="type-standard-12 docs-fg-muted">组件预览</span>
          <Link to="/pages/home" className="docs-link-chip docs-text-label">首页特色专区</Link>
          {['DingdongFeatures', 'QualityChannelHeader', 'QualityProductCard', 'QualityChannelFeed'].map(name => (
            <Link key={name} to={`/components/${name}`} className="docs-link-chip docs-text-label">
              {findContract(name)?.label ?? name}
            </Link>
          ))}
        </nav>
      )}
      <label className="flex w-fit items-center gap-8">
        <span className="type-standard-12 docs-fg-muted">状态</span>
        <DocsSelect value={stateName} onChange={(e) => {
          const next = new URLSearchParams(searchParams)
          if (e.target.value) next.set('state', e.target.value)
          else next.delete('state')
          setSearchParams(next, { replace: true })
        }}>
          <option value="">{config.defaultState?config.states?.[config.defaultState]?.label??'默认':'默认'}</option>
          {stateEntries.filter(([name])=>name!==config.defaultState).map(([name, state]) => (
            <option key={name} value={name}>
              {state.label}
            </option>
          ))}
        </DocsSelect>
      </label>

      {/* .docs-page-frame 里居中放手机外壳（设计负责人 2026-10-13，2026-10-14 起 iPhone 16 Pro 外观）；这一层原来是预览舞台（白色底、边框、圆角、内边距），设计负责人 2026-10-14
          要求去掉（「去掉『页面』的白色背景，因为已经有设备框了」），外壳直接放在页面底色上。外壳的屏幕里是设备框（.docs-preview-device：跟着主题的画布，
          与组件页共用，设计负责人 2026-10-09 起没有描边；它自己的圆角在外壳屏幕的大圆角里面，看不出来）。设备框固定是真机宽度（预览按这个宽度排版，不能缩，
          来自 layout.screen）：外壳比它再宽一圈，手机宽度下比两侧各留 16 的正文列还宽，这一层自己横向滚动，不撑宽整页（评审复查，裁决 P35；样式见 styles/overview.css）。
          外壳比视口高时（外壳 872 高：屏幕 844 + 上下各黑边 10、边缘 4）整页竖向滚动，不缩放，与加外壳之前一样。iframe 用 block：放进设备框后行内的 iframe 下面会多出一截基线空隙。
          iframe 自己没有边框，内容宽度就是设备宽度（原来 iframe 自带的 1px 边框把内容压窄两个像素，当时的设备宽度 375 只剩 373） */}
      <div className="docs-page-frame">
        <DeviceShell>
          <div className="docs-preview-device" style={{ width: vars.layout.screen.width, height: vars.layout.screen.height }}>
            <iframe
              title="页面预览"
              src={src}
              style={{ width: vars.layout.screen.width, height: vars.layout.screen.height }}
              className="block"
            />
          </div>
        </DeviceShell>
      </div>
    </div>
  )
}
