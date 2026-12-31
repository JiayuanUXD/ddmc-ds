import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { z } from 'zod'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable, StatusBar } from '@ddmc-ds/ui'
import { LocationBar, SearchBar } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
import deliveryScooterSrc from './assets/delivery-scooter.svg'
import tabIndicatorSrc from './assets/tab-indicator.svg'
import tabIndicatorInverseSrc from './assets/tab-indicator-inverse.svg'
import { HomeHeaderActions } from './HomeHeaderActions.js'
import { homeHeaderDef, type homeHeaderProps } from './home-header.contract.js'
import './home-header.css'

const PILL = 'hit-area-min-y relative flex items-center rounded-full cursor-pointer'
const TAG = 'flex shrink-0 items-center justify-center bg-brand type-header-12 text-inverse rounded-full px-12'
const SCROLLER = '[data-part="primary-scroll-content"]'
// 跟手形变滚动区间（px）：前段定位栏滑入状态栏后方，整体 48px 内完成 AI → 配送时效胶囊展开与搜索框收缩
const MORPH_SCROLL_RANGE = 48
const AI_SIZE_PX = 32
const EXPANDED_GAP_PX = 9
const SCROLLED_GAP_PX = 6
const DEFAULT_DELIVERY_WIDTH_PX = 108

type HomeHeaderProps = z.infer<typeof homeHeaderProps>

interface HomeHeaderHandlers {
  addressPress?: () => void
  messagePress?: () => void
  search?: (payload: { keyword: string }) => void
  scan?: () => void
  aiPress?: () => void
  promptPress?: () => void
  channelChange?: (payload: { key: string; page: string }) => void
}

function ChannelTabsRow({
  tabs,
  activeChannel,
  tone = 'dark',
  onChannelChange,
}: {
  tabs: NonNullable<HomeHeaderProps['channelTabs']>
  activeChannel?: string
  tone?: 'inverse' | 'dark'
  onChannelChange?: (payload: { key: string; page: string }) => void
}) {
  const currentKey = activeChannel ?? tabs[0]?.key
  const isInverse = tone === 'inverse'
  const textToneClass = isInverse ? 'text-inverse' : 'text-primary'
  const indicatorSrc = isInverse ? tabIndicatorInverseSrc : tabIndicatorSrc
  return (
    <div
      role="tablist"
      aria-label="首页频道"
      data-part="home-channel-tabs"
      className="flex w-full items-center justify-between overflow-x-auto px-9"
      style={{ scrollbarWidth: 'none' }}
    >
      {tabs.map((tab) => {
        const selected = tab.key === currentKey
        const content = (
          <span className="relative inline-flex h-32 items-center justify-center">
            <span className={[selected ? 'type-header-16' : 'type-standard-16', textToneClass, 'whitespace-nowrap'].join(' ')}>
              {tab.label}
            </span>
            {selected && (
              <img
                src={indicatorSrc}
                alt=""
                aria-hidden
                data-part="home-channel-indicator"
                className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 block shrink-0"
                style={{ width: vars.size['18'], height: vars.size['5'] }}
              />
            )}
          </span>
        )
        if (!onChannelChange) {
          return (
            <span
              key={tab.key}
              role="tab"
              aria-selected={selected}
              className="flex h-44 min-w-44 shrink-0 items-center justify-center"
            >
              {content}
            </span>
          )
        }
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => {
              if (selected) return
              onChannelChange({ key: tab.key, page: tab.page ?? tab.label })
            }}
            className="flex h-44 min-w-44 shrink-0 cursor-pointer items-center justify-center bg-transparent"
          >
            {content}
          </button>
        )
      })}
    </div>
  )
}

