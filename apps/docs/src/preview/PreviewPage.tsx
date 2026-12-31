// `preview.html?kind=page&id=...&shell=1&state=...`：iframe 里渲染的整页预览，独立于文档站外壳。
// `PageView` 自己会包一层 `DeviceProvider`（layout.screen，390×844，D-7），这里不需要再包一层。
//
// `shell=1`：这个预览放在手机外壳的屏幕里（页面详情、页面总览卡片的外壳画在父文档里，设计负责人 2026-10-14 起是 iPhone 16 Pro 外观、去掉顶部的灵动岛）。
// 父文档的样式与 React 上下文都进不了 iframe，所以由地址告诉预览：带 shell=1（参数名与写法见 page-preview-src.ts）就把页面放进 InDeviceShell（@ddmc-ds/ui/device-shell），
// 用来给页面套外壳上下文（InDeviceShell）。2026-10-28 起状态栏不再画灵动岛、外壳内外视觉一致，带不带 shell=1 都一样。
//
// 阶段 2 任务 7：id/state 都改从查询参数读，不再是 `/preview/page/:id` 路径参数 + `?state=` 混合
// 的写法——原因见 PreviewComponent.tsx 顶部注释（独立构建入口，避开 Vitest 浏览器模式下
// `React.lazy` 经全新页面导航时的 `wrapDynamicImport` 报错）。
import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { PageView } from '@ddmc-ds/page'
import { vars } from '@ddmc-ds/tokens'
import { InDeviceShell } from '@ddmc-ds/ui/device-shell'
import type { Issue } from '@ddmc-ds/page/core'
import { useSearchParams } from 'react-router'
import { contentSource } from '../data/content-source.js'
import { findPage } from '../data/content.js'
import { pageRegistry } from '../data/demos.js'
import { isInShell } from './page-preview-src.js'
import './channel-transition.css'

/** 首页改版频道顺序：两个页面都在此列表内切换时，按下标差决定左右滑动方向并启用平滑背景过渡 */
const HOME_CHANNEL_ORDER = [
  'home-v2',
  'home-new-arrivals',
  'home-supermarket',
  'home-quality-love',
  'home-ranking',
  'home-fresh-weekly',
] as const

const CHANNEL_BG_ASSETS = [
  'home-v2/hero-bg.svg',
  'home-new-arrivals/hero-bg.svg',
  'home-supermarket/hero-bg.svg',
  'home-quality-love/hero-bg.jpg',
] as const

const INDICATOR_STRAIGHT_PATH =
  'M1.50001 2.50001C1.50001 2.50001 3.72224 2.50001 9.50001 2.50001C15.2778 2.50001 17.5 2.50001 17.5 2.50001'

type ChannelDirection = 'channel-forward' | 'channel-backward'
type IndicatorTone = 'inverse' | 'dark'

interface IndicatorSettleState {
  seq: number
  left: number
  top: number
  width: number
  height: number
  tone: IndicatorTone
}

function isHomeChannel(pageId: string | null): boolean {
  return Boolean(pageId && HOME_CHANNEL_ORDER.includes(pageId as (typeof HOME_CHANNEL_ORDER)[number]))
}

function channelDirection(from: string | null, to: string): ChannelDirection | null {
  if (!from || from === to) return null
  const fromIndex = HOME_CHANNEL_ORDER.indexOf(from as (typeof HOME_CHANNEL_ORDER)[number])
  const toIndex = HOME_CHANNEL_ORDER.indexOf(to as (typeof HOME_CHANNEL_ORDER)[number])
  if (fromIndex < 0 || toIndex < 0) return null
  return toIndex > fromIndex ? 'channel-forward' : 'channel-backward'
}

function indicatorToneFor(pageId: string | null, checkScroll: boolean): IndicatorTone {
  if (pageId !== 'home-quality-love') return 'dark'
  if (checkScroll) {
    const scroller = document.querySelector<HTMLElement>('[data-part="primary-scroll-content"]')
    if (scroller && scroller.scrollTop > 0) return 'dark'
  }
  return 'inverse'
}

/** 等新频道顶部背景图解码完成再让浏览器拍新快照，避免首切时背景闪白；超时兜底防止卡住过渡 */
function waitForBackgroundReady(): Promise<void> {
  const imgs = [...document.querySelectorAll<HTMLImageElement>('[data-part="page-background"] img, [data-part="hero-background"] img')]
  const pending = imgs.filter((img) => !img.complete || img.naturalWidth === 0)
  if (pending.length === 0) return Promise.resolve()
  const decodeAll = Promise.all(
    pending.map((img) =>
      typeof img.decode === 'function'
        ? img.decode().catch(() => {})
        : new Promise<void>((resolve) => {
            img.addEventListener('load', () => resolve(), { once: true })
            img.addEventListener('error', () => resolve(), { once: true })
          }),
    ),
  ).then(() => undefined)
  const timeout = new Promise<void>((resolve) => window.setTimeout(resolve, 180))
  return Promise.race([decodeAll, timeout])
}

function handleIssue(issue: Issue): void {
  // 页面配置在 content/ 里维护，预期不会触发；保留一个可见的兜底而不是静默吞掉运行时问题。
  console.error(`[docs] ${issue.code} ${issue.path} ${issue.message}`)
}

