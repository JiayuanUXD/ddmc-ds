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

/**
 * `$event` 的键：空字符串表示整个载荷；其余按 `.` 逐级下钻（数字段自然按数组下标访问），与校验器
 * `E_EVENT_FIELD` 检查的路径写法一致（阶段 3 Task 2 评审：此前运行时只做一层取值，点分路径与空字符串
 * 都取到 undefined，与校验器放行的写法不一致）。字段在不在由校验器按楼层契约的事件载荷静态检查；
 * 运行时下钻不到时取 undefined、不抛错——载荷是楼层在运行时给的数据，不是页面作者写死的内容。
 */
export function lookupEvent(event: Record<string, unknown>, key: string): unknown {
  if (key === '') return event
  let current: unknown = event
  for (const segment of key.split('.')) {
    if (current === null || typeof current !== 'object') return undefined
    current = (current as Record<string, unknown>)[segment]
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
        return { hit: true, value: lookupEvent(ctx.event, ref.key) }
    }
  })
}

export interface ContentRefs {
  /** 引用到的模拟数据文件名（不含扩展名），按字典序排列 */
  mockFiles: string[]
  /** 引用到的资源相对路径（相对 content/assets），按字典序排列 */
  assets: string[]
}

/**
 * 静态收集 value（通常是整份页面配置）里出现的全部 $mock 文件与 $asset 路径（final-fix D2 需求 2）。
 * `apps/export/scripts/page-plugin.ts` 此前自己写了一套"扫 config，再多下钻一层直接引用到的 mock
 * 文件"的收集逻辑，只够用在 $mock 不能引用 $mock 的年代——resolveRefs 已经支持任意深度的跨文件
 * $mock 链（一个 mock 文件的值里可以再用 $mock 指向另一个文件，$asset 同理），page → mockA →
 * mockB 这样的链会漏收 mockB 与它内部的资源，导出的产物在浏览器里解析到 mockB 时找不到、报
 * E_MOCK_MISSING。
 *
 * 直接复用 resolveRefs 的遍历方式（`lookupMock` 按完整 key 精确取值、`resolving` 精确到完整
 * $mock key 的循环守卫），只是命中 `$mock`/`$asset` 时不是"算出最终值"而是"记下文件名/路径"：
 * 这样导出插件与运行时对"这一页最终会牵扯到哪些文件"给出一致的答案，不会各写一份、渐渐走样。
 * 沿用 lookupMock 而不是"整份文件一起扫"很重要——一个 mock 文件里可能有好几个字段，页面这次
 * 只通过某个具体的 key 路径引用了其中一个，`lookupMock` 精确取到那个字段对应的值，只往那个方向
 * 继续下钻；文件里其它没被任何 $mock key 提到的字段（哪怕它们自己也带 $asset/$mock）不会被
 * 误收进来，产物才是真正按需的最小集合，不是"只要提到过这个文件就把它全部内容当成引用目标"。
 * 文件名本身（`mockFiles`）仍然要记：JSON 是整份模块一起导入的，运行时要从这个文件的完整内容里
 * 按路径取值，没法只导入其中一个字段。
 *
 * 不做存在性校验（文件/字段路径是否真的存在、资源是否真的存在）——这是 validate.ts 的职责，且
 * `planPage` 会先跑 validatePage、有 E_ 级问题直接中止导出，本函数只在校验通过之后才会被调用；
 * `lookupMock` 查不到时会抛 `RefResolutionError`，这里接住直接停止往下钻（文件名已经记过了），
 * 不冒泡、不会让单独调用本函数的场景意外抛异常。
 */
export function collectContentRefs(value: unknown, mocks: Record<string, unknown>): ContentRefs {
  const mockFiles = new Set<string>()
  const assets = new Set<string>()

  function walk(node: unknown, resolving: ReadonlySet<string>): void {
    const ref = refOf(node)
    if (ref) {
      if (ref.kind === '$mock') {
        mockFiles.add(ref.key.split('.')[0]!)
        // 循环（或直接自引用）：与 resolveRefs 用同一个判断——这个 key 已经在当前展开链上，不再
        // 下钻，避免死递归；不算错误，真正的循环引用页面已经会被校验阶段的 E_MOCK_CYCLE 挡下。
        if (resolving.has(ref.key)) return
        let raw: unknown
        try {
          raw = lookupMock(mocks, ref.key)
        } catch {
          return // 文件不存在或路径查不到：文件名已经记过了，其余交给 validate.ts 报错，这里不抛
        }
        walk(raw, new Set([...resolving, ref.key]))
      } else if (ref.kind === '$asset') {
        assets.add(ref.key)
      }
      // $var/$event 不引用文件或资源，无需处理
      return
    }
    if (Array.isArray(node)) {
      for (const item of node) walk(item, resolving)
      return
    }
    if (isPlainObject(node)) {
      for (const item of Object.values(node)) walk(item, resolving)
    }
  }

  walk(value, new Set())
  return { mockFiles: [...mockFiles].sort(), assets: [...assets].sort() }
}
