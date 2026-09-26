// 圆角与阴影阶梯：`radius.*`/`shadow.*`，一个组件覆盖两个类别（按 category 切换），因为两者都是
// 「小样本、直接画出示例形状」的同一种展示方式。
import { pxValue, radiusTokens, shadowTokens } from '../../data/tokens.js'
import { TokenRow } from './TokenRow.js'

// fix round 1 item 4：`radius.smoothing` 是超椭圆平滑度系数（type: number，值 0.6，没有单位），
// 不是边框圆角像素值——塞进 borderRadius 会被浏览器当无效值直接忽略（渲染成直角方块，看不出任何
// 意义）。圆角阶梯只把 `type === 'dimension'` 的条目画成形状，其余非尺寸值单独列成数值行，附一句
// 说明防止被误当成像素值使用。
const SMOOTHING_NOTE = '数值型，超椭圆平滑度系数，不是边框圆角像素值'

export interface RadiusShadowProps {
  category: 'radius' | 'shadow'
}

export function RadiusShadow({ category }: RadiusShadowProps) {
  if (category === 'shadow') {
    return (
      <div className="flex flex-col">
        {shadowTokens.map((t) => (
          <TokenRow key={t.path} token={t} preview={<div className="h-44 w-44 rounded-12 bg-card" style={{ boxShadow: `var(${t.cssVar})` }} />} />
        ))}
      </div>
    )
  }

  const shapeTokens = [...radiusTokens.filter((t) => t.type === 'dimension')].sort((a, b) => pxValue(a.value) - pxValue(b.value))
  const valueTokens = radiusTokens.filter((t) => t.type !== 'dimension')

  return (
    <div className="flex flex-col">
      {shapeTokens.map((t) => (
        <TokenRow key={t.path} token={t} preview={<div className="h-44 w-44 border border-default bg-card" style={{ borderRadius: `var(${t.cssVar})` }} />} />
      ))}
      {valueTokens.map((t) => (
        <TokenRow key={t.path} token={t} preview={<div className="h-44 w-44" />} note={SMOOTHING_NOTE} />
      ))}
    </div>
  )
}
