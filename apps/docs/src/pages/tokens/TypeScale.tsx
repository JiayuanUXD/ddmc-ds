// 文字样式阶梯：`text.*` 语义组合样式（header/paragraph/price/standard/strike）。每一档用它自己的
// 样式渲染一行示例文字——`font: var(--text-xxx)` 直接引用 tokens.css 里的组合变量，不展开成字面量。
import type { TokenEntry, TypographyValue } from '../../data/tokens.js'
import { typographyTokens } from '../../data/tokens.js'

function Row({ token }: { token: TokenEntry }) {
  const value = token.value as TypographyValue
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-16 border-b border-subtle py-16">
      <div>
        <div className="type-standard-12 text-primary">{token.label}</div>
        <div className="type-standard-11 text-tertiary">
          {token.path} · {value.fontSize}/{value.lineHeight} · 字重 {value.fontWeight}
        </div>
        {token.provisional && <span className="mt-4 inline-block w-fit rounded-4 bg-status-warning px-6 py-2 type-standard-11 text-inverse">暂定</span>}
      </div>
      <div className="text-primary" style={{ font: `var(${token.cssVar})` }}>
        叮咚设计系统 Aa 123
      </div>
    </div>
  )
}

export function TypeScale() {
  return (
    <div className="flex flex-col">
      {typographyTokens.map((t) => (
        <Row key={t.path} token={t} />
      ))}
    </div>
  )
}
