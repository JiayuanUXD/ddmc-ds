// 单文件导出的查看器：顶部工具条（状态下拉、375/390 屏宽、楼层轮廓开关）+ 手机框里的 PageView。
// 页面本身的数据（config/registry/mocks/assets）来自构建时生成的虚拟模块，查看器只负责交互态。
import { useEffect, useState } from 'react'
import { vars } from '@ddmc-ds/tokens'
import { Button } from '@ddmc-ds/ui'
import { PageView } from '@ddmc-ds/page'
import type { Issue } from '@ddmc-ds/page'
import { assets, config, mocks, registry } from 'virtual:ddmc-page'

type ScreenWidth = '375' | '390'
const SCREEN_WIDTHS: ScreenWidth[] = ['375', '390']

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
  const [screenWidth, setScreenWidth] = useState<ScreenWidth>('375')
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
          {SCREEN_WIDTHS.map((width) => (
            <Button key={width} size="small" variant={screenWidth === width ? 'primary' : 'secondary'} onPress={() => setScreenWidth(width)}>
              {width}
            </Button>
          ))}
        </div>

        <Button size="small" variant={showOutline ? 'primary' : 'secondary'} onPress={() => setShowOutline((v) => !v)}>
          楼层轮廓
        </Button>
      </div>

      <div data-viewer-screen={screenWidth} data-ddmc-outline={showOutline ? '' : undefined} className="shadow-level-2">
        <PageView config={config} registry={registry} content={content} state={stateName} onIssue={handleIssue} />
      </div>
    </div>
  )
}
