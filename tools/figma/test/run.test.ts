import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { loadDecisions, loadPending, saveDecisions, savePending } from '@ddmc-ds/governance'
import { afterEach, describe, expect, it } from 'vitest'
import { FigmaClient } from '../src/client.js'
import { parseCensusConfig } from '../src/config.js'
import { downloadStructureImages, imageFileName, nodeIdFromImageFile } from '../src/images.js'
import { parseSnapRules } from '../src/rules.js'
import { runCensus } from '../src/run.js'
import type { FigmaNode, StructureGroup } from '../src/types.js'
import { n, solid } from './helpers.js'

const rules = parseSnapRules(JSON.parse(readFileSync(new URL('../snap-rules.json', import.meta.url), 'utf8')))

// final-fix E4：同 packages/page/test/content.test.ts 顶部注释的 D7 做法——每个 mkdtempSync 都要有
// 配对的清理，否则每次跑测试都会在系统临时目录下留一个不会自己消失的目录。
const createdDirs: string[] = []
function mkTmp(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  createdDirs.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of createdDirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

const text = (id: string) =>
  n('TEXT', id, {
    style: { fontFamily: 'PingFang SC', fontWeight: 500, fontSize: 14, lineHeightPx: 20, lineHeightUnit: 'PIXELS' },
    fills: [solid(0.102, 0.102, 0.102)],
  })

const card = (id: string): FigmaNode =>
  n('FRAME', `${id}:0`, {
    name: '商品卡',
    layoutMode: 'VERTICAL',
    itemSpacing: 6,
    fills: [solid(1, 1, 1)],
    absoluteBoundingBox: { x: 0, y: 0, width: 165, height: 240 },
    children: [n('RECTANGLE', `${id}:1`, { fills: [{ type: 'IMAGE' }] }), text(`${id}:2`), text(`${id}:3`)],
  })

const FILES: Record<string, { name: string; pages: { id: string; name: string; children: FigmaNode[] }[] }> = {
  UIKIT: {
    name: 'UI-Kits',
    pages: [{ id: '0:1', name: 'App全链路页面', children: [n('FRAME', '1:1', { name: '商详', children: [card('2'), card('3'), card('4')] }), n('FRAME', '1:9', { name: '空屏' })] }],
  },
}

/** 模拟 Figma 接口：文件信息、节点、截图地址；img.test 上的地址返回 PNG 字节 */
function fakeFigma() {
  const paths: string[] = []
  const fetchImpl = (async (input: string | URL | Request) => {
    const url = new URL(String(input))
    paths.push(url.pathname)
    const json = (body: unknown) => new Response(JSON.stringify(body))
    if (url.hostname === 'img.test') return new Response(new Uint8Array([137, 80, 78, 71]))
    const [, , kind, fileKey, sub] = url.pathname.split('/')
    const file = FILES[fileKey]
    if (!file) return new Response('', { status: 404 })
    const ids = (url.searchParams.get('ids') ?? '').split(',')
    if (kind === 'images') return json({ err: null, images: Object.fromEntries(ids.map((id) => [id, `https://img.test/${id}.png`])) })
    if (kind === 'files' && !sub) {
      return json({
        name: file.name,
        version: '7',
        lastModified: '2026-09-24',
        document: { id: '0:0', type: 'DOCUMENT', children: file.pages.map((p) => ({ id: p.id, name: p.name, type: 'CANVAS' })) },
      })
    }
    const shallow = url.searchParams.get('depth') === '1'
    const nodes: Record<string, unknown> = {}
    for (const id of ids) {
      const page = file.pages.find((p) => p.id === id)
      if (page) {
        const children = shallow ? page.children.map((c) => ({ id: c.id, name: c.name, type: c.type })) : page.children
        nodes[id] = { document: { id: page.id, name: page.name, type: 'CANVAS', children }, components: {}, componentSets: {} }
      } else {
        const top = file.pages.flatMap((p) => p.children).find((c) => c.id === id)
        nodes[id] = top ? { document: top, components: {}, componentSets: {} } : null
      }
    }
    return json({ nodes })
  }) as typeof fetch
  return { fetchImpl, paths }
}

const config = parseCensusConfig({ sources: [{ fileKey: 'UIKIT', label: '全链路页面', role: 'pages', pages: ['0:1'] }], minIntervalMs: 0 })

describe('runCensus', () => {
  it('联网跑一遍：写出报告与数据文件、下载截图、生成待确认项；再离线重跑沿用缓存与截图', async () => {
    const root = mkTmp('census-root-')
    const cacheDir = join(root, 'cache')
    const { fetchImpl, paths } = fakeFigma()
    const first = await runCensus({ root, cacheDir, config, rules, offline: false, images: true, date: '2026-09-24', token: 'TOKEN', fetchImpl, log: () => {} })

    const outDir = join(root, 'governance', 'census', '2026-09-24')
    expect(first.outDir).toBe(outDir)
    for (const f of ['report.html', 'report.md', 'candidates.json', 'simulation.json', 'structures.json', 'values.json', 'sources.json']) {
      expect(existsSync(join(outDir, f))).toBe(true)
    }
    const group = first.result.structures.candidates[0]
    expect(group.count).toBe(3)
    const shot = first.result.images[group.samples[0].nodeId]
    expect(shot).toBe(`img/${imageFileName(group.samples[0].nodeId)}`)
    expect(existsSync(join(outDir, shot))).toBe(true)
    const pendingItems = loadPending(root, 0).items
    const ids = pendingItems.map((i) => i.id)
    expect(ids).toEqual(expect.arrayContaining(['scale.color', 'scale.textStyles', 'scale.spacing', group.id]))
    expect(first.pendingCount).toBe(ids.length)
    expect(first.requests).toBeGreaterThan(0)
    expect(paths.some((p) => p.startsWith('/v1/images/'))).toBe(true)

    // 锚点契约：每条待确认项的 ref 里 # 后面的锚点，都要能在写出的 report.html 里找到对应的 id="…"
    const html = readFileSync(join(outDir, 'report.html'), 'utf8')
    for (const item of pendingItems) {
      const anchor = item.ref.split('#')[1]
      expect(html, `${item.id} 的 ref 锚点 ${anchor} 应存在于 report.html`).toContain(`id="${anchor}"`)
    }

    const pendingAfterFirst = loadPending(root, 0)
    const offlineFetch = (async () => {
      throw new Error('离线时不应访问网络')
    }) as typeof fetch
    const second = await runCensus({ root, cacheDir, config, rules, offline: true, images: true, date: '2026-09-24', token: null, fetchImpl: offlineFetch, log: () => {} })
    expect(second.requests).toBe(0)
    expect(second.result.images).toEqual(first.result.images)
    expect(readFileSync(join(outDir, 'report.html'), 'utf8')).toContain('候选组件')
    // 同一天原样重跑：待确认文件不变（幂等）
    expect(loadPending(root, 0)).toEqual(pendingAfterFirst)
  })

  it('结构配置变化导致某个候选组件不再够格时，旧的候选组件待确认项会被清理', async () => {
    const root = mkTmp('census-root-')
    const cacheDir = join(root, 'cache')
    const { fetchImpl } = fakeFigma()
    const first = await runCensus({ root, cacheDir, config, rules, offline: false, images: false, date: '2026-09-24', token: 'TOKEN', fetchImpl, log: () => {} })
    const componentId = first.result.structures.candidates[0].id
    expect(loadPending(root, 0).items.map((i) => i.id)).toContain(componentId)

    const strictConfig = parseCensusConfig({
      sources: [{ fileKey: 'UIKIT', label: '全链路页面', role: 'pages', pages: ['0:1'] }],
      minIntervalMs: 0,
      structure: { minOccurrences: 100, minNodes: 3 },
    })
    const second = await runCensus({
      root, cacheDir, config: strictConfig, rules, offline: false, images: false, date: '2026-09-25', token: 'TOKEN',
      fetchImpl: fakeFigma().fetchImpl, log: () => {},
    })
    expect(second.result.structures.candidates).toHaveLength(0)
    expect(loadPending(root, 0).items.map((i) => i.id)).not.toContain(componentId)
  })

  it('联网刷新了文件版本（如单独跑过 pnpm census pages）后，离线仍能用旧快照跑通', async () => {
    const root = mkTmp('census-root-')
    const cacheDir = join(root, 'cache')
    const { fetchImpl } = fakeFigma()
    const first = await runCensus({ root, cacheDir, config, rules, offline: false, images: false, date: '2026-09-24', token: 'TOKEN', fetchImpl, log: () => {} })

    // 模拟之后单独联网跑了一次 pnpm census pages，文件版本已经变化，meta.json 被刷新
    const bumpedFetch = (async (input: string | URL | Request) => {
      const url = new URL(String(input))
      if (url.pathname === '/v1/files/UIKIT') {
        return new Response(
          JSON.stringify({
            name: 'UI-Kits',
            version: '9',
            lastModified: '2026-09-25',
            document: { id: '0:0', type: 'DOCUMENT', children: FILES.UIKIT.pages.map((p) => ({ id: p.id, name: p.name })) },
          }),
        )
      }
      throw new Error(`意外的请求：${url}`)
    }) as typeof fetch
    const pagesClient = new FigmaClient({ token: 'TOKEN', cacheDir, minIntervalMs: 0, fetchImpl: bumpedFetch })
    expect((await pagesClient.getFileMeta('UIKIT')).version).toBe('9')

    const offlineFetch = (async () => {
      throw new Error('离线时不应访问网络')
    }) as typeof fetch
    const second = await runCensus({ root, cacheDir, config, rules, offline: true, images: false, date: '2026-09-24', token: null, fetchImpl: offlineFetch, log: () => {} })
    expect(second.requests).toBe(0)
    expect(second.result.structures.candidates[0].count).toBe(first.result.structures.candidates[0].count)
    expect(second.result.sources[0].version).toBe('7')
  })

  it('已被决策引用的普查目录不会被覆盖：改写到下一个可用的 <date>-N，并把已有截图迁移过去', async () => {
    const root = mkTmp('census-root-')
    const cacheDir = join(root, 'cache')
    const { fetchImpl } = fakeFigma()
    const first = await runCensus({ root, cacheDir, config, rules, offline: false, images: true, date: '2026-09-24', token: 'TOKEN', fetchImpl, log: () => {} })
    const firstReport = readFileSync(join(first.outDir, 'report.html'), 'utf8')

    // 模拟已经有人基于第一次的报告在 governance/decisions 里做出了决定
    saveDecisions(root, 0, {
      version: 1,
      decisions: [
        {
          id: 'rules.snap', phase: 0, kind: 'rule', title: 'x', summary: 'x',
          ref: 'governance/census/2026-09-24/report.html#rules-snap', status: 'accepted', note: '', decidedAt: '2026-09-24',
        },
      ],
    })

    const second = await runCensus({ root, cacheDir, config, rules, offline: false, images: true, date: '2026-09-24', token: 'TOKEN', fetchImpl: fakeFigma().fetchImpl, log: () => {} })
    const expectedDir = join(root, 'governance', 'census', '2026-09-24-2')
    expect(second.outDir).toBe(expectedDir)
    expect(readFileSync(join(first.outDir, 'report.html'), 'utf8')).toBe(firstReport) // 原目录内容原封不动
    expect(existsSync(join(expectedDir, 'img'))).toBe(true)
    expect(readdirSync(join(expectedDir, 'img')).length).toBeGreaterThan(0) // 截图从旧目录迁移过去
    const someItem = loadPending(root, 0).items.find((i) => i.id.startsWith('scale.'))!
    expect(someItem.ref.startsWith(`governance/census/2026-09-24-2/report.html#`)).toBe(true)
  })

  it('判断普查目录是否被引用时会看所有阶段的决策记录，不只是当前 --phase', async () => {
    const root = mkTmp('census-root-')
    const cacheDir = join(root, 'cache')
    const { fetchImpl } = fakeFigma()
    const first = await runCensus({ root, cacheDir, config, rules, offline: false, images: false, date: '2026-09-24', token: 'TOKEN', fetchImpl, log: () => {} })
    const firstReport = readFileSync(join(first.outDir, 'report.html'), 'utf8')

    // 阶段 0 的决策引用了这个普查目录
    saveDecisions(root, 0, {
      version: 1,
      decisions: [
        {
          id: 'rules.snap', phase: 0, kind: 'rule', title: 'x', summary: 'x',
          ref: 'governance/census/2026-09-24/report.html#rules-snap', status: 'accepted', note: '', decidedAt: '2026-09-24',
        },
      ],
    })

    // 同一天以 --phase 1 运行：phase-1.json 里没有任何决策，但阶段 0 的决策仍应生效，不能覆盖原目录
    const second = await runCensus({
      root, cacheDir, config, rules, offline: false, images: false, date: '2026-09-24', token: 'TOKEN',
      fetchImpl: fakeFigma().fetchImpl, log: () => {}, phase: 1,
    })
    const expectedDir = join(root, 'governance', 'census', '2026-09-24-2')
    expect(second.outDir).toBe(expectedDir)
    expect(readFileSync(join(first.outDir, 'report.html'), 'utf8')).toBe(firstReport) // 原目录内容原封不动
  })

  it('--phase 决定读写哪个阶段的待确认/决策文件，也写入生成项的 phase 字段', async () => {
    const root = mkTmp('census-root-')
    const cacheDir = join(root, 'cache')
    const { fetchImpl } = fakeFigma()
    await runCensus({ root, cacheDir, config, rules, offline: false, images: false, date: '2026-09-24', token: 'TOKEN', fetchImpl, log: () => {}, phase: 1 })
    expect(existsSync(join(root, 'governance', 'pending', 'phase-1.json'))).toBe(true)
    expect(existsSync(join(root, 'governance', 'pending', 'phase-0.json'))).toBe(false)
    const items = loadPending(root, 1).items
    expect(items.length).toBeGreaterThan(0)
    expect(items.every((i) => i.phase === 1)).toBe(true)
  })

  it('已决定项的内容摘要变化后重新提请确认，并打印中文警告列出被重新提请的 id', async () => {
    const root = mkTmp('census-root-')
    const cacheDir = join(root, 'cache')
    const { fetchImpl } = fakeFigma()
    await runCensus({ root, cacheDir, config, rules, offline: false, images: false, date: '2026-09-24', token: 'TOKEN', fetchImpl, log: () => {} })

    const pending = loadPending(root, 0)
    const spacingItem = pending.items.find((i) => i.id === 'scale.spacing')!
    // 手动记一条「已决定」，但把 digest 改成跟当前内容不一样的值，模拟内容此后发生了变化
    saveDecisions(root, 0, {
      version: 1,
      decisions: [{ ...spacingItem, digest: '000000000000', status: 'accepted', note: '', decidedAt: '2026-09-24' }],
    })
    savePending(root, 0, { version: 1, items: pending.items.filter((i) => i.id !== 'scale.spacing') })

    const logs: string[] = []
    await runCensus({ root, cacheDir, config, rules, offline: false, images: false, date: '2026-09-25', token: 'TOKEN', fetchImpl: fakeFigma().fetchImpl, log: (m) => logs.push(m) })
    expect(logs.some((m) => m.includes('重新提请确认') && m.includes('scale.spacing'))).toBe(true)
    expect(loadPending(root, 0).items.map((i) => i.id)).toContain('scale.spacing')
    expect(loadDecisions(root, 0).decisions.some((d) => d.id === 'rules.snap' || d.digest === '000000000000')).toBe(true) // 决策历史没有被删除
  })
})

describe('截图', () => {
  it('节点 id 与文件名互转', () => {
    expect(imageFileName('12:34')).toBe('12-34.png')
    expect(nodeIdFromImageFile('12-34.png')).toBe('12:34')
    expect(nodeIdFromImageFile(imageFileName('I1:2;3:4'))).toBe('I1:2;3:4')
  })

  it('按文件分批请求截图地址，最多 max 张，没有地址的跳过', async () => {
    const calls: string[][] = []
    const downloaded: string[] = []
    const client = {
      getImageUrls: async (_fileKey: string, ids: string[]) => {
        calls.push(ids)
        return Object.fromEntries(ids.map((id) => [id, id === 'B:1' ? null : `https://img.test/${id}`]))
      },
      download: async (url: string) => {
        downloaded.push(url)
      },
    }
    const group = (id: string): StructureGroup => ({
      id: `component.${id}`, hash: id, signature: '', count: 3, nodeCount: 3, frames: 1, pages: [], screens: [], names: [], detachedFrom: null,
      samples: [{ fileKey: 'F', pageName: 'p', frameId: null, frameName: null, nodeId: `${id}:1`, nodeName: 'n', width: 1, height: 1 }],
    })
    const result = await downloadStructureImages(client, [group('A'), group('B'), group('C'), group('D')], { outDir: '/tmp/x', scale: 1, max: 3, batchSize: 2 })
    expect(calls).toEqual([['A:1', 'B:1'], ['C:1']])
    expect(Object.keys(result)).toEqual(['A:1', 'C:1'])
    expect(downloaded).toEqual(['https://img.test/A:1', 'https://img.test/C:1'])
  })

  const group = (id: string): StructureGroup => ({
    id: `component.${id}`, hash: id, signature: '', count: 3, nodeCount: 3, frames: 1, pages: [], screens: [], names: [], detachedFrom: null,
    samples: [{ fileKey: 'F', pageName: 'p', frameId: null, frameName: null, nodeId: `${id}:1`, nodeName: 'n', width: 1, height: 1 }],
  })

  it('已有截图文件的节点跳过，不再请求地址或下载', async () => {
    const outDir = mkTmp('img-skip-')
    mkdirSync(join(outDir, 'img'), { recursive: true })
    writeFileSync(join(outDir, 'img', imageFileName('A:1')), 'x')
    const calls: string[][] = []
    const client = {
      getImageUrls: async (_fileKey: string, ids: string[]) => {
        calls.push(ids)
        return Object.fromEntries(ids.map((id) => [id, `https://img.test/${id}`]))
      },
      download: async () => {},
    }
    const result = await downloadStructureImages(client, [group('A')], { outDir, scale: 1, max: 10 })
    expect(calls).toEqual([])
    expect(result).toEqual({})
  })

  it('某一批取地址失败、某次下载失败都不中断整体流程，会记录中文警告并继续后续批次', async () => {
    const outDir = mkTmp('img-fail-')
    const logs: string[] = []
    const downloaded: string[] = []
    let urlCallCount = 0
    const client = {
      getImageUrls: async (_fileKey: string, ids: string[]) => {
        urlCallCount++
        if (urlCallCount === 1) throw new Error('限流')
        return Object.fromEntries(ids.map((id) => [id, `https://img.test/${id}`]))
      },
      download: async (url: string) => {
        if (url.includes('BAD')) throw new Error('下载出错')
        downloaded.push(url)
      },
    }
    const result = await downloadStructureImages(client, [group('A'), group('BAD'), group('C')], {
      outDir,
      scale: 1,
      max: 10,
      batchSize: 1,
      log: (m) => logs.push(m),
    })
    expect(result).toEqual({ 'C:1': 'img/C-1.png' })
    expect(downloaded).toEqual(['https://img.test/C:1'])
    expect(logs.some((m) => m.includes('A:1'))).toBe(true)
    expect(logs.some((m) => m.includes('BAD:1'))).toBe(true)
  })
})
