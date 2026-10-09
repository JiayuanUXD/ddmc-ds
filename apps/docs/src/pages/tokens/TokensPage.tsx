// 路由 `/tokens/:category`：设计变量栏目十一个类别（颜色/文字/间距/尺寸/圆角/阴影/透明度/层级/
// 模糊/动效/版式）按 category 分发给对应子页，外加「普查与覆盖」（category: 'coverage'）。原来还有
// 「组件值」（category: 'component'，阶段 2 任务 7 修复轮 1 新增），2026-10-09 舍弃——组件值在各组件页的
// 「设计变量」一节与使用规则里，旧地址 /tokens/component 在这里替换跳转到组件总览（见 RETIRED_CATEGORY_REDIRECTS）。顶部常驻一个全局搜索框
// （TokenSearch，需求 3）：输入非空时，页面主体换成跨全部类别的搜索结果（TokenSearchResults），
// 而不是当前类别的内容；普查与覆盖页不参与搜索（它展示的不是逐条设计变量，搜索框对它没有意义）。
import { useState } from 'react'
import { Navigate, useParams } from 'react-router'
import { acceptedExceptions, latestCoverage } from '../../data/coverage.js'
import { TOKEN_CATEGORY_LABELS } from '../../data/token-categories.js'
import { BlurScale } from './BlurScale.js'
import { ColorPalette } from './ColorPalette.js'
import { CoveragePage } from './CoveragePage.js'
import { LayoutScale } from './LayoutScale.js'
import { MotionScale } from './MotionScale.js'
import { OpacityScale } from './OpacityScale.js'
import { RadiusShadow } from './RadiusShadow.js'
import { SizeScale } from './SizeScale.js'
import { SpacingScale } from './SpacingScale.js'
import { TokenSearch, TokenSearchResults } from './TokenSearch.js'
import { TypeScale } from './TypeScale.js'
import { ZIndexScale } from './ZIndexScale.js'

// 页面标题下的导语（最终评审 M4：与别的栏目一样，一级标题用 docs-text-h1，下面接一句 docs-page-lead 导语）
const TOKENS_LEAD = '设计变量是全部颜色、字号、间距、圆角等取值的唯一来源，这里按类别列出每一项的路径、中文名与取值；只服务某一个组件的组件值列在各组件页的「设计变量」一节。'
const COVERAGE_LEAD = '普查到的取值里，有多少已经有对应的设计变量：总覆盖率、分类覆盖率、未覆盖的取值与已登记的例外。'

/** 已舍弃的类别 → 替换跳转的去处。「组件值」页（/tokens/component）2026-10-09 舍弃（设计负责人同意：与各组件页的「设计变量」一节
 * 重复），旧地址可能还在书签、聊天记录里，跳到组件总览，不显示「未知类别」。跳转写在这个按需加载的页面里、不在 App.tsx 的路由表里：
 * 写成一条路由会让首屏入口多 74 字节（实测），首屏入口不能比删页之前大；代价是打开旧地址时先下载这一页的 chunk 再跳走。 */
const RETIRED_CATEGORY_REDIRECTS: Record<string, string> = { component: '/components' }

/** 用地址里的类别名查表：只认表自己的键（Object.hasOwn）。直接 `table[category]` 会顺着原型链查到 constructor、toString 这类
 * 函数——标题变成「设计变量 · 」、跳转表拿函数当跳转地址，正文一片空白（评审 Minor 3，2026-10-09） */
function ownEntry(table: Record<string, string>, key: string | undefined): string | undefined {
  return key !== undefined && Object.hasOwn(table, key) ? table[key] : undefined
}

export function TokensPage() {
  const { category } = useParams<{ category: string }>()
  const [query, setQuery] = useState('')
  const label = ownEntry(TOKEN_CATEGORY_LABELS, category)
  const isCoverage = category === 'coverage'
  const trimmedQuery = query.trim()

  const retiredTo = ownEntry(RETIRED_CATEGORY_REDIRECTS, category)
  if (retiredTo) return <Navigate replace to={retiredTo} />

  return (
    <div className="flex flex-col gap-24">
      <header>
        <div className="flex flex-wrap items-center justify-between gap-16">
          <h1 className="docs-text-h1 docs-fg">设计变量 · {label ?? '未知类别'}</h1>
          {!isCoverage && <TokenSearch query={query} onQueryChange={setQuery} />}
        </div>
        {label && <p className="docs-page-lead docs-text-body docs-fg-muted">{isCoverage ? COVERAGE_LEAD : TOKENS_LEAD}</p>}
      </header>

      {!isCoverage && trimmedQuery ? (
        <TokenSearchResults query={trimmedQuery} />
      ) : (
        <>
          {category === 'color' && <ColorPalette />}
          {category === 'typography' && <TypeScale />}
          {category === 'spacing' && <SpacingScale />}
          {category === 'size' && <SizeScale />}
          {category === 'radius' && <RadiusShadow category="radius" />}
          {category === 'shadow' && <RadiusShadow category="shadow" />}
          {category === 'opacity' && <OpacityScale />}
          {category === 'z' && <ZIndexScale />}
          {category === 'blur' && <BlurScale />}
          {category === 'motion' && <MotionScale />}
          {category === 'layout' && <LayoutScale />}
          {category === 'coverage' && <CoveragePage report={latestCoverage} exceptions={acceptedExceptions} />}
          {!label && <p className="type-standard-14 docs-fg-muted">未找到「{category}」这个设计变量类别。</p>}
        </>
      )}
    </div>
  )
}
