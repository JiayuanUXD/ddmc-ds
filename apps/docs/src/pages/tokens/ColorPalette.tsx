// 色板：语义色在前（组件实际消费的值），原始色板在后（语义色引用的底层取值，供对照），渐变
// 单独一节跟色板并列（阶段 2 任务 7 需求 1：颜色类别页覆盖"原始色板 + 语义分组 + 渐变"）。
// 原始色板需要直接引用 primitives.css 里的原始变量——这正是 TL_PRIMITIVE 在
// apps/docs/src/pages/tokens/** 豁免的原因（全局规则里其它目录禁止组件直接用原始值）。
import '@ddmc-ds/tokens/primitives.css'
import type { TokenEntry } from '../../data/tokens.js'
import { colorTokens, gradientTokens, groupByLabelPrefix } from '../../data/tokens.js'
import { DocsHeading } from '../../layout/DocsHeading.js'
import { TokenGroup } from './TokenGroup.js'
import { TokenRow } from './TokenRow.js'

function ColorSwatch({ token }: { token: TokenEntry }) {
  return <div className="h-44 w-44 rounded-12 border docs-border" style={{ background: `var(${token.cssVar})` }} />
}

// 按实际亮度排序；半透明原始色以统一白底合成，避免顺序随文档站主题变化。
function colorLightness(token: TokenEntry): number {
  const value = String(token.value)
  const channels = value.startsWith('#')
    ? [1, 3, 5].map((start) => Number.parseInt(value.slice(start, start + 2), 16))
    : (value.match(/[\d.]+/g) ?? []).map(Number)
  const alpha = channels[3] ?? 1
  const linear = channels.slice(0, 3).map((channel) => {
    const composed = (channel * alpha + 255 * (1 - alpha)) / 255
    return composed <= 0.04045 ? composed / 12.92 : ((composed + 0.055) / 1.055) ** 2.4
  })
  return linear[0]! * 0.2126 + linear[1]! * 0.7152 + linear[2]! * 0.0722
}

function ColorGroups({
  tokens,
  darkToLight = false,
  defaultOpen = false,
}: {
  tokens: TokenEntry[]
  darkToLight?: boolean
  defaultOpen?: boolean
}) {
  return (
    <div className="flex flex-col gap-16">
      {groupByLabelPrefix(tokens).map(([group, list], index) => (
        <TokenGroup key={group} title={group} count={list.length} defaultOpen={defaultOpen && index === 0}>
          {group === '状态与标签' && (
            <p className="type-standard-12 docs-fg-subtle">
              红色用于错误状态、营销标签；绿色用于成功状态，以及心智、新鲜、履约等标签。
              蓝色用于信息状态，黄色用于警示状态，蓝色和黄色的标签场景暂未使用。
            </p>
          )}
          <div className="flex flex-col">
            {(darkToLight ? [...list].sort((a, b) => colorLightness(a) - colorLightness(b)) : list).map((t) => (
              <div key={t.path}>
                <TokenRow token={t} preview={<ColorSwatch token={t} />} />
                {t.path === 'color.overlay.mask' && (
                  <p className="type-standard-12 docs-fg-subtle">
                    别名：<code>color.bg.mask</code>，与本变量共用取值。
                  </p>
                )}
              </div>
            ))}
          </div>
        </TokenGroup>
      ))}
    </div>
  )
}

export function ColorPalette() {
  // color.bg.mask 为遮罩别名，合并到 overlay.mask 展示，保留底层定义与搜索索引。
  const semantic = colorTokens.filter((t) => t.tier === 'semantic' && t.path !== 'color.bg.mask')
  const primitive = colorTokens.filter((t) => t.tier === 'primitive')

  return (
    <div className="flex flex-col gap-32">
      <section>
        <DocsHeading level={2} className="mb-16 type-header-18 docs-fg">语义色</DocsHeading>
        <ColorGroups tokens={semantic} defaultOpen />
      </section>
      <section>
        <DocsHeading level={2} className="mb-16 type-header-18 docs-fg">渐变</DocsHeading>
        <div className="flex flex-col">
          {gradientTokens.filter((t) => t.path !== 'gradient.promo-red-strong').map((t) => (
            <TokenRow key={t.path} token={t} preview={<ColorSwatch token={t} />} />
          ))}
        </div>
      </section>
      <section>
        <DocsHeading level={2} className="mb-16 type-header-18 docs-fg">原始色板</DocsHeading>
        <p className="mb-16 type-standard-12 docs-fg-subtle">语义色在实现里引用这些原始值；业务代码不应直接使用原始色板。</p>
        <ColorGroups tokens={primitive} darkToLight />
      </section>
    </div>
  )
}
