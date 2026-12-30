import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import type { z } from 'zod'
import { vars } from '@ddmc-ds/tokens'
import { Price } from '@ddmc-ds/biz'
import { CartButton, ImageDim, OptionalPressable, Swiper } from '@ddmc-ds/ui'
import type { SwiperRef } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { supermarketHeroDef, type supermarketHeroProps } from './supermarket-hero.contract.js'

type Slide = z.infer<typeof supermarketHeroProps>['slides'][number]
type HeroProps = z.infer<typeof supermarketHeroProps> & {
  onCardPress?: (payload: { id: string }) => void
  onAdd?: (payload: { id: string }) => void
  onRemind?: (payload: { id: string }) => void
}

/** 横向拖动超过这个距离（指针像素）按一次滑动处理，与 ui Swiper 的手势阈值一致 */
const SWIPE_DISTANCE = 8
/** 小商卡轨道上同时摆放的位置（相对当前这张）：左边两张给反向滑动用，右边多放两张给正向滑动用 */
const TRACK_OFFSETS = [-2, -1, 0, 1, 2, 3]

const wrap = (value: number, total: number) => ((value % total) + total) % total

function useReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!query) return
    const update = () => setReduced(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return reduced
}

function MiniCard({ slide, active, onSelect, onAdd, onRemind }: { slide: Slide; active: boolean; onSelect?: () => void; onAdd?: HeroProps['onAdd']; onRemind?: HeroProps['onRemind'] }) {
  const press = slide.outOfStock ? onRemind : onAdd
  return (
    <div className="relative flex rounded-12 bg-card" style={{ width: vars.supermarketHero.cardWidth, padding: vars.space['6'], gap: vars.space['6'] }}>
      {/* 整张卡的点击层放在内容下面：加购按钮单独可点，不嵌套在另一个按钮里 */}
      <OptionalPressable
        onPress={onSelect}
        aria-label={active ? `查看${slide.title}` : `切换到${slide.title}`}
        className="absolute inset-0 rounded-12 bg-transparent p-0 text-center"
      />
      <span className="pointer-events-none relative shrink-0 overflow-hidden rounded-6" style={{ width: vars.supermarketHero.cardImage, height: vars.supermarketHero.cardImage }}>
        <img src={slide.image} alt="" className="block h-full w-full object-cover" />
        {slide.outOfStock && (
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="absolute inset-0 bg-card" aria-hidden="true" style={{ opacity: vars.productImage.unavailableOverlayOpacity }} />
            <span className="relative rounded-full type-standard-11 text-inverse" style={{ backgroundColor: vars.color.text.tertiary, paddingLeft: vars.space['6'], paddingRight: vars.space['6'] }}>
              补货中
            </span>
          </span>
        )}
      </span>
      <span className="pointer-events-none relative flex min-w-0 flex-1 flex-col justify-between text-left">
        <span className="type-header-14 text-primary line-clamp-2">{slide.title}</span>
        <span className="flex items-end justify-between" style={{ gap: vars.space['4'] }}>
          {slide.originPrice ? (
            <Price size="compact" layout="stacked" value={slide.price} unit={slide.unit} originalPrice={slide.originPrice} />
          ) : (
            <Price size="card" value={slide.price} unit={slide.unit} />
          )}
          <span className="pointer-events-auto flex">
            <CartButton size="medium" state={slide.outOfStock ? 'out-of-stock' : 'default'} onPress={press && (() => press({ id: slide.id }))} />
          </span>
        </span>
      </span>
    </div>
  )
}

