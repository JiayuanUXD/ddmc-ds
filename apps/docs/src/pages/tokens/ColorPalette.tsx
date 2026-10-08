// 色板：语义色在前（组件实际消费的值），原始色板在后（语义色引用的底层取值，供对照），渐变
// 单独一节跟色板并列（阶段 2 任务 7 需求 1：颜色类别页覆盖"原始色板 + 语义分组 + 渐变"）。
// 原始色板需要直接引用 primitives.css 里的原始变量——这正是 TL_PRIMITIVE 在
// apps/docs/src/pages/tokens/** 豁免的原因（全局规则里其它目录禁止组件直接用原始值）。
import '@ddmc-ds/tokens/primitives.css'
import type { TokenEntry } from '../../data/tokens.js'
import { colorTokens, gradientTokens, groupByLabelPrefix } from '../../data/tokens.js'
import { DocsHeading } from '../../layout/DocsHeading.js'
import { TokenRow } from './TokenRow.js'

function ColorSwatch({ token }: { token: TokenEntry }) {
  return <div className="h-44 w-44 rounded-12 border docs-border" style={{ background: `var(${token.cssVar})` }} />
}

function ColorGroups({ tokens }: { tokens: TokenEntry[] }) {
  return (
    <div className="flex flex-col gap-16">
      {groupByLabelPrefix(tokens).map(([group, list]) => (
        <div key={group}>
          <div className="mb-4 type-standard-12 docs-fg-subtle">{group}</div>
          <div className="flex flex-col">
            {list.map((t) => (
              <TokenRow key={t.path} token={t} preview={<ColorSwatch token={t} />} />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export function ColorPalette() {
  const semantic = colorTokens.filter((t) => t.tier === 'semantic')
  const primitive = colorTokens.filter((t) => t.tier === 'primitive')

  return (
    <div className="flex flex-col gap-32">
      <section>
        <DocsHeading level={2} className="mb-16 type-header-18 docs-fg">语义色</DocsHeading>
        <ColorGroups tokens={semantic} />
      </section>
      <section>
        <DocsHeading level={2} className="mb-16 type-header-18 docs-fg">渐变</DocsHeading>
        <div className="flex flex-col">
          {gradientTokens.map((t) => (
            <TokenRow key={t.path} token={t} preview={<ColorSwatch token={t} />} />
          ))}
        </div>
      </section>
      <section>
        <DocsHeading level={2} className="mb-16 type-header-18 docs-fg">原始色板</DocsHeading>
        <p className="mb-16 type-standard-12 docs-fg-subtle">语义色在实现里引用这些原始值；业务代码不应直接使用原始色板。</p>
        <ColorGroups tokens={primitive} />
      </section>
    </div>
  )
}
