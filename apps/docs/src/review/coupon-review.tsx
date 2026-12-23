import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { vars } from '@ddmc-ds/tokens'
import { Button, DeviceProvider } from '@ddmc-ds/ui'
import { DeviceShell } from '@ddmc-ds/ui/device-shell'
import { CouponCard, couponCardContract, couponCardDemos } from '@ddmc-ds/biz'
import type { CouponCardKind, CouponCardProps } from '@ddmc-ds/biz'
import { DocsSelect } from '../controls/DocsSelect.js'
import { pagePreviewSrc } from '../preview/page-preview-src.js'
import '../docs.css'

// 本地审阅入口，直接使用注册组件示例和正式页面；不进入文档站生产构建入口。
const base: CouponCardProps = { amount: '7', threshold: '满 109 元使用', title: '这是优惠券名称', expiry: '有效期至 2026-12-31 23:59', scope: '全场通用', scopeDetails: '全场通用；具体适用商品以结算页为准。' }
const kinds: { kind: CouponCardKind; label: string; amount?: string; threshold?: string }[] = [
  { kind: 'reduction', label: '满减' }, { kind: 'discount', label: '折扣', amount: '8.8', threshold: '满 999 元使用' },
  { kind: 'gift', label: '赠品', threshold: '满 0 元使用' }, { kind: 'delivery', label: '配送', threshold: '仅限减免运费' },
  { kind: 'exchange', label: '兑换', threshold: '满 0 元使用' }, { kind: 'packaging', label: '包装', threshold: '仅限减免包装费' },
  { kind: 'hidden', label: '隐藏面额' },
]
const groups: Record<string, string[]> = {
  '基础结构': ['regular-use', 'member-use', 'member-expanded'],
  '券型': ['discount', 'gift', 'delivery', 'exchange', 'packaging', 'hidden'],
  '操作与历史': ['regular-claim', 'member-expand', 'used', 'expired', 'voided', 'display-only'],
  '展开与叠加': ['stackable', 'multiple', 'member-stackable', 'member-multiple', 'scope-expanded', 'large-text', 'long-content'],
  '标题与金额': ['long-content', 'amount-fit-medium', 'amount-fit-small'],
  '场景': ['gather', 'popup-regular', 'popup-member', 'checkout', 'checkout-unavailable'],
  '提单 · 全券型绿色选择': [],
}
const pages = [
  ...['One', 'Two', 'Three'].map((skin, i) => ({ id: 'home', title: '首页券弹窗 · ' + ['皮肤一', '皮肤二', '皮肤三'][i], state: 'couponModal' + skin })),
  { id: 'coupons', title: '优惠券页', state: 'unused' },
  { id: 'coupons', title: '优惠券 · 兑换', state: 'redeem' },
  { id: 'coupons-history', title: '历史券 · 已使用', state: 'used' },
  { id: 'coupons-history', title: '历史券 · 已失效', state: 'expired' },
  { id: 'coupon-gather', title: '凑单 · 优惠券入口', state: 'default' },
  { id: 'cart-gather', title: '凑单 · 购物车入口', state: 'default' },
  { id: 'cart', title: '购物车 · 优惠券', state: 'couponSheet' },
  { id: 'checkout', title: '提单 · 选择优惠券', state: 'coupon-select' },
]

function PageFrame({ id, title, state }: { id: string; title: string; state: string }) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [attempt, setAttempt] = useState(0)
  const observer = useRef<MutationObserver | undefined>(undefined)
  useEffect(() => () => observer.current?.disconnect(), [])
  useEffect(() => {
    if (status !== 'loading') return
    const timeout = window.setTimeout(() => setStatus('error'), 30000)
    return () => window.clearTimeout(timeout)
  }, [status, attempt])
  return <div className="relative docs-bg-surface" style={{ width: vars.layout.screen.width, height: vars.layout.screen.height }} aria-busy={status === 'loading'}>
    <iframe key={attempt} title={title} src={pagePreviewSrc({ id, state, inShell: true })} className="block docs-bg-surface" style={{ width: vars.layout.screen.width, height: vars.layout.screen.height }} onLoad={event => {
      const root = event.currentTarget.contentDocument?.getElementById('root')
      observer.current?.disconnect()
      if (!root) { setStatus('error'); return }
      if (root.childElementCount) { setStatus('ready'); return }
      observer.current = new MutationObserver(() => { if (root.childElementCount) { setStatus('ready'); observer.current?.disconnect() } })
      observer.current.observe(root, { childList: true })
    }} onError={() => setStatus('error')} />
    {status !== 'ready' && <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-16 docs-bg-surface px-24 text-center type-standard-14 docs-fg-muted">
      {status === 'loading' ? '正在加载页面预览…' : '页面预览未能加载'}
      {status === 'error' && <Button variant="neutral" onPress={() => { setStatus('loading'); setAttempt(value => value + 1) }}>重新加载</Button>}
    </div>}
  </div>
}