function SupermarketHero({ slides, variant, autoplay, autoplayInterval, onCardPress, onAdd, onRemind }: HeroProps) {
  const swiper = useRef<SwiperRef>(null)
  const reducedMotion = useReducedMotion()
  /** 键盘焦点停在头图里（含下面的小商卡）时不自动换，免得正在操作的按钮被换走 */
  const [keyboardFocus, setKeyboardFocus] = useState(false)
  // 轨道上的虚拟位置，可以一直增减；对总数取余就是当前第几张。这样首尾相接时卡片也是平移过去的
  const [position, setPosition] = useState(0)
  /** 下一次切换往哪边走：1 向左滑出（下一张），-1 向右滑出（上一张）。自动播放、点卡片都是 1 */
  const direction = useRef(1)
  const press = useRef<{ x: number; y: number } | null>(null)
  const drag = useRef<{ x: number; y: number; swiped: boolean } | null>(null)
  const total = slides.length
  const offsets = total > 1 ? TRACK_OFFSETS : [0]
  const step = `calc(${vars.supermarketHero.cardWidth} + ${vars.space['9']})`

  const slideTransition = reducedMotion ? 'none' : `transform ${vars.motion.duration.slow} ${vars.motion.easing.standard}`

  if (variant === 'banner') {
    const activeIndex = wrap(position, total)
    return (
      <div data-part="supermarket-hero" data-variant="banner" className="relative overflow-hidden">
        {/* 以首张横幅的自然比例撑开容器高度（390×178），其余轮播图按容器高度裁切，不撑出底部留白 */}
        <img src={slides[0]!.background} alt="" aria-hidden="true" className="invisible pointer-events-none block w-full h-auto" />
        <div className="absolute inset-0">
          <Swiper
            ref={swiper}
            aria-label="超市频道横幅"
            loop={total > 1}
            stepByGesture
            showIndicator={false}
            autoplay={autoplay && !reducedMotion && total > 1}
            autoplayInterval={autoplayInterval}
            onIndexChange={follow}
          >
            {slides.map((slide) => (
              <div key={slide.id} className="relative h-full w-full">
                <img src={slide.background} alt={slide.title} className="block h-full w-full object-cover" />
                <ImageDim />
              </div>
            ))}
          </Swiper>
        </div>
        {total > 1 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 flex items-center justify-center"
            style={{ bottom: vars.space['18'], gap: vars.space['4'] }}
          >
            {slides.map((slide, index) => {
              const active = index === activeIndex
              return (
                <span
                  key={slide.id}
                  className="block rounded-full"
                  style={{
                    width: active ? vars.size['8'] : vars.size['4'],
                    height: vars.size['4'],
                    backgroundColor: active ? vars.color.brand.default : vars.color.bg.card,
                  }}
                />
              )
            })}
          </div>
        )}
      </div>
    )
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current
    if (!start) return
    const dx = event.clientX - start.x
    if (total < 2 || Math.abs(dx) < SWIPE_DISTANCE || Math.abs(dx) <= Math.abs(event.clientY - start.y)) return
    start.swiped = true
    direction.current = dx < 0 ? 1 : -1
    if (dx < 0) swiper.current?.swipeNext()
    else swiper.current?.swipePrev()
  }

  function follow({ index }: { index: number }) {
    const way = direction.current
    direction.current = 1
    setPosition((current) => {
      const forward = wrap(index - current, total)
      if (forward === 0) return current
      return current + (way > 0 ? forward : forward - total)
    })
  }

  return (
    <div
      data-part="supermarket-hero"
      className="relative overflow-hidden"
      style={{ height: vars.supermarketHero.height, '--cart-button-fill': vars.supermarketTheme.cartFill } as CSSProperties}
      // 小商卡不在轮播组件里面，焦点要在这一层看。只认键盘焦点：点按过卡片后照常轮播
      onFocus={(event) => {
        if (event.target.matches(':focus-visible')) setKeyboardFocus(true)
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setKeyboardFocus(false)
      }}
      // 轮播组件只回报第几张，两张时分不出方向：手指移动时先记下来
      onPointerDownCapture={(event) => {
        press.current = { x: event.clientX, y: event.clientY }
        direction.current = 1
      }}
      onPointerMoveCapture={(event) => {
        const start = press.current
        // 在头图外松手收不到抬起事件：没按着的移动不算滑动
        if (!start || !event.buttons) return
        const dx = event.clientX - start.x
        if (Math.abs(dx) >= SWIPE_DISTANCE && Math.abs(dx) > Math.abs(event.clientY - start.y)) direction.current = dx < 0 ? 1 : -1
      }}
      onPointerUpCapture={() => {
        press.current = null
      }}
      onPointerCancelCapture={() => {
        press.current = null
      }}
    >
      <div className="absolute inset-0">
        <Swiper
          ref={swiper}
          aria-label="活动氛围图"
          loop={total > 1}
          stepByGesture
          showIndicator={false}
          autoplay={autoplay && !reducedMotion && !keyboardFocus && total > 1}
          autoplayInterval={autoplayInterval}
          onIndexChange={follow}
        >
          {slides.map((slide) => (
            <div key={slide.id} className="relative w-full" style={{ height: vars.supermarketHero.height }}>
              <img src={slide.background} alt="" className="block h-full w-full object-cover" />
              <ImageDim />
            </div>
          ))}
        </Swiper>
      </div>
      {/* 小商卡轨道：当前项排第一位，其余依次向右。横向拖动卡片同样切换 */}
      <div
        data-part="supermarket-hero-cards"
        className="absolute inset-x-0"
        // 竖向滚动交给页面，横向拖动留给卡片切换
        style={{ touchAction: 'pan-y', bottom: vars.space['24'], height: `calc(${vars.supermarketHero.cardImage} + ${vars.space['12']})` }}
        onPointerDown={(event) => {
          drag.current = { x: event.clientX, y: event.clientY, swiped: false }
        }}
        onPointerUp={endDrag}
        onClickCapture={(event) => {
          // 拖动结束时浏览器还会补一次点击，这一次不算点卡片
          if (drag.current?.swiped) {
            event.preventDefault()
            event.stopPropagation()
          }
          drag.current = null
        }}
      >
        <div
          data-part="supermarket-hero-track"
          className="absolute top-0"
          style={{ left: vars.space['12'], transform: `translateX(calc(${-position} * ${step}))`, transition: slideTransition }}
        >
          {offsets.map((offset) => {
            const place = position + offset
            const index = wrap(place, total)
            const slide = slides[index]!
            // 当前这张和露出一角的下一张可以操作；其余是循环用的陪衬，不重复响应、不进读屏
            const live = offset === 0 || (offset === 1 && total > 1)
            return (
              <div
                key={place}
                data-active={offset === 0}
                aria-hidden={!live}
                inert={!live}
                className="absolute top-0"
                style={{
                  transform: `translateX(calc(${place} * ${step}))`,
                  // 左边划出去的卡滑完再藏起来，静止时屏幕左缘不露边
                  visibility: offset < 0 ? 'hidden' : 'visible',
                  transition: offset < 0 && !reducedMotion ? `visibility 0s linear ${vars.motion.duration.slow}` : undefined,
                }}
              >
                <MiniCard
                  slide={slide}
                  active={offset === 0}
                  onSelect={!live ? undefined : offset === 0 ? onCardPress && (() => onCardPress({ id: slide.id })) : () => swiper.current?.swipeTo(index)}
                  onAdd={live ? onAdd : undefined}
                  onRemind={live ? onRemind : undefined}
                />
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export const supermarketHeroBlock = defineBlock({
  ...supermarketHeroDef,
  render: (props, ctx) => <SupermarketHero {...props} onCardPress={ctx.handler('cardPress')} onAdd={ctx.handler('add')} onRemind={ctx.handler('remind')} />,
})
