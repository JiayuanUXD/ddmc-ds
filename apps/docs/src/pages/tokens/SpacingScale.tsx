// 间距阶梯：`space.*`（数字阶梯 0-72，加 card.padding/page.gutter 两个具名值）。按实际像素值从小到大
// 排序展示，一条横条的宽度就是这个变量本身的值，直观对比阶梯间的大小关系。
import type { TokenEntry } from '../../data/tokens.js'
import { spacingTokens } from '../../data/tokens.js'

function pxValue(value: unknown): number {
  const n = Number.parseFloat(String(value))
  return Number.isNaN(n) ? 0 : n
}

function Row({ token }: { token: TokenEntry }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-16 border-b border-subtle py-12">
      <div>
        <div className="type-standard-12 text-primary">{token.label}</div>
        <div className="type-standard-11 text-tertiary">
          {token.path} · {String(token.value)}
        </div>
        {token.provisional && <span className="mt-4 inline-block w-fit rounded-4 bg-status-warning px-6 py-2 type-standard-11 text-inverse">暂定</span>}
      </div>
      <div className="h-16 rounded-4 bg-brand" style={{ width: `var(${token.cssVar})` }} />
    </div>
  )
}

export function SpacingScale() {
  const sorted = [...spacingTokens].sort((a, b) => pxValue(a.value) - pxValue(b.value))
  return (
    <div className="flex flex-col">
      {sorted.map((t) => (
        <Row key={t.path} token={t} />
      ))}
    </div>
  )
}