function Tile({ title, children }: { title: string; children: ReactNode }) {
  return <article className="min-w-0 rounded-card border docs-border docs-bg-surface p-16">
    <h3 className="mb-16 type-header-14 docs-fg">{title}</h3>
    <div className="overflow-x-auto">{children}</div>
  </article>
}
function CheckoutKind({ kind, member }: { kind: CouponCardKind; member: boolean }) {
  const [selected, setSelected] = useState(true)
  const [expanded, setExpanded] = useState(false)
  const value = kinds.find(item => item.kind === kind)!
  return <DeviceProvider size="content"><div className="px-9 pt-9 pb-24" style={{ width: vars.layout.screen.width }}>
    <CouponCard {...base} amount={value.amount ?? base.amount} threshold={value.threshold ?? base.threshold} kind={kind} type={member ? 'member' : 'regular'} memberBadge={member} scene="checkout" scopeExpanded={expanded} onScopeChange={({ expanded }) => setExpanded(expanded)} selected={selected} onSelect={({ checked }) => setSelected(checked)} />
  </div></DeviceProvider>
}

const startOnCheckout = new URLSearchParams(window.location.search).get('scene') === 'checkout'

function CouponReview() {
  const [promotionState, setPromotionState] = useState('default')
  const [redeemState, setRedeemState] = useState('redeem')
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const [group, setGroup] = useState(startOnCheckout ? '提单 · 全券型绿色选择' : new URLSearchParams(window.location.search).get('group') === 'expand' ? '操作与历史' : new URLSearchParams(window.location.search).get('group') === 'decorations' ? '展开与叠加' : new URLSearchParams(window.location.search).get('group') === 'typography' ? '标题与金额' : '基础结构')
  const [pageIndex, setPageIndex] = useState(startOnCheckout ? pages.length - 1 : 0)
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.dataset.themeMode = theme
  }, [theme])
  const selectedPage = pages[pageIndex]!
  const page = { ...selectedPage, state: selectedPage.id === 'cart-gather' ? promotionState : selectedPage.state === 'redeem' ? redeemState : selectedPage.state }
  return <main className="docs-fg flex flex-col gap-32 p-24">
    <header className="flex flex-wrap items-start justify-between gap-16">
      <div><h1 className="docs-text-h1">优惠券 · 组件与页面预览</h1><p className="mt-9 docs-text-body docs-fg-muted">查看组件示例与各使用场景的页面。当前为本地草稿。</p></div>
      <label className="flex items-center gap-9 docs-text-nav">配色<DocsSelect value={theme} onChange={event => setTheme(event.target.value as 'light' | 'dark')}><option value="light">浅色</option><option value="dark">深色</option></DocsSelect></label>
    </header>
    <nav aria-label="审阅层级" className="flex flex-wrap gap-16">
      {[['cards', '01 组件'], ['pages', '02 页面']].map(([id, label]) => <a key={id} href={'#' + id} className="inline-flex min-h-44 items-center rounded-6 docs-bg-surface px-16 type-header-14 docs-fg-accent">{label}</a>)}
      <a className="inline-flex min-h-44 items-center px-12 type-standard-12 docs-fg-muted" href="/components/CouponCard">打开库中组件页</a>
    </nav>

    <section id="cards" className="flex flex-col gap-24">
      <div><h2 className="docs-text-h2">01 组件</h2><p className="mt-6 docs-text-body docs-fg-muted">查看各类券型、状态与交互示例。</p></div>
      <label className="flex items-center gap-9 docs-text-nav">查看分组<DocsSelect value={group} onChange={event => setGroup(event.target.value)}>{Object.keys(groups).map(label => <option key={label}>{label}</option>)}</DocsSelect></label>
      <div className="grid gap-24" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, " + 'calc(' + vars.layout.screen.width + ' + ' + vars.space['32'] + ' + ' + vars.size['2'] + ')' + "), 1fr))" }}>
        {group === '提单 · 全券型绿色选择' ? kinds.flatMap(item => [false, true].map(member => <Tile key={item.kind + String(member)} title={(member ? '会员 · ' : '普通 · ') + item.label}><CheckoutKind kind={item.kind} member={member} /></Tile>)) : groups[group]!.map(name => {
          const demo = couponCardDemos.find(item => item.name === name)!
          return <Tile key={name} title={demo.label}><div style={{ width: vars.layout.screen.width }}>{demo.render()}</div></Tile>
        })}
      </div>
      <p className="docs-text-nav docs-fg-muted">已登记 {couponCardContract.variants!.length} 个示例；可直接领取、展开或勾选；提单全部券型统一使用绿色选中图标。</p>
    </section>

    <section id="pages" className="flex flex-col gap-24">
      <div><h2 className="docs-text-h2">02 页面</h2><p className="mt-6 docs-text-body docs-fg-muted">查看优惠券页、凑单页、购物车优惠券和提单选券。</p></div>
      <div className="flex flex-wrap gap-12">{pages.map((entry, index) => <Button key={entry.id + entry.state} variant={index === pageIndex ? 'primary' : 'neutral'} size="large" onPress={() => setPageIndex(index)}>{entry.title}</Button>)}</div>
      {page.id === 'cart-gather' && <label className="flex items-center gap-9 docs-text-nav">促销类型与状态<DocsSelect value={promotionState} onChange={event => setPromotionState(event.target.value)}>
        {[['default', '满赠组合'], ['discount', '满减 · 金额'], ['quantityReduction', '满减 · 件数'], ['countDiscount', '满折'], ['multiBuy', 'M件N元'], ['countdownHours', '倒计时 · 不足24小时'], ['countdownLong', '倒计时 · 大于3天'], ['expired', '活动已结束']].map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </DocsSelect></label>}
      {selectedPage.state === 'redeem' && <label className="flex items-center gap-9 docs-text-nav">兑换响应示例<DocsSelect value={redeemState} onChange={event => setRedeemState(event.target.value)}><option value="redeem">错误兜底</option><option value="redeemSuccess">成功</option><option value="redeemBackendError">后端错误文案</option></DocsSelect></label>}
      <div className="flex flex-wrap items-start gap-32">
        <div className="overflow-x-auto"><DeviceShell><PageFrame key={page.id + page.state} {...page} /></DeviceShell></div>
        <div className="flex min-w-0 flex-1 flex-col gap-16">
          <a className="inline-flex min-h-44 items-center type-standard-14 docs-fg-accent" href={'/pages/' + page.id}>打开完整页面及其他状态</a>
          {page.id === 'home' && <aside className="rounded-card border docs-border docs-bg-surface p-16 docs-text-body docs-fg" aria-label="首页券弹窗规则">
            <h3 className="type-header-16">首页券弹窗备注</h3>
            <p className="mt-12">仅展示倒计时与到期时间，不展示下单、配送时间段限制；实际使用仍受限制。</p>
            <p className="mt-12">自定义皮肤按配置规则接入，不另设固定皮肤。</p>
            <a className="mt-12 inline-flex min-h-44 items-center docs-fg-accent" href="/components/HomeModalCard#rules">查看完整使用规则</a>
          </aside>}
        </div>
      </div>
    </section>
  </main>
}

const root = document.getElementById('root')
if (!root) throw new Error('找不到审阅挂载点')
const reviewRoot = import.meta.hot?.data.reviewRoot ?? createRoot(root)
if (import.meta.hot) import.meta.hot.data.reviewRoot = reviewRoot
reviewRoot.render(<CouponReview />)
