import { useEffect, useRef, useState } from 'react'
import type { z } from 'zod'
import { vars } from '@ddmc-ds/tokens'
import { Icon, OptionalPressable, StatusBar } from '@ddmc-ds/ui'
import { LocationBar, SearchBar } from '@ddmc-ds/biz'
import { defineBlock } from '../define.js'
import tabIndicatorSrc from './assets/tab-indicator.svg'
import tabIndicatorInverseSrc from './assets/tab-indicator-inverse.svg'
import { HomeHeaderActions } from './HomeHeaderActions.js'
import { homeHeaderDef, type homeHeaderProps } from './home-header.contract.js'

const PILL = 'hit-area-min-y relative flex items-center rounded-full cursor-pointer'
const TAG = 'flex shrink-0 items-center justify-center bg-brand type-header-12 text-inverse rounded-full px-12'
const SCROLLER = '[data-part="primary-scroll-content"]'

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
  const hasTabs = Boolean(props.channelTabs && props.channelTabs.length > 0)
  const [lifted, setLifted] = useState(false)

  // 带频道页签时（首页改版，Figma AJikPirZmrpaP59L6Gqhnn 27209:31158）：滚动时搜索栏与频道页签一起吸顶
  useEffect(() => {
    if (!hasTabs) return
    const element = rootRef.current
    const host = element?.closest<HTMLElement>('[data-ddmc-block]')
    const scroller = element?.closest<HTMLElement>(SCROLLER)
    if (!host || !scroller) return
    const previous = { position: host.style.position, top: host.style.top, layered: host.classList.contains('z-sticky') }
    host.style.position = 'sticky'
    host.style.top = '0'
    host.classList.add('z-sticky')
    const update = () => setLifted(scroller.scrollTop > 0)
    scroller.addEventListener('scroll', update, { passive: true })
    update()
    return () => {
      scroller.removeEventListener('scroll', update)
      host.style.position = previous.position
      host.style.top = previous.top
      if (!previous.layered) host.classList.remove('z-sticky')
    }
  }, [hasTabs])

  const { addressPress, messagePress, search, scan, aiPress, promptPress, channelChange } = handlers
  const tone = props.tone ?? 'inverse'

  if (props.scrolled) {
    return (
      <div
        ref={rootRef}
        className={['bg-card flex flex-col', hasTabs ? '' : 'gap-8 pb-8'].filter(Boolean).join(' ')}
        style={hasTabs ? undefined : { paddingTop: vars.statusBar.height }}
      >
        {hasTabs && <StatusBar theme="dark" />}
        <div className="flex flex-col px-12 gap-8">
          <div className="flex items-center h-44 gap-8">
            <OptionalPressable
              onPress={addressPress && (() => addressPress())}
              className={`${PILL} shrink-0 text-center bg-page h-32 px-10 gap-4`}
            >
              <Icon name="Location" size={12} className="icon-brand" />
              <span className="type-standard-12 text-brand whitespace-nowrap">{props.deliveryText ?? '可约09:30配送'}</span>
            </OptionalPressable>

            <OptionalPressable
              onPress={search && (() => search({ keyword: props.hotword }))}
              className={`${PILL} flex-1 min-w-0 justify-between text-left bg-card h-32 pl-10 pr-3 gap-6`}
              style={{ boxShadow: `inset 0 0 0 ${vars.size['1']} ${vars.color.brand.default}` }}
            >
              <div className="flex items-center min-w-0 flex-1 gap-6">
                <Icon name="Search" size={16} className="icon-brand" />
                <span className="type-standard-14 text-secondary truncate">{props.hotword}</span>
              </div>
              <span className={`${TAG} h-24`}>搜索</span>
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

  // 接手 T8（复验收重要-8、§3 C2）：首页头部最上方是状态栏（深色头图用浅色图标，浅色氛围用深色图标）；
  // 自身默认透明——透出 PrimaryTemplate 承接的头图或顶部氛围背景；带频道页签滚动吸顶后切换为 bg-card 与深色前景。
  const effectiveTone = hasTabs && lifted ? 'dark' : tone
  return (
    <div ref={rootRef} className={['flex flex-col', hasTabs && lifted ? 'bg-card' : ''].filter(Boolean).join(' ')}>
      <StatusBar theme={effectiveTone === 'dark' ? 'dark' : 'light'} />
      <div className={['flex flex-col box-border', hasTabs ? '' : 'gap-9 pb-9'].filter(Boolean).join(' ')}>
        <div className="flex flex-col gap-9">
          <div className="relative flex w-full items-center justify-between px-9 h-24">
            <LocationBar tone={effectiveTone} address={props.address} site={props.site} onAddressPress={addressPress} />
            <HomeHeaderActions tone={effectiveTone} onMessagePress={messagePress} />
          </div>
          <SearchBar
            hotword={props.hotword}
            showAi={props.showAi}
            buttonTone={effectiveTone === 'dark' || hasTabs ? 'brand' : 'default'}
            onSearch={search ? (p) => search(p) : undefined}
            onScanPress={scan}
            onAiPress={aiPress}
          />
        </div>
        {hasTabs && (
          <ChannelTabsRow
            tabs={props.channelTabs!}
            activeChannel={props.activeChannel}
            tone={effectiveTone}
            onChannelChange={channelChange}
          />
        )}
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
