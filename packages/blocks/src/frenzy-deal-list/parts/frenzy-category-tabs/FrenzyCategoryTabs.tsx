import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode, RefObject } from 'react'
import { createPortal } from 'react-dom'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable, Pressable, useDeviceContainer, useDeviceScrollLock, useEscape, useOverlayFocus } from '@ddmc-ds/ui'
import { componentMarkers } from '@ddmc-ds/ui/contracts'
import { frenzyCategoryTabsMeta } from './frenzy-category-tabs.meta.js'
export interface FrenzyCategoryTabsProps {
 items: { key: string; label: string }[]
 value?: string
 defaultValue?: string
 defaultExpanded?: boolean
 onChange?: (payload: { key: string }) => void
}
export function FrenzyCategoryTabs({ items, value, defaultValue, defaultExpanded = false, onChange }: FrenzyCategoryTabsProps) {
 const [internal, setInternal] = useState(defaultValue ?? items[0]?.key)
 const [expanded, setExpanded] = useState(defaultExpanded)
 const [mounted, setMounted] = useState(false)
 useEffect(() => setMounted(true), [])
 const active = value ?? internal
 const root = useRef<HTMLDivElement>(null)
 const id = useId()
 const close = () => setExpanded(false)
 const select = (key: string) => { if (value === undefined) setInternal(key); onChange?.({ key }); close() }
 const canSelect = !!onChange
 const item = (entry: { key: string; label: string }, grid: boolean) => <OptionalPressable key={entry.key} aria-pressed={active === entry.key} onPress={canSelect ? () => select(entry.key) : undefined} className={grid ? undefined : 'hit-area-min-e relative'} style={{ flexShrink: 0, textAlign: 'center', whiteSpace: 'nowrap', padding: grid ? `${vars.space['9']} ${vars.space['12']}` : `${vars.space['12']} 0`, marginRight: grid ? 0 : vars.space['18'], background: grid ? (active === entry.key ? vars.color.status.errorSubtle : vars.color.bg.page) : 'transparent', color: active === entry.key ? vars.color.price.default : vars.color.text.secondary, borderRadius: grid ? vars.radius['9'] : 0, font: grid ? vars.text.standard['12'] : active === entry.key ? vars.text.header['14'] : vars.text.standard['14'] }}>{entry.label}</OptionalPressable>
 return <div ref={root} {...componentMarkers(frenzyCategoryTabsMeta)} style={{ position: 'relative', width: '100%', maxWidth: '100%', height: vars.frenzySection.tabHeight, background: vars.color.bg.card, borderTopLeftRadius: vars.radius.card, borderTopRightRadius: vars.radius.card }}>
  <nav aria-label="商品分类" style={{ display: 'flex', alignItems: 'flex-start', paddingLeft: vars.space['9'], height: '100%' }}>
   <div className="-my-6 py-6" style={{ display: 'flex', overflowX: 'auto', flex: 1, minWidth: 0 }}>{items.map(e => item(e, false))}</div>
   <OptionalPressable aria-label="展开全部分类" className="hit-area-min relative text-center" aria-expanded={expanded} aria-controls={id} onPress={onChange && (() => setExpanded(true))} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: vars.frenzySection.expandWidth, height: vars.size['36'], flexShrink: 0, background: vars.color.bg.card }}><Icon name="Spread" size={16} /></OptionalPressable>
  </nav>
  {expanded && mounted && <CategoryPanel anchor={root} id={id} close={close}>{items.map(e => item(e, true))}</CategoryPanel>}
 </div>
}

/** 浮层只在浏览器挂载；SSR 不触碰 document，预览与导出都使用已有设备容器。 */
function CategoryPanel({ anchor, id, close, children }: { anchor: RefObject<HTMLDivElement | null>; id: string; close: () => void; children: ReactNode }) {
 const container = useDeviceContainer()
 const panel = useRef<HTMLDivElement>(null)
 const heading = useRef<HTMLSpanElement>(null)
 const [top, setTop] = useState(0)
 useLayoutEffect(() => { if (anchor.current) { const r = anchor.current.getBoundingClientRect(); const c = container.getBoundingClientRect(); setTop(Math.max(0, r.top - (container === document.body ? 0 : c.top))) } }, [anchor, container])
 useDeviceScrollLock(true)
 useEscape(true, close)
 useOverlayFocus({ visible: true, containerRef: panel, getInitialFocus: () => heading.current, deps: [container] })
 return createPortal(<div style={{ position: container === document.body ? 'fixed' : 'absolute', inset: 0, top, zIndex: vars.z.overlay, isolation: 'isolate', borderRadius: vars.frenzySection.panelRadius, overflow: 'hidden' }}>
   <Pressable aria-label="关闭全部分类遮罩" onPress={close} tabIndex={-1} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', background: vars.color.overlay.mask }} />
   <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={`${id}-title`} id={id} style={{ position: 'relative', width: '100%', maxWidth: '100%', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: vars.space['12'], padding: vars.space['12'], background: vars.color.bg.card, borderRadius: vars.frenzySection.panelRadius }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><span ref={heading} tabIndex={-1} id={`${id}-title`} style={{ font: vars.text.header['14'], color: vars.color.text.primary }}>全部分类</span><Pressable aria-label="关闭全部分类" onPress={close}><Icon name="Close" size={16} /></Pressable></div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: vars.space['12'] }}>{children}</div>
   </div>
  </div>, container)
}
