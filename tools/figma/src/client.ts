import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { readJsonFile, writeJsonAtomic } from './json-file.js'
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

/** 单个顶层节点的完整子树缓存：与文件版本无关，重新分析或断点续跑时按节点复用 */
export interface CachedNode {
  fetchedVersion: string
  document: FigmaNode
  components: Record<string, ComponentMeta>
  componentSets: Record<string, ComponentSetMeta>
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

/** 接口返回非 2xx（429/5xx 重试用尽以外）时的错误：带状态码、请求地址（不含令牌）与原始响应文本，供调用方存证 */
export class FigmaHttpError extends Error {
  readonly status: number
  readonly url: string
  readonly body: string
  constructor(message: string, info: { status: number; url: string; body: string }) {
    super(message)
    this.name = 'FigmaHttpError'
    this.status = info.status
    this.url = info.url
    this.body = info.body
  }
}

export interface FigmaClientOptions {
  /** 离线模式可以为 null */
  token: string | null
  /** 空字符串表示不写任何接口缓存（T10 取数命令用：缓存不能落进证据目录） */
  cacheDir: string
  offline?: boolean
  /** 忽略节点缓存与页面缓存，重新抓取并覆盖缓存 */
  refresh?: boolean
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

/** 节点 id 里的「:」「;」换成文件名可用的「-」「_」 */
function safeNodeId(id: string): string {
  return id.replace(/:/g, '-').replace(/;/g, '_')
}

function isNetworkError(e: unknown): e is Error {
  return e instanceof TypeError || (e instanceof Error && e.name === 'AbortError')
}

export interface LibraryComponentMeta {
  key: string
  file_key: string
  node_id: string
  name?: string
  containing_frame?: { nodeId?: string; name?: string; containingComponentSet?: { nodeId: string; name?: string } | null }
}

export class FigmaClient {
  requestCount = 0
  private lastRequestAt = Number.NEGATIVE_INFINITY
  private readonly token: string | null
  private readonly cacheDir: string
  private readonly offline: boolean
  private readonly refresh: boolean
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
    this.refresh = opts.refresh ?? false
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
      return readJsonFile<FileMeta>(file, '文件信息缓存')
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

  /** 页面浅层列表（depth=1）与任意 ids/depth 的通用节点请求共用；浅层页面请求的缓存键不含批次组成，见 getNodesBatch 处理完整子树 */
  async getNodes(fileKey: string, version: string, ids: string[], depth?: number): Promise<NodesResponse> {
    const params = new URLSearchParams({ ids: ids.join(',') })
    if (depth !== undefined) params.set('depth', String(depth))
    const safeVersion = version.replace(/[^\w.-]/g, '_')
    const cacheKey =
      depth !== undefined
        ? join(fileKey, 'pages', `${safeNodeId(ids.join('+'))}@${safeVersion}.json`)
        : join(fileKey, safeVersion, `nodes-${createHash('sha1').update(`${ids.join(',')}|${depth ?? ''}`).digest('hex').slice(0, 16)}.json`)
    return this.api<NodesResponse>(`/v1/files/${fileKey}/nodes?${params}`, cacheKey)
  }

  private nodeCacheFile(fileKey: string, nodeId: string): string {
    return join(this.cacheDir, fileKey, 'nodes', `${safeNodeId(nodeId)}.json`)
  }

  /** 从按节点缓存里读取一个顶层节点的完整子树；不存在时返回 null（不访问网络） */
  async getNode(fileKey: string, nodeId: string): Promise<CachedNode | null> {
    const file = this.nodeCacheFile(fileKey, nodeId)
    if (!existsSync(file)) return null
    return readJsonFile<CachedNode>(file, '节点缓存')
  }

