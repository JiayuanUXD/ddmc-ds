import { useLayoutEffect, useRef, useState } from 'react'
import { OptionalPressable } from '@ddmc-ds/ui'
import './gather-summary.css'

/** 两种凑单入口共用；实测内容宽度同步推出标签、购物车和搜索框。 */
export function GatherSummary({ shown, label, part, background, color, onPress }: {
  shown: boolean
  label: string
  part: string
  background: string
  color: string
  onPress?: () => void
}) {
  const content = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    if (!content.current) return
    const measure = () => setWidth(content.current!.getBoundingClientRect().width)
    const observer = new ResizeObserver(measure)
    observer.observe(content.current)
    measure()
    return () => observer.disconnect()
  }, [])
  return <div data-part="gather-summary-slot" data-shown={shown} aria-hidden={!shown} inert={!shown} className="ddmc-gather-summary shrink-0" style={{ width: shown ? width : 0 }}>
    <div ref={content} className="ddmc-gather-summary-content pl-12">
      <OptionalPressable data-part={part} aria-label={part === 'gather-coupon-summary' ? '查看优惠券' : '查看活动说明'} onPress={shown ? onPress : undefined} className="hit-area-min-e relative flex h-32 shrink-0 items-center justify-center whitespace-nowrap rounded-full p-9 text-center type-header-11" style={{ backgroundColor: background, color }}>{label}</OptionalPressable>
    </div>
  </div>
}
