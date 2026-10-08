// 接手 T15 修复（T15 首次执行 099965d：三条真实生成 6 次运行全部失败，残留错误都是 E_ASSET_MISSING——模型编造图片资源名）。
// 根因在 T6：系统提示词没有可用图片清单，资源错误回传也不附候选。本文件钉住修复：
// 1. 提示词有「可用图片」一节：清单在构建上下文时从 content/assets/PROVENANCE.json 读取（不手写），与 PROVENANCE 一致，按目录分组，
//    每件一行 `路径｜内容`（subject 为空写「装饰图」），并写明只能从这里选；提示词总长不超过 SYSTEM_PROMPT_MAX_CHARS。
// 2. E_ASSET_MISSING 回传给模型时附同目录（或按关键词最接近的）最多 10 个可用路径。
// 3. fetch 替身模拟模型第一轮编造资源名、第二轮按回传的候选改正，最终成功。
// 全部用假密钥与注入的 fetch 替身，不产生任何真实网络请求。
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { blockContracts, templateContracts } from '@ddmc-ds/blocks/contracts'
import { loadLiteTokenManifest } from '@ddmc-ds/tokens/manifest'
import { loadContent } from '../src/node.js'
import { validatePage } from '../src/core.js'
import { ASSET_CANDIDATE_LIMIT, findAssetCandidates, loadAssetCatalog } from '../src/ai/assets.js'
import { loadAIContext } from '../src/ai/context.js'
import { ASSET_CATALOG_RULE, SYSTEM_PROMPT_MAX_CHARS, buildSystemPrompt } from '../src/ai/prompt.js'
import { formatIssuesForModel, generatePage } from '../src/ai/generator.js'
import { createDeepSeekCaller, type FetchLike } from '../src/ai/llm.js'
import { main as manifestMain } from '../scripts/manifest.js'

const CONTENT_ROOT = fileURLToPath(new URL('../../../content', import.meta.url))
const PROVENANCE: Record<string, { subject: string | null }> = JSON.parse(
  readFileSync(join(CONTENT_ROOT, 'assets', 'PROVENANCE.json'), 'utf8'),
)
const PROVENANCE_PATHS = Object.keys(PROVENANCE).sort()
const SRC_AI = fileURLToPath(new URL('../src/ai/', import.meta.url))
const FAKE_KEY = 'sk-test-not-a-real-key'

const created: string[] = []
const mk = (prefix: string) => {
  const d = mkdtempSync(join(tmpdir(), prefix))
  created.push(d)
  return d
}
afterEach(() => {
  for (const d of created.splice(0)) rmSync(d, { recursive: true, force: true })
})

describe('可用图片清单：构建上下文时从 PROVENANCE.json 读取', () => {
  it('loadAIContext().assets 与 PROVENANCE.json 逐条一致（路径与 subject）', () => {
    const context = loadAIContext()
    expect(PROVENANCE_PATHS.length).toBeGreaterThan(0)
    expect(context.assets.map((a) => a.path)).toEqual(PROVENANCE_PATHS)
    for (const a of context.assets) expect(a.subject, a.path).toBe(PROVENANCE[a.path]!.subject)
  })

  it('换一个内容目录就读那里的 PROVENANCE（清单不是手写的）', () => {
    const dir = mk('ddmc-ai-assets-')
    mkdirSync(join(dir, 'assets'))
    writeFileSync(
      join(dir, 'assets', 'PROVENANCE.json'),
      JSON.stringify({ 'zz/SENTINEL_ASSET.png': { source: 'x', renderedAt: null, subject: '哨兵菜' }, 'zz/SENTINEL_DECO.png': { source: 'x', renderedAt: null, subject: null } }),
    )
    expect(loadAssetCatalog(dir)).toEqual([
      { path: 'zz/SENTINEL_ASSET.png', subject: '哨兵菜' },
      { path: 'zz/SENTINEL_DECO.png', subject: null },
    ])
    const prompt = buildSystemPrompt(loadAIContext(undefined, dir))
    expect(prompt).toContain('zz/SENTINEL_ASSET.png｜哨兵菜')
    expect(prompt).toContain('zz/SENTINEL_DECO.png｜装饰图')
  })

  it('内容目录没有 PROVENANCE.json：清单为空，提示词写明不要写 $asset，不抛错', () => {
    const dir = mk('ddmc-ai-assets-empty-')
    expect(loadAssetCatalog(dir)).toEqual([])
    const prompt = buildSystemPrompt(loadAIContext(undefined, dir))
    expect(prompt).toContain('没有读到 content/assets/PROVENANCE.json')
  })

  it('src/ai 源码里没有写死任何资源路径', () => {
    for (const file of readdirSync(SRC_AI)) {
      const src = readFileSync(join(SRC_AI, file), 'utf8')
      for (const p of PROVENANCE_PATHS) expect(src.includes(p), `${file} 写死了 ${p}`).toBe(false)
    }
  })
})

