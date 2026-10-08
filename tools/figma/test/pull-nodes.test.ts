import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { afterEach, describe, expect, it } from 'vitest'
import { pullNodes, renderTree, safeFileName, type PullNodesOptions } from '../src/pull-nodes.js'
import type { FigmaNode } from '../src/types.js'

// T10：全部用注入的 fetch 替身，不发真实请求。令牌是假的、但足够独特，便于在落盘文件里搜；故意不以 figd_ 开头，免得触发 P6 的密钥扫描。
const TOKEN = 'FAKE-figma-token-for-pull-nodes-test_0123456789'

const createdDirs: string[] = []
function mkTmp(): string {
  const dir = mkdtempSync(join(tmpdir(), 'pull-nodes-'))
  createdDirs.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of createdDirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

function listFiles(dir: string): string[] {
  const out: string[] = []
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) out.push(...listFiles(p))
    else out.push(p)
  }
  return out
}

const FRAME: FigmaNode = {
  id: '1:2',
  name: '提单页',
  type: 'FRAME',
  absoluteBoundingBox: { x: 0, y: 0, width: 390, height: 844 },
  fills: [{ type: 'SOLID', color: { r: 245 / 255, g: 245 / 255, b: 245 / 255, a: 1 } }],
  children: [
    {
      id: '1:3',
      name: '隐藏层',
      type: 'RECTANGLE',
      visible: false,
      absoluteBoundingBox: { x: 0, y: 0, width: 10, height: 10 },
    },
    {
      id: '1:4',
      name: '标题',
      type: 'TEXT',
      characters: '确认订单',
      absoluteBoundingBox: { x: 9, y: 20, width: 72, height: 22 },
      style: { fontSize: 18, lineHeightPx: 22, fontWeight: 600, letterSpacing: 0.5 },
      fills: [{ type: 'SOLID', color: { r: 1, g: 1, b: 1, a: 1 } }],
    } as FigmaNode,
    {
      id: 'I1:5;2:6',
      name: '订单操作',
      type: 'INSTANCE',
      componentId: '10:20',
      componentProperties: {
        'Show 去支付按钮#123:0': { type: 'BOOLEAN', value: true },
        状态: { type: 'VARIANT', value: '配送中' },
      },
      absoluteBoundingBox: { x: 9, y: 100, width: 372, height: 80 },
      fills: [{ type: 'IMAGE' }],
    } as FigmaNode,
  ],
}

const NODES_BODY = {
  name: '文件',
  lastModified: '2026-09-30T00:00:00Z',
  version: '42',
  nodes: {
    '1:2': { document: FRAME, components: { '10:20': { key: 'k', name: '状态=配送中', componentSetId: '10:19' } }, componentSets: { '10:19': { key: 'ks', name: '订单操作' } } },
  },
}

type Reply = Response | ((url: string) => Response)
const json = (body: unknown, init: ResponseInit = {}) => new Response(JSON.stringify(body), { status: 200, ...init })

function setup(replies: Reply[], extra: Partial<PullNodesOptions> = {}) {
  const calls: { url: string; token: string | null }[] = []
  const queue = [...replies]
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input)
    calls.push({ url, token: new Headers(init?.headers).get('x-figma-token') })
    const next = queue.shift()
    if (!next) throw new Error(`意外的请求：${url}`)
    return typeof next === 'function' ? next(url) : next
  }) as typeof fetch
  const outDir = mkTmp()
  const opts: PullNodesOptions = {
    fileKey: 'FILEKEY',
    ids: ['1:2'],
    outDir,
    token: TOKEN,
    fetchImpl,
    minIntervalMs: 0,
    sleep: async () => {},
    ...extra,
  }
  return { opts, calls, outDir }
}

describe('safeFileName', () => {
  it('把「:」与「;」换成「-」', () => {
    expect(safeFileName('I25708:176003;25929:24274')).toBe('I25708-176003-25929-24274')
  })
})

