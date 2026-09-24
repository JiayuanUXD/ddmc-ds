import { existsSync, mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { FigmaClient, RateLimitError, type FigmaClientOptions } from '../src/client.js'

type Reply = Response | ((url: string) => Response)
const json = (body: unknown, init: ResponseInit = {}) => new Response(JSON.stringify(body), { status: 200, ...init })

function setup(replies: Reply[], extra: Partial<FigmaClientOptions> = {}) {
  const calls: { url: string; token: string | null }[] = []
  const sleeps: number[] = []
  let t = 0
  const queue = [...replies]
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input)
    calls.push({ url, token: new Headers(init?.headers).get('x-figma-token') })
    const next = queue.shift()
    if (!next) throw new Error(`意外的请求：${url}`)
    return typeof next === 'function' ? next(url) : next
  }) as typeof fetch
  const cacheDir = mkdtempSync(join(tmpdir(), 'figma-cache-'))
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

const META = { name: '文件', version: '42', lastModified: '2026-09-24', document: { children: [{ id: '0:1', name: '页面甲', type: 'CANVAS' }] } }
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
})
