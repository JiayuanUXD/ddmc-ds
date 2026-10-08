// 接手整修 B 第 1 项（T15 修复报告疑虑 2）：T15 三条真实生成里，页面 2、3 有「只弹 toast」的事件绑定（「已加入购物车」「签到成功，积分 +5」），
// 违反 P9（页面事件绑定不许只弹 toast 冒充成功），而 check:pages 与生成器的校验都不查这一项、系统提示词里也没写 P9。本文件钉住修复：
// 1. 校验：`toastOnlyBindings`（从 no-toast-only.test.ts 抽到 src，判定不变：某个事件绑定的动作全部是 toast）进了 `validatePage`，
//    报 E_TOAST_ONLY，路径指向那条绑定；骨架、楼层、浮层骨架、浮层楼层都扫；toast 伴随真实动作不算。
// 2. 提示词：系统提示词写明 P9（不许只弹 toast；没有去向的事件不绑定；可用 navigate/openOverlay/set/increment 等真实动作；
//    navigate 可写的真实页面 id 从内容目录读出）；修复轮里 E_TOAST_ONLY 允许删掉没有去向的绑定。
// 3. 生成器：fetch 替身模拟模型第一轮只弹 toast、第二轮改成真实动作，E_TOAST_ONLY 作为校验错误回传给模型。
// 4. 离线兜底不再给每个事件绑 toast（P9：没有去向的事件不绑定），生成的页面没有 E_TOAST_ONLY。
// 全部用假密钥与注入的 fetch 替身，不产生任何真实网络请求。
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { blockContracts, templateContracts } from '@ddmc-ds/blocks/contracts'
import { loadLiteTokenManifest } from '@ddmc-ds/tokens/manifest'
import { loadContent } from '../src/node.js'
import { toastOnlyBindings, validatePage, type PageConfig } from '../src/core.js'
import { loadAIContext } from '../src/ai/context.js'
import { EVENT_BINDING_RULE, SYSTEM_PROMPT_MAX_CHARS, buildSystemPrompt } from '../src/ai/prompt.js'
import { generatePage } from '../src/ai/generator.js'
import { createDeepSeekCaller, type FetchLike } from '../src/ai/llm.js'

const CONTENT_ROOT = fileURLToPath(new URL('../../../content', import.meta.url))
const FAKE_KEY = 'sk-test-not-a-real-key'
const registry = { blocks: blockContracts, templates: templateContracts }

const created: string[] = []
afterEach(() => {
  for (const d of created.splice(0)) rmSync(d, { recursive: true, force: true })
})

