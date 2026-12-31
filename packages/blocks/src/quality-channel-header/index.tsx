import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon, OptionalPressable, StatusBar } from '@ddmc-ds/ui'
import { defineBlock, type BlockContext } from '../define.js'
import { qualityChannelHeaderDef, qualityChannelHeaderProps } from './quality-channel-header.contract.js'
import background from './assets/header-photo.jpg'
import titleArtwork from './assets/title.png'
import activeTab from './assets/tab-active.png'
import './quality-channel-header.css'
import type { z } from 'zod'

const BRAND_TITLE = '叮咚买菜 品质之爱'

type HeaderProps = z.infer<typeof qualityChannelHeaderProps>
type HeaderContext = BlockContext<NonNullable<typeof qualityChannelHeaderDef.events>>

export function QualityChannelTab({ topic, active, collapsed, onPress }: {
  topic: HeaderProps['topics'][number]
  active: boolean
  collapsed: boolean
  onPress?: () => void
}) {
  return (
    <OptionalPressable
      aria-label={topic.label}
      aria-pressed={active}
      data-active={active}
      data-collapsed={collapsed}
      onPress={onPress}
      className="quality-topic relative hit-area-min-y flex shrink-0 flex-col items-center text-center"
    >
      {active && !collapsed && <img src={activeTab} className="quality-topic-bg" alt="" aria-hidden="true" />}
      {!collapsed && <img src={topic.image} alt="" className="quality-topic-image relative" />}
      <span className="quality-topic-label relative text-secondary">{topic.label}</span>
    </OptionalPressable>
  )
}

function HeaderContent({ props, ctx, collapsed, statusBar = true, fixedActionsOnly = false, scrolling = false }: {
  props: HeaderProps
  ctx: HeaderContext
  collapsed: boolean
  statusBar?: boolean
  fixedActionsOnly?: boolean
  scrolling?: boolean
}) {
  const onTopicSelect = ctx.handler('topicSelect')
  return (
      <div className="relative">
        {statusBar
          ? <StatusBar theme={collapsed ? 'dark' : 'light'} density="compact" time={collapsed ? '9:41' : '09:41'} />
          : <div className="quality-status-space" aria-hidden="true" />}
        <div className="quality-navigation relative flex items-center" data-scrolling={scrolling} inert={scrolling} aria-hidden={scrolling || undefined}>
          <OptionalPressable aria-label="返回" onPress={ctx.handler('back')} className="quality-nav-action relative hit-area-min-y flex shrink-0 items-center justify-center text-center text-inverse">
            <Icon name="Left 2" size={24} />
          </OptionalPressable>
          {!collapsed && (fixedActionsOnly
            ? <span className="quality-brand-space" aria-hidden="true" />
            : props.title === BRAND_TITLE
              ? <img className="quality-title" src={titleArtwork} alt={props.title} />
              : <span className="quality-title text-inverse type-header-18 truncate">{props.title}</span>)}
          <OptionalPressable aria-label="品质之爱搜索" onPress={ctx.handler('searchPress')} className={collapsed
            ? 'quality-compact-search relative hit-area-min-y flex min-w-0 flex-1 items-center rounded-full bg-page text-left'
            : 'quality-search relative hit-area-min-y flex shrink-0 items-center text-center text-inverse type-standard-14'}>
            <Icon name="Search" size={16} className={collapsed ? 'text-tertiary' : undefined} />
            {collapsed ? <>
              <span className="min-w-0 flex-1 truncate type-standard-14 text-tertiary">搜索品质好商品</span>
              <span className="quality-search-submit flex shrink-0 items-center justify-center rounded-full text-inverse type-header-14">搜索</span>
            </> : <span>搜索</span>}
          </OptionalPressable>
          <OptionalPressable aria-label="购物车" onPress={ctx.handler('cartPress')} className="quality-nav-action relative hit-area-min-y flex shrink-0 items-center justify-center text-center text-inverse">
            <Icon name="Cart2" size={24} />
            {!scrolling && props.cartCount > 0 && <span className="quality-cart-count type-header-10">{props.cartCount}</span>}
          </OptionalPressable>
        </div>
        {!fixedActionsOnly && <nav aria-label="品质主题" className="quality-topics flex items-center">
          {props.topics.map(topic => (
            <QualityChannelTab
              key={topic.id}
              topic={topic}
              active={topic.id === props.activeTopicId}
              collapsed={collapsed}
              onPress={onTopicSelect && (() => onTopicSelect({ id: topic.id }))}
            />
          ))}
        </nav>}
      </div>
  )
}

