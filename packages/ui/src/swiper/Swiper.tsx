// 视觉源：首页 Banner（Figma AJikPirZmrpaP59L6Gqhnn 19356:26329）与商品主图区（Figma AJikPirZmrpaP59L6Gqhnn 25708:142881，
// packages/blocks/src/product-gallery/rules.md:13）——两处目前都只是静态单图，源码明确写着
// "其余留待后续阶段实现轮播"，因此没有真正的多图轮播/指示点样式可比对（详见 rules.md
// 「决策：指示点样式的证据来源」）。
import type { CSSProperties, ReactNode } from 'react'
import { Children, forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { Swiper as AntdSwiper } from 'antd-mobile'
import type { SwiperRef as AntdSwiperRef } from 'antd-mobile'
import { componentMarkers } from '../contract/index.js'
import { swiperMeta } from './swiper.meta.js'
import './swiper.css'

export interface SwiperProps {
  /** 每一张幻灯片的内容，至少 1 个 */
  children: ReactNode
  /** 轮播区域（role="region"）的无障碍名称 */
  'aria-label': string
  /** 初始索引，不受控，默认 0 */
  defaultIndex?: number
  /** 是否循环，默认 false */
  loop?: boolean
  /** 单张幻灯片占可视区域的百分比；默认100，较小取值可露出下一张 */
  slideSize?: number
  /** 是否展示内置指示点；默认true，业务可使用自己的指示器 */
  showIndicator?: boolean
  /** 每次有效横滑只按已确认索引前进/后退一页，不从动画中间位置重新推算页码 */
  stepByGesture?: boolean
  /** 是否自动播放，默认 false；开启时鼠标悬停/键盘焦点进入会暂停 */
  autoplay?: boolean
  /** 自动播放间隔（毫秒） */
  autoplayInterval?: number
  /** 索引变化时触发，以 onIndexChange({ index }) 的形式调用（对象参数，CONVENTIONS.md §1） */
  onIndexChange?: (payload: { index: number }) => void
  className?: string
  style?: CSSProperties
}

export interface SwiperRef {
  /** 跳转到指定索引 */
  swipeTo: (index: number) => void
  /** 下一张 */
  swipeNext: () => void
  /** 上一张 */
  swipePrev: () => void
}

const markers = componentMarkers(swiperMeta)

/**
 * 横向轮播容器：封装 antd-mobile `Swiper`。轮播语义（WAI-ARIA carousel pattern）与自动播放悬停/
 * 焦点暂停 antd-mobile 都没有提供对应的 props（见 rules.md「决策」一节的证据），因此在外面包一层
 * `role="region"` 容器补齐这两项，不改动 antd-mobile 内部结构——`Swiper`/`Swiper.Item` 的
 * `NativeProps` 类型只允许透传 `className`/`style`/`tabIndex`/`aria-*`（`react` 的
 * `AriaAttributes`，不含 `role`），`role` 无法通过 props 转发到 antd 渲染出的真实节点，只能由我们
 * 自己的包装元素承担。
 *
 * 指示点样式（`.adm-page-indicator` 消费的 CSS 变量）在 `swiper.css` 的 `.ddmc-swiper` 作用域内
 * 映射到设计变量，取值证据见 rules.md。
 */
export const Swiper = forwardRef<SwiperRef, SwiperProps>(function Swiper(
  { children, 'aria-label': ariaLabel, defaultIndex = 0, loop = false, slideSize, showIndicator = true, stepByGesture = false, autoplay = false, autoplayInterval, onIndexChange, className, style },
  ref,
) {
  const antdRef = useRef<AntdSwiperRef>(null)
  const [paused, setPaused] = useState(false)
  const items = Children.toArray(children)
  const total = items.length
  const currentIndex = useRef(defaultIndex)
  const gesture = useRef<{ x: number; y: number; index: number; pointerId: number } | null>(null)
  const expectedIndex = useRef<number | undefined>(undefined)
  const correctionFrame = useRef<number | undefined>(undefined)

  useEffect(() => () => {
    if (correctionFrame.current !== undefined) cancelAnimationFrame(correctionFrame.current)
  }, [])
  useEffect(() => {
    if (!stepByGesture) return
    const onEnd = (event: PointerEvent) => finishGesture(event)
    const onCancel = () => { gesture.current = null }
    window.addEventListener('pointerup', onEnd, true)
    window.addEventListener('pointercancel', onCancel, true)
    return () => {
      window.removeEventListener('pointerup', onEnd, true)
      window.removeEventListener('pointercancel', onCancel, true)
    }
  }, [stepByGesture, loop, total, onIndexChange])

  function commit(index: number) {
    if (currentIndex.current === index) return
    currentIndex.current = index
    onIndexChange?.({ index })
  }

  function finishGesture(event: { clientX: number; clientY: number; pointerId: number }) {
    const start = gesture.current
    if (!start || start.pointerId !== event.pointerId || !total) return
    gesture.current = null
    const dx = start.x - event.clientX
    const dy = start.y - event.clientY
    const direction = Math.abs(dx) >= 8 && Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : 0
    const next = start.index + direction
    const target = loop ? (next + total) % total : Math.max(0, Math.min(total - 1, next))
    expectedIndex.current = target
    commit(target)
    if (correctionFrame.current !== undefined) cancelAnimationFrame(correctionFrame.current)
    // Native mouseup/touchend still completes the library drag. Reconcile after it using the
    // gesture's starting index, rather than the spring's unfinished physical position.
    correctionFrame.current = requestAnimationFrame(() => {
      antdRef.current?.swipeTo(target)
      expectedIndex.current = undefined
      correctionFrame.current = undefined
    })
  }

  useImperativeHandle(ref, () => ({
    swipeTo: (index) => antdRef.current?.swipeTo(index),
    swipeNext: () => antdRef.current?.swipeNext(),
    swipePrev: () => antdRef.current?.swipePrev(),
  }))

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      onPointerDownCapture={stepByGesture ? (event) => {
        if (!event.isPrimary || event.button !== 0) return
        gesture.current = { x: event.clientX, y: event.clientY, index: currentIndex.current, pointerId: event.pointerId }
      } : undefined}
      onDragStartCapture={(event) => {
        // 图片的原生拖拽会抢走鼠标序列，导致 antd 的轮播手势无法完成。
        if (event.target instanceof HTMLImageElement) event.preventDefault()
      }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {/* className/style 落在 AntdSwiper 本身（.adm-swiper 节点），不是外层的 role=region
       * 包装层：`--height`/`--width`/`--border-radius`/`--track-padding` 是 antd-mobile 自己消费的
       * CSS 变量，而 `.adm-swiper` 的样式表（swiper.css，antd-mobile 内部那份，不是本组件同名的
       * 包装层样式）在**自己**这个节点上用默认值重新声明了 `--height: auto` 等——与指示点
       * `.adm-page-indicator` 重新声明 `--dot-color` 等同一个模式（见本目录 swiper.css 顶部注释），
       * 写在外层祖先节点上的同名自定义属性会被这层重新声明遮蔽，必须直接写在 antd 读取这些变量的
       * 节点自己身上才生效。 */}
      <AntdSwiper
        {...markers}
        ref={antdRef}
        className={['ddmc-swiper', className].filter(Boolean).join(' ')}
        style={style}
        defaultIndex={defaultIndex}
        loop={loop}
        slideSize={slideSize}
        autoplay={autoplay && !paused}
        autoplayInterval={autoplayInterval}
        indicator={showIndicator && total > 1 ? undefined : false}
        onIndexChange={(index) => {
          if (!stepByGesture) {
            currentIndex.current = index
            onIndexChange?.({ index })
          } else if (expectedIndex.current === undefined || expectedIndex.current === index) commit(index)
        }}
      >
        {items.map((child, index) => (
          <AntdSwiper.Item key={index}>
            {/* h-full w-full：`Swiper.Item` 渲染的 `.adm-swiper-item` 是 height:100% 撑起来的
             * （由 antd 内部的 .adm-swiper-slide/-track/-track-inner 逐层 100% 传递下来），这里插入
             * 的 role=group 包装层如果不显式声明同样的 100%，会在这条百分比高度链路中间断开——
             * 子节点（如 <img className="h-full">）的 100% 会失去可解析的参照对象，退化成 0
             * （只有像本组件示例里那种自带固有宽高的 <img> 恰好不受影响，不能依赖这个巧合）。 */}
            <div role="group" aria-roledescription="slide" aria-label={`第 ${index + 1} 张，共 ${total} 张`} className="block h-full w-full">
              {child}
            </div>
          </AntdSwiper.Item>
        ))}
      </AntdSwiper>
    </div>
  )
})
