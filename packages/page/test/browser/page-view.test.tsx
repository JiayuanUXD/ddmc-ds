// PageView 的浏览器端集成测试（需求 7）：用夹具楼层（计数器 + 通用按钮）与夹具骨架（页面 + 浮层）
// 验证点击后计数加一、openOverlay 打开浮层、closeOverlay 关闭浮层、setState 应用 patch、
// toast/navigate 在设备容器内出现文字、set 直接赋值。夹具用 defineBlock/defineTemplate 现场定义，
// 不依赖 @ddmc-ds/blocks 的真实楼层（interfaces 说明：真实楼层在 Task 8 提供）。
import { defineBlock, defineTemplate } from '@ddmc-ds/blocks/contracts'
import { OptionalPressable, Pressable } from '@ddmc-ds/ui'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import type { ContentSource } from '../../src/refs.js'
import type { Registry } from '../../src/registry.js'
import type { PageConfig } from '../../src/schema.js'
import type { Issue } from '../../src/validate.js'
import { z } from '../../src/zod-zh.js'
import { PageView } from '../../src/PageView.js'

const counterBlock = defineBlock({
  name: 'CounterFixture',
  label: '计数器夹具',
  version: '1.0.0',
  status: 'draft',
  summary: '测试夹具：显示 $var 计数，点击 emit add',
  source: 'packages/page/test/fixtures/counter-fixture',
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
  source: 'packages/page/test/fixtures/button-fixture',
  props: z.object({ label: z.string().meta({ label: '文案' }) }),
  slots: ['content', 'footer'],
  events: [{ name: 'press', label: '点击' }],
  render: (props, ctx) => <Pressable onPress={() => ctx.emit('press')}>{props.label}</Pressable>,
})

/** final-fix D4：用 ctx.handler 而不是无条件的 () => ctx.emit(...)——页面没绑定 press 时
 * OptionalPressable 渲染成不可交互的 span，绑定了才是真正可聚焦、可点击的 Pressable（P1-R11）。 */
const optionalButtonBlock = defineBlock({
  name: 'OptionalButtonFixture',
  label: '可选按钮夹具',
  version: '1.0.0',
  status: 'draft',
  summary: '测试夹具：只在页面绑定了 press 时渲染成可交互控件',
  source: 'packages/page/test/fixtures/optional-button-fixture',
  props: z.object({ label: z.string().meta({ label: '文案' }) }),
  slots: ['content'],
  events: [{ name: 'press', label: '点击' }],
  render: (props, ctx) => {
    const press = ctx.handler('press')
    return <OptionalPressable onPress={press && (() => press())}>{props.label}</OptionalPressable>
  },
})

/** final-fix D5 第 2 条：事件名故意含 `~`/`/`，用来验证运行时 JSON Pointer 会像校验器一样转义
 * （`~`→`~0`、`/`→`~1`），而不是直接拼字符串模板把这两个字符原样嵌进去。 */
const weirdEventBlock = defineBlock({
  name: 'WeirdEventFixture',
  label: '怪事件名夹具',
  version: '1.0.0',
  status: 'draft',
  summary: '测试夹具：事件名包含 ~ 和 /',
  source: 'packages/page/test/fixtures/weird-event-fixture',
  props: z.object({ label: z.string().meta({ label: '文案' }) }),
  slots: ['content'],
  events: [{ name: 'a/b~c', label: '奇怪的事件名' }],
  render: (props, ctx) => <Pressable onPress={() => ctx.emit('a/b~c')}>{props.label}</Pressable>,
})

