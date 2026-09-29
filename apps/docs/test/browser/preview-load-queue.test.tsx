// 预览排队加载（任务 9b）。组件页的示例预览（含「用法」里的组件预览）与页面总览的缩略图，每个都是一个完整的预览应用：生产构建一次要
// 请求约 245 个文件，开发服务器约 940 个模块。同源的 iframe 与外壳共用一个渲染进程，浏览器对一个渲染进程同时进行的请求数有上限
// （实测 Chromium 153 是 1,350 个），几个预览一起加载时，超出上限的请求直接失败（net::ERR_INSUFFICIENT_RESOURCES），那个预览的
// 模块图加载失败、留下一块空白。所以全站只有一个预览队列（src/hooks/usePreviewLoadSlot.ts），同时加载的不超过 MAX_LOADING_PREVIEWS 个。
//
// 本文件不加载真实的预览应用：iframe 一律改指 about:blank（lightPreviewFrames），真实的 load 事件被拦住（holdLoadEvents），
// 名额什么时候归还由用例手动发出的 load 事件决定，结果与网络快慢无关。
import { useState } from 'react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { App } from '../../src/App.js'
import { createLoadQueue } from '../../src/hooks/load-queue.js'
import type { LoadQueue } from '../../src/hooks/load-queue.js'
import { useLoadSlot } from '../../src/hooks/useLoadSlot.js'
import { MAX_LOADING_PREVIEWS } from '../../src/hooks/usePreviewLoadSlot.js'
import { ExamplePreview } from '../../src/pages/components/ExampleCard.js'
import { PagesOverview } from '../../src/pages/pages/PagesOverview.js'
import { LAZY_WAIT } from './lazy-wait.js'
import { holdLoadEvents, lightPreviewFrames } from './preview-frames.js'

/** 等两帧：让异步的界面更新（副作用、排队的名额）有机会发生 */
const twoFrames = () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))

interface ObserverRecord {
  callback: IntersectionObserverCallback
  target?: Element
}

/** 可控的 IntersectionObserver 替身：自己永远不报「进入视口」，由用例对指定的元素调 enter */
function controlledIntersectionObserver() {
  const records: ObserverRecord[] = []
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      record: ObserverRecord
      constructor(callback: IntersectionObserverCallback) {
        this.record = { callback }
        records.push(this.record)
      }
      observe(target: Element) {
        this.record.target = target
      }
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return []
      }
    },
  )
  return {
    /** 让这个元素「进入视口」。观察者是在渲染之后的副作用里建立的，先等它出现 */
    async enter(target: Element) {
      await expect.poll(() => records.some((record) => record.target === target)).toBe(true)
      records.find((record) => record.target === target)!.callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver)
    },
  }
}

/** 每个被观察的元素都立刻「进入视口」：页面上所有的预览一起想加载（高屏上一整页的示例都在视口附近） */
function everythingInView() {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(private readonly callback: IntersectionObserverCallback) {}
      observe(target: Element) {
        queueMicrotask(() => this.callback([{ isIntersecting: true, target } as unknown as IntersectionObserverEntry], this as unknown as IntersectionObserver))
      }
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return []
      }
    },
  )
}

const cleanups: (() => void)[] = []
let original: { width: number; height: number }

beforeEach(() => {
  original = { width: window.innerWidth, height: window.innerHeight }
  lightPreviewFrames()
  cleanups.push(holdLoadEvents())
})

afterEach(async () => {
  for (const cleanup of cleanups.splice(0)) cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  await page.viewport(original.width, original.height)
})

/** 用 useLoadSlot 排队的最小组件：拿到名额才出现，「加载完」按钮就是 onLoad */
function Slot({ queue, name, wanted = true }: { queue: LoadQueue; name: string; wanted?: boolean }) {
  const { granted, onLoad } = useLoadSlot(queue, wanted)
  return granted ? (
    <button type="button" onClick={onLoad}>
      {name} 加载完
    </button>
  ) : null
}

