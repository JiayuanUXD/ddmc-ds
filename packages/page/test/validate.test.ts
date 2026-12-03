// 校验器测试：每个错误编号（需求 5 的表）至少一个用例。夹具楼层/骨架用 defineBlockContract/
// defineTemplateContract 现场定义（interfaces 说明："本任务在测试里定义夹具楼层与骨架；真实楼层
// 在 Task 8 提供"），不依赖 @ddmc-ds/blocks 的真实楼层。
import { defineBlockContract, defineTemplateContract } from '@ddmc-ds/blocks/contracts'
import type { PageCheckContext } from '@ddmc-ds/ui/contracts'
import { tokenPathSchema } from '@ddmc-ds/ui/contracts'
import type { LiteTokenManifest } from '@ddmc-ds/tokens/manifest'
import { describe, expect, it, vi } from 'vitest'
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
  source: 'packages/page/test/fixtures/counter',
  props: z.object({
    count: z.number().meta({ label: '计数' }),
    image: z.string().optional().meta({ label: '图片' }),
  }),
  slots: ['content'],
  events: [{ name: 'add', label: '点击加一' }],
})

/** D1 第 5 条夹具：声明一条页面级检查，count 恰好等于 999 时判定不通过 */
const checkRunSpy = vi.fn((ctx: PageCheckContext) => (ctx.props.count as number) !== 999)
const checkedContract = defineBlockContract({
  name: 'Checked',
  label: '受检楼层',
  version: '1.0.0',
  status: 'stable',
  summary: '测试夹具：声明一条页面级 checks',
  source: 'packages/page/test/fixtures/checked',
  props: z.object({ count: z.number().meta({ label: '计数' }) }),
  slots: ['content'],
  checks: [{ id: 'CHECK_NOT_999', level: 'warning', message: 'count 不应该等于 999', run: checkRunSpy }],
})

const pageTemplateContract = defineTemplateContract({
  name: 'FixturePageTemplate',
  label: '测试页面骨架',
  version: '1.0.0',
  status: 'stable',
  summary: '测试夹具：提供 content/footer 插槽',
  source: 'packages/page/test/fixtures/page-template',
  props: z.object({ header: z.enum(['immersive', 'standard']).optional().meta({ label: '头部样式' }) }),
  slots: ['content', 'footer'],
})

const sheetTemplateContract = defineTemplateContract({
  name: 'FixtureSheetTemplate',
  label: '测试浮层骨架',
  version: '1.0.0',
  status: 'stable',
  summary: '测试夹具：浮层',
  source: 'packages/page/test/fixtures/sheet-template',
  props: z.object({}),
  slots: ['content'],
})

/** E_EVENT_FIELD 夹具（阶段 3 任务 2 裁决 1）：四个事件覆盖全部场景——`select` 载荷是单个叶子字段
 * （测第一段有效/无效、深一段落在叶子上不可证伪）；`filter` 载荷带一个嵌套对象字段 `scope` 与一个
 * 数组字段 `tags`（测深一段落在对象里有效/无效、落在数组上不可证伪）；`adjust` 载荷的嵌套对象字段
 * 带 `.optional()`（测 coreOf 剥壳后仍按对象核对）；`open` 不带载荷（测"该事件不带载荷"）。 */
const pickerContract = defineBlockContract({
  name: 'Picker',
  label: '选择器',
  version: '1.0.0',
  status: 'stable',
  summary: '测试夹具：多种载荷形状的事件',
  source: 'packages/page/test/fixtures/picker',
  props: z.object({ label: z.string().meta({ label: '文案' }) }),
  slots: ['content'],
  events: [
    { name: 'select', label: '选中', payload: z.object({ item: z.string().meta({ label: '项目' }) }) },
    {
      name: 'filter',
      label: '筛选',
      payload: z.object({
        scope: z
          .object({ min: z.number().meta({ label: '最小值' }), max: z.number().meta({ label: '最大值' }) })
          .meta({ label: '范围' }),
        tags: z.array(z.string()).meta({ label: '标签' }),
      }),
    },
    {
      name: 'adjust',
      label: '调整',
      payload: z.object({
        range: z
          .object({ from: z.number().meta({ label: '起' }), to: z.number().meta({ label: '止' }) })
          .optional()
          .meta({ label: '区间' }),
      }),
    },
    { name: 'open', label: '打开' },
  ],
})

/** E_TOKEN_PATH 夹具（阶段 3 修复轮 Track D，final-review.md I4）：仿 Tag 的 tone/gradient 形状——
 * 一个顶层必填 tokenKind 字段（accent）、一个嵌套对象（tone.{bg,text}，bg 可选、text 必填）、一个
 * 数组（swatches[].color），覆盖 walkTokenKindFields 需要处理的三种结构。 */
