import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { vars } from '@ddmc-ds/tokens'

function readMotion(body: HTMLElement) {
  const style = getComputedStyle(body)
  const read = (variable: string) => style.getPropertyValue(variable.slice(4, -1)).trim()
  return {
    enterDuration: read(vars.sheet.enterDuration), exitDuration: read(vars.sheet.exitDuration),
    maskEnterDuration: read(vars.sheet.maskEnterDuration), maskExitDuration: read(vars.sheet.maskExitDuration),
    returnDuration: read(vars.sheet.returnDuration), enterEasing: read(vars.sheet.enterEasing),
    exitEasing: read(vars.sheet.exitEasing), maskEnterEasing: read(vars.sheet.maskEnterEasing),
    dismissDistance: read(vars.sheet.dismissDistance), dismissVelocity: Number.parseFloat(read(vars.sheet.dismissVelocity)),
    dampingRatio: Number.parseFloat(read(vars.sheet.dampingRatio)),
  }
}
const milliseconds = (value: string) => Number.parseFloat(value) * (value.endsWith('ms') ? 1 : 1000)

/** Popup 负责挂载与遮罩；独立控制 translate，避免与它内部的 transform 弹簧叠加。 */
export function useSheetMotion(visible: boolean, inPlace: boolean, panelRef: RefObject<HTMLDivElement | null>, contentRef: RefObject<HTMLDivElement | null>, container: HTMLElement, onClose: () => void) {
  const [present, setPresent] = useState(visible)
  const visibleRef = useRef(visible)
  const onCloseRef = useRef(onClose)
  visibleRef.current = visible
  onCloseRef.current = onClose
  const animations = useRef<Animation[]>([])
  const ready = useRef(false)

  useLayoutEffect(() => { if (visible) setPresent(true) }, [visible])

  useEffect(() => {
    if (inPlace || !present) return
    let frame = 0
    let cancelled = false
    const start = () => {
      const body = panelRef.current?.closest<HTMLElement>('.ddmc-sheet-body')
      if (!body) { frame = requestAnimationFrame(start); return }
      const motion = readMotion(body)
      const mask = body.parentElement?.querySelector<HTMLElement>('.adm-mask')
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
      const currentTranslate = getComputedStyle(body).translate
      const currentOpacity = mask ? getComputedStyle(mask).opacity : '0'
      const interrupted = animations.current.some((animation) => animation.playState === 'running')
      animations.current.forEach((animation) => animation.cancel())
      ready.current = false
      const from = interrupted ? currentTranslate : visible ? '0 100%' : currentTranslate
      const to = visible ? '0 0' : '0 100%'
      const panelAnimation = body.animate([{ translate: from === 'none' ? '0 0' : from }, { translate: to }], {
        duration: reduced ? 0 : milliseconds(visible ? motion.enterDuration : motion.exitDuration),
        easing: visible ? motion.enterEasing : motion.exitEasing,
        fill: 'forwards',
      })
      const running = [panelAnimation]
      if (mask) running.push(mask.animate([{ opacity: interrupted ? currentOpacity : visible ? '0' : '1' }, { opacity: visible ? '1' : '0' }], {
        duration: reduced ? 0 : milliseconds(visible ? motion.maskEnterDuration : motion.maskExitDuration),
        easing: visible ? motion.maskEnterEasing : motion.exitEasing,
        fill: 'forwards',
      }))
      animations.current = running
      void panelAnimation.finished.then(() => {
        if (cancelled) return
        ready.current = visible
        if (!visible) setPresent(false)
      }).catch(() => {})
    }
    start()
    return () => { cancelled = true; cancelAnimationFrame(frame) }
  }, [visible, present, inPlace, container, panelRef])

  useEffect(() => () => animations.current.forEach((animation) => animation.cancel()), [])

  useEffect(() => {
    if (inPlace || !visible || !present) return
    let cleanup = () => {}
    let frame = 0
    const bind = () => {
      const body = panelRef.current?.closest<HTMLElement>('.ddmc-sheet-body')
      if (!body) { frame = requestAnimationFrame(bind); return }
      const motion = readMotion(body)
      let gesture: { x: number; y: number; lastY: number; time: number; sampleDuration: number; velocity: number; distance: number; content: boolean; dragging: boolean } | null = null
      let returning: Animation | undefined
      const restore = () => {
        if (!gesture?.dragging) { gesture = null; return }
        const distance = gesture.distance
        gesture = null
        // x(t)=(1+ωt)e^(-ωt)：阻尼比 1，无过冲，末帧精确落零。
        const frames = Array.from({ length: 31 }, (_, index) => {
          const t = index / 30
          const response = -Math.log(0.001) * t * motion.dampingRatio
          return { translate: `0 ${index === 30 ? 0 : distance * (1 + response) * Math.exp(-response)}px` }
        })
        const animation = body.animate(frames, { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : milliseconds(motion.returnDuration), fill: 'forwards' })
        returning = animation
        void animation.finished.then(() => { if (returning === animation) { body.style.translate = '0 0'; animation.cancel() } }).catch(() => {})
      }
      const begin = (x: number, y: number, time: number, target: EventTarget | null) => {
        if (!ready.current || !(target instanceof Element) || target.closest('button, input, textarea, select, a, [contenteditable="true"]')) return
        returning?.cancel()
        gesture = { x, y, lastY: y, time, sampleDuration: 1, velocity: 0, distance: 0, content: !!contentRef.current?.contains(target), dragging: false }
      }
      const move = (x: number, y: number, time: number, event: Event) => {
        if (!gesture) return
        if (gesture.content && (contentRef.current?.scrollTop ?? 0) > 0) {
          gesture.y = y; gesture.lastY = y; gesture.time = time; return
        }
        const distance = Math.max(0, y - gesture.y)
        if (!gesture.dragging && Math.abs(x - gesture.x) > distance) { gesture = null; return }
        if (distance <= 0 && !gesture.dragging) return
        if (event.cancelable) event.preventDefault()
        gesture.sampleDuration = Math.max(1, time - gesture.time)
        gesture.velocity = (y - gesture.lastY) / gesture.sampleDuration * 1000
        gesture.lastY = y; gesture.time = time; gesture.distance = distance
        if (!gesture.dragging) {
          animations.current[0]?.cancel()
          gesture.dragging = true
        }
        body.style.translate = `0 ${distance}px`
      }
      const end = (time: number) => {
        if (!gesture) return
        // 松手前停顿会降低速度，避免把早先的快速移动误判为松手速度。
        const velocity = gesture.velocity * gesture.sampleDuration / (gesture.sampleDuration + Math.max(0, time - gesture.time))
        if (gesture.dragging && (gesture.distance >= Number.parseFloat(motion.dismissDistance) || velocity >= motion.dismissVelocity)) {
          onCloseRef.current()
          frame = requestAnimationFrame(() => { if (visibleRef.current) restore(); else gesture = null })
        } else restore()
      }
      const touchStart = (event: TouchEvent) => { if (event.touches.length !== 1) { restore(); return }; const t = event.touches[0]!; begin(t.clientX, t.clientY, event.timeStamp, event.target) }
      const touchMove = (event: TouchEvent) => { if (event.touches.length !== 1) { restore(); return }; const t = event.touches[0]!; move(t.clientX, t.clientY, event.timeStamp, event) }
      const touchEnd = (event: TouchEvent) => end(event.timeStamp)
      const pointerDown = (event: PointerEvent) => { if (event.pointerType !== 'mouse' || event.button !== 0) return; begin(event.clientX, event.clientY, event.timeStamp, event.target); if (gesture) { event.stopPropagation(); body.setPointerCapture(event.pointerId) } }
      const pointerMove = (event: PointerEvent) => { if (event.pointerType === 'mouse') move(event.clientX, event.clientY, event.timeStamp, event) }
      const pointerUp = (event: PointerEvent) => { if (event.pointerType === 'mouse') end(event.timeStamp) }
      body.addEventListener('touchstart', touchStart, { passive: true })
      body.addEventListener('touchmove', touchMove, { passive: false })
      body.addEventListener('touchend', touchEnd)
      body.addEventListener('touchcancel', restore)
      body.addEventListener('pointerdown', pointerDown)
      body.addEventListener('pointermove', pointerMove)
      body.addEventListener('pointerup', pointerUp)
      body.addEventListener('pointercancel', restore)
      cleanup = () => {
        returning?.cancel()
        body.removeEventListener('touchstart', touchStart)
        body.removeEventListener('touchmove', touchMove)
        body.removeEventListener('touchend', touchEnd)
        body.removeEventListener('touchcancel', restore)
        body.removeEventListener('pointerdown', pointerDown)
        body.removeEventListener('pointermove', pointerMove)
        body.removeEventListener('pointerup', pointerUp)
        body.removeEventListener('pointercancel', restore)
      }
    }
    bind()
    return () => { cancelAnimationFrame(frame); cleanup() }
  }, [visible, present, inPlace, container, panelRef, contentRef])

  return inPlace ? visible : present
}
