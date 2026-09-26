// 模糊：`blur.*`（目前只有 blur.glass 毛玻璃一档）。演示用渐变色块打底，上面盖一层应用了这个模糊值
// 的毛玻璃面板——纯色背景上看不出模糊效果，必须是有图案/渐变的背景才能直观看到"变糊了"。
import { blurTokens, gradientTokens } from '../../data/tokens.js'
import { TokenRow } from './TokenRow.js'

const BACKDROP_GRADIENT = gradientTokens.find((t) => t.path === 'gradient.brand')

export function BlurScale() {
  return (
    <div className="flex flex-col">
      {blurTokens.map((t) => (
        <TokenRow
          key={t.path}
          token={t}
          preview={
            <div
              className="relative h-72 w-72 overflow-hidden rounded-12"
              style={{ background: BACKDROP_GRADIENT ? `var(${BACKDROP_GRADIENT.cssVar})` : undefined }}
            >
              <div
                className="absolute inset-9 rounded-8 border border-default"
                style={{ backdropFilter: `blur(var(${t.cssVar}))` }}
              />
            </div>
          }
        />
      ))}
    </div>
  )
}