describe('系统提示词含「可用图片」一节', () => {
  it('真实清单：每件一行「路径｜内容」，按目录分组，写明只能从这里选；总长不超过 SYSTEM_PROMPT_MAX_CHARS', () => {
    const dir = mk('ddmc-ai-assets-manifest-')
    expect(manifestMain(['--out', dir], { log: () => {}, error: () => {} })).toBe(0)
    const prompt = buildSystemPrompt(loadAIContext(dir))
    expect(prompt.length).toBeLessThanOrEqual(SYSTEM_PROMPT_MAX_CHARS)

    const start = prompt.indexOf('### 可用图片')
    expect(start).toBeGreaterThanOrEqual(0)
    const end = prompt.indexOf('\n### ', start + 1)
    const section = prompt.slice(start, end < 0 ? undefined : end)

    expect(ASSET_CATALOG_RULE).toContain('图片只能从这里选，写成 {"$asset": "<路径>"}')
    expect(ASSET_CATALOG_RULE).toContain('没有合适的图就不传可选图片字段')
    expect(section).toContain(ASSET_CATALOG_RULE)

    const lines = section.split('\n')
    for (const p of PROVENANCE_PATHS) {
      expect(lines, `${p} 没有单独成行`).toContain(`- ${p}｜${PROVENANCE[p]!.subject ?? '装饰图'}`)
    }
    // 按目录分组：每个目录一个小标题，组内条目都在这个目录下，且同一目录只出现一组
    const dirs = [...new Set(PROVENANCE_PATHS.map((p) => p.slice(0, p.lastIndexOf('/'))))]
    for (const d of dirs) {
      const headerAt = lines.indexOf(`#### ${d}/`)
      expect(headerAt, `目录 ${d} 没有分组标题`).toBeGreaterThanOrEqual(0)
      const group: string[] = []
      for (let i = headerAt + 1; i < lines.length && lines[i]!.startsWith('- '); i++) group.push(lines[i]!)
      const expected = PROVENANCE_PATHS.filter((p) => p.slice(0, p.lastIndexOf('/')) === d)
      expect(group.map((l) => l.slice(2, l.indexOf('｜')))).toEqual(expected)
    }
  }, 60000)
})