/** 有事件的第一个楼层（不写死楼层名）：用它的第一个变体示例参数与第一个事件 */
const eventBlock = Object.values(blockContracts).find((c) => (c.events ?? []).length > 0 && c.slots.includes('content') && c.variants?.[0])!
const eventName = eventBlock.events![0]!.name
const REAL_PAGE_IDS = readdirSync(join(CONTENT_ROOT, 'pages'), { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort()

function pageWith(on: Record<string, unknown[]>): PageConfig {
  return {
    $schema: '../../../packages/page/schema/page.schema.json',
    id: 'toast-probe',
    title: '只弹 toast 探针',
    dsVersion: '0.1.0',
    template: { type: 'secondary', props: { header: 'standard', title: '只弹 toast 探针', showCart: false, showShare: false } },
    slots: { content: [{ id: 'probe', type: eventBlock.name, props: eventBlock.variants![0]!.props as Record<string, unknown>, on: on as never }] },
  } as PageConfig
}

describe('validatePage：只弹 toast 的事件绑定报 E_TOAST_ONLY（P9）', () => {
  const content = loadContent(CONTENT_ROOT)
  const tokenManifest = loadLiteTokenManifest()

  it('楼层事件只有 toast → E_TOAST_ONLY，路径指向这条绑定，级别是错误', () => {
    const issues = validatePage(pageWith({ [eventName]: [{ action: 'toast', text: '已加入购物车' }] }), registry, content, tokenManifest)
    const hits = issues.filter((i) => i.code === 'E_TOAST_ONLY')
    expect(hits).toHaveLength(1)
    expect(hits[0]!.level).toBe('error')
    expect(hits[0]!.path).toBe(`/slots/content/0/on/${eventName}`)
    expect(hits[0]!.message).toContain(eventName)
    expect(hits[0]!.hint).toContain('navigate')
  })

  it('toast 伴随真实动作（navigate 到真实页面）→ 不报；整页没有错误', () => {
    const issues = validatePage(
      pageWith({ [eventName]: [{ action: 'navigate', to: REAL_PAGE_IDS[0]! }, { action: 'toast', text: '去看看' }] }),
      registry,
      content,
      tokenManifest,
    )
    expect(issues.filter((i) => i.level === 'error')).toEqual([])
  })

  it('骨架的 on、浮层骨架与浮层插槽里的楼层也报，路径各自正确', () => {
    const page = {
      ...pageWith({}),
      vars: { open: false },
      template: { type: 'secondary', props: { header: 'standard', title: 't' }, on: { back: [{ action: 'toast', text: '返回' }] } },
      overlays: {
        sheet: {
          template: { type: 'sheet', props: { title: '面板' }, on: { close: [{ action: 'toast', text: '关闭' }] } },
          slots: { content: [{ id: 'inner', type: eventBlock.name, props: eventBlock.variants![0]!.props, on: { [eventName]: [{ action: 'toast', text: '领取成功' }] } }] },
        },
      },
    } as unknown as PageConfig
    const paths = validatePage(page, registry, content, tokenManifest)
      .filter((i) => i.code === 'E_TOAST_ONLY')
      .map((i) => i.path)
    expect(paths.sort()).toEqual(['/overlays/sheet/slots/content/0/on/' + eventName, '/overlays/sheet/template/on/close', '/template/on/back'].sort())
  })

  it('toastOnlyBindings 与 validatePage 是同一个判定：每条 E_TOAST_ONLY 对应一条 toastOnlyBindings 结果', () => {
    const page = pageWith({ [eventName]: [{ action: 'toast', text: 'a' }, { action: 'toast', text: 'b' }] })
    const bindings = toastOnlyBindings(page)
    expect(bindings.map((b) => b.where)).toEqual([`probe.${eventName}`])
    const issues = validatePage(page, registry, content, tokenManifest).filter((i) => i.code === 'E_TOAST_ONLY')
    expect(issues.map((i) => i.path)).toEqual([`/slots/content/0/on/${eventName}`])
  })
})

describe('系统提示词写明 P9', () => {
  const context = loadAIContext()
  const prompt = buildSystemPrompt(context)

  it('含事件绑定规则原文，规则点名 toast、navigate、openOverlay、set、increment，并说明没有去向的事件不绑定', () => {
    expect(prompt).toContain(EVENT_BINDING_RULE)
    for (const word of ['toast', 'navigate', 'openOverlay', 'set', 'increment', '不绑定']) expect(EVENT_BINDING_RULE).toContain(word)
  })

  it('列出内容目录里真实存在的页面 id（navigate 优先写这些），与 content/pages 一致', () => {
    expect(context.pages.map((p) => p.id)).toEqual(REAL_PAGE_IDS)
    const section = prompt.slice(prompt.indexOf('### 可跳转的页面'))
    expect(prompt.indexOf('### 可跳转的页面')).toBeGreaterThan(0)
    for (const id of REAL_PAGE_IDS) expect(section, `页面 ${id} 不在可跳转页面一节`).toContain(`\`${id}\``)
  })

  it('示例 on 不再是只弹 toast 的写法', () => {
    expect(prompt).not.toContain('"on": { "press": [{ "action": "toast", "text": "查看详情" }] }')
  })

  it('换内容目录就读那里的页面（哨兵）', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ddmc-ai-pages-'))
    created.push(dir)
    mkdirSync(join(dir, 'pages', 'sentinel-page'), { recursive: true })
    writeFileSync(join(dir, 'pages', 'sentinel-page', 'page.json'), JSON.stringify({ id: 'sentinel-page', title: '哨兵页面' }))
    mkdirSync(join(dir, 'pages', 'not-a-page'), { recursive: true })
    const ctx = loadAIContext(undefined, dir)
    expect(ctx.pages).toEqual([{ id: 'sentinel-page', title: '哨兵页面' }])
    expect(buildSystemPrompt(ctx)).toContain('`sentinel-page`（哨兵页面）')
  })

  it('长度仍 ≤ SYSTEM_PROMPT_MAX_CHARS', () => {
    expect(prompt.length).toBeLessThanOrEqual(SYSTEM_PROMPT_MAX_CHARS)
  })
})

describe('自愈循环：第一轮只弹 toast → E_TOAST_ONLY 回传 → 第二轮改成真实动作后成功（fetch 替身）', () => {
  it('第二轮请求的用户提示词带 [E_TOAST_ONLY] 与绑定位置，共 2 轮、failures 为空', async () => {
    const bodies: { messages: { role: string; content: string }[] }[] = []
    const fetchStub: FetchLike = async (_url, init) => {
      const body = JSON.parse(init!.body!) as (typeof bodies)[number]
      bodies.push(body)
      const on =
        bodies.length === 1
          ? { [eventName]: [{ action: 'toast', text: '签到成功，积分 +5' }] }
          : { [eventName]: [{ action: 'navigate', to: REAL_PAGE_IDS[0]! }] }
      return { ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: JSON.stringify(pageWith(on)) } }] }) }
    }
    const caller = createDeepSeekCaller({ label: 'deepseek:test-model', apiKey: FAKE_KEY, baseUrl: 'https://api.deepseek.com/v1', model: 'test-model' }, fetchStub)

    const result = await generatePage('一个只有一个楼层的页面', { llmCaller: caller, contentDir: CONTENT_ROOT })

    expect(bodies).toHaveLength(2)
    expect(bodies[0]!.messages.find((m) => m.role === 'system')!.content).toContain(EVENT_BINDING_RULE)
    const secondUser = bodies[1]!.messages.find((m) => m.role === 'user')!.content
    expect(secondUser).toContain('[E_TOAST_ONLY]')
    expect(secondUser).toContain(`/slots/content/0/on/${eventName}`)
    expect(result.healingRounds).toBe(2)
    expect(result.failures).toEqual([])
    expect(toastOnlyBindings(result.page)).toEqual([])
  })

  it('模型始终只弹 toast：3 轮后 failures 里有 E_TOAST_ONLY（不会被当成生成成功）', async () => {
    const caller = async () => JSON.stringify(pageWith({ [eventName]: [{ action: 'toast', text: '已加入购物车' }] }))
    const result = await generatePage('一个只有一个楼层的页面', { llmCaller: caller, contentDir: CONTENT_ROOT, maxRounds: 3 })
    expect(result.healingRounds).toBe(3)
    expect(result.failures.map((f) => f.code)).toContain('E_TOAST_ONLY')
  })
})

