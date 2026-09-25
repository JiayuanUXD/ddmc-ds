// 校验器测试：每个错误编号（需求 5 的表）至少一个用例。夹具楼层/骨架用 defineBlockContract/
// defineTemplateContract 现场定义（interfaces 说明："本任务在测试里定义夹具楼层与骨架；真实楼层
// 在 Task 8 提供"），不依赖 @ddmc-ds/blocks 的真实楼层。
import { defineBlockContract, defineTemplateContract } from '@ddmc-ds/blocks/contracts'
import { describe, expect, it } from 'vitest'
import type { ContentSource } from '../src/refs.js'
import type { ContractRegistry } from '../src/registry.js'
import { z } from '../src/zod-zh.js'
import { validatePage } from '../src/validate.js'

const counterContract = defineBlockContract({
  name: 'Counter',
  label: '计数器',
  version: '1.0.0',
  status: 'stable',
  summary: '测试夹具：显示一个数字',
  props: z.object({
    count: z.number().meta({ label: '计数' }),
    image: z.string().optional().meta({ label: '图片' }),
  }),
  slots: ['content'],
  events: [{ name: 'add', label: '点击加一' }],
})

const pageTemplateContract = defineTemplateContract({
  name: 'FixturePageTemplate',
  label: '测试页面骨架',
  version: '1.0.0',
  status: 'stable',
  summary: '测试夹具：提供 content/footer 插槽',
  props: z.object({ header: z.enum(['immersive', 'standard']).optional().meta({ label: '头部样式' }) }),
  slots: ['content', 'footer'],
})

const sheetTemplateContract = defineTemplateContract({
  name: 'FixtureSheetTemplate',
  label: '测试浮层骨架',
  version: '1.0.0',
  status: 'stable',
  summary: '测试夹具：浮层',
  props: z.object({}),
  slots: ['content'],
})

const registry: ContractRegistry = {
  blocks: { Counter: counterContract },
  templates: { page: pageTemplateContract, sheet: sheetTemplateContract },
}

const content: ContentSource = {
  mocks: { product: { name: '萝卜', gallery: { images: ['a.jpg', 'b.jpg'] } } },
  assetUrl: (path) => (path === 'ok.png' ? '/assets/ok.png' : undefined),
}

function basePage(overrides: Record<string, unknown> = {}): unknown {
  return {
    id: 'test-page',
    title: '测试页',
    dsVersion: '1.0.0',
    template: { type: 'page' },
    vars: { count: 0 },
    slots: {
      content: [{ id: 'c1', type: 'Counter', props: { count: { $var: 'count' } }, on: { add: [{ action: 'increment', var: 'count' }] } }],
    },
    ...overrides,
  }
}

function codesOf(issues: { code: string }[]): string[] {
  return issues.map((i) => i.code)
}

describe('validatePage：基准用例', () => {
  it('合法页面返回空数组', () => {
    expect(validatePage(basePage(), registry, content)).toEqual([])
  })
})

describe('E_SCHEMA：结构错误', () => {
  it('id 不是 kebab-case', () => {
    const issues = validatePage(basePage({ id: 'BadID' }), registry, content)
    expect(codesOf(issues)).toContain('E_SCHEMA')
    expect(issues.every((i) => i.level === 'error')).toBe(true)
  })

  it('结构错误时直接返回，不继续做其它检查', () => {
    const issues = validatePage({ not: 'a page' }, registry, content)
    expect(issues.length).toBeGreaterThan(0)
    expect(issues.every((i) => i.code === 'E_SCHEMA')).toBe(true)
  })
})

