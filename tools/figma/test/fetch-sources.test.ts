import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import type { CachedNode } from '../src/client.js'
import { FigmaClient } from '../src/client.js'
import type { CensusSource } from '../src/config.js'
import { describeSourcesTolerant, fetchSource, selectPages, type FigmaReader } from '../src/fetch-sources.js'
import { n } from './helpers.js'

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

const source = (extra: Partial<CensusSource> = {}): CensusSource => ({
  fileKey: 'F',
  label: '来源',
  role: 'pages',
  pages: 'all',
  excludePages: [],
  ...extra,
})

describe('selectPages', () => {
  const pages = [{ id: '0:1', name: '页面甲' }, { id: '0:2', name: '归档-旧版' }]
  it('all 时按名字排除', () => {
    expect(selectPages(pages, source({ excludePages: ['归档'] })).map((p) => p.selected)).toEqual([true, false])
  })
  it('指定页面 id；不存在时报错', () => {
    expect(selectPages(pages, source({ pages: ['0:2'] })).map((p) => p.selected)).toEqual([false, true])
    expect(() => selectPages(pages, source({ pages: ['9:9'] }))).toThrow('不存在')
  })
})

describe('fetchSource：联网', () => {
  it('先取页面的顶层节点，再按批次取完整节点树；跳过隐藏和取不到的节点，合并组件信息，记录来源版本', async () => {
    const shallowCalls: { ids: string[]; depth?: number }[] = []
    const batchCalls: { ids: string[]; version: string }[] = []
    const logs: string[] = []
    const reader: FigmaReader = {
      getFileMeta: async () => ({
        name: '文件',
        version: 'v1',
        lastModified: 'x',
        pages: [{ id: '0:1', name: '页面甲' }, { id: '0:2', name: '归档' }],
      }),
      getNodes: async (_fileKey, _version, ids, depth) => {
        shallowCalls.push({ ids, depth })
        const page = n('CANVAS', '0:1', { children: [n('FRAME', 'A'), n('FRAME', 'B', { visible: false }), n('FRAME', 'C'), n('FRAME', 'D')] })
        return { nodes: { '0:1': { document: page } } }
      },
      getNodesBatch: async (_fileKey, ids, version) => {
        batchCalls.push({ ids, version })
        const map: Record<string, CachedNode> = {}
        for (const id of ids) {
          if (id === 'D') continue
          map[id] = { fetchedVersion: version, document: n('FRAME', id), components: { [`c-${id}`]: { key: `K-${id}`, name: id } }, componentSets: {} }
        }
        return map
      },
      getNode: async () => null,
    }
    const cacheDir = mkTmp('fetch-src-')
    const { info, trees, versions } = await fetchSource(reader, source({ excludePages: ['归档'] }), {
      batchSize: 2,
      offline: false,
      cacheDir,
      log: (m) => logs.push(m),
    })
    expect(shallowCalls).toEqual([{ ids: ['0:1'], depth: 1 }])
    expect(batchCalls).toEqual([
      { ids: ['A', 'C'], version: 'v1' },
      { ids: ['D'], version: 'v1' },
    ])
    expect(info).toMatchObject({ fileName: '文件', version: 'v1', role: 'pages' })
    expect(trees).toHaveLength(1)
    expect(trees[0].roots.map((r) => r.id)).toEqual(['A', 'C'])
    expect(Object.keys(trees[0].components)).toEqual(['c-A', 'c-C'])
    expect(logs.some((m) => m.includes('跳过') && m.includes('D'))).toBe(true)
    expect(versions).toEqual(['v1'])
  })
})

/** 用真实 FigmaClient（内建缓存）模拟接口：区分文件信息、浅层页面列表与完整节点批次 */
function fakeFigma() {
  const calls: string[] = []
  const fetchImpl = (async (input: string | URL | Request) => {
    const url = new URL(String(input))
    calls.push(url.pathname + url.search)
    if (url.pathname === '/v1/files/F') {
      return new Response(
        JSON.stringify({ name: '文件', version: 'v1', lastModified: 'x', document: { children: [{ id: '0:1', name: '页面甲' }] } }),
      )
    }
    const ids = (url.searchParams.get('ids') ?? '').split(',')
    if (url.searchParams.get('depth') === '1') {
      return new Response(
        JSON.stringify({
          nodes: {
            '0:1': {
              document: {
                id: '0:1',
                name: '页面甲',
                type: 'CANVAS',
                children: [
                  { id: 'A', name: 'a', type: 'FRAME' },
                  { id: 'B', name: 'b', type: 'FRAME' },
                  { id: 'C', name: 'c', type: 'FRAME' },
                ],
              },
            },
          },
        }),
      )
    }
    const nodes: Record<string, unknown> = {}
    for (const id of ids) nodes[id] = { document: { id, name: id, type: 'FRAME' }, components: {}, componentSets: {} }
    return new Response(JSON.stringify({ nodes }))
  }) as typeof fetch
  return { fetchImpl, calls }
}

