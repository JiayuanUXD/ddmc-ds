import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { ComponentMeta, ComponentSetMeta, FigmaNode } from './types.js'

const API = 'https://api.figma.com'

export interface FileMeta {
  name: string
  version: string
  lastModified: string
  pages: { id: string; name: string }[]
}

export interface NodesResponse {
  name?: string
  nodes: Record<
    string,
    { document: FigmaNode; components?: Record<string, ComponentMeta>; componentSets?: Record<string, ComponentSetMeta> } | null
  >
}

export class RateLimitError extends Error {
  readonly retryAfter: number
  readonly planTier: string | null
  readonly limitType: string | null
  constructor(message: string, info: { retryAfter: number; planTier: string | null; limitType: string | null }) {
    super(message)
    this.name = 'RateLimitError'
    this.retryAfter = info.retryAfter
    this.planTier = info.planTier
    this.limitType = info.limitType
  }
}

export interface FigmaClientOptions {
  /** 离线模式可以为 null */
  token: string | null
  cacheDir: string
  offline?: boolean
  /** 两次接口请求的最小间隔，默认 6500ms（约 9 次/分钟，低于 Starter 席位的 10 次/分钟） */
  minIntervalMs?: number
  maxRetries?: number
  /** Retry-After 超过这个秒数就停止，默认 600 */
  maxRetryAfterSec?: number
  fetchImpl?: typeof fetch
  sleep?: (ms: number) => Promise<void>
  now?: () => number
  log?: (message: string) => void
}

export class FigmaClient {
  requestCount = 0
  private lastRequestAt = Number.NEGATIVE_INFINITY
  private readonly token: string | null
  private readonly cacheDir: string
  private readonly offline: boolean
  private readonly minIntervalMs: number
  private readonly maxRetries: number
  private readonly maxRetryAfterSec: number
  private readonly fetchImpl: typeof fetch
  private readonly sleep: (ms: number) => Promise<void>
  private readonly now: () => number
  private readonly log: (message: string) => void

