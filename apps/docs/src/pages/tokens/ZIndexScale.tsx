// 层级按数值从大到小展示，不使用柱高暗示数值比例。
import { zTokens } from '../../data/tokens.js'
import { TokenRow } from './TokenRow.js'

export function ZIndexScale() {
  const sorted = [...zTokens].sort((a, b) => (b.value as number) - (a.value as number))
  return (
    <div className="flex flex-col">
      {sorted.map((t) => (
        <TokenRow key={t.path} token={t} preview={null} />
      ))}
    </div>
  )
}