describe('E_DUP_ID：楼层 id 重复', () => {
  it('同一插槽内重复', () => {
    const issues = validatePage(
      basePage({
        slots: {
          content: [
            { id: 'c1', type: 'Counter', props: { count: 1 } },
            { id: 'c1', type: 'Counter', props: { count: 2 } },
          ],
        },
      }),
      registry,
      content,
    )
    const dup = issues.find((i) => i.code === 'E_DUP_ID')
    expect(dup).toBeDefined()
    expect(dup!.path).toBe('/slots/content/1/id')
  })

  it('跨浮层重复（页面楼层与浮层楼层同 id）', () => {
    const issues = validatePage(
      basePage({
        overlays: { detail: { template: { type: 'sheet' }, slots: { content: [{ id: 'c1', type: 'Counter', props: { count: 1 } }] } } },
      }),
      registry,
      content,
    )
    expect(codesOf(issues)).toContain('E_DUP_ID')
  })
})

describe('E_TEMPLATE_UNKNOWN：未知骨架', () => {
  it('页面骨架未注册', () => {
    const issues = validatePage(basePage({ template: { type: 'doesNotExist' } }), registry, content)
    const issue = issues.find((i) => i.code === 'E_TEMPLATE_UNKNOWN')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/template/type')
  })

  it('浮层骨架未注册', () => {
    const issues = validatePage(
      basePage({ overlays: { detail: { template: { type: 'doesNotExist' }, slots: { content: [] } } } }),
      registry,
      content,
    )
    const issue = issues.find((i) => i.code === 'E_TEMPLATE_UNKNOWN')
    expect(issue?.path).toBe('/overlays/detail/template/type')
  })
})

describe('E_SLOT_UNKNOWN：骨架没有这个插槽', () => {
  it('page 骨架只有 content/footer，没有 sidebar', () => {
    const issues = validatePage(basePage({ slots: { sidebar: [] } }), registry, content)
    const issue = issues.find((i) => i.code === 'E_SLOT_UNKNOWN')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/slots/sidebar')
  })
})

describe('E_BLOCK_UNKNOWN：未知楼层', () => {
  it('楼层类型未注册', () => {
    const issues = validatePage(basePage({ slots: { content: [{ id: 'c1', type: 'DoesNotExist' }] } }), registry, content)
    const issue = issues.find((i) => i.code === 'E_BLOCK_UNKNOWN')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/slots/content/0/type')
  })
})

describe('E_BLOCK_SLOT：楼层不能放进这个插槽', () => {
  it('Counter 只允许 content，放进 footer 报错', () => {
    const issues = validatePage(basePage({ slots: { footer: [{ id: 'c1', type: 'Counter', props: { count: 1 } }] } }), registry, content)
    const issue = issues.find((i) => i.code === 'E_BLOCK_SLOT')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/slots/footer/0')
  })
})

describe('E_PROPS：props 不符合楼层契约', () => {
  it('count 传了字符串（应为 number），逐条列出 zod 问题', () => {
    const issues = validatePage(basePage({ slots: { content: [{ id: 'c1', type: 'Counter', props: { count: '不是数字' } }] } }), registry, content)
    const issue = issues.find((i) => i.code === 'E_PROPS')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/slots/content/0/props/count')
    expect(issue!.level).toBe('error')
  })

  it('骨架自己的 props 不符合契约也报 E_PROPS（模板与楼层用同一套检查）', () => {
    const issues = validatePage(basePage({ template: { type: 'page', props: { header: '不合法的枚举值' } } }), registry, content)
    const issue = issues.find((i) => i.code === 'E_PROPS')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/template/props/header')
  })
})

