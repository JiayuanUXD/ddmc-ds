import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { FigmaClient, RateLimitError, type FigmaClientOptions } from '../src/client.js'

type Reply = Response | ((url: string) => Response)
const json = (body: unknown, init: ResponseInit = {}) => new Response(JSON.stringify(body), { status: 200, ...init })

// final-fix E4：同 packages/page/test/content.test.ts 顶部注释的 D7 做法——每个 mkdtempSync 都要有
// 配对的清理，否则每次跑测试都会在系统临时目录下留一个不会自己消失的目录；`setup()` 是本文件几乎
// 每个用例都会调用的工厂函数，一并记下来统一清理。
const createdDirs: string[] = []
function mkTmp(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  createdDirs.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of createdDirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

function setup(replies: Reply[], extra: Partial<FigmaClientOptions> = {}) {
  const calls: { url: string; token: string | null; init?: RequestInit }[] = []
  const sleeps: number[] = []
  let t = 0
  const queue = [...replies]
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input)
    calls.push({ url, token: new Headers(init?.headers).get('x-figma-token'), init })
    const next = queue.shift()
    if (!next) throw new Error(`意外的请求：${url}`)
    return typeof next === 'function' ? next(url) : next
  }) as typeof fetch
  const cacheDir = mkTmp('figma-cache-')
  const client = new FigmaClient({
    token: 'TOKEN',
    cacheDir,
    minIntervalMs: 1000,
    fetchImpl,
    sleep: async (ms) => {
      sleeps.push(ms)
      t += ms
    },
    now: () => t,
    ...extra,
  })
  return { client, calls, sleeps, cacheDir }
}

const META = { name: '文件', version: '42', lastModified: '2026-09-24', document: { children: [{ id: '0:1', name: '页面甲' }] } }
const NODES = { nodes: { '1:2': { document: { id: '1:2', name: '屏', type: 'FRAME' } } } }

