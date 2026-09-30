// 单文件导出的查看器：顶部工具条（状态下拉、屏宽切换、楼层轮廓开关）+ 手机框里的 PageView。
// 屏宽默认跟随参考机型 layout.screen.width（设计负责人 2026-09-30 决定 D-7 起为 390，按钮文字取自设计变量）；另留一个「375」
// （viewer.screen-width-375）供与 ddds 组件示例对照——ddds 组件示例多按 375 宽写，ddds 查看器同样提供 375/390 两档。
// 页面本身的数据（config/registry/mocks/assets）来自构建时生成的虚拟模块，查看器只负责交互态。
import { useEffect, useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Button } from '@ddmc-ds/ui'
import { PageView } from '@ddmc-ds/page'
import type { Issue } from '@ddmc-ds/page'
import { assets, config, mocks, registry } from 'virtual:ddmc-page'

/** 'device'：参考机型，跟随 layout.screen.width；'375'：与 ddds 对照用的 375 宽（viewer.screen-width-375，见 viewer.css） */
type ScreenWidth = 'device' | '375'

/** 按钮文字：从页面上已经生效的设计变量读像素数（根节点上的取值，查看器切到 375 时只覆盖包着 PageView 的容器，不影响这里）。
 * 不 import values：token-lint 的 TL_VALUES 不许 apps 源码导入原始取值，而且会把整份取值打进每一页（实测每页多约 64 KB）；
 * 文档站 apps/docs/src/pages/pages/PagesOverview.tsx 读设备宽度也是这个做法。 */
function screenWidthLabel(cssVar: string): string {
  return String(Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue(cssVar)))
}

const content = { mocks, assetUrl: (path: string) => assets[path] }

/** `#state=<名>`：hash 只有这一种用途，直接整体当作 `state=` 的值读（需要时再 decode） */
function readStateFromHash(): string | undefined {
  const raw = window.location.hash.replace(/^#/, '')
  const match = /^state=(.*)$/.exec(raw)
  return match ? decodeURIComponent(match[1]) : undefined
}

function handleIssue(issue: Issue): void {
  // 导出前 export.ts 已经用同一套校验器跑过 validatePage，正常情况下这里不会被触发；
  // 保留一个可见的兜底，而不是静默吞掉运行时才暴露出来的问题（如未声明状态名等）。
  console.error(`[ddmc-export] ${issue.code} ${issue.path} ${issue.message}`)
}

export function Viewer() {
  const [stateName, setStateName] = useState<string | undefined>(() => readStateFromHash())
  const [screenWidth, setScreenWidth] = useState<ScreenWidth>('device')
  const [screenWidths] = useState<{ value: ScreenWidth; label: string }[]>(() => [
    { value: '375', label: screenWidthLabel('--viewer-screen-width-375') },
    { value: 'device', label: screenWidthLabel('--layout-screen-width') },
  ])
  const [showOutline, setShowOutline] = useState(false)

  useEffect(() => {
    const onHashChange = () => setStateName(readStateFromHash())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const handleStateChange = (next: string) => {
    window.location.hash = next ? `state=${encodeURIComponent(next)}` : ''
    setStateName(next || undefined)
  }

  const stateEntries = Object.entries(config.states ?? {})

  return (
    <div className="flex min-h-screen flex-col items-center gap-16 bg-page py-16">
      <div className="flex w-full flex-wrap items-center justify-center gap-24 bg-card px-16" style={{ height: vars.viewer.toolbarHeight }}>
        <label className="flex items-center gap-6 type-standard-12 text-secondary">
          状态
          <select
            className="rounded-8 border border-default bg-card px-9 py-4 type-standard-12 text-primary"
            value={stateName ?? ''}
            onChange={(e) => handleStateChange(e.target.value)}
          >
            <option value="">默认</option>
            {stateEntries.map(([name, state]) => (
              <option key={name} value={name}>
                {state.label}
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-center gap-6">
          <span className="type-standard-12 text-secondary">屏宽</span>
          {screenWidths.map(({ value, label }) => (
            <Button key={value} size="small" variant={screenWidth === value ? 'primary' : 'secondary'} onPress={() => setScreenWidth(value)}>
              {label}
            </Button>
          ))}
        </div>

        <Button size="small" variant={showOutline ? 'primary' : 'secondary'} onPress={() => setShowOutline((v) => !v)}>
          楼层轮廓
        </Button>
      </div>

      <div data-viewer-screen={screenWidth === '375' ? '375' : undefined} data-ddmc-outline={showOutline ? '' : undefined} className="shadow-level-2">
        <PageView config={config} registry={registry} content={content} state={stateName} onIssue={handleIssue} />
      </div>
    </div>
  )
}