const toneSchema = z.object({
  bg: tokenPathSchema('color').optional().meta({ label: '背景色' }),
  text: tokenPathSchema('color').meta({ label: '文字色' }),
})
const swatchSchema = z.object({ color: tokenPathSchema('color').meta({ label: '色板取值' }) })
const tokenFieldsContract = defineBlockContract({
  name: 'TokenFields',
  label: '设计变量字段夹具',
  version: '1.0.0',
  status: 'draft',
  summary: '测试夹具：覆盖 tokenKind 字段的三种结构（顶层/嵌套对象/数组）',
  source: 'packages/page/test/fixtures/token-fields',
  props: z.object({
    accent: tokenPathSchema('color').meta({ label: '强调色' }),
    gradient: tokenPathSchema('gradient').optional().meta({ label: '渐变' }),
    tone: toneSchema.optional().meta({ label: '色调' }),
    swatches: z.array(swatchSchema).optional().meta({ label: '色板' }),
  }),
  slots: ['content'],
})

/** 测试用的精简设计变量清单：只登记 E_TOKEN_PATH 用例需要的几条路径，不依赖真实构建产物
 * （与本文件其它夹具一致的"不依赖真实注册表"哲学）。`color.brand.default`/`color.text.inverse`
 * 是合法颜色路径；`gradient.brand` 是合法渐变路径；故意不登记 `promo-bar.surge-bg`，用来模拟
 * "语法合法但清单里不存在"的情形。 */
const tokenManifest: LiteTokenManifest = {
  version: 1,
  generatedAt: '2026-01-01T00:00:00.000Z',
  byType: {
    color: ['color.brand.default', 'color.text.inverse'],
    gradient: ['gradient.brand'],
  },
}

const registry: ContractRegistry = {
  blocks: { Counter: counterContract, Checked: checkedContract, Picker: pickerContract, TokenFields: tokenFieldsContract },
  templates: { page: pageTemplateContract, sheet: sheetTemplateContract },
}

