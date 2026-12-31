import { useEffect, useRef, useState } from 'react'
import type { z } from 'zod'
import { vars } from '@ddmc-ds/tokens'
import { OptionalPressable, StatusBar } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { FEED, SCROLLER, scrollFeedUnderHeader } from '../supermarket-scroll.js'
import { useStandalone } from '../use-standalone.js'
import { supermarketHeaderDef, type supermarketHeaderProps } from './supermarket-header.contract.js'

type HeaderProps = z.infer<typeof supermarketHeaderProps> & {
  onCategoryChange?: (payload: { id: string }) => void
  onSubCategoryChange?: (payload: { name: string }) => void
}

function SupermarketHeader({ title, subtitle, categories, activeCategory, activeSubCategory, pinned, embedded, onCategoryChange, onSubCategoryChange }: HeaderProps) {
  const root = useRef<HTMLDivElement>(null)
  const nav = useRef<HTMLDivElement>(null)
  const tabs = useRef<HTMLDivElement>(null)
  const [scroll, setScroll] = useState({ lifted: false, collapsed: false })
  // 在页面里是零高度、叠在头图上；单独展示（组件示例）时按正常高度排版，否则什么都看不见
  const standalone = useStandalone(root)
  const inFlow = pinned || standalone
  // 两段式：一离开顶部标题栏就变白底；商品流顶到页头时再带出两级分类
  const collapsed = pinned || scroll.collapsed
  const lifted = collapsed || scroll.lifted
  const current = categories.find((item) => item.id === activeCategory) ?? categories[0]
  const subCategories = current?.subCategories ?? []
  const activeSub = activeSubCategory && subCategories.includes(activeSubCategory) ? activeSubCategory : subCategories[0]

  useEffect(() => {
    const element = root.current
    const host = element?.closest<HTMLElement>('[data-ddmc-block]')
    const scroller = element?.closest<HTMLElement>(SCROLLER)
    // 单独预览（文档示例）时没有页面滚动区：保持展开态，不做吸顶
    if (!host || !scroller) return
    const previous = { position: host.style.position, top: host.style.top, layered: host.classList.contains('z-sticky') }
    host.style.position = 'sticky'
    host.classList.add('z-sticky')
    const update = () => {
      const homeHeader = embedded ? scroller.querySelector<HTMLElement>('[data-ddmc-block="HomeHeader"]') : null
      const stickyTop = homeHeader ? Number.parseFloat(getComputedStyle(homeHeader).top) || 0 : 0
      const topOffset = homeHeader ? Math.max(0, homeHeader.offsetHeight + stickyTop) : 0
      host.style.top = topOffset > 0 ? `${topOffset}px` : '0'
      const feed = scroller.querySelector<HTMLElement>(FEED)
      const height = embedded
        ? topOffset
        : (nav.current?.getBoundingClientRect().height ?? 0)
      const lifted = scroller.scrollTop > 0
      // 留 1 像素余量：缩放后的坐标有小数
      const collapsed = lifted && Boolean(feed) && feed!.getBoundingClientRect().top - scroller.getBoundingClientRect().top <= height + 1
      setScroll((state) => (state.lifted === lifted && state.collapsed === collapsed ? state : { lifted, collapsed }))
    }
    const homeHeader = embedded ? scroller.querySelector<HTMLElement>('[data-ddmc-block="HomeHeader"]') : null
    const observer = homeHeader && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null
    if (observer && homeHeader) observer.observe(homeHeader)
    scroller.addEventListener('scroll', update, { passive: true })
    update()
    return () => {
      observer?.disconnect()
      scroller.removeEventListener('scroll', update)
      host.style.position = previous.position
      host.style.top = previous.top
      if (!previous.layered) host.classList.remove('z-sticky')
    }
  }, [embedded])

  // 当前一级分类滚到页签行中间（点金刚区图标选了靠后的分类时也能看见）
  useEffect(() => {
    const list = tabs.current
    const tab = list?.querySelector<HTMLElement>('[data-active="true"]')
    if (list && tab) list.scrollLeft = tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2
  }, [activeCategory, collapsed])

  /** 吸顶后切换分类：把新列表的开头滚到页头下面，不停在上一份列表的中间 */
  function alignFeed() {
    if (!collapsed) return
    if (!pinned) {
      scrollFeedUnderHeader(root.current, 'auto')
      return
    }
    const scroller = root.current?.closest<HTMLElement>(SCROLLER)
    if (scroller) requestAnimationFrame(() => (scroller.scrollTop = 0))
  }

  return (
    <div ref={root} data-part="supermarket-header" data-collapsed={collapsed} data-lifted={lifted} className={inFlow ? 'relative' : 'relative h-0'}>
      <div ref={nav} data-part="supermarket-header-nav" data-embedded={embedded ? 'true' : undefined} className={[inFlow ? 'relative' : 'absolute inset-x-0 top-0', lifted ? '' : 'pointer-events-none'].join(' ')}>
        {!embedded && (
          <div className={lifted ? 'bg-card' : undefined}>
            <StatusBar density="compact" theme="dark" />
            <div className="flex items-center" style={{ height: vars.size['42'], paddingLeft: vars.space['18'], gap: vars.space['6'] }}>
              <h1 className="type-header-20 text-primary whitespace-nowrap">{title}</h1>
              {subtitle && (
                <span className="text-tertiary whitespace-nowrap" style={{ font: vars.supermarketHeader.subtitleText }}>
                  {subtitle}
                </span>
              )}
            </div>
          </div>
        )}
        {/* 展开态也占位渲染（不可见、不可聚焦），吸顶高度才能量准 */}
        <div
          aria-hidden={!collapsed}
          inert={!collapsed}
          className={collapsed ? 'bg-card' : 'pointer-events-none'}
          style={{ visibility: collapsed ? 'visible' : 'hidden' }}
        >
          {embedded ? (
            <div
              ref={tabs}
              role="group"
              aria-label="一级分类"
              className="flex overflow-x-auto"
              style={{ scrollbarWidth: 'none', paddingLeft: vars.space['9'], paddingRight: vars.space['9'], gap: vars.space['6'] }}
            >
              {categories.map((item) => {
                const active = item.id === current?.id
                return (
                  <OptionalPressable
                    key={item.id}
                    data-active={active}
                    aria-pressed={active}
                    onPress={
                      onCategoryChange &&
                      (() => {
                        onCategoryChange({ id: item.id })
                        alignFeed()
                      })
                    }
                    className="shrink-0 flex items-center justify-center bg-transparent p-0 text-center"
                    style={{ minWidth: vars.size['44'], height: vars.size['44'] }}
                  >
                    <span
                      className={`${active ? 'type-header-12' : 'type-standard-12'} w-full rounded-6 whitespace-nowrap`}
                      style={{
                        paddingLeft: vars.space['9'],
                        paddingRight: vars.space['9'],
                        paddingTop: vars.space['6'],
                        paddingBottom: vars.space['6'],
                        backgroundColor: active ? vars.supermarketHeader.chipActiveBg : vars.color.bg.page,
                        color: active ? vars.supermarketHeader.chipActiveText : vars.color.text.primary,
                      }}
                    >
                      {item.name}
                    </span>
                  </OptionalPressable>
                )
              })}
            </div>
          ) : (
            <>
              {/* 页签按钮高 44（满足触控热区），上面多出的 8 叠进标题行的空白里，视觉行高仍是 36 */}
              <div
                ref={tabs}
                role="group"
                aria-label="一级分类"
                className="relative flex overflow-x-auto"
                style={{ scrollbarWidth: 'none', marginTop: `calc(-1 * ${vars.space['8']})` }}
              >
                {categories.map((item) => {
                  const active = item.id === current?.id
                  return (
                    <OptionalPressable
                      key={item.id}
                      data-active={active}
                      aria-pressed={active}
                      onPress={
                        onCategoryChange &&
                        (() => {
                          onCategoryChange({ id: item.id })
                          alignFeed()
                        })
                      }
                      className="relative shrink-0 flex items-center justify-center bg-transparent p-0 text-center"
                      style={{ width: vars.supermarketHeader.tabWidth, height: vars.size['44'], paddingTop: vars.space['8'] }}
                    >
                      <span className="type-header-14 text-primary whitespace-nowrap">{item.name}</span>
                      {active && (
                        <span
                          aria-hidden="true"
                          data-part="tab-indicator"
                          className="absolute rounded-full"
                          style={{
                            bottom: vars.space['5'],
                            left: `calc((100% - ${vars.supermarketHeader.tabIndicatorWidth}) / 2)`,
                            width: vars.supermarketHeader.tabIndicatorWidth,
                            height: vars.size['3'],
                            backgroundColor: vars.supermarketHeader.tabIndicator,
                          }}
                        />
                      )}
                    </OptionalPressable>
                  )
                })}
              </div>
              <div
                role="group"
                aria-label="二级分类"
                className="flex overflow-x-auto"
                style={{ scrollbarWidth: 'none', paddingLeft: vars.space['9'], paddingRight: vars.space['9'], gap: vars.space['6'] }}
              >
                {subCategories.map((name) => {
                  const active = name === activeSub
                  return (
                    <OptionalPressable
                      key={name}
                      aria-pressed={active}
                      onPress={
                        onSubCategoryChange &&
                        (() => {
                          onSubCategoryChange({ name })
                          alignFeed()
                        })
                      }
                      className="shrink-0 flex items-center justify-center bg-transparent p-0 text-center"
                      style={{ minWidth: vars.size['44'], height: vars.size['44'] }}
                    >
                      <span
                        className="type-standard-11 w-full rounded-3 whitespace-nowrap"
                        style={{
                          paddingLeft: vars.space['9'],
                          paddingRight: vars.space['9'],
                          paddingTop: vars.space['4'],
                          paddingBottom: vars.space['4'],
                          backgroundColor: active ? vars.supermarketHeader.chipActiveBg : vars.color.bg.page,
                          color: active ? vars.supermarketHeader.chipActiveText : vars.color.text.primary,
                        }}
                      >
                        {name}
                      </span>
                    </OptionalPressable>
                  )
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export const supermarketHeaderBlock = defineBlock({
  ...supermarketHeaderDef,
  render: (props, ctx) => (
    <SupermarketHeader {...props} onCategoryChange={ctx.handler('categoryChange')} onSubCategoryChange={ctx.handler('subCategoryChange')} />
  ),
})