describe('离线兜底：没有去向的事件不绑定（P9）', () => {
  const prompts = [
    '创建一个大促生鲜专场页面，包含顶部红色大促横幅、时令西瓜秒杀以及双列商品流',
    '生鲜商品分类大厅与二级类目',
    '购物车结算清单与失效商品管理',
    '确认订单与提单结算',
    '个人中心与会员权益',
  ]

  it('五类离线页面都没有只弹 toast 的绑定，校验没有 E_TOAST_ONLY', async () => {
    const content = loadContent(CONTENT_ROOT)
    const tokenManifest = loadLiteTokenManifest()
    for (const p of prompts) {
      const result = await generatePage(p, { env: {} })
      expect(toastOnlyBindings(result.page), p).toEqual([])
      expect(validatePage(result.page, registry, content, tokenManifest).filter((i) => i.code === 'E_TOAST_ONLY'), p).toEqual([])
    }
  })

  // 整体评审 Minor-10 / 整修 B 评审 Minor-1：上一条在兜底页没有任何 on 时是空真断言，补两条把离线页面钉住
  it('五类离线页面整页校验零 error（不只是没有 E_TOAST_ONLY）', async () => {
    const content = loadContent(CONTENT_ROOT)
    const tokenManifest = loadLiteTokenManifest()
    for (const p of prompts) {
      const result = await generatePage(p, { env: {} })
      expect(validatePage(result.page, registry, content, tokenManifest).filter((i) => i.level === 'error'), p).toEqual([])
    }
  })

  it('五类离线页面不绑任何事件：骨架、插槽楼层、浮层里都没有 on（P1-R11：没有去向的控件渲染成不可交互）', async () => {
    const hasOn = (value: unknown): boolean =>
      Array.isArray(value) ? value.some(hasOn) : value !== null && typeof value === 'object' ? 'on' in value || Object.values(value).some(hasOn) : false
    for (const p of prompts) {
      const result = await generatePage(p, { env: {} })
      expect(hasOn(result.page), p).toBe(false)
    }
  })

  it('离线诊断不再说「动作全部是提示性 toast」', async () => {
    const result = await generatePage(prompts[0]!, { env: {} })
    expect(result.diagnostics.join('\n')).not.toContain('提示性 toast')
  })
})