export function PreviewPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const urlId = searchParams.get('id')
  const urlState = searchParams.get('state') ?? undefined
  // 用本地同步状态驱动当前页面：React Router 的 setSearchParams 走内部 startTransition，
  // 直接放进 document.startViewTransition 会偶发未及时提交导致过渡失效。
  const [active, setActive] = useState<{ id: string | null; state: string | undefined }>({ id: urlId, state: urlState })
  const [indicatorSettle, setIndicatorSettle] = useState<IndicatorSettleState | null>(null)
  const lastUrlRef = useRef({ id: urlId, state: urlState })
  const navigationStack = useRef<string[]>([])
  const activeTransitionRef = useRef<ViewTransition | null>(null)
  const settleTimerRef = useRef<number | null>(null)
  const transitionSeq = useRef(0)
  const inShell = isInShell(searchParams)

  // 外部改写 URL（父页切换页面或切换状态下拉框）时同步回本地状态
  if (lastUrlRef.current.id !== urlId || lastUrlRef.current.state !== urlState) {
    lastUrlRef.current = { id: urlId, state: urlState }
    if (active.id !== urlId || active.state !== urlState) {
      setActive({ id: urlId, state: urlState })
    }
  }

  // 进入任一首页频道页后预加载其余频道的顶部背景，避免首次切换等待解码
  useEffect(() => {
    if (!isHomeChannel(active.id)) return
    for (const asset of CHANNEL_BG_ASSETS) {
      const url = contentSource.assetUrl(asset)
      if (!url) continue
      const img = new Image()
      img.src = url
    }
  }, [active.id])

  useEffect(
    () => () => {
      if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current)
      delete document.documentElement.dataset.channelTransition
      delete document.documentElement.dataset.channelIndicatorTone
      delete document.documentElement.dataset.channelIndicatorSettle
    },
    [],
  )

  const id = active.id
  const state = active.state
  const config = id ? findPage(id) : undefined

  if (!config) {
    return <p className="p-16 type-standard-14 text-secondary">未找到页面「{id}」。</p>
  }

  const clearSettle = (expectedSeq?: number) => {
    if (expectedSeq !== undefined && transitionSeq.current !== expectedSeq) return
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current)
      settleTimerRef.current = null
    }
    delete document.documentElement.dataset.channelIndicatorSettle
    setIndicatorSettle(null)
  }

  const startIndicatorBend = (seq: number, tone: IndicatorTone) => {
    if (transitionSeq.current !== seq) return
    const indicatorEl = document.querySelector<HTMLElement>('[data-part="home-channel-indicator"]')
    if (!indicatorEl) return
    const rect = indicatorEl.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return
    document.documentElement.dataset.channelIndicatorSettle = '1'
    flushSync(() => {
      setIndicatorSettle({
        seq,
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
        tone,
      })
    })
    settleTimerRef.current = window.setTimeout(() => clearSettle(seq), 430)
  }

  const syncUrl = (destination: string) => {
    lastUrlRef.current = { id: destination, state: undefined }
    setSearchParams(previous => {
      const next = new URLSearchParams(previous)
      next.set('id', destination)
      next.delete('state')
      return next
    })
  }

  const navigateWithTransition = (destination: string, direction: ChannelDirection | null) => {
    const commitDom = () => {
      flushSync(() => {
        setActive({ id: destination, state: undefined })
      })
    }

    clearSettle()

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (!direction || reducedMotion || typeof document.startViewTransition !== 'function') {
      commitDom()
      syncUrl(destination)
      return
    }

    // 连续快速点击时先干净结束上一次过渡，避免两次快照互斥导致丢动画
    activeTransitionRef.current?.skipTransition()

    const seq = ++transitionSeq.current
    const root = document.documentElement
    const nextTone = indicatorToneFor(destination, false)
    root.dataset.channelTransition = direction
    root.dataset.channelIndicatorTone = indicatorToneFor(id, true)

    const finishTransition = (shouldBend: boolean) => {
      if (transitionSeq.current !== seq) return
      delete root.dataset.channelTransition
      delete root.dataset.channelIndicatorTone
      activeTransitionRef.current = null
      if (shouldBend) startIndicatorBend(seq, nextTone)
    }

    const update = async () => {
      commitDom()
      if (transitionSeq.current === seq) {
        root.dataset.channelIndicatorTone = nextTone
      }
      await waitForBackgroundReady()
    }

    const attach = (transition: ViewTransition) => {
      activeTransitionRef.current = transition
      void transition.updateCallbackDone.then(() => syncUrl(destination), () => syncUrl(destination))
      void transition.finished.then(
        () => finishTransition(true),
        () => finishTransition(false),
      )
    }

    try {
      attach(
        document.startViewTransition({
          update,
          types: [direction],
        }),
      )
    } catch {
      try {
        attach(document.startViewTransition(update))
      } catch {
        finishTransition(false)
        commitDom()
        syncUrl(destination)
      }
    }
  }

  const view = (
    <>
      <PageView config={config} registry={pageRegistry} content={contentSource} state={state} onIssue={handleIssue} onNavigate={(to, options) => {
        // 只保存页面来源，不保存演示状态，避免返回时重新打开已关闭的弹窗。
        const destination = options?.back ? navigationStack.current.pop() ?? to : to
        if (!options?.back && id) navigationStack.current.push(id)
        navigateWithTransition(destination, channelDirection(id, destination))
        return destination !== id
      }} />
      {indicatorSettle && (
        <svg
          key={indicatorSettle.seq}
          aria-hidden="true"
          data-part="home-channel-indicator-bend"
          viewBox="0 0 19 5.00001"
          preserveAspectRatio="none"
          style={{
            left: indicatorSettle.left,
            top: indicatorSettle.top,
            width: indicatorSettle.width,
            height: indicatorSettle.height,
          }}
        >
          <path
            d={INDICATOR_STRAIGHT_PATH}
            stroke={indicatorSettle.tone === 'inverse' ? vars.color.text.inverse : vars.color.brand.default}
            onAnimationEnd={() => clearSettle(indicatorSettle.seq)}
          />
        </svg>
      )}
    </>
  )
  return inShell ? <InDeviceShell>{view}</InDeviceShell> : view
}
