import { describe, expect, it } from 'vitest'
import type { NodesResponse } from '../src/client.js'
import type { CensusSource } from '../src/config.js'
import { fetchSource, selectPages, type FigmaReader } from '../src/fetch-sources.js'
import { n } from './helpers.js'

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

describe('fetchSource', () => {
  it('先取页面的顶层节点，再按批次取完整节点树；跳过隐藏和取不到的节点，合并组件信息', async () => {
    const calls: { ids: string[]; depth?: number }[] = []
    const logs: string[] = []
    const reader: FigmaReader = {
      getFileMeta: async () => ({
        name: '文件',
        version: 'v1',
        lastModified: 'x',
        pages: [{ id: '0:1', name: '页面甲' }, { id: '0:2', name: '归档' }],
      }),
      getNodes: async (_fileKey, _version, ids, depth) => {
        calls.push({ ids, depth })
        if (depth === 1) {
          const page = n('CANVAS', '0:1', { children: [n('FRAME', 'A'), n('FRAME', 'B', { visible: false }), n('FRAME', 'C'), n('FRAME', 'D')] })
          return { nodes: { '0:1': { document: page } } }
        }
        const nodes: NodesResponse['nodes'] = {}
        for (const id of ids) nodes[id] = id === 'D' ? null : { document: n('FRAME', id), components: { [`c-${id}`]: { key: `K-${id}`, name: id } } }
        return { nodes }
      },
    }
    const { info, trees } = await fetchSource(reader, source({ excludePages: ['归档'] }), { batchSize: 2, log: (m) => logs.push(m) })
    expect(calls).toEqual([{ ids: ['0:1'], depth: 1 }, { ids: ['A', 'C'], depth: undefined }, { ids: ['D'], depth: undefined }])
    expect(info).toMatchObject({ fileName: '文件', version: 'v1', role: 'pages' })
    expect(trees).toHaveLength(1)
    expect(trees[0].roots.map((r) => r.id)).toEqual(['A', 'C'])
    expect(Object.keys(trees[0].components)).toEqual(['c-A', 'c-C'])
    expect(logs.some((m) => m.includes('跳过') && m.includes('D'))).toBe(true)
  })
})
