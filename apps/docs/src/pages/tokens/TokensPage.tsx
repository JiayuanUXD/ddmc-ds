// 路由 `/tokens/:category`：设计变量栏目十一个类别（颜色/文字/间距/尺寸/圆角/阴影/透明度/层级/
// 模糊/动效/版式）+「组件值」（category: 'component'，阶段 2 任务 7 修复轮 1 新增）按 category
// 分发给对应子页，外加「普查与覆盖」（category: 'coverage'）。顶部常驻一个全局搜索框
// （TokenSearch，需求 3）：输入非空时，页面主体换成跨全部类别的搜索结果（TokenSearchResults），
// 而不是当前类别的内容；普查与覆盖页不参与搜索（它展示的不是逐条设计变量，搜索框对它没有意义）。
import { useState } from 'react'
import { useParams } from 'react-router'
import { acceptedExceptions, latestCoverage } from '../../data/coverage.js'
import { TOKEN_CATEGORY_LABELS } from '../../data/token-categories.js'
import { BlurScale } from './BlurScale.js'
import { ColorPalette } from './ColorPalette.js'
import { ComponentTokens } from './ComponentTokens.js'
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

export function TokensPage() {
  const { category } = useParams<{ category: string }>()
  const [query, setQuery] = useState('')
  const label = category ? TOKEN_CATEGORY_LABELS[category] : undefined
  const isCoverage = category === 'coverage'
  const trimmedQuery = query.trim()

  return (
    <div className="flex flex-col gap-24">
      <div className="flex flex-wrap items-center justify-between gap-16">
        <h1 className="type-header-24 text-primary">设计变量 · {label ?? '未知类别'}</h1>
        {!isCoverage && <TokenSearch query={query} onQueryChange={setQuery} />}
      </div>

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
          {category === 'component' && <ComponentTokens />}
          {category === 'coverage' && <CoveragePage report={latestCoverage} exceptions={acceptedExceptions} />}
          {!label && <p className="type-standard-14 text-secondary">未找到「{category}」这个设计变量类别。</p>}
        </>
      )}
    </div>
  )
}