describe('fetchSource：改变批次大小不影响缓存命中', () => {
  it('第二次以不同 batchSize 运行时，已缓存的节点不重新请求', async () => {
    const cacheDir = mkTmp('fetch-src-cache-')
    const { fetchImpl, calls } = fakeFigma()
    const client = new FigmaClient({ token: 'TOKEN', cacheDir, minIntervalMs: 0, fetchImpl })
    const src = source()
    await fetchSource(client, src, { batchSize: 1, offline: false, cacheDir, log: () => {} })
    const before = calls.length
    await fetchSource(client, src, { batchSize: 3, offline: false, cacheDir, log: () => {} })
    const nodeFetches = calls.slice(before).filter((c) => c.startsWith('/v1/files/F/nodes?') && !c.includes('depth'))
    expect(nodeFetches).toEqual([])
  })
})

describe('fetchSource：离线', () => {
  it('离线模式读取来源快照与节点缓存，不依赖 meta.json', async () => {
    const cacheDir = mkTmp('fetch-src-offline-')
    const { fetchImpl } = fakeFigma()
    const client = new FigmaClient({ token: 'TOKEN', cacheDir, minIntervalMs: 0, fetchImpl })
    const src = source()
    const online = await fetchSource(client, src, { batchSize: 8, offline: false, cacheDir, log: () => {} })

    const offlineClient = new FigmaClient({ token: null, cacheDir, offline: true })
    const offline = await fetchSource(offlineClient, src, { batchSize: 8, offline: true, cacheDir, log: () => {} })
    expect(offline.trees[0].roots.map((r) => r.id)).toEqual(online.trees[0].roots.map((r) => r.id))
    expect(offline.versions).toEqual(['v1'])
    expect(offline.info.fileName).toBe('文件')
  })

  it('缺少快照时报「离线模式缺少缓存」', async () => {
    const cacheDir = mkTmp('fetch-src-offline-empty-')
    const offlineClient = new FigmaClient({ token: null, cacheDir, offline: true })
    await expect(fetchSource(offlineClient, source(), { batchSize: 8, offline: true, cacheDir, log: () => {} })).rejects.toThrow(
      '离线模式',
    )
  })

  it('同一 (fileKey, pageId) 被多个来源配置到时只普查一次，第二次跳过并记录日志', async () => {
    const reader: FigmaReader = {
      getFileMeta: async () => ({ name: '文件', version: 'v1', lastModified: 'x', pages: [{ id: '0:1', name: '共享页' }] }),
      getNodes: async () => ({ nodes: { '0:1': { document: n('CANVAS', '0:1', { children: [n('FRAME', 'A')] }) } } }),
      getNodesBatch: async (_fileKey, ids, version) =>
        Object.fromEntries(ids.map((id) => [id, { fetchedVersion: version, document: n('FRAME', id), components: {}, componentSets: {} }])),
      getNode: async () => null,
    }
    const cacheDir = mkTmp('seen-pages-')
    const seenPages = new Map<string, string>()
    const logs: string[] = []
    const src1 = source({ label: '来源一', pages: ['0:1'] })
    const src2 = source({ label: '来源二', pages: ['0:1'] })
    const r1 = await fetchSource(reader, src1, { batchSize: 8, offline: false, cacheDir, log: (m) => logs.push(m), seenPages })
    const r2 = await fetchSource(reader, src2, { batchSize: 8, offline: false, cacheDir, log: (m) => logs.push(m), seenPages })
    expect(r1.trees[0].roots).toHaveLength(1)
    expect(r2.trees).toHaveLength(0)
    expect(logs.some((m) => m.includes('已由「来源一」普查，跳过'))).toBe(true)
  })

  it('快照存在但节点缓存缺失时，报错并点名缺失的节点', async () => {
    const cacheDir = mkTmp('fetch-src-offline-partial-')
    const { fetchImpl } = fakeFigma()
    const client = new FigmaClient({ token: 'TOKEN', cacheDir, minIntervalMs: 0, fetchImpl })
    await fetchSource(client, source(), { batchSize: 8, offline: false, cacheDir, log: () => {} })

    // 手动删掉一个节点缓存，模拟断点续跑时缺失
    rmSync(join(cacheDir, 'F', 'nodes', 'B.json'))

    const offlineClient = new FigmaClient({ token: null, cacheDir, offline: true })
    const run = () => fetchSource(offlineClient, source(), { batchSize: 8, offline: true, cacheDir, log: () => {} })
    await expect(run()).rejects.toThrow('离线模式')
    await expect(run()).rejects.toThrow('缺少缓存')
    await expect(run()).rejects.toThrow('B')
  })
})

describe('describeSourcesTolerant', () => {
  it('某个来源的页面配置有问题时报错并继续处理其余来源', async () => {
    const reader = {
      getFileMeta: async (fileKey: string) => ({
        name: fileKey === 'BAD' ? '坏文件' : '好文件',
        version: '1',
        lastModified: 'x',
        pages: [{ id: '0:1', name: 'p' }],
      }),
    }
    const errors: string[] = []
    const infos = await describeSourcesTolerant(
      reader,
      [source({ fileKey: 'BAD', label: '坏来源', pages: ['9:9'] }), source({ fileKey: 'OK', label: '好来源', pages: ['0:1'] })],
      (src, e) => errors.push(`${src.label}: ${e.message}`),
    )
    expect(infos.map((i) => i.fileName)).toEqual(['好文件'])
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain('坏来源')
  })
})
