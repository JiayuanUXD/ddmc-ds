import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import type { Demo } from '@ddmc-ds/ui/contracts'
import { vars } from '@ddmc-ds/tokens'
import { findContract } from '../../data/contracts.js'
import { loadDemos, loadDemoSources } from '../../data/component-loaders.js'
import { DocsHeading } from '../../layout/DocsHeading.js'
import { ExampleCard } from './ExampleCard.js'

const groups = [
  { label: '组件', items: ['FrenzyHeader', 'FrenzyFlipEntry', 'FrenzyCategoryTabs', 'FrenzySectionTitle', 'FrenzyCountdown'] },
  { label: '楼层', items: ['FrenzyMindPrice', 'FrenzyFlashSale'] },
]
const names = groups.flatMap(group => group.items)

export default function FrenzyReviewPanel() {
  const [params] = useSearchParams()
  const selected = params.get('review') ?? names[0]!
  const nav = findContract(names.includes(selected) ? selected : names[0]!)!
  const [loaded, setLoaded] = useState<{ name: string; demos: Demo[]; sources: Record<string, string> }>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let cancelled = false
    setFailed(false)
    Promise.all([loadDemos(nav.source), loadDemoSources(nav.source)]).then(([demos, sources]) => {
      if (!cancelled) setLoaded({ name: nav.name, demos, sources })
    }, () => { if (!cancelled) setFailed(true) })
    return () => { cancelled = true }
  }, [nav.name, nav.source])
  const detail = loaded?.name === nav.name ? loaded : undefined
  return <section className="docs-section">
    <DocsHeading level={2} id="frenzy-review" className="docs-text-h2 docs-fg">其他组件与楼层</DocsHeading>
    <p className="docs-text-body docs-fg-muted">共 5 个组件、2 个楼层。按下面的顺序逐项查看和优化；楼层中的商品继续复用已确认的商卡。</p>
    <nav aria-label="选择待优化的组件或楼层" style={{ display: 'flex', flexDirection: 'column', gap: vars.space['12'], marginBlock: vars.space['24'] }}>
      {groups.map(group => <div key={group.label} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: vars.space['9'] }}>
        <span className="docs-text-label docs-fg-muted">{group.label}</span>
        {group.items.map(name => { const item = findContract(name)!; return <Link key={name} className="docs-link-chip docs-text-label" aria-current={nav.name === name ? 'page' : undefined} style={{ outline: nav.name === name ? `${vars.size['2']} solid ${vars.color.brand.default}` : undefined }} to={`?tab=others&review=${name}#frenzy-review`}>{item.label}</Link> })}
      </div>)}
    </nav>
    <DocsHeading level={3} id="review-selected" className="docs-text-h3 docs-fg">{nav.label}</DocsHeading>
    <p className="docs-text-body docs-fg-muted">{nav.summary}</p>
    <Link className="docs-link-chip docs-text-label" to={`/components/${nav.name}`}>查看完整规范与参数</Link>
    {failed ? <p role="alert">示例加载失败，请刷新重试。</p> : !detail ? <p role="status">加载示例…</p> : detail.demos.map(demo => <div key={`${nav.name}/${demo.name}`} className="docs-section">
      <DocsHeading level={4} id={`review-${demo.name}`} className="docs-text-h3 docs-fg">{demo.label}</DocsHeading>
      <ExampleCard contractName={nav.name} demo={demo} code={detail.sources[demo.name] ?? ''} isTemplate={false} />
    </div>)}
  </section>
}
