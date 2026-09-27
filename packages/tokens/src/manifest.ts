// 设计变量清单读取入口（共享接口 E，阶段 2 任务 4 需求 4）：`loadTokenManifest()` 用 zod 校验
// packages/tokens/dist/tokens.json（共享接口 D）的结构，取代 tools/governance、tools/figma、
// packages/page/scripts、tools/token-lint、apps/docs 里各自实现的重复读取代码——此前每处都各自
// JSON.parse 一遍、各自声明一份 TokenEntry/TokenManifest 类型（字段时常悄悄不同步），格式错误
// 或清单缺失时报的错也不一致。本文件是唯一定义：其余各处一律从这里 import。
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { z } from './zod-zh.js'

// segmentToCamel/pathToAccessor/accessorRefPattern/cssVarFromPathSegments 现在定义在
// path-utils.ts（阶段 3 任务 8：那几个是不依赖 node:fs 的纯函数，需要能被浏览器打包的代码
// 直接当值导入，见该文件顶部注释）。这里重新导出，`tools/token-lint`/`tools/figma`/
// `packages/page/scripts` 等既有的 node 端调用方不用改 import 路径；新的浏览器端调用方
// （如 packages/ui/src/contract/token-ref.ts）应该直接从 '@ddmc-ds/tokens/path-utils' 导入，
// 不要从这个文件导入值（只导入类型是安全的，import type 编译期擦除，不会带上本文件的
// node:fs 依赖）。
export * from './path-utils.js'

// ── 共享接口 D：设计变量清单条目 ────────────────────────────────────
// 阶段 1 字段不变（path…themeKey）；阶段 2 新增 tier 里的 'app'、deprecated、modes——两者都已经
// 由构建脚本（scripts/build.ts）实际产出：deprecated 对应弃用机制（阶段 2 任务 4 需求 2），
// modes 对应模式结构（需求 6，目前只有 light，见 README「模式」一节）。两个字段仍然是可选的：
// deprecated 只出现在真的标了 $extensions["com.ddmc"].deprecated 的变量上，modes 只出现在源文件名
// 带模式段（如 color.light.json）或被其它模式文件覆盖过取值的变量上——大多数变量两者都没有，
// 缺失时 zod 照常通过校验。
export interface ThemeKey {
  namespace: string
  key: string
}

/** 阶段 3 任务 4 需求 2：预先登记的组件值（对应组件还没有落地实现）的规划元数据——
 * `name` 是未来契约会用的英文 PascalCase 组件名（如 "CartButton"、"Tabs"），`phase` 是规划落地的
 * 阶段号（整数）。取代此前散落在 `$description` 里的「规划阶段 N 落地」自由文本，供文档站与
 * 清单直接按结构化字段读取，不用正则解析说明文字。 */
export interface PlannedComponent {
  name: string
  phase: number
}

export interface TokenEntry {
  path: string
  cssVar: string
  tier: 'primitive' | 'semantic' | 'component' | 'app'
  type: string
  value: unknown
  label: string
  description?: string
  provisional: boolean
  figmaPath: string
  utilities?: string[]
  themeKey?: ThemeKey
  deprecated?: { replacedBy: string; since: string }
  modes?: Record<string, unknown>
  plannedComponent?: PlannedComponent
}

export interface TokenManifest {
  version: 1
  generatedAt: string
  tokens: TokenEntry[]
}

/** 精简清单（阶段 3 任务 8）：按 `$type` 分组的路径列表——供浏览器运行时校验"这个设计变量路径
 * 存在、且 $type 对不对"（如 `Tag` 的自定义色调/渐变，`packages/ui/src/contract/token-ref.ts`）。
 * 不带 `cssVar`：CSS 变量名可以从路径按 `cssVarFromPathSegments` 纯函数算出，不需要另外存一份
 * （每条都存会重复"每个类型固定几个字段名"的开销，550+ 条累积起来是有意义的体积）。完整的
 * `TokenManifest`（`tokens.json`）带着每条变量的中文名/说明/Figma 路径等，全量约 300KB+；按类型分组
 * 只存路径字符串后，全量约 13KB——这类校验没必要把整份清单打进浏览器包，apps/docs 的
 * `data/tokens.ts` 早就为同样的理由把完整清单限制在懒加载路由里（见该文件顶部注释），这里是同一个
 * "清单太大，运行时校验只需要极小一部分信息"问题在另一个消费方（组件契约，而不是文档站页面）
 * 身上的重演。由 `scripts/build.ts` 与 `tokens.json` 用同一份 `entries` 数据生成，不会与完整清单
 * 不同步。 */
export interface LiteTokenManifest {
  version: 1
  generatedAt: string
  /** $type → 该类型下全部设计变量的路径列表（如 `byType.color`、`byType.gradient`） */
  byType: Record<string, string[]>
}

// ── zod 校验：字段约束与阶段 1 起在 packages/tokens/test/build.test.ts、
// tools/token-lint/src/config.ts 里各自维护的校验保持一致，这里合并成唯一一份 ──────────────
const themeKeySchema = z.object({ namespace: z.string().min(1), key: z.string().min(1) })
const plannedComponentSchema = z.object({ name: z.string().min(1), phase: z.int() })

export const tokenEntrySchema = z.object({
  path: z.string(),
  cssVar: z.string().regex(/^--[\w-]+$/),
  tier: z.enum(['primitive', 'semantic', 'component', 'app']),
  type: z.string(),
  value: z.unknown(),
  label: z.string().min(1),
  description: z.string().optional(),
  provisional: z.boolean(),
  figmaPath: z.string(),
  utilities: z.array(z.string()).optional(),
  themeKey: themeKeySchema.optional(),
  deprecated: z.object({ replacedBy: z.string().min(1), since: z.string().min(1) }).optional(),
  modes: z.record(z.string(), z.unknown()).optional(),
  plannedComponent: plannedComponentSchema.optional(),
})