describe('pullNodes', () => {
  it('发往 api.figma.com 的请求带令牌，其它主机的下载请求不带', async () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47])
    const { opts, calls } = setup(
      [
        json(NODES_BODY),
        json({ err: null, images: { '1:2': 'https://figma-alpha-api.s3.us-west-2.amazonaws.com/images/x.png' } }),
        new Response(png, { status: 200 }),
      ],
      { images: ['1:2'], scale: 3 },
    )
    await pullNodes(opts)
    expect(calls).toHaveLength(3)
    expect(calls[0].url).toMatch(/^https:\/\/api\.figma\.com\/v1\/files\/FILEKEY\/nodes\?ids=1%3A2$/)
    expect(calls[0].url).not.toContain('depth=')
    expect(calls[0].token).toBe(TOKEN)
    expect(calls[1].url).toMatch(/^https:\/\/api\.figma\.com\/v1\/images\/FILEKEY\?/)
    expect(calls[1].url).toContain('scale=3')
    expect(calls[1].url).toContain('format=png')
    expect(calls[1].token).toBe(TOKEN)
    expect(new URL(calls[2].url).host).not.toBe('api.figma.com')
    expect(calls[2].token).toBeNull()
  })

  it('写出 nodes/*.json、trees/*.txt、images/*.png，且所有文件都不含令牌', async () => {
    const { opts, outDir } = setup(
      [
        json(NODES_BODY),
        json({ err: null, images: { 'I1:5;2:6': 'https://s3.example.com/a.png' } }),
        new Response(new Uint8Array([1, 2, 3]), { status: 200 }),
      ],
      { images: ['I1:5;2:6'] },
    )
    const result = await pullNodes(opts)
    const files = listFiles(outDir).map((p) => p.slice(outDir.length + 1)).sort()
    expect(files).toEqual(['images/I1-5-2-6.png', 'nodes/1-2.json', 'trees/1-2.txt'])
    for (const f of listFiles(outDir)) expect(readFileSync(f).includes(TOKEN)).toBe(false)
    const raw = JSON.parse(readFileSync(join(outDir, 'nodes/1-2.json'), 'utf8'))
    expect(raw.nodes['1:2'].document.name).toBe('提单页')
    expect(raw.nodes['1:2'].componentSets['10:19'].name).toBe('订单操作')
    expect(raw.version).toBe('42')
    expect(readFileSync(join(outDir, 'trees/1-2.txt'), 'utf8')).toContain('FRAME "提单页" (1:2) 390x844')
    expect(result.componentSetIds).toEqual(['10:19'])
  })

  it('导出地址为 null 的切图记为缺失、不发下载请求', async () => {
    const { opts, calls } = setup([json(NODES_BODY), json({ err: null, images: { '9:9': null } })], { images: ['9:9'] })
    const result = await pullNodes(opts)
    expect(result.missingImages).toEqual(['9:9'])
    expect(calls).toHaveLength(2)
  })

  it('单个 JSON 超过阈值时写成 .json.gz', async () => {
    const { opts, outDir } = setup([json(NODES_BODY)], { gzipOverBytes: 10 })
    await pullNodes(opts)
    expect(listFiles(outDir).map((p) => p.slice(outDir.length + 1)).sort()).toEqual(['nodes/1-2.json.gz', 'trees/1-2.txt'])
    const raw = JSON.parse(gunzipSync(readFileSync(join(outDir, 'nodes/1-2.json.gz'))).toString('utf8'))
    expect(raw.nodes['1:2'].document.id).toBe('1:2')
  })

  it('HTTP 403 时报错信息不含令牌，提示「令牌无效或无权访问该文件」', async () => {
    const { opts } = setup([new Response(`forbidden ${TOKEN}`, { status: 403 })])
    const err = await pullNodes(opts).then(
      () => null,
      (e: Error) => e,
    )
    expect(err).toBeInstanceOf(Error)
    expect(err!.message).toContain('令牌无效或无权访问该文件')
    expect(err!.message).not.toContain(TOKEN)
  })

  it('其它失败状态的报错信息也不含令牌', async () => {
    const { opts } = setup([new Response(`bad ${TOKEN}`, { status: 400 })])
    const err = await pullNodes(opts).then(
      () => null,
      (e: Error) => e,
    )
    expect(err!.message).not.toContain(TOKEN)
  })

  it('429 按 Retry-After 退避，最多重试 3 次后停止', async () => {
    const sleeps: number[] = []
    const limited = () => new Response('', { status: 429, headers: { 'retry-after': '2' } })
    const { opts, calls } = setup([limited(), limited(), limited(), limited(), json(NODES_BODY)], {
      sleep: async (ms) => {
        sleeps.push(ms)
      },
    })
    await expect(pullNodes(opts)).rejects.toThrow('限流')
    expect(calls).toHaveLength(4)
    expect(sleeps.filter((ms) => ms === 2000)).toHaveLength(3)
  })

  it('请求了却没返回的节点直接报错', async () => {
    const { opts } = setup([json({ nodes: { '1:2': null } })])
    await expect(pullNodes(opts)).rejects.toThrow('1:2')
  })
})

describe('renderTree', () => {
  const text = renderTree(FRAME)
  const lines = text.trimEnd().split('\n')

  it('每层缩进两格，首行是类型、名字、id、尺寸与填充', () => {
    expect(lines[0]).toBe('FRAME "提单页" (1:2) 390x844 fill=#F5F5F5')
    expect(lines[1].startsWith('  RECTANGLE "隐藏层" (1:3)')).toBe(true)
  })

  it('visible: false 的节点输出 visible=false', () => {
    expect(lines[1]).toContain('visible=false')
    expect(lines[2]).not.toContain('visible=false')
  })

  it('文字层输出字号/行高/字重/字距与文字内容', () => {
    expect(lines[2]).toContain('font=18/22/600/0.5')
    expect(lines[2]).toContain('"确认订单"')
    expect(lines[2]).toContain('fill=#FFFFFF')
    expect(lines[2]).toContain('at=9,20')
  })

  it('文字层输出删除线与最多行数', () => {
    const line = renderTree({
      id: '3:1',
      name: '划线价',
      type: 'TEXT',
      characters: '¥112',
      style: { fontSize: 14, lineHeightPx: 16, fontWeight: 400, textDecoration: 'STRIKETHROUGH', textTruncation: 'ENDING', maxLines: 2 },
    } as FigmaNode)
    expect(line).toContain('deco=STRIKETHROUGH')
    expect(line).toContain('lines=2')
  })

  it('只有部分边有描边时按「上/右/下/左」输出各边粗细', () => {
    const line = renderTree({
      id: '2:1',
      name: '列表',
      type: 'FRAME',
      strokes: [{ type: 'SOLID', color: { r: 238 / 255, g: 238 / 255, b: 238 / 255, a: 1 } }],
      strokeWeight: 1,
      individualStrokeWeights: { top: 0, right: 0, bottom: 0.5, left: 0 },
    } as FigmaNode)
    expect(line).toContain('stroke=#EEEEEE sw=0/0/0.5/0')
  })

  it('实例输出组件 id 与 componentProperties，图片填充写 fill=IMAGE', () => {
    expect(lines[3]).toContain('comp=10:20')
    expect(lines[3]).toContain('props={Show 去支付按钮#123:0=true; 状态=配送中}')
    expect(lines[3]).toContain('fill=IMAGE')
  })
})
