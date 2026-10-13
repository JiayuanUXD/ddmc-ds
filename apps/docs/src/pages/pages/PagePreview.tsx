// 路由 `/pages/:id`：页面预览——手机框（iframe，指向独立预览入口 preview.html）+ 外部状态切换。
// 切换状态会改写 iframe 的地址（`&state=`），预览走一次干净的整体重挂载，与单文件导出查看器的
// 做法一致。iframe 目标不再是文档站外壳 SPA 内的子路由，见 src/preview/PreviewComponent.tsx
// 顶部注释说明原因。
import { vars } from '@ddmc-ds/tokens'
import { useState } from 'react'
import { useParams } from 'react-router'
import { findPage } from '../../data/content.js'

export function PagePreview() {
  const { id } = useParams<{ id: string }>()
  const config = id ? findPage(id) : undefined
  const [stateName, setStateName] = useState('')

  if (!config || !id) {
    return <p className="docs-text-body docs-fg-muted">未找到页面「{id}」。</p>
  }

  const stateEntries = Object.entries(config.states ?? {})
  const searchParams = new URLSearchParams({ kind: 'page', id })
  if (stateName) searchParams.set('state', stateName)
  const src = `/preview.html?${searchParams}`

  return (
    <div className="flex flex-col gap-24">
      <header>
        <h1 className="docs-text-h1 docs-fg">{config.title}</h1>
        <p className="docs-page-lead docs-text-nav docs-fg-muted">
          页面 id：{config.id} · 设计系统版本 {config.dsVersion}
        </p>
      </header>

      <label className="flex w-fit items-center gap-8">
        <span className="type-standard-12 docs-fg-muted">状态</span>
        <select
          className="rounded-8 border docs-border docs-bg-surface px-9 py-4 type-standard-12 docs-fg"
          value={stateName}
          onChange={(e) => setStateName(e.target.value)}
        >
          <option value="">默认</option>
          {stateEntries.map(([name, state]) => (
            <option key={name} value={name}>
              {state.label}
            </option>
          ))}
        </select>
      </label>

      {/* 舞台（.docs-page-frame，预览舞台底色，深色下是深色）里放设备框（.docs-preview-device：跟着主题的画布、圆角，与组件页共用，设计负责人 2026-10-09
          起没有描边）。设备框固定是真机宽度（预览按这个宽度排版，不能缩，来自 layout.screen）：手机宽度下比两侧各留 16 的正文列还宽，舞台自己横向滚动，
          不撑宽整页（评审复查，裁决 P35；样式见 styles/overview.css）。iframe 用 block：放进设备框后行内的 iframe 下面会多出一截基线空隙。
          iframe 自己没有边框，内容宽度就是设备宽度（原来 iframe 自带的 1px 边框把内容压窄两个像素，当时的设备宽度 375 只剩 373） */}
      <div className="docs-page-frame">
        <div className="docs-preview-device" style={{ width: vars.layout.screen.width, height: vars.layout.screen.height }}>
          <iframe
            title="页面预览"
            src={src}
            style={{ width: vars.layout.screen.width, height: vars.layout.screen.height }}
            className="block"
          />
        </div>
      </div>
    </div>
  )
}
