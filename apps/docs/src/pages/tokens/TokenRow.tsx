// 设计变量的通用行组件（阶段 2 任务 7 需求 2）：每个类别页都用它渐染每一条变量，只是各自传入
// 不同的可视化演示（`preview`，色块/字号样张/间距条/圆角形状/阴影卡片/透明度色块/层级徽标/
// 模糊演示/动效播放器…）。除了可视化演示，每一行统一展示：中文名、路径、CSS 变量（可复制）、
// 工具类（可复制）、取值、「暂定」「已弃用」标记、Figma 路径、说明、使用它的组件与楼层（清单
// 反向索引）、普查证据（最新覆盖率报告）——后六项默认收在「详情」里，点开才展开，否则颜色这类
// 上百条的类别页会被撑成一份读不完的长列表。
//
// 兼容 docs.test.tsx 的既有断言（final-fix E4）：`token.path` 这段文本所在元素的直接父节点，
// 必须同时能读到中文名与「暂定」文案——这里把 path/label/badges 都放在同一个 `meta` 容器里，
// path 是这个容器的直接子元素，天然满足这个约束（不受详情是否展开影响）。
import { Icon, Pressable } from '@ddmc-ds/ui'
import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'
import type { TokenCensusEvidence } from '../../data/coverage.js'
import { censusEvidenceFor as realCensusEvidenceFor, latestCoverage as realLatestCoverage } from '../../data/coverage.js'
import type { TokenUsage } from '../../data/manifest.js'
import { manifestAvailable as realManifestAvailable, usersOfToken as realUsersOfToken } from '../../data/manifest.js'
import type { TokenEntry } from '../../data/tokens.js'
import { formatTokenValue } from '../../data/tokens.js'

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 1500)
    return () => clearTimeout(timer)
  }, [copied])

  const handleCopy = (): void => {
    const clipboard = navigator.clipboard as { writeText?: (text: string) => Promise<void> } | undefined
    if (!clipboard?.writeText) return
    // 复制失败（浏览器拒绝授权、无浏览器环境等）只是锦上添花的辅助功能失效，不应该抛出未捕获
    // 异常打断页面其它交互——静默吞掉，不设 catch 之外的兜底 UI。
    clipboard.writeText(text).then(
      () => setCopied(true),
      () => {},
    )
  }

  return (
    <Pressable
      onPress={handleCopy}
      aria-label={`复制 ${text}`}
      className="inline-flex w-fit items-center gap-4 rounded-4 border docs-border docs-bg-surface px-6 py-2 type-standard-11 docs-fg-muted"
    >
      <code className="break-all">{text}</code>
      <Icon name="Copy" size={12} className="docs-fg-subtle" />
      {copied && <span className="docs-fg-accent">已复制</span>}
    </Pressable>
  )
}

function ProvisionalBadge({ token }: { token: TokenEntry }) {
  return (
    <>
      {token.provisional && <span className="w-fit rounded-4 bg-status-warning px-6 py-1 type-standard-11 docs-fg-on-accent">暂定</span>}
      {token.deprecated && <span className="w-fit rounded-4 bg-status-error px-6 py-1 type-standard-11 docs-fg-on-accent">已弃用</span>}
    </>
  )
}

interface UsageSectionProps {
  token: TokenEntry
  manifestAvailable: boolean
  usersOfToken: (path: string) => TokenUsage[] | undefined
}

function UsageSection({ token, manifestAvailable, usersOfToken }: UsageSectionProps) {
  const usage = usersOfToken(token.path)
  return (
    <div>
      <div className="mb-4 type-standard-11 docs-fg-subtle">使用它的组件与楼层</div>
      {!manifestAvailable ? (
        <p className="type-standard-12 docs-fg-muted">
          尚未生成组件/楼层清单，请先运行 <code>pnpm manifest</code>。
        </p>
      ) : usage && usage.length > 0 ? (
        <ul className="flex flex-wrap gap-8">
          {usage.map((u) => (
            <li key={u.name} className="rounded-4 border docs-border px-9 py-4 type-standard-12 docs-fg-muted">
              {u.label}（{u.name}）
            </li>
          ))}
        </ul>
      ) : (
        <p className="type-standard-12 docs-fg-muted">未检测到使用这个变量的组件/楼层。</p>
      )}
    </div>
  )
}

interface CensusEvidenceSectionProps {
  token: TokenEntry
  hasCoverageData: boolean
  censusEvidenceFor: (path: string) => TokenCensusEvidence | undefined
}

