// 「设计变量」（方案 §5.2）：这个组件用到的设计变量，取值在运行时从 CSS 变量读出（深色外壳只覆盖 docs.*，
// 组件用到的变量取值不受影响）；颜色类带色块。
import { useEffect, useState } from 'react'
import { manifestAvailable, usedTokensFor } from '../../data/manifest.js'
import type { ManifestTokenRef } from '../../data/manifest.js'

const COLOR_VALUE = /^(#|rgb|hsl)/i

function TokenValueRow({ token }: { token: ManifestTokenRef }) {
  const [value, setValue] = useState('')
  useEffect(() => {
    setValue(getComputedStyle(document.documentElement).getPropertyValue(token.cssVar).trim())
  }, [token.cssVar])
  return (
    <tr>
      <td>
        <code className="docs-inline-code">{token.path}</code>
      </td>
      <td>{token.label}</td>
      <td>
        <span className="docs-token-value">
          {COLOR_VALUE.test(value) && <span className="docs-swatch" style={{ background: `var(${token.cssVar})` }} />}
          <code className="docs-inline-code">{value || `var(${token.cssVar})`}</code>
        </span>
      </td>
    </tr>
  )
}

export function TokensTable({ contractName }: { contractName: string }) {
  if (!manifestAvailable) {
    return (
      <p className="docs-text-body docs-fg-muted">
        尚未生成设计变量使用清单，请先运行 <code className="docs-inline-code">pnpm manifest</code>。
      </p>
    )
  }
  const tokens = usedTokensFor(contractName)
  if (!tokens || tokens.length === 0) return <p className="docs-text-body docs-fg-muted">未检测到用到的设计变量。</p>
  return (
    <div className="docs-table-wrap">
      <table className="docs-table">
        <thead>
          <tr>
            <th>变量</th>
            <th>中文名</th>
            <th>取值</th>
          </tr>
        </thead>
        <tbody>
          {tokens.map((token) => (
            <TokenValueRow key={token.path} token={token} />
          ))}
        </tbody>
      </table>
    </div>
  )
}
