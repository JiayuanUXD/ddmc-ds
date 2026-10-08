// 文字样式阶梯：`text.*` 语义组合样式（header/paragraph/price/standard/strike）。每一档用它自己的
// 样式渐染一行示例文字——`font: var(--text-xxx)` 直接引用 tokens.css 里的组合变量，不展开成字面量。
//
// 字间距（阶段 2 任务 7 需求 1「文字（样张含字间距）」）：CSS 的 `font` 简写装不下 letter-spacing，
// 带这个字段的变量在构建期额外输出了一条 `<cssVar>-letter-spacing` CSS 变量（见
// packages/tokens/scripts/build.ts），这里额外应用它。语义层 `text.*` 阶梯目前还没有任何一条带
// 字间距，单独开一节「字间距示例」展示确实带这个字段的变量（目前都是组件层样式），证明字间距
// 渐染链路本身是通的；一旦语义层阶梯补上带字间距的档位，会同时出现在下面的主阶梯列表和这一节里，
// 不需要改代码。
//
// 原始值（阶段 2 任务 7 修复轮 1，重要项 1，ruling P2-R7）：`font.*`（41 条：字族 family、行高
// line-height、字号 size、字重 weight）——上面的语义组合样式就是拼装这些原始值得到的，此前这
// 41 条在任何类别页/搜索里都找不到（哪怕是文档站自己 repro 用的例子：搜「字号」应该能找到
// font.size.12，改动前完全搜不到）。按标签的「组·」前缀分组（字族/行高/字号/字重），与颜色页
// 语义色/原始色板的分组方式（ColorPalette.tsx）用同一份 groupByLabelPrefix。
import type { TokenEntry, TypographyValue } from '../../data/tokens.js'
import { fontTokens, groupByLabelPrefix, letterSpacingTypographyTokens, pxValue, typographyTokens } from '../../data/tokens.js'
import { DocsHeading } from '../../layout/DocsHeading.js'
import { TokenRow } from './TokenRow.js'

function SamplePreview({ token }: { token: TokenEntry }) {
  const value = token.value as TypographyValue
  return (
    <div
      className="docs-fg"
      style={{
        font: `var(${token.cssVar})`,
        letterSpacing: value.letterSpacing ? `var(${token.cssVar}-letter-spacing)` : undefined,
      }}
    >
      叮咚设计系统 Aa 123
    </div>
  )
}

// 原始值预览要用到的两个基准原始值：字号预览需要一个固定字族才看得出字形，字族/字重预览需要
// 一个固定字号才有可读的展示尺寸——两个都从 fontTokens 自己里取，不新写死任何变量名字符串。
const BASE_FAMILY = fontTokens.find((t) => t.path === 'font.family.base')
const BASE_SIZE = fontTokens.find((t) => t.path === 'font.size.16')

function FontFamilyPreview({ token }: { token: TokenEntry }) {
  return (
    <span className="docs-fg" style={{ fontFamily: `var(${token.cssVar})`, fontSize: BASE_SIZE ? `var(${BASE_SIZE.cssVar})` : undefined }}>
      叮咚 Aa 123
    </span>
  )
}

function FontSizePreview({ token }: { token: TokenEntry }) {
  return (
    <span className="docs-fg" style={{ fontFamily: BASE_FAMILY ? `var(${BASE_FAMILY.cssVar})` : undefined, fontSize: `var(${token.cssVar})` }}>
      Aa
    </span>
  )
}

function FontLineHeightPreview({ token }: { token: TokenEntry }) {
  return <div className="w-16 rounded-4 docs-bg-accent" style={{ height: `var(${token.cssVar})` }} />
}

function FontWeightPreview({ token }: { token: TokenEntry }) {
  return (
    <span
      className="docs-fg"
      style={{
        fontFamily: BASE_FAMILY ? `var(${BASE_FAMILY.cssVar})` : undefined,
        fontSize: BASE_SIZE ? `var(${BASE_SIZE.cssVar})` : undefined,
        fontWeight: `var(${token.cssVar})`,
      }}
    >
      叮咚 Aa
    </span>
  )
}

/** 「原始值」一节四个分组各自的预览与排序：字族/字重按原始顺序（都只有个数位数，不需要排序），
 * 行高/字号是像素值，按数值从小到大排（与间距/尺寸阶梯一致的排序习惯）。 */
function FontPrimitiveGroup({ group, tokens }: { group: string; tokens: TokenEntry[] }) {
  const sorted = group === '行高' || group === '字号' ? [...tokens].sort((a, b) => pxValue(a.value) - pxValue(b.value)) : tokens
  // JSX 把小写开头的标签名当成原生 DOM 元素——组件引用要存进大写开头的变量才会被当成组件渐染。
  const Preview = group === '字族' ? FontFamilyPreview : group === '字号' ? FontSizePreview : group === '行高' ? FontLineHeightPreview : FontWeightPreview
  return (
    <div>
      <div className="mb-4 type-standard-12 docs-fg-subtle">{group}</div>
      <div className="flex flex-col">
        {sorted.map((t) => (
          <TokenRow key={t.path} token={t} preview={<Preview token={t} />} />
        ))}
      </div>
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
          <DocsHeading level={2} className="mb-16 type-header-18 docs-fg">字间距示例</DocsHeading>
          <p className="mb-16 type-standard-12 docs-fg-subtle">目前带字间距字段的都是组件层文字样式，语义层阶梯暂无。</p>
          <div className="flex flex-col">
            {letterSpacingTypographyTokens.map((t) => (
              <TokenRow key={t.path} token={t} preview={<SamplePreview token={t} />} />
            ))}
          </div>
        </section>
      )}
      <section>
        <DocsHeading level={2} className="mb-16 type-header-18 docs-fg">原始值</DocsHeading>
        <p className="mb-16 type-standard-12 docs-fg-subtle">语义组合文字样式在实现里引用这些原始值；业务代码不应直接使用原始值。</p>
        <div className="flex flex-col gap-16">
          {groupByLabelPrefix(fontTokens).map(([group, tokens]) => (
            <FontPrimitiveGroup key={group} group={group} tokens={tokens} />
          ))}
        </div>
      </section>
    </div>
  )
}
