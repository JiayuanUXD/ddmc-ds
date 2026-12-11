import { useEffect, useRef, useState } from 'react'
import type { z } from 'zod'
import { vars } from '@ddmc-ds/tokens'
import { FloatingAction, ImageDim, OptionalPressable } from '@ddmc-ds/ui'
import { defineBlock } from '../define.js'
import { useStandalone } from '../use-standalone.js'
import { supermarketFloatingDef, type supermarketFloatingProps } from './supermarket-floating.contract.js'

type FloatingProps = z.infer<typeof supermarketFloatingProps> & { onCouponPress?: () => void }

const SCROLLER = '[data-part="primary-scroll-content"]'

function SupermarketFloating({ couponImage, backTopAlwaysVisible, onCouponPress }: FloatingProps) {
  const root = useRef<HTMLDivElement>(null)
  const [scrolled, setScrolled] = useState(false)
  // 只有真的放在可滚动的页面里，回顶按钮才可点
  const [scrollable, setScrollable] = useState(false)
  // 在页面里是零高度、悬在内容上；单独展示（组件示例）时按正常高度排版
  const standalone = useStandalone(root)
  const findScroller = () => root.current?.closest('[data-ddmc-template]')?.querySelector<HTMLElement>(SCROLLER)

  useEffect(() => {
    const scroller = findScroller()
    if (!scroller) return
    setScrollable(true)
    // 上滑超过三分之一屏再出现
    const update = () => setScrolled(scroller.scrollTop > scroller.clientHeight / 3)
    scroller.addEventListener('scroll', update, { passive: true })
    update()
    return () => scroller.removeEventListener('scroll', update)
  }, [])

  const edge = { width: vars.size['44'], height: vars.size['44'] }
  return (
    <div ref={root} data-part="supermarket-floating" className={standalone ? 'relative' : 'relative z-sticky h-0'}>
      <div
        className={standalone ? 'flex flex-col items-end' : 'absolute flex flex-col items-center'}
        style={
          standalone
            ? { paddingRight: vars.space['9'], paddingBottom: vars.space['12'], gap: vars.space['12'] }
            : { right: vars.space['9'], bottom: vars.space['12'], gap: vars.space['12'] }
        }
      >
        {couponImage && (
          <OptionalPressable onPress={onCouponPress} aria-label="领券" className="relative block overflow-hidden rounded-full bg-transparent p-0 text-center" style={edge}>
            <img src={couponImage} alt="" className="block h-full w-full" />
            <ImageDim />
          </OptionalPressable>
        )}
        {/* 回顶按钮没出现时也占位，领券入口不跳动 */}
        <div style={edge}>
          {(backTopAlwaysVisible || scrolled) && <FloatingAction variant="back-top" onPress={scrollable ? () => findScroller()?.scrollTo({ top: 0, behavior: 'smooth' }) : undefined} />}
        </div>
      </div>
    </div>
  )
}

export const supermarketFloatingBlock = defineBlock({
  ...supermarketFloatingDef,
  render: (props, ctx) => <SupermarketFloating {...props} onCouponPress={ctx.handler('couponPress')} />,
})