describe('FigmaClient', () => {
  it('节点请求带令牌、结果缓存，第二次不再请求', async () => {
    const { client, calls } = setup([json(NODES)])
    await client.getNodes('F', '42', ['1:2'])
    const again = await client.getNodes('F', '42', ['1:2'])
    expect(again.nodes['1:2']?.document.name).toBe('屏')
    expect(calls).toHaveLength(1)
    expect(calls[0].url).toBe('https://api.figma.com/v1/files/F/nodes?ids=1%3A2')
    expect(calls[0].token).toBe('TOKEN')
    expect(client.requestCount).toBe(1)
  })

  it('两次请求之间按最小间隔等待；文件信息写入缓存供离线使用', async () => {
    const { client, sleeps, cacheDir } = setup([json(META), json(META)])
    await client.getFileMeta('F')
    const meta = await client.getFileMeta('F')
    expect(sleeps).toEqual([1000])
    expect(meta).toEqual({ name: '文件', version: '42', lastModified: '2026-09-24', pages: [{ id: '0:1', name: '页面甲' }] })
    const offline = new FigmaClient({ token: null, cacheDir, offline: true })
    expect((await offline.getFileMeta('F')).version).toBe('42')
  })

  it('429 时按 Retry-After 等待后重试', async () => {
    const { client, sleeps } = setup([new Response('', { status: 429, headers: { 'retry-after': '2' } }), json(META)])
    await client.getFileMeta('F')
    expect(sleeps).toEqual([2000])
  })

  it('低级别席位（rate-limit-type: low）立即停止并提示换令牌', async () => {
    const { client } = setup([new Response('', { status: 429, headers: { 'retry-after': '100', 'x-figma-rate-limit-type': 'low' } })])
    await expect(client.getFileMeta('F')).rejects.toThrow('Dev 或 Full')
  })

  it('需要等待太久时停止', async () => {
    const { client } = setup([new Response('', { status: 429, headers: { 'retry-after': '3600', 'x-figma-rate-limit-type': 'high' } })])
    const err = await client.getFileMeta('F').catch((e: unknown) => e)
    expect(err).toBeInstanceOf(RateLimitError)
    expect((err as RateLimitError).retryAfter).toBe(3600)
  })

  it('5xx 退避重试；403 与接口错误直接报错', async () => {
    const a = setup([new Response('', { status: 500 }), json(META)])
    await a.client.getFileMeta('F')
    expect(a.sleeps).toEqual([1000])
    await expect(setup([new Response('', { status: 403 })]).client.getFileMeta('F')).rejects.toThrow('403')
    await expect(setup([json({ err: '坏了', nodes: {} })]).client.getNodes('F', '42', ['1:2'])).rejects.toThrow('Figma 返回错误')
  })

  it('离线模式缺缓存时报错', async () => {
    const { cacheDir } = setup([])
    const offline = new FigmaClient({ token: null, cacheDir, offline: true })
    await expect(offline.getNodes('F', '42', ['1:2'])).rejects.toThrow('离线模式')
  })

  it('下载截图不附带令牌', async () => {
    const { client, calls, cacheDir } = setup([new Response(new Uint8Array([137, 80, 78, 71]))])
    const dest = join(cacheDir, 'img', 'a.png')
    await client.download('https://s3.example/a.png', dest)
    expect(calls[0].token).toBeNull()
    expect(existsSync(dest)).toBe(true)
    expect(readFileSync(dest)).toHaveLength(4)
  })

  it('按节点缓存：getNodesBatch 第二次只请求缺失的 id', async () => {
    const { client, calls } = setup([
      json({ nodes: { '1:1': { document: { id: '1:1', name: 'A', type: 'FRAME' } }, '1:2': { document: { id: '1:2', name: 'B', type: 'FRAME' } } } }),
      json({ nodes: { '1:3': { document: { id: '1:3', name: 'C', type: 'FRAME' } } } }),
    ])
    const first = await client.getNodesBatch('F', ['1:1', '1:2'], '42')
    expect(first['1:1'].document.name).toBe('A')
    expect(first['1:1'].fetchedVersion).toBe('42')
    const second = await client.getNodesBatch('F', ['1:2', '1:3'], '42')
    expect(second['1:2'].document.name).toBe('B')
    expect(second['1:3'].document.name).toBe('C')
    expect(calls).toHaveLength(2)
    expect(new URL(calls[1].url).searchParams.get('ids')).toBe('1:3')
  })

  it('改变 batchSize 传入的分组不影响缓存命中（同一批里已缓存的 id 不重新请求）', async () => {
    const { client, calls } = setup([
      json({ nodes: { '1:1': { document: { id: '1:1', name: 'A', type: 'FRAME' } } } }),
      json({ nodes: { '1:2': { document: { id: '1:2', name: 'B', type: 'FRAME' } } } }),
    ])
    await client.getNodesBatch('F', ['1:1'], '42')
    await client.getNodesBatch('F', ['1:2'], '42')
    expect(calls).toHaveLength(2)
    const third = await client.getNodesBatch('F', ['1:1', '1:2'], '42')
    expect(calls).toHaveLength(2)
    expect(Object.keys(third)).toEqual(['1:1', '1:2'])
  })

  it('--refresh 时忽略节点缓存重新抓取', async () => {
    const cacheDir = mkTmp('figma-cache-')
    const calls: string[] = []
    const responses = [json(NODES), json(NODES)]
    const fetchImpl = (async (input: string | URL | Request) => {
      calls.push(String(input))
      const next = responses.shift()
      if (!next) throw new Error('意外的请求')
      return next
    }) as typeof fetch
    const client1 = new FigmaClient({ token: 'TOKEN', cacheDir, minIntervalMs: 0, fetchImpl })
    await client1.getNodesBatch('F', ['1:2'], '42')
    expect(calls).toHaveLength(1)
    const client2 = new FigmaClient({ token: 'TOKEN', cacheDir, minIntervalMs: 0, fetchImpl, refresh: true })
    await client2.getNodesBatch('F', ['1:2'], '42')
    expect(calls).toHaveLength(2)
  })

  it('网络错误（TypeError）按退避重试后成功', async () => {
    let n = 0
    const fetchImpl = (async () => {
      n++
      if (n === 1) throw new TypeError('fetch failed')
      return json(META)
    }) as typeof fetch
    const cacheDir = mkTmp('figma-cache-')
    const sleeps: number[] = []
    const client = new FigmaClient({
      token: 'TOKEN',
      cacheDir,
      minIntervalMs: 0,
      fetchImpl,
      sleep: async (ms) => {
        sleeps.push(ms)
      },
    })
    const meta = await client.getFileMeta('F')
    expect(meta.version).toBe('42')
    expect(sleeps).toEqual([1000])
    expect(n).toBe(2)
  })

  it('网络错误重试耗尽后报中文错误，带上原始信息', async () => {
    const fetchImpl = (async () => {
      throw new TypeError('boom')
    }) as typeof fetch
    const cacheDir = mkTmp('figma-cache-')
    const client = new FigmaClient({ token: 'TOKEN', cacheDir, minIntervalMs: 0, maxRetries: 1, fetchImpl, sleep: async () => {} })
    await expect(client.getFileMeta('F')).rejects.toThrow('网络请求失败')
    await expect(client.getFileMeta('F')).rejects.toThrow('boom')
  })

  it('接口请求带 redirect: error，令牌不外泄给重定向目标', async () => {
    const { client, calls } = setup([json(META)])
    await client.getFileMeta('F')
    expect(calls[0].init?.redirect).toBe('error')
  })

  it('缓存文件损坏时报中文路径错误', async () => {
    const { client, cacheDir } = setup([json({ nodes: { '1:2': { document: { id: '1:2', name: 'X', type: 'FRAME' } } } })])
    await client.getNodesBatch('F', ['1:2'], '42')
    const file = join(cacheDir, 'F', 'nodes', '1-2.json')
    expect(existsSync(file)).toBe(true)
    writeFileSync(file, '{not json')
    await expect(client.getNode('F', '1:2')).rejects.toThrow('不是合法的 JSON')
    await expect(client.getNode('F', '1:2')).rejects.toThrow(file)
  })
})