function HomeHeaderContent({ props, handlers }: { props: HomeHeaderProps; handlers: HomeHeaderHandlers }) {
  const rootRef = useRef<HTMLDivElement>(null)
  const locationRowRef = useRef<HTMLDivElement>(null)
  const deliveryMeasureRef = useRef<HTMLSpanElement>(null)
  const hasTabs = Boolean(props.channelTabs && props.channelTabs.length > 0)
  const liveMorph = hasTabs && !props.scrolled
  const [scrollFlags, setScrollFlags] = useState({ scrolling: false, lifted: false, compact: false })
  const deliveryLabel = props.deliveryText ?? '可约09:30配送'

  // 带频道页签时（首页改版，Figma AJikPirZmrpaP59L6Gqhnn 27209:31158 / 25699:12513）：
  // 静态 scrolled 态直接置顶吸顶；默认展开态通过 sticky 负 top 保持总高度不变（零布局抖动），
  // 随 scrollTop 连续驱动 CSS 变量实现「定位栏上滑隐去 + AI 入口展开为配送时效胶囊 + 搜索框左缘收缩并亮起绿边」。
  useLayoutEffect(() => {
    if (!hasTabs) return
    const element = rootRef.current
    const host = element?.closest<HTMLElement>('[data-ddmc-block]')
    const scroller = element?.closest<HTMLElement>(SCROLLER)
    if (!host || !scroller) return
    const previous = { position: host.style.position, top: host.style.top, layered: host.classList.contains('z-sticky') }
    host.style.position = 'sticky'
    host.classList.add('z-sticky')

    if (!liveMorph) {
      host.style.top = '0'
      return () => {
        host.style.position = previous.position
        host.style.top = previous.top
        if (!previous.layered) host.classList.remove('z-sticky')
      }
    }

    // LocationBar 行含 pb-9（总高 33px）；上滑收起 27px 后，LocationBar（24px）完全收入状态栏后方，
    // 剩余 6px 正好作为吸顶搜索栏上方的留白（与 scrolled 态 h-44 内垂直居中 32px 的 6px 上下留白一致）。
    const collapseDistance = Math.max(1, (locationRowRef.current?.offsetHeight || 33) - SCROLLED_GAP_PX)
    const morphRange = Math.max(collapseDistance, MORPH_SCROLL_RANGE)
    host.style.top = `-${collapseDistance}px`

    const sync = () => {
      const top = Math.max(0, scroller.scrollTop)
      const offset = Math.min(top, collapseDistance)
      const bgP = Math.min(1, top / collapseDistance)
      const p = Math.min(1, top / morphRange)
      const deliveryW = deliveryMeasureRef.current?.offsetWidth || DEFAULT_DELIVERY_WIDTH_PX
      const startLeftW = props.showAi ? AI_SIZE_PX : 0
      const currentLeftW = startLeftW + (deliveryW - startLeftW) * p
      const aiPush = Math.max(0, deliveryW + SCROLLED_GAP_PX - (AI_SIZE_PX + EXPANDED_GAP_PX)) * p
      const noAiPush = (deliveryW + SCROLLED_GAP_PX) * p
      const searchLeft = props.showAi
        ? AI_SIZE_PX + EXPANDED_GAP_PX + aiPush
        : noAiPush

      element!.style.setProperty('--home-header-offset', `${offset}px`)
      element!.style.setProperty('--home-header-bg-p', bgP.toFixed(4))
      element!.style.setProperty('--home-header-p', p.toFixed(4))
      element!.style.setProperty('--home-header-left-w', `${currentLeftW.toFixed(2)}px`)
      element!.style.setProperty('--home-header-ai-push', `${aiPush.toFixed(2)}px`)
      element!.style.setProperty('--home-header-no-ai-push', `${noAiPush.toFixed(2)}px`)
      element!.style.setProperty('--home-header-search-left', `${searchLeft.toFixed(2)}px`)

      const scrolling = top > 0
      const lifted = bgP >= 0.5
      const compact = p >= 0.5
      setScrollFlags((prev) => (prev.scrolling === scrolling && prev.lifted === lifted && prev.compact === compact ? prev : { scrolling, lifted, compact }))
    }

    sync()
    scroller.addEventListener('scroll', sync, { passive: true })
    return () => {
      scroller.removeEventListener('scroll', sync)
      host.style.position = previous.position
      host.style.top = previous.top
      if (!previous.layered) host.classList.remove('z-sticky')
    }
  }, [hasTabs, liveMorph, props.showAi, deliveryLabel])

  // 当从静态 scrolled 切回默认态时重置标志
  useEffect(() => {
    if (!liveMorph) setScrollFlags({ scrolling: false, lifted: false, compact: false })
  }, [liveMorph])

  const { addressPress, messagePress, search, scan, aiPress, promptPress, channelChange } = handlers
  const tone = props.tone ?? 'inverse'

  if (props.scrolled) {
    return (
      <div
        ref={rootRef}
        data-scrolled="true"
        className={['bg-card flex flex-col', hasTabs ? '' : 'gap-8 pb-8'].filter(Boolean).join(' ')}
        style={hasTabs ? undefined : { paddingTop: vars.statusBar.height }}
      >
        {hasTabs && <StatusBar theme="dark" />}
        <div className="flex flex-col px-9 gap-8">
          <div className="flex items-center h-44 gap-6">
            <OptionalPressable
              onPress={addressPress && (() => addressPress())}
              className={`${PILL} home-header-delivery-pill shrink-0 text-center bg-card h-32 px-9 gap-4`}
            >
              <img src={deliveryScooterSrc} alt="" aria-hidden className="block shrink-0" />
              <span className="type-standard-11 text-brand whitespace-nowrap">{deliveryLabel}</span>
            </OptionalPressable>

            <OptionalPressable
              onPress={search && (() => search({ keyword: props.hotword }))}
              className={`${PILL} flex-1 min-w-0 justify-between text-left bg-card h-32 pl-10 pr-3 gap-6`}
              style={{ boxShadow: `inset 0 0 0 ${vars.size['1-5']} ${vars.color.brand.default}` }}
            >
              <div className="flex items-center min-w-0 flex-1 gap-6">
                <Icon name="Search" size={16} className="icon-brand" />
                <span className="type-standard-14 text-secondary truncate">{props.hotword}</span>
              </div>
              <span className={TAG} style={{ height: vars.button.compactHeight }}>搜索</span>
            </OptionalPressable>
          </div>

          {props.promptText && (
            <div className="flex items-center justify-between bg-mask rounded-full pl-12 pr-6 min-h-44 gap-8">
              <span className="type-standard-12 text-inverse truncate flex-1 min-w-0">{props.promptText}</span>
              {props.promptAction && (
                <OptionalPressable
                  onPress={promptPress && (() => promptPress())}
                  className={`${PILL} ${TAG} text-center h-28 min-w-44`}
                >
                  {props.promptAction}
                </OptionalPressable>
              )}
            </div>
          )}
        </div>

        {hasTabs && (
          <ChannelTabsRow
            tabs={props.channelTabs!}
            activeChannel={props.activeChannel}
            onChannelChange={channelChange}
          />
        )}
      </div>
    )
  }

  if (hasTabs) {
    const effectiveTone = scrollFlags.lifted ? 'dark' : tone
    const deliveryVisual = (
      <span className="home-header-morph-delivery-clip home-header-delivery-pill">
        <img src={deliveryScooterSrc} alt="" aria-hidden className="block shrink-0" />
        <span className="type-standard-11 text-brand whitespace-nowrap">{deliveryLabel}</span>
      </span>
    )

    return (
      <div
        ref={rootRef}
        data-scrolling={scrollFlags.scrolling ? 'true' : undefined}
        data-scrolled={scrollFlags.compact ? 'true' : undefined}
        data-show-ai={props.showAi ? 'true' : 'false'}
        className="home-header-live flex flex-col"
      >
        <div aria-hidden className="home-header-live-backdrop" />

        {/* 测量配送时效胶囊真实宽度，适配任意文案长度 */}
        <span ref={deliveryMeasureRef} aria-hidden className="home-header-delivery-measure">
          <img src={deliveryScooterSrc} alt="" aria-hidden className="block shrink-0" />
          <span className="type-standard-11">{deliveryLabel}</span>
        </span>

        <div className="home-header-live-status">
          <div aria-hidden className="home-header-live-status-bg" />
          <div className="home-header-live-status-inner">
            <StatusBar theme={effectiveTone === 'dark' ? 'dark' : 'light'} />
          </div>
        </div>

        <div
          ref={locationRowRef}
          aria-hidden={scrollFlags.compact || undefined}
          inert={scrollFlags.compact || undefined}
          className="home-header-live-location pb-9"
        >
          <div className="relative flex w-full items-center justify-between px-9 h-24">
            <LocationBar tone={effectiveTone} address={props.address} site={props.site} onAddressPress={addressPress} />
            <HomeHeaderActions tone={effectiveTone} onMessagePress={messagePress} />
          </div>
        </div>

        <div className="home-header-morph-row">
          <SearchBar
            hotword={props.hotword}
            showAi={props.showAi}
            buttonTone="brand"
            onSearch={search ? (p) => search(p) : undefined}
            onScanPress={scan}
            onAiPress={aiPress}
          />

          {scrollFlags.compact ? (
            <OptionalPressable
              onPress={addressPress && (() => addressPress())}
              className="home-header-morph-delivery hit-area-min-y cursor-pointer text-center"
            >
              {deliveryVisual}
            </OptionalPressable>
          ) : (
            <div aria-hidden className="home-header-morph-delivery pointer-events-none">
              {deliveryVisual}
            </div>
          )}

          <span aria-hidden className="home-header-morph-search-icon">
            <Icon name="Search" size={16} className="icon-brand" />
          </span>
        </div>

        <div className="home-header-live-tabs">
          <ChannelTabsRow
            tabs={props.channelTabs!}
            activeChannel={props.activeChannel}
            tone={effectiveTone}
            onChannelChange={channelChange}
          />
        </div>
      </div>
    )
  }

  // 接手 T8（复验收重要-8、§3 C2）：首页头部最上方是状态栏（深色头图用浅色图标，浅色氛围用深色图标）；
  // 自身默认透明——透出 PrimaryTemplate 承接的头图或顶部氛围背景。
  return (
    <div ref={rootRef} className="flex flex-col">
      <StatusBar theme={tone === 'dark' ? 'dark' : 'light'} />
      <div className="flex flex-col box-border gap-9 pb-9">
        <div className="flex flex-col gap-9">
          <div className="relative flex w-full items-center justify-between px-9 h-24">
            <LocationBar tone={tone} address={props.address} site={props.site} onAddressPress={addressPress} />
            <HomeHeaderActions tone={tone} onMessagePress={messagePress} />
          </div>
          <SearchBar
            hotword={props.hotword}
            showAi={props.showAi}
            buttonTone={tone === 'dark' ? 'brand' : 'default'}
            onSearch={search ? (p) => search(p) : undefined}
            onScanPress={scan}
            onAiPress={aiPress}
          />
        </div>
      </div>
    </div>
  )
}

export const homeHeaderBlock = defineBlock({
  ...homeHeaderDef,
  render: (props, ctx) => (
    <HomeHeaderContent
      props={props}
      handlers={{
        addressPress: ctx.handler('addressPress'),
        messagePress: ctx.handler('messagePress'),
        search: ctx.handler('search'),
        scan: ctx.handler('scan'),
        aiPress: ctx.handler('aiPress'),
        promptPress: ctx.handler('promptPress'),
        channelChange: ctx.handler('channelChange'),
      }}
    />
  ),
})

export default homeHeaderBlock
