import { useLayoutEffect, useRef, useState } from 'react'
import { vars } from '@ddmc-ds/tokens'

/** 按金额和单位的实际总宽选档；位数不决定字号，容器变宽后重新从默认档开始。 */
export function CouponAmount({ amount, kind }: { amount: string; kind: 'reduction' | 'discount' }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const rowRef = useRef<HTMLSpanElement>(null)
  const numberRef = useRef<HTMLSpanElement>(null)
  const [font, setFont] = useState<string>(vars.text.price['36'])

  useLayoutEffect(() => {
    const container = containerRef.current, row = rowRef.current, number = numberRef.current
    if (!container || !row || !number) return
    let active = true
    const fit = () => {
      if (!active || container.getBoundingClientRect().width === 0) return
      for (const candidate of [vars.text.price['36'], vars.couponCard.amountTextMedium, vars.text.price['28']]) {
        // 测量当前字体下整行（含¥或折）的宽度，最后一次赋值即实际采用档位。
        number.style.font = candidate
        if (row.getBoundingClientRect().width <= container.getBoundingClientRect().width) break
      }
      setFont(number.style.font)
    }
    fit()
    let width = container.getBoundingClientRect().width
    let frame = 0
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(([entry]) => {
      if (!entry || entry.contentRect.width === width) return
      width = entry.contentRect.width
      // 只响应宽度；下一帧选档，避免金额行高变化在观察回调中形成布局循环。
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(fit)
    })
    observer?.observe(container)
    const fonts = document.fonts
    void fonts?.ready.then(fit)
    fonts?.addEventListener?.('loadingdone', fit)
    return () => {
      active = false
      cancelAnimationFrame(frame)
      observer?.disconnect()
      fonts?.removeEventListener?.('loadingdone', fit)
    }
  }, [amount, kind])

  return <div ref={containerRef} data-part="coupon-amount" className="-mx-9 flex min-w-0 justify-center" style={{ width: 'calc(100% + ' + vars.space['18'] + ')' }}>
    <span ref={rowRef} data-part="coupon-amount-row" className="inline-flex shrink-0 items-baseline whitespace-nowrap">
      {kind === 'reduction' && <span className="type-price-14">¥</span>}
      <span ref={numberRef} data-part="coupon-amount-number" style={{ font }}>{amount}</span>
      {kind === 'discount' && <span className="type-standard-14">折</span>}
    </span>
  </div>
}
