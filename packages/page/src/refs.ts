// 四种引用（$mock/$asset/$var/$event）的识别与解析。参考 ddds `src/page-engine/resolve.ts` 的做法
// 重写：英文标识符，且 `$mock` 支持任意深度的点号路径（`file.a.b`、数组下标 `file.list.0`），
// 不再局限于 ddds 的两段式 `group/id`（需求 2）。
export interface ContentSource {
  /** 键是 mock 文件名（不含扩展名），值是该文件的 JSON（共享接口 D） */
  mocks: Record<string, unknown>
  /** 资源相对路径 → 可用的 URL；找不到返回 undefined */
  assetUrl: (path: string) => string | undefined
}

export interface ResolveContext {
  content: ContentSource
  /** 页面变量的当前取值 */
  vars: Record<string, unknown>
  /** 当前事件载荷；只在动作执行时提供，props 解析（校验、初次渲染模板/楼层参数）时不传 */
  event?: Record<string, unknown>
}

export type RefResolutionErrorCode = 'E_MOCK_MISSING' | 'E_MOCK_CYCLE' | 'E_ASSET_MISSING' | 'E_ASSET_PATH' | 'E_VAR_UNKNOWN'

/** resolveRefs 解析失败时抛出：携带校验器复用的错误编号（需求 5、裁决 3） */
export class RefResolutionError extends Error {
  code: RefResolutionErrorCode
  ref: string
  constructor(code: RefResolutionErrorCode, ref: string, message: string) {
    super(message)
    this.name = 'RefResolutionError'
    this.code = code
    this.ref = ref
  }
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * `$asset` 的取值必须是 content/assets/ 内的相对路径（任务 9 fix round 1 #1：`loadContent.assetUrl` 曾经
 * 只检查目标文件是否存在，`{ "$asset": "../../../../etc/passwd" }` 这类值会穿出 content/assets
 * 读到任意文件）。不安全：绝对路径（POSIX 的 `/` 开头、`\` 开头、Windows 盘符 `C:`），以及任意位置
 * 出现的 `..` 段。`loadContent`（运行期存在性检查）、本文件的 `resolveRefs`（运行期解析）、
 * `validate.ts`（静态校验，`E_ASSET_PATH`）三处共用这一个判断，规则只写一份。
 */
export function isSafeAssetPath(path: string): boolean {
  if (!path) return false
  if (path.startsWith('/') || path.startsWith('\\')) return false
  if (/^[A-Za-z]:/.test(path)) return false
  return path.split(/[\\/]+/).every((segment) => segment !== '..')
}

const REF_KEYS = ['$mock', '$asset', '$var', '$event'] as const
export type RefKind = (typeof REF_KEYS)[number]

export interface RefMatch {
  kind: RefKind
  key: string
}

/** value 是否恰好是四种引用之一：只有一个键、键名是四者之一、值是字符串 */
export function refOf(value: unknown): RefMatch | null {
  if (!isPlainObject(value)) return null
  const keys = Object.keys(value)
  if (keys.length !== 1) return null
  const kind = keys[0] as RefKind
  if (!REF_KEYS.includes(kind)) return null
  const key = value[kind]
  if (typeof key !== 'string') return null
  return { kind, key }
}

/** `$mock` 的键：第一段是文件名，其余逐级下钻（数字段自然按数组下标访问，需求 2） */
export function lookupMock(mocks: Record<string, unknown>, key: string): unknown {
  const segments = key.split('.')
  const file = segments[0]
  if (!file || !(file in mocks)) {
    throw new RefResolutionError('E_MOCK_MISSING', key, `找不到模拟数据文件：${file ?? key}（引用 $mock: "${key}"）`)
  }
  let current: unknown = mocks[file]
  for (const segment of segments.slice(1)) {
    if (current === null || typeof current !== 'object') {
      throw new RefResolutionError('E_MOCK_MISSING', key, `模拟数据里没有这个路径：${key}`)
    }
    current = (current as Record<string, unknown>)[segment]
    if (current === undefined) {
      throw new RefResolutionError('E_MOCK_MISSING', key, `模拟数据里没有这个路径：${key}`)
    }
  }
  return current
}

type MapResult = { hit: true; value: unknown } | { hit: false }

function mapDeep(value: unknown, resolve: (ref: RefMatch) => MapResult): unknown {
  const ref = refOf(value)
  if (ref) {
    const result = resolve(ref)
    return result.hit ? result.value : value
  }
  if (Array.isArray(value)) return value.map((item) => mapDeep(item, resolve))
  if (isPlainObject(value)) return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, mapDeep(item, resolve)]))
  return value
}

/**
 * 解析 value 里出现的所有引用（任意深度嵌套/数组下标）。`$mock`/`$asset` 查不到时抛
 * `RefResolutionError`；`$var` 未声明时同样抛出。`$event` 只在提供了 `ctx.event` 时解析
 * （载荷里没有对应字段时给 undefined，不抛错——运行时事件载荷是动态的，静态场景无法校验）；
 * 没有提供 `ctx.event` 时（props 解析、校验器）原样保留 `$event` 引用，不尝试解析（裁决 3：
 * 「$event 在 props 里…按解析跳过」）。
 *
 * `$mock` 查到的数据会递归展开它自己内部的引用（final-fix D2；参照只读的
 * `~/App/ddds/src/page-engine/resolve.ts` 的 `resolveStatic`）：ddds 的 mock 数据依赖这一点
 * （如 `推荐.json` 的条目内部用 `$asset` 引用图片），本仓库的导出插件已经会去 mock 数据里找
 * `$asset` 一起打包，但运行时/校验器此前只把 `lookupMock` 的原始结果原样交给调用方，`{"$asset":…}`
 * 这样的对象会被当成字面量传给楼层，从未真正解析。`resolving` 记录当前展开链上的 `$mock` key，
 * 同一个 key 在链上重复出现（A→B→A，或直接自引用）就是循环，抛 `E_MOCK_CYCLE` 而不是死递归到栈溢出；
 * 同一个 key 在不重叠的两个分支各出现一次不算循环——`resolving` 只跟踪"正在展开的链"，不是
 * "全局用过的 key 集合"。
 */
export function resolveRefs(value: unknown, ctx: ResolveContext, resolving: ReadonlySet<string> = new Set()): unknown {
  return mapDeep(value, (ref) => {
    switch (ref.kind) {
      case '$mock': {
        if (resolving.has(ref.key)) {
          throw new RefResolutionError('E_MOCK_CYCLE', ref.key, `循环引用的模拟数据：${[...resolving, ref.key].join(' → ')}`)
        }
        const raw = lookupMock(ctx.content.mocks, ref.key)
        return { hit: true, value: resolveRefs(raw, ctx, new Set([...resolving, ref.key])) }
      }
      case '$asset': {
        if (!isSafeAssetPath(ref.key)) {
          throw new RefResolutionError(
            'E_ASSET_PATH',
            ref.key,
            `资源路径不合法：${ref.key}（必须是 content/assets 内的相对路径，不能以 / 开头，也不能包含 .. 段）`,
          )
        }
        const url = ctx.content.assetUrl(ref.key)
        if (url === undefined) throw new RefResolutionError('E_ASSET_MISSING', ref.key, `找不到资源：${ref.key}`)
        return { hit: true, value: url }
      }
      case '$var':
        if (!(ref.key in ctx.vars)) throw new RefResolutionError('E_VAR_UNKNOWN', ref.key, `引用了未声明的页面变量：${ref.key}`)
        return { hit: true, value: ctx.vars[ref.key] }
      case '$event':
        if (!ctx.event) return { hit: false }
        return { hit: true, value: ctx.event[ref.key] }
    }
  })
}
