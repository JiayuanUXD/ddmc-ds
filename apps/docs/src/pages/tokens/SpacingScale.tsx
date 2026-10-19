// 间距阶梯：`space.*`（数字阶梯 0-72，加 card.padding/page.gutter 两个具名值）。按实际像素值从小到大
// 排序展示，一条横条的宽度就是这个变量本身的值，直观对比阶梯间的大小关系。
//
// 底层 dimension.* 继续保留，页面只展示语义间距，避免重复。
import { pxValue, spacingTokens } from '../../data/tokens.js'
import { TokenRow } from './TokenRow.js'

export function SpacingScale() {
  const sorted = [...spacingTokens].sort((a, b) => pxValue(a.value) - pxValue(b.value))
  return (
    <div className="flex flex-col gap-32">
      <div className="flex flex-col">
        {sorted.map((t) => (
          <TokenRow key={t.path} token={t} preview={<div className="h-16 rounded-4 docs-bg-accent" style={{ width: `var(${t.cssVar})` }} />} />
        ))}
      </div>
    </div>
  )
}