describe('useLoadSlot：挂载跟着名额走', () => {
  // 任务 9 评审 Minor 1：拿到名额的标记如果从不复位，想加载 → 不想 → 又想，第二次会不排队就直接挂载（绕过上限），
  // 或者一直占着一个永远还不回来的名额
  it('不想加载了就归还名额、立刻卸载；再想加载要重新排队，不能直接挂回去', async () => {
    const queue = createLoadQueue(1)
    let setWantedA: (wanted: boolean) => void = () => {}
    function Harness() {
      const [wantedA, setA] = useState(true)
      setWantedA = setA
      return (
        <>
          <Slot queue={queue} name="A" wanted={wantedA} />
          <Slot queue={queue} name="B" />
        </>
      )
    }
    const screen = await render(<Harness />)
    await expect.element(screen.getByRole('button', { name: 'A 加载完' })).toBeInTheDocument()
    expect(screen.container.querySelectorAll('button'), 'B 排队').toHaveLength(1)

    setWantedA(false)
    await expect.element(screen.getByRole('button', { name: 'B 加载完' })).toBeInTheDocument()
    expect(screen.container.querySelectorAll('button'), 'A 卸载，名额给了 B').toHaveLength(1)

    setWantedA(true)
    await twoFrames()
    expect(screen.container.querySelectorAll('button'), '名额在 B 手里，A 重新排队，不直接挂回去').toHaveLength(1)

    await screen.getByRole('button', { name: 'B 加载完' }).click()
    await expect.element(screen.getByRole('button', { name: 'A 加载完' })).toBeInTheDocument()
  })

  it('还在排队时卸载：取消排队，不占名额', async () => {
    const queue = createLoadQueue(1)
    let setShowB: (show: boolean) => void = () => {}
    function Harness() {
      const [showB, setB] = useState(true)
      setShowB = setB
      return (
        <>
          <Slot queue={queue} name="A" />
          {showB && <Slot queue={queue} name="B" />}
          <Slot queue={queue} name="C" />
        </>
      )
    }
    const screen = await render(<Harness />)
    await expect.element(screen.getByRole('button', { name: 'A 加载完' })).toBeInTheDocument()
    setShowB(false)
    await twoFrames()
    await screen.getByRole('button', { name: 'A 加载完' }).click()
    // B 已经取消排队，A 让出的名额给 C
    await expect.element(screen.getByRole('button', { name: 'C 加载完' })).toBeInTheDocument()
    expect(screen.container.querySelectorAll('button'), '名额只有一个：A 挂载着但已让出，C 拿到').toHaveLength(2)
  })
})

describe('组件页的示例预览排队加载', () => {
  it(`进入视口的预览同时加载的不超过 ${MAX_LOADING_PREVIEWS} 个：「用法」里的组件预览排最前，前面的 load 了才挂载下一个`, async () => {
    everythingInView()
    const screen = await render(
      <MemoryRouter initialEntries={['/components/Button']}>
        <App />
      </MemoryRouter>,
    )
    await expect.element(screen.getByRole('heading', { level: 2, name: '示例' })).toBeInTheDocument()
    const frames = () => [...document.querySelectorAll<HTMLIFrameElement>('[data-docs-article] iframe')]
    const previews = document.querySelectorAll('[data-docs-article] h3[id^="example-"]').length + 1 // 每个示例一个，加上「用法」里的一个
    expect(previews, '前提：想加载的预览比名额多').toBeGreaterThan(MAX_LOADING_PREVIEWS)

    await expect.poll(() => frames().length, LAZY_WAIT).toBe(MAX_LOADING_PREVIEWS)
    await twoFrames()
    expect(frames(), '名额占满，其余排队').toHaveLength(MAX_LOADING_PREVIEWS)
    expect(frames()[0]!.title).toBe('组件预览')

    frames()[0]!.dispatchEvent(new Event('load'))
    await expect.poll(() => frames().length, LAZY_WAIT).toBe(MAX_LOADING_PREVIEWS + 1)
    await twoFrames()
    expect(frames(), '只让出一个名额').toHaveLength(MAX_LOADING_PREVIEWS + 1)
  })

  // 浏览器的请求上限是按渲染进程（一个标签页）算的，不按页面算：页面总览与组件页用同一个队列，任何时候加起来都不超过上限
  it('页面总览的缩略图与示例预览共用一个队列：缩略图占满名额时，示例预览排队', async () => {
    await page.viewport(1280, 960)
    const io = controlledIntersectionObserver()
    const screen = await render(
      <MemoryRouter>
        <PagesOverview />
        <div data-testid="example">
          <ExamplePreview contractName="Button" demoName="default" isTemplate={false} title="组件预览" />
        </div>
      </MemoryRouter>,
    )
    const thumbs = [...document.querySelectorAll('.docs-page-thumb')]
    expect(thumbs.length, '前提：缩略图比名额多').toBeGreaterThan(MAX_LOADING_PREVIEWS)
    const loading = thumbs.slice(0, MAX_LOADING_PREVIEWS)
    for (const thumb of loading) await io.enter(thumb)
    await expect.poll(() => loading.every((thumb) => thumb.querySelector('iframe')), LAZY_WAIT).toBe(true)

    await io.enter(screen.getByTestId('example').element().firstElementChild!)
    await twoFrames()
    expect(document.querySelector('iframe[title="组件预览"]'), '名额都被缩略图占着，示例预览排队').toBeNull()

    loading[0]!.querySelector('iframe')!.dispatchEvent(new Event('load'))
    await expect.poll(() => document.querySelector('iframe[title="组件预览"]'), LAZY_WAIT).not.toBeNull()
  })
})
