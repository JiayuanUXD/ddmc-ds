// 路由 `/tokens/:category`：颜色/文字/间距/圆角/阴影五个类别，按 category 分发给对应子页。
import { useParams } from 'react-router'
import { ColorPalette } from './ColorPalette.js'
import { RadiusShadow } from './RadiusShadow.js'
import { SpacingScale } from './SpacingScale.js'
import { TypeScale } from './TypeScale.js'

const CATEGORY_LABELS: Record<string, string> = {
  color: '颜色',
  typography: '文字',
  spacing: '间距',
  radius: '圆角',
  shadow: '阴影',
}

export function TokensPage() {
  const { category } = useParams<{ category: string }>()
  const label = category ? CATEGORY_LABELS[category] : undefined

  return (
    <div>
      <h1 className="mb-24 type-header-24 text-primary">设计变量 · {label ?? '未知类别'}</h1>
      {category === 'color' && <ColorPalette />}
      {category === 'typography' && <TypeScale />}
      {category === 'spacing' && <SpacingScale />}
      {(category === 'radius' || category === 'shadow') && <RadiusShadow category={category} />}
      {!label && <p className="type-standard-14 text-secondary">未找到「{category}」这个设计变量类别。</p>}
    </div>
  )
}