  constructor(opts: FigmaClientOptions) {
    this.token = opts.token
    this.cacheDir = opts.cacheDir
    this.offline = opts.offline ?? false
    this.minIntervalMs = opts.minIntervalMs ?? 6500
    this.maxRetries = opts.maxRetries ?? 5
    this.maxRetryAfterSec = opts.maxRetryAfterSec ?? 600
    this.fetchImpl = opts.fetchImpl ?? ((input, init) => fetch(input, init))
    this.sleep = opts.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)))
    this.now = opts.now ?? (() => Date.now())
    this.log = opts.log ?? (() => {})
  }

  /** 文件名、版本与页面列表（depth=1）。联网时每次都请求并刷新缓存；离线时读缓存。 */
  async getFileMeta(fileKey: string): Promise<FileMeta> {
    const file = join(this.cacheDir, fileKey, 'meta.json')
    if (this.offline) {
      if (!existsSync(file)) throw new Error(`离线模式下缺少文件信息缓存：${fileKey}/meta.json。请先联网运行一次 pnpm census run。`)
      return JSON.parse(readFileSync(file, 'utf8')) as FileMeta
    }
    const raw = await this.api<{
      name: string
      version: string
      lastModified: string
      document: { children?: { id: string; name: string }[] }
    }>(`/v1/files/${fileKey}?depth=1`, null)
    const meta: FileMeta = {
      name: raw.name,
      version: raw.version,
      lastModified: raw.lastModified,
      pages: (raw.document.children ?? []).map((p) => ({ id: p.id, name: p.name })),
    }
    this.writeCache(file, meta)
    return meta
  }

  async getNodes(fileKey: string, version: string, ids: string[], depth?: number): Promise<NodesResponse> {
    const params = new URLSearchParams({ ids: ids.join(',') })
    if (depth !== undefined) params.set('depth', String(depth))
    const digest = createHash('sha1').update(`${ids.join(',')}|${depth ?? ''}`).digest('hex').slice(0, 16)
    const safeVersion = version.replace(/[^\w.-]/g, '_')
    return this.api<NodesResponse>(`/v1/files/${fileKey}/nodes?${params}`, join(fileKey, safeVersion, `nodes-${digest}.json`))
  }

  async getImageUrls(fileKey: string, ids: string[], scale: number): Promise<Record<string, string | null>> {
    const params = new URLSearchParams({ ids: ids.join(','), scale: String(scale), format: 'png' })
    const res = await this.api<{ images?: Record<string, string | null> }>(`/v1/images/${fileKey}?${params}`, null)
    return res.images ?? {}
  }

  /** 下载截图：地址在 Figma 的存储上，不附带令牌 */
  async download(url: string, dest: string): Promise<void> {
    if (this.offline) throw new Error('离线模式不能下载截图')
    const res = await this.fetchImpl(url)
    if (!res.ok) throw new Error(`截图下载失败：HTTP ${res.status}`)
    mkdirSync(dirname(dest), { recursive: true })
    writeFileSync(dest, Buffer.from(await res.arrayBuffer()))
  }

  private writeCache(file: string, data: unknown): void {
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, JSON.stringify(data))
  }

  private async api<T>(path: string, cacheKey: string | null): Promise<T> {
    const file = cacheKey ? join(this.cacheDir, cacheKey) : null
    if (file && existsSync(file)) return JSON.parse(readFileSync(file, 'utf8')) as T
    if (this.offline) throw new Error(`离线模式下缺少缓存：${cacheKey ?? path}。请先联网运行一次 pnpm census run。`)
    const data = await this.request<T>(`${API}${path}`)
    if (file) this.writeCache(file, data)
    return data
  }

  private async request<T>(url: string): Promise<T> {
    if (!this.token) throw new Error('缺少 FIGMA_TOKEN，无法访问 Figma 接口')
    for (let attempt = 0; ; attempt++) {
      const wait = this.lastRequestAt + this.minIntervalMs - this.now()
      if (wait > 0) await this.sleep(wait)
      this.lastRequestAt = this.now()
      this.requestCount++
      const res = await this.fetchImpl(url, { headers: { 'X-Figma-Token': this.token } })
      if (res.status === 429) {
        const retryAfter = Number(res.headers.get('retry-after') ?? '60') || 60
        const info = {
          retryAfter,
          planTier: res.headers.get('x-figma-plan-tier'),
          limitType: res.headers.get('x-figma-rate-limit-type'),
        }
        if (info.limitType === 'low')
          throw new RateLimitError(
            '当前令牌属于查看/协作（View/Collab）席位，文件接口每月只有约 20 次额度，无法完成普查。请换用 Dev 或 Full 席位账号生成的令牌。',
            info,
          )
        if (retryAfter > this.maxRetryAfterSec || attempt >= this.maxRetries)
          throw new RateLimitError(`Figma 接口限流，需要等待 ${retryAfter} 秒，已停止。请稍后重新运行（已下载的数据有缓存，不会重复请求）。`, info)
        this.log(`接口限流，${retryAfter} 秒后重试（第 ${attempt + 1} 次）`)
        await this.sleep(retryAfter * 1000)
        continue
      }
      if (res.status >= 500 && attempt < this.maxRetries) {
        const backoff = 2 ** attempt * 1000
        this.log(`Figma 服务端错误 ${res.status}，${backoff / 1000} 秒后重试`)
        await this.sleep(backoff)
        continue
      }
      if (res.status === 403) throw new Error('Figma 返回 403：令牌无效、已过期，或没有该文件的访问权限。')
      if (res.status === 404) throw new Error(`Figma 返回 404：文件或节点不存在（${url.slice(API.length)}）。`)
      if (!res.ok) throw new Error(`Figma 请求失败：HTTP ${res.status} ${(await res.text()).slice(0, 200)}`)
      const body = (await res.json()) as T & { err?: string | null }
      if (body.err) throw new Error(`Figma 返回错误：${body.err}`)
      return body
    }
  }
}