function CensusEvidenceSection({ token, hasCoverageData, censusEvidenceFor }: CensusEvidenceSectionProps) {
  const evidence = censusEvidenceFor(token.path)
  return (
    <div>
      <div className="mb-4 type-standard-11 docs-fg-subtle">普查证据</div>
      {!hasCoverageData ? (
        <p className="type-standard-12 docs-fg-muted">
          尚未生成普查覆盖率数据，请先运行 <code>pnpm census proxy && pnpm tokens:coverage</code>。
        </p>
      ) : evidence ? (
        <div className="flex flex-col gap-4">
          <p className="type-standard-12 docs-fg-muted">普查命中 {evidence.count} 次</p>
          <ul className="flex flex-col gap-2">
            {evidence.entries
              .flatMap((e) => e.samples)
              .slice(0, 3)
              .map((s, i) => (
                <li key={i} className="type-standard-11 docs-fg-subtle">
                  {s.source} · {s.ref}
                </li>
              ))}
          </ul>
        </div>
      ) : (
        <p className="type-standard-12 docs-fg-muted">这次普查没有取值命中这个变量。</p>
      )}
    </div>
  )
}

export interface TokenRowProps {
  token: TokenEntry
  /** 该类别特有的可视化演示，渐染在行的左侧（色块/字号样张/间距条/圆角形状/阴影卡片/透明度色块/
   * 层级徽标/模糊演示/动效播放器…） */
  preview: ReactNode
  /** 极少数变量需要一句紧跟在取值后面、默认就可见的补充说明（不放进「详情」，因为它是理解这个
   * 取值本身必需的信息，不是可选查看的附加信息）——目前只有 `radius.smoothing`（超椭圆平滑度
   * 系数，type: number，不是边框圆角像素值）用到。 */
  note?: ReactNode
  /** 依赖注入（阶段 2 任务 7 修复轮 1，重要项 2）：以下四个都是可选项，默认取 data/manifest.ts、
   * data/coverage.ts 的真实模块级数据——各类别页（ColorPalette/TypeScale/…/ComponentTokens）
   * 一律不传，走默认值，行为与改动前完全一致。测试传入构造好的替身，覆盖「清单/普查数据缺失」
   * 「数据存在但查不到这条变量」「数据存在且查到了」几种分支，不需要真的在磁盘上摆一份
   * dist-manifest/、governance/census/，也不用 mock 整个模块（mock 模块级 import.meta.glob
   * 结果比较麻烦，且会影响同一个模块里其它无关的导出）。 */
  manifestAvailable?: boolean
  usersOfToken?: (path: string) => TokenUsage[] | undefined
  hasCoverageData?: boolean
  censusEvidenceFor?: (path: string) => TokenCensusEvidence | undefined
}

export function TokenRow({
  token,
  preview,
  note,
  manifestAvailable = realManifestAvailable,
  usersOfToken = realUsersOfToken,
  hasCoverageData = realLatestCoverage !== undefined,
  censusEvidenceFor = realCensusEvidenceFor,
}: TokenRowProps) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div id={`token-${token.path}`} className="flex flex-col gap-12 border-b docs-border py-16">
      <div className="flex flex-wrap items-start gap-16">
        <div className="flex shrink-0 items-center justify-center">{preview}</div>
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <div className="flex flex-wrap items-center gap-8">
            <span className="type-standard-12 docs-fg">{token.label}</span>
            <ProvisionalBadge token={token} />
          </div>
          <div className="break-all type-standard-11 docs-fg-subtle">{token.path}</div>
          <div className="type-standard-12 docs-fg-muted">{formatTokenValue(token)}</div>
          {note && <div className="type-standard-11 docs-fg-subtle">{note}</div>}
          {token.deprecated && (
            <div className="type-standard-11 docs-fg-subtle">
              已弃用，替代变量：{token.deprecated.replacedBy}（自 {token.deprecated.since}）
            </div>
          )}
        </div>
        <Pressable onPress={() => setExpanded((v) => !v)} aria-expanded={expanded} className="shrink-0 type-standard-12 docs-fg-accent">
          {expanded ? '收起详情' : '详情'}
        </Pressable>
      </div>
      {expanded && (
        <div className="flex flex-col gap-12 rounded-8 docs-bg-muted p-12">
          <div className="flex flex-wrap items-center gap-8">
            <span className="type-standard-11 docs-fg-subtle">CSS 变量</span>
            <CopyButton text={`var(${token.cssVar})`} />
          </div>
          {token.utilities && token.utilities.length > 0 && (
            <div className="flex flex-wrap items-center gap-8">
              <span className="type-standard-11 docs-fg-subtle">工具类</span>
              {token.utilities.map((u) => (
                <CopyButton key={u} text={u} />
              ))}
            </div>
          )}
          <div className="type-standard-11 docs-fg-subtle">Figma 路径：{token.figmaPath}</div>
          {token.description && <p className="type-standard-12 docs-fg-muted">{token.description}</p>}
          <UsageSection token={token} manifestAvailable={manifestAvailable} usersOfToken={usersOfToken} />
          <CensusEvidenceSection token={token} hasCoverageData={hasCoverageData} censusEvidenceFor={censusEvidenceFor} />
        </div>
      )}
    </div>
  )
}
