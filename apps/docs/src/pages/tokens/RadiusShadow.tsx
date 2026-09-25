// 圆角与阴影阶梯：`radius.*`/`shadow.*`，一个组件覆盖两个类别（按 category 切换），因为两者都是
// 「小样本、直接画出示例形状」的同一种展示方式。
import type { TokenEntry } from '../../data/tokens.js'
import { radiusTokens, shadowTokens } from '../../data/tokens.js'

function ProvisionalBadge({ token }: { token: TokenEntry }) {
  if (!token.provisional) return null
  return <span className="w-fit rounded-4 bg-status-warning px-6 py-2 type-standard-11 text-inverse">暂定</span>
}

function RadiusItem({ token }: { token: TokenEntry }) {
  return (
    <div className="flex w-72 flex-col items-center gap-6">
      <div className="h-44 w-44 border border-default bg-card" style={{ borderRadius: `var(${token.cssVar})` }} />
      <div className="type-standard-11 text-tertiary">{token.label}</div>
      <ProvisionalBadge token={token} />
    </div>
  )
}

// fix round 1 item 4：`radius.smoothing` 是超椭圆平滑度系数（type: number，值 0.6，没有单位），
// 不是边框圆角像素值——塞进 borderRadius 会被浏览器当无效值直接忽略（渲染成直角方块，看不出任何
// 意义）。圆角阶梯只把 `type === 'dimension'` 的条目画成形状，其余非尺寸值单独列成数值行。
function RadiusValueRow({ token }: { token: TokenEntry }) {
  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-16 border-b border-subtle py-12">
      <div>
        <div className="type-standard-12 text-primary">{token.label}</div>
        <div className="type-standard-11 text-tertiary">
          {token.path} · {String(token.value)} · 数值型，超椭圆平滑度系数，不是边框圆角像素值
        </div>
      </div>
      <ProvisionalBadge token={token} />
    </div>
  )
}

function ShadowItem({ token }: { token: TokenEntry }) {
  return (
    <div className="flex flex-col items-center gap-12 p-24">
      <div className="h-72 w-72 rounded-12 bg-card" style={{ boxShadow: `var(${token.cssVar})` }} />
      <div className="type-standard-11 text-tertiary">{token.label}</div>
      <ProvisionalBadge token={token} />
    </div>
  )
}

export interface RadiusShadowProps {
  category: 'radius' | 'shadow'
}

export function RadiusShadow({ category }: RadiusShadowProps) {
  if (category === 'shadow') {
    return (
      <div className="flex flex-wrap gap-16 bg-page">
        {shadowTokens.map((t) => (
          <ShadowItem key={t.path} token={t} />
        ))}
      </div>
    )
  }
  const shapeTokens = radiusTokens.filter((t) => t.type === 'dimension')
  const valueTokens = radiusTokens.filter((t) => t.type !== 'dimension')
  return (
    <div className="flex flex-col gap-24">
      <div className="flex flex-wrap gap-16">
        {shapeTokens.map((t) => (
          <RadiusItem key={t.path} token={t} />
        ))}
      </div>
      {valueTokens.length > 0 && (
        <div className="flex flex-col">
          {valueTokens.map((t) => (
            <RadiusValueRow key={t.path} token={t} />
          ))}
        </div>
      )}
    </div>
  )
}