describe('E_ASSET_MISSING 回传附候选（最多 10 个）', () => {
  const assets = loadAssetCatalog(CONTENT_ROOT)

  it('候选上限是 10', () => expect(ASSET_CANDIDATE_LIMIT).toBe(10))

  it('只给文件名（少了目录）时，同名文件排第一', () => {
    const c = findAssetCandidates('radish-main.jpg', assets)
    expect(c[0]).toBe('product/radish-main.jpg')
  })

  it('目录存在、文件不存在时，只给同目录的路径', () => {
    const c = findAssetCandidates('product/不存在的图.jpg', assets)
    const inDir = PROVENANCE_PATHS.filter((p) => p.startsWith('product/'))
    expect(c.length).toBe(Math.min(ASSET_CANDIDATE_LIMIT, inDir.length))
    for (const p of c) expect(p.startsWith('product/'), p).toBe(true)
  })

  it('按关键词（路径或图片内容）最接近的排前面', () => {
    const c = findAssetCandidates('白萝卜.jpg', assets)
    const radish = PROVENANCE_PATHS.filter((p) => PROVENANCE[p]!.subject === '白萝卜')
    expect(radish.length).toBeGreaterThan(0)
    expect(c.slice(0, radish.length).sort()).toEqual(radish)
  })

  it('完全对不上的名字（placeholder.png）也给满候选；所有候选都在清单里、不重复', () => {
    for (const name of ['placeholder.png', 'product-1.jpg', 'banner.jpg', 'radish-main.jpg']) {
      const c = findAssetCandidates(name, assets)
      expect(c.length, name).toBe(Math.min(ASSET_CANDIDATE_LIMIT, assets.length))
      expect(new Set(c).size, name).toBe(c.length)
      for (const p of c) expect(PROVENANCE_PATHS, `${name} → ${p}`).toContain(p)
    }
  })

  it('formatIssuesForModel：真实校验出的 E_ASSET_MISSING 带候选，其它错误不带', () => {
    const content = loadContent(CONTENT_ROOT)
    const registry = { blocks: blockContracts, templates: templateContracts }
    const page = {
      $schema: '../../../packages/page/schema/page.schema.json',
      id: 'asset-probe',
      title: '资源探针',
      dsVersion: '0.1.0',
      template: { type: 'secondary', props: { header: 'standard', title: '资源探针', showCart: false, showShare: false } },
      slots: { content: [{ id: 'banner', type: 'HomeBanner', props: { ...blockContracts.HomeBanner!.variants![0]!.props, image: { $asset: 'radish-main.jpg' } }, on: { 不存在的事件: [] } }] },
    }
    const issues = validatePage(page as never, registry, content, loadLiteTokenManifest()).filter((i) => i.level === 'error')
    expect(issues.some((i) => i.code === 'E_ASSET_MISSING')).toBe(true)
    expect(issues.some((i) => i.code !== 'E_ASSET_MISSING')).toBe(true)
    const lines = formatIssuesForModel(issues, assets)
    expect(lines).toHaveLength(issues.length)
    issues.forEach((issue, i) => {
      if (issue.code === 'E_ASSET_MISSING') {
        expect(lines[i]).toContain('可用候选')
        expect(lines[i]).toContain('product/radish-main.jpg')
      } else {
        expect(lines[i]).not.toContain('可用候选')
      }
    })
  })
})

describe('自愈循环：第一轮编造资源名 → 回传候选 → 第二轮改正后成功（fetch 替身）', () => {
  it('第二轮请求的用户提示词里有 E_ASSET_MISSING 与候选，模型取第一个候选后通过校验', async () => {
    const bodies: { messages: { role: string; content: string }[] }[] = []
    const bannerProps = blockContracts.HomeBanner!.variants![0]!.props as Record<string, unknown>
    const pageWith = (asset: string) => ({
      id: 'asset-heal',
      title: '资源自愈',
      template: { type: 'secondary', props: { header: 'standard', title: '资源自愈', showCart: false, showShare: false } },
      slots: { content: [{ id: 'banner', type: 'HomeBanner', props: { ...bannerProps, image: { $asset: asset } } }] },
    })
    const fetchStub: FetchLike = async (_url, init) => {
      const body = JSON.parse(init!.body!) as (typeof bodies)[number]
      bodies.push(body)
      let asset = 'radish-main.jpg'
      if (bodies.length > 1) {
        const user = body.messages.find((m) => m.role === 'user')!.content
        const m = /可用候选[^：]*：([^、\n]+)/.exec(user)
        asset = m ? m[1]!.trim() : asset
      }
      return { ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: JSON.stringify(pageWith(asset)) } }] }) }
    }
    const caller = createDeepSeekCaller({ label: 'deepseek:test-model', apiKey: FAKE_KEY, baseUrl: 'https://api.deepseek.com/v1', model: 'test-model' }, fetchStub)

    const result = await generatePage('一个只有一张横幅的页面', { llmCaller: caller, contentDir: CONTENT_ROOT })

    expect(bodies).toHaveLength(2)
    expect(bodies[0]!.messages.find((m) => m.role === 'system')!.content).toContain('### 可用图片')
    const secondUser = bodies[1]!.messages.find((m) => m.role === 'user')!.content
    expect(secondUser).toContain('[E_ASSET_MISSING]')
    expect(secondUser).toContain('radish-main.jpg')
    expect(secondUser).toContain('可用候选')
    expect(secondUser).toContain('product/radish-main.jpg')
    expect(result.healingRounds).toBe(2)
    expect(result.failures).toEqual([])
    expect(result.page.slots.content?.[0]?.props).toMatchObject({ image: { $asset: 'product/radish-main.jpg' } })
  })
})
