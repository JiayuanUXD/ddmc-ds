// 色板：语义色在前（组件实际消费的值），原始色板在后（语义色引用的底层取值，供对照）。
// 原始色板需要直接引用 primitives.css 里的原始变量——这正是 TL_PRIMITIVE 在
// apps/docs/src/pages/tokens/** 豁免的原因（全局规则里其它目录禁止组件直接用原始值）。
import '@ddmc-ds/tokens/primitives.css'
import type { TokenEntry } from '../../data/tokens.js'
import { colorTokens } from '../../data/tokens.js'

/** 按标签的「组·」前缀分组（如「背景·品牌」→ 组名「背景」），组名天然是中文，不需要另建英文→中文映射表 */
function groupByLabelPrefix(tokens: TokenEntry[]): [string, TokenEntry[]][] {
  const groups = new Map<string, TokenEntry[]>()
  for (const t of tokens) {
    const key = t.label.split('·')[0]!
    const list = groups.get(key) ?? []
    list.push(t)
    groups.set(key, list)
  }
  return [...groups.entries()]
}

function Swatch({ token }: { token: TokenEntry }) {
  return (
    <div className="flex w-72 flex-col gap-6">
      <div className="h-44 w-44 rounded-12 border border-default" style={{ background: `var(${token.cssVar})` }} />
      <div className="type-standard-12 text-primary">{token.label}</div>
      <div className="break-all type-standard-11 text-tertiary">{token.path}</div>
      {token.provisional && <span className="w-fit rounded-4 bg-status-warning px-6 py-1 type-standard-11 text-inverse">暂定</span>}
    </div>
  )
}

function ColorGroups({ tokens }: { tokens: TokenEntry[] }) {
  return (
    <div className="flex flex-col gap-24">
      {groupByLabelPrefix(tokens).map(([group, list]) => (
        <div key={group}>
          <div className="mb-12 type-standard-12 text-tertiary">{group}</div>
          <div className="flex flex-wrap gap-16">
            {list.map((t) => (
              <Swatch key={t.path} token={t} />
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
        <h2 className="mb-16 type-header-18 text-primary">语义色</h2>
        <ColorGroups tokens={semantic} />
      </section>
      <section>
        <h2 className="mb-16 type-header-18 text-primary">原始色板</h2>
        <p className="mb-16 type-standard-12 text-tertiary">语义色在实现里引用这些原始值；业务代码不应直接使用原始色板。</p>
        <ColorGroups tokens={primitive} />
      </section>
    </div>
  )
}
