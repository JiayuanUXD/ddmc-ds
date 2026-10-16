// 透明度：`opacity.*`（禁用/遮罩/按压）。色块套用这个透明度，叠在卡片背景上——品牌色本身饱和度高，
// 透明度差异在它上面比在中性色上更容易看出来。遮罩单独以黑色演示实际用途。
import '@ddmc-ds/tokens/primitives.css'
import { opacityTokens } from '../../data/tokens.js'
import { TokenRow } from './TokenRow.js'

export function OpacityScale() {
  const sorted = [...opacityTokens].sort((a, b) => Number(a.path === 'opacity.mask') - Number(b.path === 'opacity.mask'))
  return (
    <div className="flex flex-col">
      {sorted.map((t) => (
        <TokenRow
          key={t.path}
          token={t}
          preview={
            <div
              className="h-44 w-44 rounded-12 docs-bg-accent"
              style={{
                backgroundColor: t.path === 'opacity.mask' ? 'var(--color-neutral-1000)' : undefined,
                opacity: `var(${t.cssVar})`,
              }}
            />
          }
        />
      ))}
    </div>
  )
}
