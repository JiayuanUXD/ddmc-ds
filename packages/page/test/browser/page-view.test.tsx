// PageView 的浏览器端集成测试（需求 7）：用夹具楼层（计数器 + 通用按钮）与夹具骨架（页面 + 浮层）
// 验证点击后计数加一、openOverlay 打开浮层、closeOverlay 关闭浮层、setState 应用 patch、
// toast/navigate 在设备容器内出现文字、set 直接赋值。夹具用 defineBlock/defineTemplate 现场定义，
// 不依赖 @ddmc-ds/blocks 的真实楼层（interfaces 说明：真实楼层在 Task 8 提供）。
import { defineBlock, defineTemplate } from '@ddmc-ds/blocks/contracts'
import { Pressable } from '@ddmc-ds/ui'
import { describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import type { ContentSource } from '../../src/refs.js'
import type { Registry } from '../../src/registry.js'
import type { PageConfig } from '../../src/schema.js'
import { z } from '../../src/zod-zh.js'
import { PageView } from '../../src/PageView.js'

const counterBlock = defineBlock({
  name: 'CounterFixture',
  label: '计数器夹具',
  version: '1.0.0',
  status: 'draft',
  summary: '测试夹具：显示 $var 计数，点击 emit add',
  props: z.object({ count: z.number().meta({ label: '计数' }) }),
  slots: ['content'],
  events: [{ name: 'add', label: '加一' }],
  render: (props, ctx) => <Pressable onPress={() => ctx.emit('add')}>{`${ctx.id}: count ${props.count}`}</Pressable>,
})

const buttonBlock = defineBlock({
  name: 'ButtonFixture',
  label: '按钮夹具',
  version: '1.0.0',
  status: 'draft',
  summary: '测试夹具：点击 emit press',
  props: z.object({ label: z.string().meta({ label: '文案' }) }),
  slots: ['content', 'footer'],
  events: [{ name: 'press', label: '点击' }],
  render: (props, ctx) => <Pressable onPress={() => ctx.emit('press')}>{props.label}</Pressable>,
})

const pageTemplate = defineTemplate({
  name: 'FixturePageTemplate',
  label: '测试页面骨架',
  version: '1.0.0',
  status: 'draft',
  summary: '测试夹具：content/footer 插槽',
  props: z.object({}),
  slots: ['content', 'footer'],
  render: (_props, slots, ctx) => (
    <div {...ctx.markers}>
      {slots.content}
      {slots.footer}
    </div>
  ),
})

const sheetTemplate = defineTemplate({
  name: 'FixtureSheetTemplate',
  label: '测试浮层骨架',
  version: '1.0.0',
  status: 'draft',
  summary: '测试夹具：浮层，带关闭按钮',
  props: z.object({}),
  slots: ['content'],
  render: (_props, slots, ctx) => (
    <div {...ctx.markers} data-testid="sheet-overlay">
      {slots.content}
      <Pressable onPress={() => ctx.closeOverlay?.()}>关闭</Pressable>
    </div>
  ),
})

const registry: Registry = {
  blocks: { CounterFixture: counterBlock, ButtonFixture: buttonBlock },
  templates: { page: pageTemplate, sheet: sheetTemplate },
}

const content: ContentSource = { mocks: {}, assetUrl: () => undefined }

const config: PageConfig = {
  id: 'fixture-page',
  title: '测试页',
  dsVersion: '1.0.0',
  template: { type: 'page' },
  vars: { count: 0 },
  slots: {
    content: [
      {
        id: 'counter',
        type: 'CounterFixture',
        props: { count: { $var: 'count' } },
        on: { add: [{ action: 'increment', var: 'count' }, { action: 'toast', text: '已加一' }] },
      },
      { id: 'open-overlay-btn', type: 'ButtonFixture', props: { label: '打开浮层' }, on: { press: [{ action: 'openOverlay', overlay: 'detail' }] } },
      { id: 'boost-btn', type: 'ButtonFixture', props: { label: '加成' }, on: { press: [{ action: 'setState', state: 'boosted' }] } },
      { id: 'set-btn', type: 'ButtonFixture', props: { label: '直接赋值' }, on: { press: [{ action: 'set', var: 'count', value: 42 }] } },
      { id: 'nav-btn', type: 'ButtonFixture', props: { label: '去首页' }, on: { press: [{ action: 'navigate', to: 'home' }] } },
      { id: 'bad-set-btn', type: 'ButtonFixture', props: { label: '坏引用赋值' }, on: { press: [{ action: 'set', var: 'count', value: { $mock: 'missing.a' } }] } },
      { id: 'bad-state-btn', type: 'ButtonFixture', props: { label: '坏状态' }, on: { press: [{ action: 'setState', state: 'doesNotExist' }] } },
      { id: 'bad-overlay-btn', type: 'ButtonFixture', props: { label: '坏浮层' }, on: { press: [{ action: 'openOverlay', overlay: 'doesNotExist' }] } },
    ],
  },
  overlays: {
    detail: {
      template: { type: 'sheet' },
      slots: { content: [{ id: 'detail-counter', type: 'CounterFixture', props: { count: { $var: 'count' } } }] },
    },
  },
  states: {
    boosted: { label: '加成', patch: { counter: { count: 100 } }, overlay: 'detail' },
  },
}

describe('PageView：楼层渲染与 $var 响应式', () => {
  it('初始渲染出计数器的当前值', async () => {
    const screen = await render(<PageView config={config} registry={registry} content={content} />)
    await expect.element(screen.getByText('counter: count 0')).toBeInTheDocument()
  })

  it('点击计数器：emit add → increment 动作生效，计数加一', async () => {
    const screen = await render(<PageView config={config} registry={registry} content={content} />)
    await screen.getByText('counter: count 0').click()
    await expect.element(screen.getByText('counter: count 1')).toBeInTheDocument()
  })

  it('点击计数器同时触发 toast，在设备容器内出现文字', async () => {
    const screen = await render(<PageView config={config} registry={registry} content={content} />)
    await screen.getByText('counter: count 0').click()
    await expect.element(page.getByText('已加一')).toBeInTheDocument()
  })
})

describe('PageView：openOverlay / closeOverlay', () => {
  it('点击「打开浮层」后出现浮层，内容用当前 vars 渲染', async () => {
    const screen = await render(<PageView config={config} registry={registry} content={content} />)
    expect(document.querySelector('[data-testid="sheet-overlay"]')).toBeNull()

    await screen.getByText('打开浮层').click()

    await expect.element(screen.getByTestId('sheet-overlay')).toBeInTheDocument()
    await expect.element(screen.getByText('detail-counter: count 0')).toBeInTheDocument()
  })

  it('点击浮层里的「关闭」后浮层消失', async () => {
    const screen = await render(<PageView config={config} registry={registry} content={content} />)
    await screen.getByText('打开浮层').click()
    await expect.element(screen.getByTestId('sheet-overlay')).toBeInTheDocument()

    await screen.getByText('关闭').click()

    await expect.element(screen.getByTestId('sheet-overlay')).not.toBeInTheDocument()
  })
})

describe('PageView：setState 应用 patch 并自动打开状态声明的浮层', () => {
  it('点击「加成」：楼层 props 被 patch 覆盖，且 detail 浮层自动打开', async () => {
    const screen = await render(<PageView config={config} registry={registry} content={content} />)

    await screen.getByText('加成').click()

    // patch 覆盖了 counter 的 props.count，页面上应显示 patch 的值（100），不是当前 var（仍是 0）
    await expect.element(screen.getByText('counter: count 100')).toBeInTheDocument()
    // boosted 状态声明了 overlay: 'detail'，应该自动打开
    await expect.element(screen.getByTestId('sheet-overlay')).toBeInTheDocument()
    // detail-counter 没有被 patch，展示的是（重置后的）var，而不是 patch 值
    await expect.element(screen.getByText('detail-counter: count 0')).toBeInTheDocument()
  })
})

describe('PageView：set 与 navigate', () => {
  it('set 动作直接把 var 赋值为字面量', async () => {
    const screen = await render(<PageView config={config} registry={registry} content={content} />)
    await screen.getByText('直接赋值').click()
    await expect.element(screen.getByText('counter: count 42')).toBeInTheDocument()
  })

  it('navigate 调用 showToast("将跳转到 <to>")', async () => {
    const screen = await render(<PageView config={config} registry={registry} content={content} />)
    await screen.getByText('去首页').click()
    await expect.element(page.getByText('将跳转到 home')).toBeInTheDocument()
  })
})

describe('PageView：动作失败通过 onIssue 上报，不会崩溃（fix round 1 #2）', () => {
  it('set 的 value 引用了不存在的 $mock：onIssue 收到 E_MOCK_MISSING 与精确路径，页面照常可用', async () => {
    const onIssue = vi.fn()
    const screen = await render(<PageView config={config} registry={registry} content={content} onIssue={onIssue} />)

    await screen.getByText('坏引用赋值').click()

    expect(onIssue).toHaveBeenCalled()
    const issue = onIssue.mock.calls.map(([i]) => i).find((i) => i.code === 'E_MOCK_MISSING')
    expect(issue).toBeDefined()
    expect(issue.path).toBe('/slots/content/5/on/press/0')
    expect(issue.level).toBe('error')

    // 页面没有崩溃：其它楼层照常响应
    await screen.getByText('counter: count 0').click()
    await expect.element(screen.getByText('counter: count 1')).toBeInTheDocument()
  })

  it('setState 指向不存在的状态：onIssue 收到 E_STATE_UNKNOWN', async () => {
    const onIssue = vi.fn()
    const screen = await render(<PageView config={config} registry={registry} content={content} onIssue={onIssue} />)

    await screen.getByText('坏状态').click()

    const issue = onIssue.mock.calls.map(([i]) => i).find((i) => i.code === 'E_STATE_UNKNOWN')
    expect(issue).toBeDefined()
    expect(issue.path).toBe('/slots/content/6/on/press/0')
  })

  it('openOverlay 指向不存在的浮层：onIssue 收到 E_ACTION_TARGET，浮层不会打开', async () => {
    const onIssue = vi.fn()
    const screen = await render(<PageView config={config} registry={registry} content={content} onIssue={onIssue} />)

    await screen.getByText('坏浮层').click()

    const issue = onIssue.mock.calls.map(([i]) => i).find((i) => i.code === 'E_ACTION_TARGET')
    expect(issue).toBeDefined()
    expect(issue.path).toBe('/slots/content/7/on/press/0')
    expect(document.querySelector('[data-testid="sheet-overlay"]')).toBeNull()
  })
})
