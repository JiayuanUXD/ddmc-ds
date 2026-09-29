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
              {/* 内联 style 不经过 Vite 的 CSS 管线，没有 Lightning CSS 按构建目标补 -webkit- 前缀；Safari/iOS 18
                  之前只认 -webkit-backdrop-filter，而 Vite 默认构建目标包含 Safari/iOS 16.4，所以标准属性与前缀
                  属性同值双写（与 Keyboard 一致）。改成 CSS 规则时的前缀写法另有坑，见 toast.css 注释。 */}
              <div
                className="absolute inset-9 rounded-8 border border-default"
                style={{
                  backdropFilter: `blur(var(${t.cssVar}))`,
                  WebkitBackdropFilter: `blur(var(${t.cssVar}))`,
                }}
              />
            </div>
          }
        />
      ))}
    </div>
  )
}
