// 组件值类别页（阶段 2 任务 7 修复轮 1，重要项 1 第 2 点，ruling P2-R7）：`/tokens/component`，
// 列出全部 tier: 'component' 的变量（155 条），按组件分组（data/component-tokens.ts）。这不是
// ComponentPage.tsx「用到的设计变量」（那节读 pnpm manifest 生成的静态扫描结果，只能反映"已迁移
// 组件的源码里实际引用了哪些变量"）的重复——这里读的是 tokens.json 本身登记了哪些组件值，
// 不依赖任何组件已经存在/已经被扫描到。对大量「待迁移」组件（阶段 3/4 才会有正式契约与组件页）
// 来说，这个类别页是目前唯一能找到它们变量的地方：过去这些变量在任何类别页、搜索里都不出现，
// 是 ruling P2-R7 指出的孤儿。
import { Link } from 'react-router'
import type { ComponentTokenGroup } from '../../data/component-tokens.js'
import { componentTokenGroups } from '../../data/component-tokens.js'
import type { TokenEntry, TypographyValue } from '../../data/tokens.js'
import { DocsHeading } from '../../layout/DocsHeading.js'
import { ShadowSwatch } from './ShadowSwatch.js'
import { TokenRow } from './TokenRow.js'

/** 按 token.type 切换的通用预览：这个页面横跨全部 38 个组件、6 种取值类型，不像其它类别页那样
 * 能为单一类型定制一个贴切的可视化——这里退化成「类型级别通用」的最小可视化，个别组件想要更贴切
 * 的演示（比如加购栏 AI 提示条的非对称圆角）留给它迁移到正式组件库、有了自己的组件页之后再做。 */
function ComponentTokenPreview({ token }: { token: TokenEntry }) {
  switch (token.type) {
    case 'color':
    case 'gradient':
      return <div className="h-44 w-44 rounded-12 border docs-border" style={{ background: `var(${token.cssVar})` }} />
    case 'shadow':
      return <ShadowSwatch cssVar={token.cssVar} />
    case 'typography': {
      const v = token.value as TypographyValue
      return (
        <div
          className="docs-fg"
          style={{ font: `var(${token.cssVar})`, letterSpacing: v.letterSpacing ? `var(${token.cssVar}-letter-spacing)` : undefined }}
        >
          叮咚 Aa
        </div>
      )
    }
    case 'dimension':
      return <div className="h-16 rounded-4 docs-bg-accent" style={{ width: `var(${token.cssVar})` }} />
    default:
      // number（旋转角度/透明度比例/高度比例等无单位系数）：塞进任何 CSS 长度/颜色属性都没有意义，
      // 取值本身已经在行内的「取值」文字里，这里只留一个占位，与 RadiusShadow.tsx 里
      // radius.smoothing 的处理方式一致。
      return <div className="h-44 w-44" />
  }
}

function MigratedBadge() {
  return <span className="w-fit shrink-0 rounded-4 bg-status-success px-6 py-1 type-standard-11 docs-fg-on-accent">已迁移</span>
}

export function PendingBadge({ plannedComponent }: { plannedComponent: ComponentTokenGroup['plannedComponent'] }) {
  return (
    <span className="w-fit shrink-0 rounded-4 bg-status-info px-6 py-1 type-standard-11 docs-fg-on-accent">
      待迁移{plannedComponent ? `（阶段 ${plannedComponent.phase}）` : ''}
    </span>
  )
}

function ComponentGroup({ group }: { group: ComponentTokenGroup }) {
  return (
    <section>
      <div className="mb-16 flex flex-wrap items-center gap-8">
        {/* id 直接用 kebab 组件名（F4 评审 Minor 4）：不随中文名、「规划为…」的说明变，也更好读 */}
        <DocsHeading level={2} id={group.kebabName} className="type-header-18 docs-fg">
          {group.kebabName}
          {group.chineseLabel && <span className="docs-fg-muted">（{group.chineseLabel}）</span>}
          {group.plannedComponent && <span className="docs-fg-muted">（规划为 {group.plannedComponent.name}）</span>}
        </DocsHeading>
        {group.contractName ? <MigratedBadge /> : <PendingBadge plannedComponent={group.plannedComponent} />}
        {group.contractName && (
          <Link className="type-standard-12 docs-fg-accent" to={`/components/${group.contractName}`}>
            查看组件页
          </Link>
        )}
      </div>
      <div className="flex flex-col">
        {group.tokens.map((t) => (
          <TokenRow key={t.path} token={t} preview={<ComponentTokenPreview token={t} />} />
        ))}
      </div>
    </section>
  )
}

export function ComponentTokens() {
  const groups = componentTokenGroups()
  return (
    <div className="flex flex-col gap-32">
      <p className="type-standard-12 docs-fg-subtle">
        按组件分组的组件值（tier: component），含还没有迁移到新组件库的组件——「待迁移」组件的变量是按普查证据提前登记，供迁移时直接使用，不是凭空发明。
      </p>
      {groups.map((g) => (
        <ComponentGroup key={g.kebabName} group={g} />
      ))}
    </div>
  )
}