describe('E_MOCK_MISSING：模拟数据不存在', () => {
  it('mock 文件不存在', () => {
    const issues = validatePage(
      basePage({ slots: { content: [{ id: 'c1', type: 'Counter', props: { count: 0, image: { $mock: 'missingFile.a' } } }] } }),
      registry,
      content,
    )
    const issue = issues.find((i) => i.code === 'E_MOCK_MISSING')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/slots/content/0/props/image')
  })

  it('mock 文件存在但路径不存在', () => {
    const issues = validatePage(
      basePage({ slots: { content: [{ id: 'c1', type: 'Counter', props: { count: 0, image: { $mock: 'product.doesNotExist' } } }] } }),
      registry,
      content,
    )
    expect(codesOf(issues)).toContain('E_MOCK_MISSING')
  })

  it('引用解析失败时不会额外报 E_PROPS（裁决 3：二选一）', () => {
    const issues = validatePage(
      basePage({ slots: { content: [{ id: 'c1', type: 'Counter', props: { count: 0, image: { $mock: 'missingFile.a' } } }] } }),
      registry,
      content,
    )
    const atSamePath = issues.filter((i) => i.path === '/slots/content/0/props/image')
    expect(atSamePath).toHaveLength(1)
    expect(atSamePath[0]!.code).toBe('E_MOCK_MISSING')
  })

  it('动作 set 的 value 字段里嵌套的 $mock 引用同样会被检查（不只是 props）', () => {
    const issues = validatePage(
      basePage({
        slots: { content: [{ id: 'c1', type: 'Counter', props: { count: 0 }, on: { add: [{ action: 'set', var: 'count', value: { $mock: 'missingFile.a' } }] } }] },
      }),
      registry,
      content,
    )
    const issue = issues.find((i) => i.code === 'E_MOCK_MISSING')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/slots/content/0/on/add/0/value')
  })
})

describe('E_ASSET_MISSING：资源不存在', () => {
  it('assetUrl 返回 undefined', () => {
    const issues = validatePage(
      basePage({ slots: { content: [{ id: 'c1', type: 'Counter', props: { count: 0, image: { $asset: 'missing.png' } } }] } }),
      registry,
      content,
    )
    const issue = issues.find((i) => i.code === 'E_ASSET_MISSING')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/slots/content/0/props/image')
  })
})

describe('E_ASSET_PATH：$asset 路径穿越（任务 9 fix round 1 #1）', () => {
  it('绝对路径：报 E_ASSET_PATH，不报 E_ASSET_MISSING（二选一，不重复报）', () => {
    const issues = validatePage(
      basePage({ slots: { content: [{ id: 'c1', type: 'Counter', props: { count: 0, image: { $asset: '/etc/passwd' } } }] } }),
      registry,
      content,
    )
    const issue = issues.find((i) => i.code === 'E_ASSET_PATH')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/slots/content/0/props/image')
    expect(codesOf(issues)).not.toContain('E_ASSET_MISSING')
  })

  it('包含 .. 段：报 E_ASSET_PATH', () => {
    const issues = validatePage(
      basePage({ slots: { content: [{ id: 'c1', type: 'Counter', props: { count: 0, image: { $asset: '../../../../etc/passwd' } } }] } }),
      registry,
      content,
    )
    expect(codesOf(issues)).toContain('E_ASSET_PATH')
  })
})

describe('E_VAR_UNKNOWN：引用了未声明的页面变量', () => {
  it('props 里的 $var', () => {
    const issues = validatePage(
      basePage({ slots: { content: [{ id: 'c1', type: 'Counter', props: { count: { $var: 'undeclared' } } }] } }),
      registry,
      content,
    )
    const issue = issues.find((i) => i.code === 'E_VAR_UNKNOWN')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/slots/content/0/props/count')
  })

  it('状态的 vars 里设置了未声明的变量', () => {
    const issues = validatePage(basePage({ states: { s1: { label: '状态1', vars: { undeclared: 1 } } } }), registry, content)
    const issue = issues.find((i) => i.code === 'E_VAR_UNKNOWN')
    expect(issue?.path).toBe('/states/s1/vars/undeclared')
  })
})

describe('E_EVENT_UNKNOWN：绑定了楼层契约没有声明的事件', () => {
  it('Counter 只有 add 事件', () => {
    const issues = validatePage(
      basePage({ slots: { content: [{ id: 'c1', type: 'Counter', props: { count: 0 }, on: { unknownEvent: [{ action: 'toast', text: 'hi' }] } }] } }),
      registry,
      content,
    )
    const issue = issues.find((i) => i.code === 'E_EVENT_UNKNOWN')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/slots/content/0/on/unknownEvent')
  })
})