export const tokenManifestSchema = z.object({
  version: z.literal(1),
  generatedAt: z.string(),
  tokens: z.array(tokenEntrySchema),
})

/** 本包自己构建产物的默认路径（packages/tokens/dist/tokens.json），按本文件在磁盘上的位置算出，
 * 不受调用方是谁、通过什么路径 import 影响。 */
const DEFAULT_MANIFEST_PATH = fileURLToPath(new URL('../dist/tokens.json', import.meta.url))

/**
 * 读取并校验设计变量清单（共享接口 E）。三种失败情形都报中文错误：
 * - 文件不存在：提示先运行 `pnpm tokens:build`。
 * - 不是合法 JSON：指出文件路径与原始解析错误信息。
 * - JSON 结构不满足共享接口 D：用 zod 的中文报错指出具体哪个字段、第几条不对。
 *
 * `path` 缺省时读本包自己的 `dist/tokens.json`；各调用方（governance/figma/page 脚本/token-lint）
 * 通常会显式拼出仓库里 `packages/tokens/dist/tokens.json` 的绝对路径传入（测试也会传临时目录
 * 路径），因为它们的「仓库根目录」是运行时才知道的，不能依赖这里的缺省值。
 */
export function loadTokenManifest(path: string = DEFAULT_MANIFEST_PATH): TokenManifest {
  if (!existsSync(path)) {
    throw new Error(`找不到设计变量清单：${path}，请先运行 pnpm tokens:build`)
  }
  const text = readFileSync(path, 'utf8')
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch (e) {
    throw new Error(`设计变量清单不是合法的 JSON：${path}\n${(e as Error).message}`)
  }
  const parsed = tokenManifestSchema.safeParse(json)
  if (!parsed.success) {
    throw new Error(`设计变量清单格式错误：${path}\n${z.prettifyError(parsed.error)}`)
  }
  return parsed.data
}

// ── 精简清单读取 + node 端存在性/$type 校验（Task 8 fix round 1 #2，ruling P3-R16） ──────────
//
// 起因：`packages/ui/src/contract/token-ref.ts` 曾经直接 import `tokens-lite.json` 静态数据，
// 校验 Tag 等组件的自定义色调/渐变取值是否真的已登记、`$type` 是否匹配——但这个模块是浏览器可执行的
// 组件运行时的一部分（经 `contracts.ts`/`index.ts` 被打进 dist-html、文档站首屏），审校发现清单里的
// 设计变量路径字符串与校验提示文案原样出现在导出产物里：检查一个路径是否存在，是写页面/组件代码时
// 的「授权时校验」，运行时只需要「路径 → CSS 变量」这一步纯字符串计算。
//
// 现在 `token-ref.ts` 的 `tokenPathSchema` 只做语法校验（是不是一个点号分隔的小写短横线路径），
// 不再 import 任何清单；存在性/`$type` 校验搬到这里（`isTokenOfKind`，与 `loadTokenManifest` 一样是
// node 专属函数，读本地文件系统）——供 `check:pages`（`packages/page`）与各包的 node 端测试直接调用
// （不能反过来让 ui 的测试改去依赖 `packages/page`：那会让"更底层"的 ui 包在测试里依赖"更上层"的
// page 包，`packages/ui/test/token-ref.test.ts`、`packages/ui/test/tag.test.tsx` 都是直接从这里
// import，不经过 page）。

/** 本包自己构建产物的默认路径（packages/tokens/dist/tokens-lite.json）。 */
const DEFAULT_LITE_MANIFEST_PATH = fileURLToPath(new URL('../dist/tokens-lite.json', import.meta.url))

export const liteTokenManifestSchema = z.object({
  version: z.literal(1),
  generatedAt: z.string(),
  byType: z.record(z.string(), z.array(z.string())),
})

/**
 * 读取并校验精简设计变量清单（`LiteTokenManifest`，见上方类型注释）。失败情形与 `loadTokenManifest`
 * 一致：文件缺失、不是合法 JSON、结构不满足 `LiteTokenManifest`，都抛中文错误。
 */
export function loadLiteTokenManifest(path: string = DEFAULT_LITE_MANIFEST_PATH): LiteTokenManifest {
  if (!existsSync(path)) {
    throw new Error(`找不到精简设计变量清单：${path}，请先运行 pnpm tokens:build`)
  }
  const text = readFileSync(path, 'utf8')
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch (e) {
    throw new Error(`精简设计变量清单不是合法的 JSON：${path}\n${(e as Error).message}`)
  }
  const parsed = liteTokenManifestSchema.safeParse(json)
  if (!parsed.success) {
    throw new Error(`精简设计变量清单格式错误：${path}\n${z.prettifyError(parsed.error)}`)
  }
  return parsed.data
}

/**
 * 校验一个设计变量路径是否已登记、且 `$type` 与 `kind`（如 `"color"`、`"gradient"`）一致。
 * 存在性/`$type` 校验的唯一实现，供 `check:pages` 与各包测试复用，不在多处各自实现一遍
 * `byType[kind]?.includes(path)`。
 */
export function isTokenOfKind(manifest: LiteTokenManifest, path: string, kind: string): boolean {
  return manifest.byType[kind]?.includes(path) ?? false
}
