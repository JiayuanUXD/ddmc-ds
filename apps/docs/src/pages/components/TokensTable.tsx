// 「设计变量」（方案 §5.2）：这个组件用到的设计变量，取值在运行时从外壳 <html> 上的 CSS 变量读出；颜色类带色块。
// 外壳写的 <html data-theme> 同样决定组件变量的取值（组件暗黑模式 D1 起 tokens.css 的组件与语义深色块按 [data-theme="dark"] 生效）：
// 深色外壳里读到的是夜间值，所以外壳切换深浅色后要重新读一次（D5）。
import { useEffect, useState } from 'react'
import { usedTokensIn, useManifest } from '../../data/manifest.js'
import type { ManifestTokenRef } from '../../data/manifest.js'
import { useDocsTheme } from '../../theme/useDocsTheme.js'

const COLOR_VALUE = /^(#|rgb|hsl)/i

function TokenValueRow({ token }: { token: ManifestTokenRef }) {
  const [value, setValue] = useState('')
  // 外壳切换深浅色后重新读一次（组件暗黑模式 D5）：色块用 var() 画、跟着主题变，取值文字原来只在挂载时读一次，切换后与色块对不上
  const theme = useDocsTheme()
  useEffect(() => {
    setValue(getComputedStyle(document.documentElement).getPropertyValue(token.cssVar).trim())
  }, [token.cssVar, theme])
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
  const manifest = useManifest()
  if (!manifest) return <p className="docs-text-body docs-fg-muted">加载中…</p>
  if (!manifest.available) {
    return (
      <p className="docs-text-body docs-fg-muted">
        尚未生成设计变量使用清单，请先运行 <code className="docs-inline-code">pnpm manifest</code>。
      </p>
    )
  }
  const tokens = usedTokensIn(manifest.entries, contractName)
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
