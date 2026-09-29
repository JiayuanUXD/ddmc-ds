// 限量并发的加载队列（src/hooks/load-queue.ts）的纯逻辑。它不依赖 DOM，所以放在 node 的 "unit" project 里（任务 9 评审 Minor 5）。
// 预览 iframe 怎样经它排队、在页面上的表现，见 test/browser/preview-load-queue.test.tsx。
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createLoadQueue } from '../src/hooks/load-queue.js'

describe('createLoadQueue', () => {
  it('有空位就立刻开始；同时在加载的不超过 limit，多出来的按先后顺序排队，前面的释放了才轮到', () => {
    const queue = createLoadQueue(2)
    const started: string[] = []
    const releases = ['a', 'b', 'c', 'd'].map((name) => queue.enqueue(() => started.push(name)))
    expect(started, '前两个立刻开始').toEqual(['a', 'b'])
    releases[1]!()
    expect(started, 'b 释放，轮到 c').toEqual(['a', 'b', 'c'])
    releases[0]!()
    expect(started, 'a 释放，轮到 d').toEqual(['a', 'b', 'c', 'd'])
  })

  it('还没轮到就释放等于取消排队：不占名额，也不会开始', () => {
    const queue = createLoadQueue(1)
    const started: string[] = []
    const releaseA = queue.enqueue(() => started.push('a'))
    const releaseB = queue.enqueue(() => started.push('b'))
    queue.enqueue(() => started.push('c'))
    releaseB() // b 取消排队
    releaseA()
    expect(started, 'a 释放后直接轮到 c，b 被跳过').toEqual(['a', 'c'])
  })

  it('释放函数可以重复调用，只有第一次生效：不会多让出名额', () => {
    const queue = createLoadQueue(1)
    const started: string[] = []
    const releaseA = queue.enqueue(() => started.push('a'))
    queue.enqueue(() => started.push('b'))
    queue.enqueue(() => started.push('c'))
    releaseA()
    releaseA()
    releaseA()
    expect(started, '只让出一个名额，c 还在排队').toEqual(['a', 'b'])
  })
})

// 一次永远完成不了的加载（服务器或连接挂住）不能一直占着名额（任务 9 评审 Minor 2）：占满 maxHoldMs 就把名额让给后面的。
// 只归还名额，不打断这一个——它之后真的加载完再释放，也不会多让出一个名额。
describe('createLoadQueue：名额的最长占用时间', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('占满 maxHoldMs 还没释放：自动归还名额，轮到下一个；计时从轮到时开始，排队的时间不算', () => {
    const queue = createLoadQueue(1, { maxHoldMs: 1000 })
    const started: string[] = []
    const releaseA = queue.enqueue(() => started.push('a'))
    queue.enqueue(() => started.push('b'))
    queue.enqueue(() => started.push('c'))
    vi.advanceTimersByTime(999)
    expect(started, '还没到时间').toEqual(['a'])
    vi.advanceTimersByTime(1)
    expect(started, 'a 占满时长，名额让给 b').toEqual(['a', 'b'])
    releaseA() // a 后来才加载完：名额早已归还，不再多让
    expect(started, 'c 仍在排队').toEqual(['a', 'b'])
    vi.advanceTimersByTime(999)
    expect(started, 'b 从轮到它时（1000 毫秒）开始计时，还没到').toEqual(['a', 'b'])
    vi.advanceTimersByTime(1)
    expect(started, 'b 也占满时长，轮到 c').toEqual(['a', 'b', 'c'])
  })

  it('按时释放的名额，到点不会再被多还一次', () => {
    const queue = createLoadQueue(1, { maxHoldMs: 1000 })
    const started: string[] = []
    const releaseA = queue.enqueue(() => started.push('a'))
    queue.enqueue(() => started.push('b'))
    queue.enqueue(() => started.push('c'))
    vi.advanceTimersByTime(500)
    releaseA()
    expect(started, 'a 在 500 毫秒时加载完，轮到 b').toEqual(['a', 'b'])
    vi.advanceTimersByTime(500)
    expect(started, '到了 a 原来的时限（1000 毫秒）：a 早已释放，不能再让出一个名额给 c').toEqual(['a', 'b'])
    vi.advanceTimersByTime(500)
    expect(started, 'b 从 500 毫秒开始计时，到 1500 毫秒占满，轮到 c').toEqual(['a', 'b', 'c'])
  })

  it('不给 maxHoldMs 就不限时：名额只在释放时归还', () => {
    const queue = createLoadQueue(1)
    const started: string[] = []
    queue.enqueue(() => started.push('a'))
    queue.enqueue(() => started.push('b'))
    vi.advanceTimersByTime(24 * 60 * 60 * 1000)
    expect(started).toEqual(['a'])
  })
})