function EmbeddedQualityChannelHeader({ props, ctx }: { props: HeaderProps; ctx: HeaderContext }) {
  const root = useRef<HTMLDivElement>(null)
  const [scrolled, setScrolled] = useState(false)
  const collapsed = props.collapsed ?? scrolled
  const onTopicSelect = ctx.handler('topicSelect')

  // 嵌入首页频道页（Figma AJikPirZmrpaP59L6Gqhnn 28009:33280 / 28009:33818）：紧跟统一 HomeHeader 下方，
  // 随页面滚动吸顶在 HomeHeader 下沿并收起为单行文字主题胶囊。
  useLayoutEffect(() => {
    const element = root.current
    const blockHost = element?.closest<HTMLElement>('[data-ddmc-block]')
    const scroller = element?.closest<HTMLElement>('[data-part="primary-scroll-content"]')
    if (!blockHost || !scroller) return
    const previous = { position: blockHost.style.position, top: blockHost.style.top, layered: blockHost.classList.contains('z-sticky') }
    blockHost.style.position = 'sticky'
    blockHost.classList.add('z-sticky')
    const update = () => {
      const homeHeader = scroller.querySelector<HTMLElement>('[data-ddmc-block="HomeHeader"]')
      const stickyTop = homeHeader ? Number.parseFloat(getComputedStyle(homeHeader).top) || 0 : 0
      const topOffset = homeHeader ? Math.max(0, homeHeader.offsetHeight + stickyTop) : 0
      blockHost.style.top = topOffset > 0 ? `${topOffset}px` : '0'
      if (props.collapsed === undefined) setScrolled(scroller.scrollTop > 0)
    }
    const homeHeader = scroller.querySelector<HTMLElement>('[data-ddmc-block="HomeHeader"]')
    const observer = homeHeader && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null
    if (observer && homeHeader) observer.observe(homeHeader)
    update()
    scroller.addEventListener('scroll', update, { passive: true })
    return () => {
      observer?.disconnect()
      scroller.removeEventListener('scroll', update)
      blockHost.style.position = previous.position
      blockHost.style.top = previous.top
      if (!previous.layered) blockHost.classList.remove('z-sticky')
    }
  }, [props.collapsed])

  return (
    <div ref={root} className="quality-header quality-header-embedded" data-collapsed={collapsed} data-theme="light" data-ddmc-theme-support="light-only">
      <nav aria-label="品质主题" className="quality-topics flex items-center">
        {props.topics.map(topic => (
          <QualityChannelTab
            key={topic.id}
            topic={topic}
            active={topic.id === props.activeTopicId}
            collapsed={collapsed}
            onPress={onTopicSelect && (() => onTopicSelect({ id: topic.id }))}
          />
        ))}
      </nav>
    </div>
  )
}

function QualityChannelHeader({ props, ctx }: { props: HeaderProps; ctx: HeaderContext }) {
  if (props.embedded) return <EmbeddedQualityChannelHeader props={props} ctx={ctx} />
  const root = useRef<HTMLDivElement>(null)
  const [host, setHost] = useState<HTMLElement | null>(null)
  const [scrolled, setScrolled] = useState(false)
  const collapsed = props.collapsed ?? scrolled

  useLayoutEffect(() => {
    const element = root.current!
    const template = element.closest<HTMLElement>('[data-ddmc-template]')
    const scroller = element.closest<HTMLElement>('[data-part="secondary-scroll-content"]')
    if (!template || !scroller) return
    setHost(template)
    if (props.collapsed !== undefined) return
    const topics = element.querySelector<HTMLElement>('.quality-topics')!
    const status = element.querySelector<HTMLElement>('[data-ddmc-component="StatusBar"]')!
    const topicOffset = topics.getBoundingClientRect().top - element.getBoundingClientRect().top
    const statusHeight = status.getBoundingClientRect().height
    const update = () => {
      const topicTop = element.getBoundingClientRect().top + topicOffset
      const statusBottom = scroller.getBoundingClientRect().top + statusHeight
      setScrolled(topicTop <= statusBottom)
    }
    update()
    scroller.addEventListener('scroll', update, { passive: true })
    return () => scroller.removeEventListener('scroll', update)
  }, [props.collapsed])

  // Portal 脱离楼层外壳后仍保留归属标记，页面观测才能识别其浅色业务主题。
  const portalMarkers = { 'data-ddmc-block': qualityChannelHeaderDef.name, 'data-ddmc-block-id': ctx.id, 'data-ddmc-version': qualityChannelHeaderDef.version }
  const fixedHeader = collapsed ? (
    <div {...portalMarkers} className="quality-header quality-header-fixed" data-collapsed="true" data-theme="light" data-ddmc-theme-support="light-only">
      <HeaderContent props={props} ctx={ctx} collapsed />
    </div>
  ) : (
    <div {...portalMarkers} className="quality-header-status quality-header-fixed" data-theme="light" data-ddmc-theme-support="light-only">
      <HeaderContent props={props} ctx={ctx} collapsed={false} fixedActionsOnly />
    </div>
  )

  return (
    <>
      <div ref={root} className="quality-header-flow" data-static-collapsed={props.collapsed === true}>
        {(!host || !collapsed) && (
          <div data-collapsed={collapsed} className="quality-header" data-theme="light" data-ddmc-theme-support="light-only">
            {!collapsed && <div aria-hidden="true" className="quality-header-art" style={{ backgroundImage: `url("${background}")` }} />}
            <HeaderContent props={props} ctx={ctx} collapsed={collapsed} statusBar={!host} scrolling={Boolean(host)} />
          </div>
        )}
      </div>
      {host && createPortal(fixedHeader, host)}
    </>
  )
}
export const qualityChannelHeaderBlock = defineBlock({
  ...qualityChannelHeaderDef,
  render: (props, ctx) => <QualityChannelHeader props={props} ctx={ctx} />,
})

export default qualityChannelHeaderBlock