const pageTemplate = defineTemplate({
  name: 'FixturePageTemplate',
  label: '测试页面骨架',
  version: '1.0.0',
  status: 'draft',
  summary: '测试夹具：content/footer 插槽',
  source: 'packages/page/test/fixtures/page-template',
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
  source: 'packages/page/test/fixtures/sheet-template',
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
  blocks: { CounterFixture: counterBlock, ButtonFixture: buttonBlock, OptionalButtonFixture: optionalButtonBlock, WeirdEventFixture: weirdEventBlock },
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
      // final-fix D5 第 1 条：这个按钮切到的状态自己声明了一个不存在的浮层（下面 states.badOverlay），
      // 追加在数组末尾，不挪动上面几个按钮的下标（其它用例按下标断言路径）。
      { id: 'bad-overlay-state-btn', type: 'ButtonFixture', props: { label: '状态浮层缺失' }, on: { press: [{ action: 'setState', state: 'badOverlay' }] } },
      // final-fix D5 第 2 条：事件名含 ~ 和 /，绑定一个必定失败的动作，用来检查上报路径的转义。
      { id: 'weird', type: 'WeirdEventFixture', props: { label: '怪事件' }, on: { 'a/b~c': [{ action: 'setState', state: 'doesNotExist' }] } },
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
    // final-fix D5 第 1 条：状态自己声明的 overlay 指向一个页面根本没有的浮层名
    badOverlay: { label: '状态浮层缺失', overlay: 'doesNotExist' },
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

// final-fix D4（阶段方案 P1-R11）：BlockContext.handler 只在页面真的绑定了这个事件时才给楼层一个
// 回调，未绑定的控件应该渲染成不可交互元素，不是一个按下去什么都不会发生的假按钮。
const handlerConfig: PageConfig = {
  id: 'handler-fixture-page',
  title: '测试页（handler）',
  dsVersion: '1.0.0',
  template: { type: 'page' },
  slots: {
    content: [
      { id: 'unboundBtn', type: 'OptionalButtonFixture', props: { label: '未绑定' } },
      { id: 'boundBtn', type: 'OptionalButtonFixture', props: { label: '已绑定' }, on: { press: [{ action: 'toast', text: '点到了' }] } },
    ],
  },
}

describe('PageView：BlockContext.handler——未绑定事件的控件不渲染 <button>，绑定了才可点击触发动作（final-fix D4）', () => {
  it('未绑定 press 的实例渲染出文案，但不是一个 <button>（P1-R11：不允许出现看起来能点、其实是空操作的控件）', async () => {
    const screen = await render(<PageView config={handlerConfig} registry={registry} content={content} />)
    await expect.element(screen.getByText('未绑定')).toBeInTheDocument()
    const buttonTexts = [...screen.container.querySelectorAll('button')].map((b) => b.textContent)
    expect(buttonTexts).not.toContain('未绑定')
  })

  it('绑定了 press 的实例渲染成 <button>，点击后动作生效（toast 出现在设备容器内）', async () => {
    const screen = await render(<PageView config={handlerConfig} registry={registry} content={content} />)
    const buttonTexts = [...screen.container.querySelectorAll('button')].map((b) => b.textContent)
    expect(buttonTexts).toContain('已绑定')

    await screen.getByText('已绑定').click()

    await expect.element(page.getByText('点到了')).toBeInTheDocument()
  })
})

describe('PageView：状态声明的浮层在运行时不存在时通过 onIssue 上报 E_STATE_OVERLAY（final-fix D5 第 1 条）', () => {
  it('初始 state prop 指向的状态，其 overlay 字段指向不存在的浮层：onIssue 收到 E_STATE_OVERLAY，路径指向该状态的 overlay 字段，页面照常渲染（不是静默不显示任何东西）', async () => {
    const onIssue = vi.fn()
    const screen = await render(<PageView config={config} registry={registry} content={content} state="badOverlay" onIssue={onIssue} />)

    await expect.element(screen.getByText('counter: count 0')).toBeInTheDocument()
    const issue = onIssue.mock.calls.map(([i]) => i).find((i) => i.code === 'E_STATE_OVERLAY')
    expect(issue).toBeDefined()
    expect(issue.path).toBe('/states/badOverlay/overlay')
    expect(document.querySelector('[data-testid="sheet-overlay"]')).toBeNull()
  })

  it('setState 动作切到的状态，其 overlay 字段指向不存在的浮层：onIssue 收到 E_STATE_OVERLAY，vars 不受这次失败的 setState 影响', async () => {
    const onIssue = vi.fn()
    const screen = await render(<PageView config={config} registry={registry} content={content} onIssue={onIssue} />)

    await screen.getByText('状态浮层缺失').click()

    const issue = onIssue.mock.calls.map(([i]) => i).find((i) => i.code === 'E_STATE_OVERLAY')
    expect(issue).toBeDefined()
    expect(issue.path).toBe('/slots/content/8/on/press/0')
    expect(document.querySelector('[data-testid="sheet-overlay"]')).toBeNull()
    // 失败的 setState 不生效：count 还是初始值，不是 boosted 状态会给出的 100
    await expect.element(screen.getByText('counter: count 0')).toBeInTheDocument()
  })
})

describe('PageView：运行时 JSON Pointer 转义 ~ 与 /（final-fix D5 第 2 条）', () => {
  it('事件名 "a/b~c" 上报路径时转义成 "a~1b~0c"（RFC 6901：~→~0 在前，/→~1 在后）', async () => {
    const onIssue = vi.fn()
    const screen = await render(<PageView config={config} registry={registry} content={content} onIssue={onIssue} />)

    await screen.getByText('怪事件').click()

    const issue = onIssue.mock.calls.map(([i]) => i).find((i) => i.code === 'E_STATE_UNKNOWN')
    expect(issue).toBeDefined()
    expect(issue.path).toBe('/slots/content/9/on/a~1b~0c/0')
  })
})

/** final-fix D5 第 3 条的回归测试：把 onIssue 接到消费方自己的 state 上（最典型的用法——把问题收集起来
 * 展示成一个调试面板）。如果 PageView 在渲染期间直接调用 onIssue，这里的 setIssues 会在"渲染另一个
 * 组件期间触发 setState"这条 React 规则上出问题（轻则控制台警告，重则每次渲染都发现同一个结构性
 * 问题、又 setState、又渲染……死循环）。用一个总是渲染失败的楼层类型（UnknownBlockType 没有注册）
 * 制造一个"每次重渲染都会被重新发现一次"的持续性问题，验证收集到的 issues 不会随点击次数增长
 * （按 code+path 去重，只在第一次出现时经 onIssue 上报一次）。 */
function IssueCollectorHarness({ pageConfig }: { pageConfig: PageConfig }) {
  const [issues, setIssues] = useState<Issue[]>([])
  return (
    <>
      <PageView config={pageConfig} registry={registry} content={content} onIssue={(issue) => setIssues((prev) => [...prev, issue])} />
      <div data-testid="issue-count">{issues.length}</div>
      <div data-testid="issue-codes">{issues.map((i) => i.code).join(',')}</div>
    </>
  )
}

const dedupConfig: PageConfig = {
  id: 'dedup-fixture-page',
  title: '测试页（去重）',
  dsVersion: '1.0.0',
  template: { type: 'page' },
  vars: { count: 0 },
  slots: {
    content: [
      // 永远渲染失败（类型未注册）：每次重渲染都会被重新发现一次，是测试"持续性问题只上报一次"的
      // 理想夹具——不像动作失败那样只在点击的那一刻发生。
      { id: 'unknownBlock', type: 'DoesNotExistBlockType' },
      { id: 'counter', type: 'CounterFixture', props: { count: { $var: 'count' } }, on: { add: [{ action: 'increment', var: 'count' }] } },
    ],
  },
}

describe('PageView：渲染期间发现的问题在 effect 里上报，按 code+path 去重（final-fix D5 第 3 条）', () => {
  it('消费方把 onIssue 存进自己的 state 不会导致渲染期间的 setState 警告或死循环；多次触发重渲染后同一个结构性问题只被收集一次', async () => {
    const screen = await render(<IssueCollectorHarness pageConfig={dedupConfig} />)

    // 等首次渲染 + 首个 effect flush 完成
    await expect.element(screen.getByTestId('issue-codes')).toHaveTextContent('E_BLOCK_UNKNOWN')
    expect(screen.getByTestId('issue-count').element().textContent).toBe('1')

    // 点击计数器三次，每次都触发一次由 vars 变化引起的重渲染——unknownBlock 每次重渲染都会被
    // renderBlockEntry 重新判定一次"未知楼层"，如果没有去重，issue-count 会跟着涨到 4
    await screen.getByText('counter: count 0').click()
    await expect.element(screen.getByText('counter: count 1')).toBeInTheDocument()
    await screen.getByText('counter: count 1').click()
    await expect.element(screen.getByText('counter: count 2')).toBeInTheDocument()
    await screen.getByText('counter: count 2').click()
    await expect.element(screen.getByText('counter: count 3')).toBeInTheDocument()

    expect(screen.getByTestId('issue-count').element().textContent).toBe('1')
    expect(screen.getByTestId('issue-codes').element().textContent).toBe('E_BLOCK_UNKNOWN')
  })
})

describe('PageView：骨架级事件与楼层条件显隐', () => {
  const navTemplate = defineTemplate({
    name: 'NavTemplate',
    label: '导航骨架夹具',
    version: '1.0.0',
    status: 'draft',
    summary: '测试夹具：带返回事件的骨架',
    source: 'packages/page/test/fixtures/nav-template',
    props: z.object({}),
    slots: ['content'],
    events: [{ name: 'back', label: '点击返回' }] as const,
    render: (_props, slots, ctx) => {
      const onBack = ctx.handler?.('back')
      return (
        <div {...ctx.markers}>
          <OptionalPressable onPress={onBack ? () => onBack() : undefined}>骨架返回</OptionalPressable>
          {slots.content}
        </div>
      )
    },
  })

  const extendedRegistry: Registry = {
    ...registry,
    templates: { ...registry.templates, navTemplate },
  }

  it('点击骨架内绑定的事件触发 template.on 对应的动作流', async () => {
    const navConfig: PageConfig = {
      id: 'nav-fixture-page',
      title: '测试骨架事件',
      dsVersion: '1.0.0',
      template: {
        type: 'navTemplate',
        on: {
          back: [{ action: 'set', var: 'count', value: 99 }],
        },
      },
      vars: { count: 0 },
      slots: {
        content: [
          { id: 'counter', type: 'CounterFixture', props: { count: { $var: 'count' } } },
        ],
      },
    }

    const screen = await render(<PageView config={navConfig} registry={extendedRegistry} content={content} />)
    await expect.element(screen.getByText('counter: count 0')).toBeInTheDocument()

    // 点击骨架上的返回按钮，触发 set count 为 99
    await screen.getByText('骨架返回').click()
    await expect.element(screen.getByText('counter: count 99')).toBeInTheDocument()
  })

  it('楼层配置 visible: false 时不渲染该楼层', async () => {
    const hiddenConfig: PageConfig = {
      id: 'hidden-fixture-page',
      title: '测试静态显隐',
      dsVersion: '1.0.0',
      template: { type: 'page' },
      slots: {
        content: [
          { id: 'visibleBlock', type: 'ButtonFixture', props: { label: '可见楼层' } },
          { id: 'hiddenBlock', type: 'ButtonFixture', props: { label: '隐藏楼层' }, visible: false },
        ],
      },
    }

    const screen = await render(<PageView config={hiddenConfig} registry={registry} content={content} />)
    await expect.element(screen.getByText('可见楼层')).toBeInTheDocument()
    expect(screen.getByText('隐藏楼层').elements()).toHaveLength(0)
  })

  it('楼层配置 visible: { $var: "showBlock" } 时根据变量动态显隐', async () => {
    const dynamicConfig: PageConfig = {
      id: 'dynamic-fixture-page',
      title: '测试动态显隐',
      dsVersion: '1.0.0',
      template: { type: 'page' },
      vars: { showBlock: false },
      slots: {
        content: [
          {
            id: 'toggleBtn',
            type: 'ButtonFixture',
            props: { label: '切换显隐' },
            on: { press: [{ action: 'toggle', var: 'showBlock' }] },
          },
          {
            id: 'condBlock',
            type: 'ButtonFixture',
            props: { label: '条件展示内容' },
            visible: { $var: 'showBlock' },
          },
        ],
      },
    }

    const screen = await render(<PageView config={dynamicConfig} registry={registry} content={content} />)
    // 初始状态 showBlock 为 false，内容不出现
    expect(screen.getByText('条件展示内容').elements()).toHaveLength(0)

    // 点击切换显隐，toggle showBlock 为 true
    await screen.getByText('切换显隐').click()
    await expect.element(screen.getByText('条件展示内容')).toBeInTheDocument()

    // 再次点击切换显隐，toggle showBlock 为 false
    await screen.getByText('切换显隐').click()
    expect(screen.getByText('条件展示内容').elements()).toHaveLength(0)
  })
})
