// 文字样式阶梯：`text.*` 语义组合样式（header/paragraph/price/standard/strike）。每一档用它自己的
// 样式渐染一行示例文字——`font: var(--text-xxx)` 直接引用 tokens.css 里的组合变量，不展开成字面量。
//
// 字间距（阶段 2 任务 7 需求 1「文字（样张含字间距）」）：CSS 的 `font` 简写装不下 letter-spacing，
// 带这个字段的变量在构建期额外输出了一条 `<cssVar>-letter-spacing` CSS 变量（见
// packages/tokens/scripts/build.ts），这里额外应用它。语义层 `text.*` 阶梯目前还没有任何一条带
// 字间距，单独开一节「字间距示例」展示确实带这个字段的变量（目前都是组件层样式），证明字间距
// 渐染链路本身是通的；一旦语义层阶梯补上带字间距的档位，会同时出现在下面的主阶梯列表和这一节里，
// 不需要改代码。
import type { TokenEntry, TypographyValue } from '../../data/tokens.js'
import { letterSpacingTypographyTokens, typographyTokens } from '../../data/tokens.js'
import { TokenRow } from './TokenRow.js'

function SamplePreview({ token }: { token: TokenEntry }) {
  const value = token.value as TypographyValue
  return (
    <div
      className="text-primary"
      style={{
        font: `var(${token.cssVar})`,
        letterSpacing: value.letterSpacing ? `var(${token.cssVar}-letter-spacing)` : undefined,
      }}
    >
      叮咚设计系统 Aa 123
    </div>
  )
}

export function TypeScale() {
  return (
    <div className="flex flex-col gap-32">
      <div className="flex flex-col">
        {typographyTokens.map((t) => (
          <TokenRow key={t.path} token={t} preview={<SamplePreview token={t} />} />
        ))}
      </div>
      {letterSpacingTypographyTokens.length > 0 && (
        <section>
          <h2 className="mb-16 type-header-18 text-primary">字间距示例</h2>
          <p className="mb-16 type-standard-12 text-tertiary">目前带字间距字段的都是组件层文字样式，语义层阶梯暂无。</p>
          <div className="flex flex-col">
            {letterSpacingTypographyTokens.map((t) => (
              <TokenRow key={t.path} token={t} preview={<SamplePreview token={t} />} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