describe('E_ACTION_TARGET：动作指向不存在的浮层、状态或变量', () => {
  it('openOverlay 指向不存在的浮层', () => {
    const issues = validatePage(
      basePage({ slots: { content: [{ id: 'c1', type: 'Counter', props: { count: 0 }, on: { add: [{ action: 'openOverlay', overlay: 'doesNotExist' }] } }] } }),
      registry,
      content,
    )
    const issue = issues.find((i) => i.code === 'E_ACTION_TARGET')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/slots/content/0/on/add/0')
  })

  it('setState 指向不存在的状态', () => {
    const issues = validatePage(
      basePage({ slots: { content: [{ id: 'c1', type: 'Counter', props: { count: 0 }, on: { add: [{ action: 'setState', state: 'doesNotExist' }] } }] } }),
      registry,
      content,
    )
    expect(codesOf(issues)).toContain('E_ACTION_TARGET')
  })

  it('increment 指向未声明的变量', () => {
    const issues = validatePage(
      basePage({ slots: { content: [{ id: 'c1', type: 'Counter', props: { count: 0 }, on: { add: [{ action: 'increment', var: 'undeclared' }] } }] } }),
      registry,
      content,
    )
    expect(codesOf(issues)).toContain('E_ACTION_TARGET')
  })

  it('set/toggle 也会检查目标变量是否声明', () => {
    const setIssues = validatePage(
      basePage({ slots: { content: [{ id: 'c1', type: 'Counter', props: { count: 0 }, on: { add: [{ action: 'set', var: 'undeclared', value: 1 }] } }] } }),
      registry,
      content,
    )
    expect(codesOf(setIssues)).toContain('E_ACTION_TARGET')

    const toggleIssues = validatePage(
      basePage({ slots: { content: [{ id: 'c1', type: 'Counter', props: { count: 0 }, on: { add: [{ action: 'toggle', var: 'undeclared' }] } }] } }),
      registry,
      content,
    )
    expect(codesOf(toggleIssues)).toContain('E_ACTION_TARGET')
  })
})

describe('E_STATE_OVERLAY：状态指向不存在的浮层', () => {
  it('状态自己的 overlay 字段指向不存在的浮层', () => {
    const issues = validatePage(basePage({ states: { s1: { label: '状态1', overlay: 'doesNotExist' } } }), registry, content)
    const issue = issues.find((i) => i.code === 'E_STATE_OVERLAY')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/states/s1/overlay')
    expect(codesOf(issues)).not.toContain('E_ACTION_TARGET')
  })

  it('overlay 是合法浮层名时不报错', () => {
    const issues = validatePage(
      basePage({ overlays: { detail: { template: { type: 'sheet' }, slots: { content: [] } } }, states: { s1: { label: '状态1', overlay: 'detail' } } }),
      registry,
      content,
    )
    expect(codesOf(issues)).not.toContain('E_STATE_OVERLAY')
  })
})

describe('E_STATE_PATCH：状态的 patch 指向不存在的楼层 id', () => {
  it('patch 键不是任何已声明的楼层 id', () => {
    const issues = validatePage(basePage({ states: { s1: { label: '状态1', patch: { doesNotExist: { count: 1 } } } } }), registry, content)
    const issue = issues.find((i) => i.code === 'E_STATE_PATCH')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/states/s1/patch/doesNotExist')
  })

  it('patch 键是合法楼层 id 时不报错', () => {
    const issues = validatePage(basePage({ states: { s1: { label: '状态1', patch: { c1: { count: 1 } } } } }), registry, content)
    expect(codesOf(issues)).not.toContain('E_STATE_PATCH')
  })
})

describe('W_EVENT_REF：$event 出现在动作之外', () => {
  it('props 里出现 $event 给警告', () => {
    const issues = validatePage(
      basePage({ slots: { content: [{ id: 'c1', type: 'Counter', props: { count: 0, image: { $event: 'foo' } } }] } }),
      registry,
      content,
    )
    const issue = issues.find((i) => i.code === 'W_EVENT_REF')
    expect(issue).toBeDefined()
    expect(issue!.level).toBe('warning')
    expect(issue!.path).toBe('/slots/content/0/props/image')
  })
})