  /**
   * 按节点缓存获取一批顶层节点的完整子树：只请求缓存里没有的 id（一次请求 `ids=a,b,c`，不带 depth），
   * 每个返回的节点各自写入独立缓存文件；默认复用缓存时不看 fetchedVersion，--refresh 时忽略缓存全部重新抓取。
   */
  async getNodesBatch(fileKey: string, ids: string[], version: string): Promise<Record<string, CachedNode>> {
    const result: Record<string, CachedNode> = {}
    const missing: string[] = []
    for (const id of ids) {
      const cached = this.refresh ? null : await this.getNode(fileKey, id)
      if (cached) result[id] = cached
      else missing.push(id)
    }
    if (missing.length === 0) return result
    if (this.offline) throw new Error(`离线模式下缺少缓存：${fileKey} 的节点 ${missing.join('、')}。请先联网运行一次 pnpm census run。`)
    const params = new URLSearchParams({ ids: missing.join(',') })
    const data = await this.request<NodesResponse>(`${API}/v1/files/${fileKey}/nodes?${params}`)
    for (const id of missing) {
      const entry = data.nodes[id]
      if (!entry) continue
      const cachedNode: CachedNode = {
        fetchedVersion: version,
        document: entry.document,
        components: entry.components ?? {},
        componentSets: entry.componentSets ?? {},
      }
      writeJsonAtomic(this.nodeCacheFile(fileKey, id), cachedNode)
      result[id] = cachedNode
    }
    return result
  }

  /** 不走缓存、不限深度地请求一批节点，原样返回接口 JSON（T10 `pnpm census nodes` 用）；离线模式不可用 */
  async fetchNodesRaw(fileKey: string, ids: string[]): Promise<NodesResponse & { lastModified?: string; version?: string }> {
    if (this.offline) throw new Error('离线模式不能请求节点')
    const params = new URLSearchParams({ ids: ids.join(',') })
    return this.request(`${API}/v1/files/${fileKey}/nodes?${params}`)
  }

  /** 远程库组件的元数据（库文件 key、库里的节点 id、所属组件集）：`GET /v1/components/:key`，不缓存 */
  async getComponentMeta(key: string): Promise<{ meta: LibraryComponentMeta }> {
    return this.api(`/v1/components/${encodeURIComponent(key)}`, null)
  }

  /** 远程库组件集的元数据：`GET /v1/component_sets/:key`，不缓存 */
  async getComponentSetMeta(key: string): Promise<{ meta: LibraryComponentMeta }> {
    return this.api(`/v1/component_sets/${encodeURIComponent(key)}`, null)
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
    if (!this.cacheDir) return
    writeJsonAtomic(file, data)
  }

  private async api<T>(path: string, cacheKey: string | null): Promise<T> {
    const file = cacheKey && this.cacheDir ? join(this.cacheDir, cacheKey) : null
    if (file && !this.refresh && existsSync(file)) return readJsonFile<T>(file, '接口缓存')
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
      let res: Response
      try {
        res = await this.fetchImpl(url, { headers: { 'X-Figma-Token': this.token }, redirect: 'error' })
      } catch (e) {
        if (!isNetworkError(e)) throw e
        if (attempt >= this.maxRetries) throw new Error(`网络请求失败：${e.message}`)
        const backoff = 2 ** attempt * 1000
        this.log(`网络请求出错，${backoff / 1000} 秒后重试：${e.message}`)
        await this.sleep(backoff)
        continue
      }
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
      if (res.status === 403)
        throw new FigmaHttpError('Figma 返回 403：令牌无效或无权访问该文件（也可能已过期）。', { status: 403, url, body: await res.text() })
      if (res.status === 404)
        throw new FigmaHttpError(`Figma 返回 404：文件或节点不存在（${url.slice(API.length)}）。`, { status: 404, url, body: await res.text() })
      if (!res.ok) {
        const body = await res.text()
        throw new FigmaHttpError(`Figma 请求失败：HTTP ${res.status} ${body.slice(0, 200)}`, { status: res.status, url, body })
      }
      const body = (await res.json()) as T & { err?: string | null }
      if (body.err) throw new Error(`Figma 返回错误：${body.err}`)
      return body
    }
  }
}