const content: ContentSource = {
  mocks: {
    product: { name: '萝卜', gallery: { images: ['a.jpg', 'b.jpg'] } },
    full: { count: 5, image: 'ok.png' },
    fullBogus: { count: 5, bogus: '多出来的字段' },
    // final-fix D2 夹具：mock 数据内部嵌套引用
    nestedAsset: { count: 1, image: { $asset: 'ok.png' } },
    nestedAssetMissing: { count: 1, image: { $asset: 'missing.png' } },
    remoteMock: { count: 1, image: 'https://example.com/pic.jpg' },
    cycleA: { $mock: 'cycleB' },
    cycleB: { $mock: 'cycleA' },
  },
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

describe('校验器递归扫描 $mock 数据内部的引用（final-fix D2）', () => {
  it('mock 内部嵌套的 $asset 存在时不报错', () => {
    const issues = validatePage(
      basePage({ slots: { content: [{ id: 'c1', type: 'Counter', props: { $mock: 'nestedAsset' } }] } }),
      registry,
      content,
    )
    expect(codesOf(issues)).not.toContain('E_ASSET_MISSING')
  })

  it('mock 内部嵌套的 $asset 缺失时报 E_ASSET_MISSING，路径顺着 mock 的结构延伸到具体字段', () => {
    const issues = validatePage(
      basePage({ slots: { content: [{ id: 'c1', type: 'Counter', props: { $mock: 'nestedAssetMissing' } }] } }),
      registry,
      content,
    )
    const issue = issues.find((i) => i.code === 'E_ASSET_MISSING')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/slots/content/0/props/image')
  })

  it('mock → mock 循环引用报 E_MOCK_CYCLE，不会栈溢出，也不会掩盖成 E_PROPS', () => {
    const issues = validatePage(
      basePage({ slots: { content: [{ id: 'c1', type: 'Counter', props: { $mock: 'cycleA' } }] } }),
      registry,
      content,
    )
    const issue = issues.find((i) => i.code === 'E_MOCK_CYCLE')
    expect(issue).toBeDefined()
    expect(issue!.level).toBe('error')
    expect(codesOf(issues)).not.toContain('E_PROPS')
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

describe('E_EVENT_FIELD：set 动作 value 里的 $event 引用必须在事件 payload 里声明（阶段 3 任务 2 裁决 1）', () => {
  function pickerOn(event: string, action: Record<string, unknown>): unknown {
    return basePage({ slots: { content: [{ id: 'p1', type: 'Picker', props: { label: 'x' }, on: { [event]: [action] } }] } })
  }

  it('裸 $event（空字符串，整个载荷）总是合法，即使这个事件不带载荷', () => {
    const issues = validatePage(pickerOn('open', { action: 'set', var: 'count', value: { $event: '' } }), registry, content)
    expect(codesOf(issues)).not.toContain('E_EVENT_FIELD')
  })

  it('事件不带载荷时引用具体字段报错，hint 是"该事件不带载荷"', () => {
    const issues = validatePage(pickerOn('open', { action: 'set', var: 'count', value: { $event: 'item' } }), registry, content)
    const issue = issues.find((i) => i.code === 'E_EVENT_FIELD')
    expect(issue).toBeDefined()
    expect(issue!.level).toBe('error')
    expect(issue!.path).toBe('/slots/content/0/on/open/0/value')
    expect(issue!.hint).toBe('该事件不带载荷')
  })

  it('第一段字段名不在 payload 里报错，hint 列出可用字段', () => {
    const issues = validatePage(pickerOn('select', { action: 'set', var: 'count', value: { $event: 'wrongField' } }), registry, content)
    const issue = issues.find((i) => i.code === 'E_EVENT_FIELD')
    expect(issue).toBeDefined()
    expect(issue!.hint).toContain('item')
  })

  it('第一段字段名有效（叶子类型）时不报错', () => {
    const issues = validatePage(pickerOn('select', { action: 'set', var: 'count', value: { $event: 'item' } }), registry, content)
    expect(codesOf(issues)).not.toContain('E_EVENT_FIELD')
  })

  it('深一段落在叶子字段（字符串）上：无法证明是错的，不报错', () => {
    const issues = validatePage(pickerOn('select', { action: 'set', var: 'count', value: { $event: 'item.sub' } }), registry, content)
    expect(codesOf(issues)).not.toContain('E_EVENT_FIELD')
  })

  it('深一段落在嵌套对象字段（scope）里且存在时不报错', () => {
    const issues = validatePage(pickerOn('filter', { action: 'set', var: 'count', value: { $event: 'scope.min' } }), registry, content)
    expect(codesOf(issues)).not.toContain('E_EVENT_FIELD')
  })

  it('深一段落在嵌套对象字段（scope）里但不存在时报错，hint 列出该对象自己的字段（不是整个 payload 的字段）', () => {
    const issues = validatePage(pickerOn('filter', { action: 'set', var: 'count', value: { $event: 'scope.nonexistent' } }), registry, content)
    const issue = issues.find((i) => i.code === 'E_EVENT_FIELD')
    expect(issue).toBeDefined()
    expect(issue!.hint).toContain('min')
    expect(issue!.hint).toContain('max')
    expect(issue!.hint).not.toContain('tags')
  })

  it('深一段落在数组字段（tags）上：无法证明是错的，不报错', () => {
    const issues = validatePage(pickerOn('filter', { action: 'set', var: 'count', value: { $event: 'tags.0' } }), registry, content)
    expect(codesOf(issues)).not.toContain('E_EVENT_FIELD')
  })

  it('嵌套对象字段带 optional 时，剥掉 optional 后仍按对象核对更深一段——有效字段不报错', () => {
    const issues = validatePage(pickerOn('adjust', { action: 'set', var: 'count', value: { $event: 'range.from' } }), registry, content)
    expect(codesOf(issues)).not.toContain('E_EVENT_FIELD')
  })

  it('嵌套对象字段带 optional 时，剥掉 optional 后仍按对象核对更深一段——无效字段报错', () => {
    const issues = validatePage(pickerOn('adjust', { action: 'set', var: 'count', value: { $event: 'range.bogus' } }), registry, content)
    expect(codesOf(issues)).toContain('E_EVENT_FIELD')
  })

  it('事件名本身未知时不重复报 E_EVENT_FIELD（已经报了 E_EVENT_UNKNOWN，载荷形状本来就无从得知）', () => {
    const issues = validatePage(pickerOn('bogus', { action: 'set', var: 'count', value: { $event: 'whatever' } }), registry, content)
    expect(codesOf(issues)).toContain('E_EVENT_UNKNOWN')
    expect(codesOf(issues)).not.toContain('E_EVENT_FIELD')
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

  it('set 动作的 value 里出现 $event 不给警告（唯一合法出现的位置，final-fix D1 第 4 条）', () => {
    const issues = validatePage(
      basePage({ slots: { content: [{ id: 'c1', type: 'Counter', props: { count: 0 }, on: { add: [{ action: 'set', var: 'count', value: { $event: 'delta' } }] } }] } }),
      registry,
      content,
    )
    expect(codesOf(issues)).not.toContain('W_EVENT_REF')
  })
})

describe('W_PROP_UNKNOWN：契约没有声明的参数（final-fix D1 第 1 条）', () => {
  it('楼层 props 里多出契约没有的键，给警告并列出可用参数作为提示', () => {
    const issues = validatePage(
      basePage({ slots: { content: [{ id: 'c1', type: 'Counter', props: { count: 0, outOfStok: 'yes' } }] } }),
      registry,
      content,
    )
    const issue = issues.find((i) => i.code === 'W_PROP_UNKNOWN')
    expect(issue).toBeDefined()
    expect(issue!.level).toBe('warning')
    expect(issue!.path).toBe('/slots/content/0/props/outOfStok')
    expect(issue!.message).toContain('outOfStok')
    expect(issue!.hint).toContain('count')
  })

  it('骨架 props 多出未声明的键同样给警告', () => {
    const issues = validatePage(basePage({ template: { type: 'page', props: { header: 'immersive', bogusProp: 1 } } }), registry, content)
    const issue = issues.find((i) => i.code === 'W_PROP_UNKNOWN')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/template/props/bogusProp')
  })

  it('运行时仍然容错：W_PROP_UNKNOWN 是警告不是错误，不影响其余校验通过', () => {
    const issues = validatePage(
      basePage({ slots: { content: [{ id: 'c1', type: 'Counter', props: { count: 0, bogusProp: 1 } }] } }),
      registry,
      content,
    )
    expect(issues.every((i) => i.code !== 'W_PROP_UNKNOWN' || i.level === 'warning')).toBe(true)
    expect(codesOf(issues)).not.toContain('E_PROPS')
  })

  it('整个 props 就是一个 $mock 引用时，不应该把 "$mock" 这个键本身误判成未知参数', () => {
    const issues = validatePage(
      basePage({ slots: { content: [{ id: 'c1', type: 'Counter', props: { $mock: 'full' } }] } }),
      registry,
      content,
    )
    expect(codesOf(issues)).not.toContain('W_PROP_UNKNOWN')
  })

  it('整个 props 是 $mock 引用、且 mock 数据本身带了多余字段时，按解析后的键检查', () => {
    const issues = validatePage(
      basePage({ slots: { content: [{ id: 'c1', type: 'Counter', props: { $mock: 'fullBogus' } }] } }),
      registry,
      content,
    )
    const issue = issues.find((i) => i.code === 'W_PROP_UNKNOWN')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/slots/content/0/props/bogus')
  })
})

describe('状态 patch 会重新校验合并后的 props（final-fix D1 第 2 条）', () => {
  it('patch 覆盖出的值类型不对，报 E_PROPS，路径带状态名与楼层 id', () => {
    const issues = validatePage(basePage({ states: { s1: { label: '状态1', patch: { c1: { count: '不是数字' } } } } }), registry, content)
    const issue = issues.find((i) => i.code === 'E_PROPS')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/states/s1/patch/c1/count')
  })

  it('patch 引入契约未声明的键，报 W_PROP_UNKNOWN', () => {
    const issues = validatePage(basePage({ states: { s1: { label: '状态1', patch: { c1: { outOfStok: 'yes' } } } } }), registry, content)
    const issue = issues.find((i) => i.code === 'W_PROP_UNKNOWN')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/states/s1/patch/c1/outOfStok')
  })

  it('patch 与楼层自身的 props 浅合并：patch 没覆盖到的字段仍按楼层原有的值校验（这里是合法的 $var 引用）', () => {
    const issues = validatePage(basePage({ states: { s1: { label: '状态1', patch: { c1: { image: 'ok.png' } } } } }), registry, content)
    expect(codesOf(issues)).not.toContain('E_PROPS')
    expect(codesOf(issues)).not.toContain('W_PROP_UNKNOWN')
  })

  it('patch 覆盖后的值解析引用时用"初始 vars ⊕状态 vars"，而不是当前运行时 vars', () => {
    const issues = validatePage(
      basePage({
        vars: { count: 0 },
        states: { s1: { label: '状态1', vars: { count: 3 }, patch: { c1: { count: { $var: 'count' } } } } },
      }),
      registry,
      content,
    )
    // c1 的 patch 把 count 换成 $var:count，应该用状态的 vars（3）解析，得到合法的 number，不报 E_PROPS
    expect(codesOf(issues)).not.toContain('E_PROPS')
  })

  it('patch 指向不存在的楼层 id 时，不会因为找不到楼层而抛异常（既有 E_STATE_PATCH，不重复做 props 检查）', () => {
    expect(() =>
      validatePage(basePage({ states: { s1: { label: '状态1', patch: { doesNotExist: { count: 1 } } } } }), registry, content),
    ).not.toThrow()
  })
})

describe('E_VAR_TYPE：变量类型与初始值不符（final-fix D1 第 3 条）', () => {
  it('increment 作用在非数字变量上', () => {
    const issues = validatePage(
      basePage({
        vars: { count: 0, name: '萝卜' },
        slots: { content: [{ id: 'c1', type: 'Counter', props: { count: 0 }, on: { add: [{ action: 'increment', var: 'name' }] } }] },
      }),
      registry,
      content,
    )
    const issue = issues.find((i) => i.code === 'E_VAR_TYPE')
    expect(issue).toBeDefined()
    expect(issue!.level).toBe('error')
  })

  it('toggle 作用在非布尔变量上', () => {
    const issues = validatePage(
      basePage({
        vars: { count: 0, flag: '不是布尔值' },
        slots: { content: [{ id: 'c1', type: 'Counter', props: { count: 0 }, on: { add: [{ action: 'toggle', var: 'flag' }] } }] },
      }),
      registry,
      content,
    )
    expect(codesOf(issues)).toContain('E_VAR_TYPE')
  })

  it('set 赋的字面量类型与变量初始值类型不符', () => {
    const issues = validatePage(
      basePage({
        vars: { count: 0 },
        slots: { content: [{ id: 'c1', type: 'Counter', props: { count: 0 }, on: { add: [{ action: 'set', var: 'count', value: '不是数字' } as never] } }] },
      }),
      registry,
      content,
    )
    const issue = issues.find((i) => i.code === 'E_VAR_TYPE')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/slots/content/0/on/add/0/value')
  })

  it('set 赋的字面量类型与初始值一致时不报错', () => {
    const issues = validatePage(
      basePage({
        vars: { count: 0 },
        slots: { content: [{ id: 'c1', type: 'Counter', props: { count: 0 }, on: { add: [{ action: 'set', var: 'count', value: 5 } as never] } }] },
      }),
      registry,
      content,
    )
    expect(codesOf(issues)).not.toContain('E_VAR_TYPE')
  })

  it('set 赋值是引用（非字面量）时不做静态类型检查', () => {
    const issues = validatePage(
      basePage({
        vars: { count: 0, other: 'x' },
        slots: { content: [{ id: 'c1', type: 'Counter', props: { count: 0 }, on: { add: [{ action: 'set', var: 'count', value: { $var: 'other' } }] } }] },
      }),
      registry,
      content,
    )
    expect(codesOf(issues)).not.toContain('E_VAR_TYPE')
  })

  it('状态的 vars 设置了与初始值不同类型的值', () => {
    const issues = validatePage(basePage({ vars: { count: 0 }, states: { s1: { label: '状态1', vars: { count: '很多' } } } }), registry, content)
    const issue = issues.find((i) => i.code === 'E_VAR_TYPE')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/states/s1/vars/count')
  })

  it('状态的 vars 类型一致时不报错', () => {
    const issues = validatePage(basePage({ vars: { count: 0 }, states: { s1: { label: '状态1', vars: { count: 5 } } } }), registry, content)
    expect(codesOf(issues)).not.toContain('E_VAR_TYPE')
  })

  it('状态的 vars 是引用时不做静态类型检查', () => {
    const issues = validatePage(
      basePage({ vars: { count: 0, other: 1 }, states: { s1: { label: '状态1', vars: { count: { $var: 'other' } } } } }),
      registry,
      content,
    )
    expect(codesOf(issues)).not.toContain('E_VAR_TYPE')
  })
})

describe('契约级页面检查（PageCheck）的最小 runner（final-fix D1 第 5 条）', () => {
  it('检查通过（count !== 999）：不产生对应编号的 issue', () => {
    checkRunSpy.mockClear()
    const issues = validatePage(basePage({ slots: { content: [{ id: 'k1', type: 'Checked', props: { count: 1 } }] } }), registry, content)
    expect(checkRunSpy).toHaveBeenCalledTimes(1)
    expect(codesOf(issues)).not.toContain('CHECK_NOT_999')
  })

  it('检查不通过（count === 999）：用 check 自己的 id 作为 code，level/message 取自声明', () => {
    checkRunSpy.mockClear()
    const issues = validatePage(basePage({ slots: { content: [{ id: 'k1', type: 'Checked', props: { count: 999 } }] } }), registry, content)
    const issue = issues.find((i) => i.code === 'CHECK_NOT_999')
    expect(issue).toBeDefined()
    expect(issue!.level).toBe('warning')
    expect(issue!.message).toBe('count 不应该等于 999')
    expect(issue!.path).toBe('/slots/content/0/props')
  })

  it('传给 run() 的 ctx 带页面配置、原始条目、解析后的 props 与 JSON Pointer', () => {
    checkRunSpy.mockClear()
    const page = basePage({ slots: { content: [{ id: 'k1', type: 'Checked', props: { count: 999 } }] } })
    validatePage(page, registry, content)
    expect(checkRunSpy).toHaveBeenCalledTimes(1)
    const ctx = checkRunSpy.mock.calls[0]![0]
    expect(ctx.props).toEqual({ count: 999 })
    expect(ctx.path).toBe('/slots/content/0/props')
    expect((ctx.entry as { id: string }).id).toBe('k1')
    expect((ctx.page as { id: string }).id).toBe('test-page')
  })

  it('props 没通过契约校验时不跑 checks（避免拿到形状不对的 props）', () => {
    checkRunSpy.mockClear()
    const issues = validatePage(basePage({ slots: { content: [{ id: 'k1', type: 'Checked', props: { count: '不是数字' } } as never] } }), registry, content)
    expect(checkRunSpy).not.toHaveBeenCalled()
    expect(codesOf(issues)).toContain('E_PROPS')
    expect(codesOf(issues)).not.toContain('CHECK_NOT_999')
  })
})

// 阶段 3 修复轮 Track D（final-review.md I4）：validatePage 新增第 4 个可选参数 tokenManifest——
// 不传时（下面第一组用例）完全不做 token 路径校验，向后兼容既有调用方（尤其是
// packages/page/test/node-safe-core.test.ts 的 3 参调用，按要求不能碰这个文件）；传入后，契约里
// 每个标了 tokenKind 的字段（通过 walkTokenKindFields 递归找出）都要用 isTokenOfKind 核对一遍。
describe('tokenManifest 参数未传时：完全跳过 token 路径校验（向后兼容）', () => {
  it('即使 accent 是一个语法合法但压根不存在的路径，不传 tokenManifest 也不报 E_TOKEN_PATH', () => {
    const issues = validatePage(
      basePage({ slots: { content: [{ id: 't1', type: 'TokenFields', props: { accent: 'not.a.real.path' } }] } }),
      registry,
      content,
    )
    expect(codesOf(issues)).not.toContain('E_TOKEN_PATH')
  })
})

describe('E_TOKEN_PATH：tokenKind 字段的取值不是清单里已登记、且 $type 匹配的设计变量路径（Track D，final-review.md I4）', () => {
  it('合法且已登记的路径：不报错', () => {
    const issues = validatePage(
      basePage({
        slots: {
          content: [
            {
              id: 't1',
              type: 'TokenFields',
              props: { accent: 'color.brand.default', gradient: 'gradient.brand', tone: { bg: 'color.brand.default', text: 'color.text.inverse' } },
            },
          ],
        },
      }),
      registry,
      content,
      tokenManifest,
    )
    expect(codesOf(issues)).not.toContain('E_TOKEN_PATH')
  })

  it('语法合法但清单里不存在的路径（"bogus token path"）：顶层字段报 E_TOKEN_PATH，指向精确的 JSON Pointer', () => {
    const issues = validatePage(
      basePage({ slots: { content: [{ id: 't1', type: 'TokenFields', props: { accent: 'not.a.real.path' } }] } }),
      registry,
      content,
      tokenManifest,
    )
    const issue = issues.find((i) => i.code === 'E_TOKEN_PATH')
    expect(issue).toBeDefined()
    expect(issue!.level).toBe('error')
    expect(issue!.path).toBe('/slots/content/0/props/accent')
    expect(issue!.message).toContain('not.a.real.path')
  })

  it('语法合法、路径也存在，但 $type 不匹配（"wrong-type path"，渐变路径传给颜色字段）：报 E_TOKEN_PATH', () => {
    const issues = validatePage(
      basePage({ slots: { content: [{ id: 't1', type: 'TokenFields', props: { accent: 'gradient.brand' } }] } }),
      registry,
      content,
      tokenManifest,
    )
    const issue = issues.find((i) => i.code === 'E_TOKEN_PATH')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/slots/content/0/props/accent')
  })

  it('颜色路径传给 gradient 字段（反过来也要报）', () => {
    const issues = validatePage(
      basePage({ slots: { content: [{ id: 't1', type: 'TokenFields', props: { accent: 'color.brand.default', gradient: 'color.brand.default' } }] } }),
      registry,
      content,
      tokenManifest,
    )
    const issue = issues.find((i) => i.code === 'E_TOKEN_PATH')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/slots/content/0/props/gradient')
  })

  it('嵌套对象字段（仿 Tag 的 tone.{bg,text}）：报错路径带上嵌套字段名', () => {
    const issues = validatePage(
      basePage({
        slots: { content: [{ id: 't1', type: 'TokenFields', props: { accent: 'color.brand.default', tone: { text: 'not.a.real.path' } } }] },
      }),
      registry,
      content,
      tokenManifest,
    )
    const issue = issues.find((i) => i.code === 'E_TOKEN_PATH')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/slots/content/0/props/tone/text')
  })

  it('数组字段（swatches[].color）：报错路径带上数组下标', () => {
    const issues = validatePage(
      basePage({
        slots: {
          content: [
            {
              id: 't1',
              type: 'TokenFields',
              props: { accent: 'color.brand.default', swatches: [{ color: 'color.brand.default' }, { color: 'not.a.real.path' }] },
            },
          ],
        },
      }),
      registry,
      content,
      tokenManifest,
    )
    const issue = issues.find((i) => i.code === 'E_TOKEN_PATH')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/slots/content/0/props/swatches/1/color')
  })

  it('可选的 tokenKind 字段没有传时不报错（不是"必须显式给个合法值"）', () => {
    const issues = validatePage(
      basePage({ slots: { content: [{ id: 't1', type: 'TokenFields', props: { accent: 'color.brand.default' } }] } }),
      registry,
      content,
      tokenManifest,
    )
    expect(codesOf(issues)).not.toContain('E_TOKEN_PATH')
  })

  it('一个楼层里有多处非法 token 路径时，每一处都各自报一条 E_TOKEN_PATH（不去重、不只报第一条）', () => {
    const issues = validatePage(
      basePage({
        slots: {
          content: [{ id: 't1', type: 'TokenFields', props: { accent: 'not.a.real.path', gradient: 'not.a.real.gradient', tone: { text: 'also.bogus' } } }],
        },
      }),
      registry,
      content,
      tokenManifest,
    )
    expect(issues.filter((i) => i.code === 'E_TOKEN_PATH')).toHaveLength(3)
  })

  it('props 本身没通过契约校验（如 accent 传了非字符串）时不额外跑 token 路径校验——避免在形状都不对的 props 上做没有意义的判断', () => {
    const issues = validatePage(
      basePage({ slots: { content: [{ id: 't1', type: 'TokenFields', props: { accent: 42 } as never }] } }),
      registry,
      content,
      tokenManifest,
    )
    expect(codesOf(issues)).toContain('E_PROPS')
    expect(codesOf(issues)).not.toContain('E_TOKEN_PATH')
  })

  it('骨架（模板）自己的 props 里有 tokenKind 字段时同样校验（校验器对模板与楼层用同一套 checkProps）', () => {
    // pageTemplateContract 没有 tokenKind 字段；这里另外注册一个带同样 props 形状的骨架夹具
    // （复用 tokenFieldsContract 的 props zod 对象本身，两个契约共用同一份 props 定义没有问题），
    // 验证模板路径同样被 E_TOKEN_PATH 覆盖，不只是楼层。
    const tokenTemplateContract = defineTemplateContract({
      name: 'TokenFieldsTemplate',
      label: '设计变量字段夹具骨架',
      version: '1.0.0',
      status: 'draft',
      summary: '测试夹具：骨架自己的 props 也有 tokenKind 字段',
      source: 'packages/page/test/fixtures/token-fields-template',
      props: tokenFieldsContract.props,
      slots: ['content'],
    })
    const templateRegistry: ContractRegistry = {
      blocks: registry.blocks,
      templates: { ...registry.templates, tokenTemplate: tokenTemplateContract },
    }
    const issues = validatePage(
      basePage({ template: { type: 'tokenTemplate', props: { accent: 'not.a.real.path' } } }),
      templateRegistry,
      content,
      tokenManifest,
    )
    const issue = issues.find((i) => i.code === 'E_TOKEN_PATH')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/template/props/accent')
  })

  it('状态 patch 覆盖出的 props 里出现非法 token 路径时也会被复核（与 E_PROPS/checks 走同一条状态校验路径）', () => {
    const issues = validatePage(
      basePage({
        slots: { content: [{ id: 't1', type: 'TokenFields', props: { accent: 'color.brand.default' } }] },
        states: { bogus: { label: '坏状态', patch: { t1: { accent: 'not.a.real.path' } } } },
      }),
      registry,
      content,
      tokenManifest,
    )
    const issue = issues.find((i) => i.code === 'E_TOKEN_PATH')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/states/bogus/patch/t1/accent')
  })
})

describe('骨架级事件与动作校验（template.on）', () => {
  const eventTemplateContract = defineTemplateContract({
    name: 'EventTemplate',
    label: '带事件骨架',
    version: '1.0.0',
    status: 'draft',
    summary: '测试夹具：带 back/cart 事件',
    source: 'packages/page/test/fixtures/event-template',
    props: z.object({}),
    slots: ['content'],
    events: [
      { name: 'back', label: '点击返回' },
      { name: 'cart', label: '点击购物车' },
    ] as const,
  })

  const templateRegistry: ContractRegistry = {
    blocks: registry.blocks,
    templates: { ...registry.templates, eventTemplate: eventTemplateContract },
  }

  it('合法骨架事件绑定动作通过校验', () => {
    const issues = validatePage(
      basePage({
        template: {
          type: 'eventTemplate',
          on: {
            // 接手整修 B：只弹 toast 的绑定现在报 E_TOAST_ONLY（P9），合法写法要带真实动作，toast 只作附带提示
            back: [{ action: 'navigate', to: 'home' }, { action: 'toast', text: '返回上一页' }],
            cart: [{ action: 'navigate', to: 'cart' }, { action: 'toast', text: '前往购物车' }],
          },
        },
      }),
      templateRegistry,
      content,
    )
    expect(issues.filter((i) => i.level === 'error')).toHaveLength(0)
  })

  // 整体评审 I-1：navigate.to 可以写 { $event: "<字段>" }，与 set 的 value 一样按事件载荷核对字段（E_EVENT_FIELD）
  const pageEventTemplateContract = defineTemplateContract({
    name: 'PageEventTemplate',
    label: '测试骨架（带载荷的切换事件）',
    version: '1.0.0',
    status: 'draft',
    summary: '测试夹具：tabChange 带 { key, page }',
    source: 'packages/page/test/fixtures/page-event-template',
    props: z.object({}),
    slots: ['content'],
    events: [{ name: 'tabChange', label: '切换 Tab', payload: z.object({ key: z.string(), page: z.string() }) }] as const,
  })
  const pageEventRegistry: ContractRegistry = { blocks: registry.blocks, templates: { ...registry.templates, pageEventTemplate: pageEventTemplateContract } }

  it('navigate.to 写 { $event: "page" }，字段在载荷里：通过校验', () => {
    const issues = validatePage(
      basePage({ template: { type: 'pageEventTemplate', on: { tabChange: [{ action: 'navigate', to: { $event: 'page' } }] } } }),
      pageEventRegistry,
      content,
    )
    expect(issues.filter((i) => i.level === 'error')).toEqual([])
  })

  it('navigate.to 写 { $event: "nope" }，载荷里没有这个字段：E_EVENT_FIELD，路径指向 to', () => {
    const issues = validatePage(
      basePage({ template: { type: 'pageEventTemplate', on: { tabChange: [{ action: 'navigate', to: { $event: 'nope' } }] } } }),
      pageEventRegistry,
      content,
    )
    const issue = issues.find((i) => i.code === 'E_EVENT_FIELD')
    expect(issue?.path).toBe('/template/on/tabChange/0/to')
  })

  it('未知骨架事件报 E_EVENT_UNKNOWN，指出骨架名与可用事件', () => {
    const issues = validatePage(
      basePage({
        template: {
          type: 'eventTemplate',
          on: {
            unknownEvent: [{ action: 'toast', text: '未知事件' }],
          },
        },
      }),
      templateRegistry,
      content,
    )
    const issue = issues.find((i) => i.code === 'E_EVENT_UNKNOWN')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/template/on/unknownEvent')
    expect(issue!.message).toContain('带事件骨架')
    expect(issue!.hint).toContain('back、cart')
  })
})

describe('楼层条件显隐校验（entry.visible）', () => {
  it('字面量布尔值 visible: false / true 通过校验', () => {
    const issues = validatePage(
      basePage({
        slots: {
          content: [
            { id: 'c1', type: 'Counter', props: { count: 1 }, visible: false },
            { id: 'c2', type: 'Counter', props: { count: 2 }, visible: true },
          ],
        },
      }),
      registry,
      content,
    )
    expect(issues.filter((i) => i.level === 'error')).toHaveLength(0)
  })

  it('合法布尔变量引用 visible: { $var: "showCounter" } 通过校验', () => {
    const issues = validatePage(
      basePage({
        vars: { showCounter: true },
        slots: {
          content: [{ id: 'c1', type: 'Counter', props: { count: 1 }, visible: { $var: 'showCounter' } }],
        },
      }),
      registry,
      content,
    )
    expect(issues.filter((i) => i.level === 'error')).toHaveLength(0)
  })

  it('未声明变量引用 visible: { $var: "nonExistent" } 报 E_VAR_UNKNOWN', () => {
    const issues = validatePage(
      basePage({
        slots: {
          content: [{ id: 'c1', type: 'Counter', props: { count: 1 }, visible: { $var: 'nonExistent' } }],
        },
      }),
      registry,
      content,
    )
    const issue = issues.find((i) => i.code === 'E_VAR_UNKNOWN')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/slots/content/0/visible')
  })

  it('非布尔变量引用 visible: { $var: "count" } 报 E_VAR_TYPE', () => {
    const issues = validatePage(
      basePage({
        vars: { count: 10 },
        slots: {
          content: [{ id: 'c1', type: 'Counter', props: { count: 1 }, visible: { $var: 'count' } }],
        },
      }),
      registry,
      content,
    )
    const issue = issues.find((i) => i.code === 'E_VAR_TYPE')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/slots/content/0/visible')
    expect(issue!.message).toContain('数字')
    expect(issue!.message).toContain('不是布尔值')
  })

  it('非法 visible 格式（如字符串）报 E_SCHEMA', () => {
    const issues = validatePage(
      basePage({
        slots: {
          content: [{ id: 'c1', type: 'Counter', props: { count: 1 }, visible: 'invalid' as unknown as boolean }],
        },
      }),
      registry,
      content,
    )
    const issue = issues.find((i) => i.code === 'E_SCHEMA')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/slots/content/0/visible')
  })
})

describe('E_REMOTE_ASSET：禁止引用远程资产', () => {
  it('props 里的 http/https 字符串报 E_REMOTE_ASSET（含大写协议）', () => {
    const issues = validatePage(
      basePage({
        slots: {
          content: [{ id: 'c1', type: 'Counter', props: { count: 1, image: 'https://example.com/pic.png' } }],
        },
      }),
      registry,
      content,
    )
    const issue = issues.find((i) => i.code === 'E_REMOTE_ASSET')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/slots/content/0/props/image')
    expect(issue!.message).toContain('禁止引用远程资产')

    const upperIssues = validatePage(
      basePage({
        slots: {
          content: [{ id: 'c1', type: 'Counter', props: { count: 1, image: 'HTTPS://evil.example.com/a.png' } }],
        },
      }),
      registry,
      content,
    )
    const upperIssue = upperIssues.find((i) => i.code === 'E_REMOTE_ASSET')
    expect(upperIssue).toBeDefined()
    expect(upperIssue!.path).toBe('/slots/content/0/props/image')
  })

  it('mock 里的 http/https 字符串报 E_REMOTE_ASSET', () => {
    const issues = validatePage(
      basePage({
        slots: {
          content: [{ id: 'c1', type: 'Counter', props: { $mock: 'remoteMock' } }],
        },
      }),
      registry,
      content,
    )
    const issue = issues.find((i) => i.code === 'E_REMOTE_ASSET')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/slots/content/0/props/image')
    expect(issue!.message).toContain('禁止引用远程资产')
  })

  it('未传 allowImageUrl 时默认拒绝白名单域名的 https URL；传入 allowImageUrl 后放行匹配 URL 并继续拒绝其它远程 URL', () => {
    const allowedPage = basePage({
      slots: {
        content: [{ id: 'c1', type: 'Counter', props: { count: 1, image: 'https://ok.example/uploads/a.png' } }],
      },
    })
    const rejectedPage = basePage({
      slots: {
        content: [{ id: 'c1', type: 'Counter', props: { count: 1, image: 'https://other.example/x.png' } }],
      },
    })
    const allowImageUrl = (u: string) => u.startsWith('https://ok.example/uploads/')

    expect(codesOf(validatePage(allowedPage, registry, content))).toContain('E_REMOTE_ASSET')
    expect(codesOf(validatePage(allowedPage, registry, content, { allowImageUrl }))).toEqual([])

    const otherIssues = validatePage(rejectedPage, registry, content, { allowImageUrl })
    const issue = otherIssues.find((i) => i.code === 'E_REMOTE_ASSET')
    expect(issue).toBeDefined()
    expect(issue!.path).toBe('/slots/content/0/props/image')
  })
})

