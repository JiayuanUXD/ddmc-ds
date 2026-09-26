// 设计变量清单读取入口（共享接口 E，阶段 2 任务 4 需求 4）：`loadTokenManifest()` 用 zod 校验
// packages/tokens/dist/tokens.json（共享接口 D）的结构，取代 tools/governance、tools/figma、
// packages/page/scripts、tools/token-lint、apps/docs 里各自实现的重复读取代码——此前每处都各自
// JSON.parse 一遍、各自声明一份 TokenEntry/TokenManifest 类型（字段时常悄悄不同步），格式错误
// 或清单缺失时报的错也不一致。本文件是唯一定义：其余各处一律从这里 import。
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { z } from './zod-zh.js'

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

// ── vars/values 属性访问路径（阶段 2 任务 4 需求 2：弃用机制）──────────────────────────────
// segmentToCamel/pathToAccessor 原来只是 packages/tokens/scripts/build.ts 里的本地函数，
// build.ts 用它把设计变量路径段（如 "brand-subtle"）转成 index.js 里 vars/values 嵌套对象的
// 属性名（"brandSubtle"）。token-lint 的 TL_DEPRECATED 要反过来识别源码里 `vars.<path>` 这种
// 引用是不是指向一个已弃用变量，`pnpm tokens:migrate` 要把它改写成替代变量的访问路径——三处
// 必须用同一份"路径 → 访问器"算法，否则会出现"改写了但 lint 认不出"（或反过来）的不一致，
// 所以挪到这里（唯一定义处）由三处共用，而不是 token-lint/migrate 各自再实现一份容易跑偏的版本。
//
// 与 docs/conventions/naming.md §2.6 一致：段内连字符转驼峰。例外：像 "0-5" 这样纯数字的小数
// 编码（naming.md §2.3：小数点换成连字符）驼峰化后会变成难以辨认的 "05"，保留连字符更清楚地
// 保留其含义（此时段名本身不是多词标识符，不存在真正的驼峰需求）。
export function segmentToCamel(seg: string): string {
  if (/^\d+-\d+$/.test(seg)) return seg
  return seg
    .split('-')
    .map((part, i) => (i === 0 ? part : part.charAt(0).toUpperCase() + part.slice(1)))
    .join('')
}

/** 设计变量路径（"color.bg.brand-subtle"）转成 vars/values 对象的属性访问路径
 * （"color.bg.brandSubtle"）：逐段应用 segmentToCamel，用点号连接。 */
export function pathToAccessor(path: string): string {
  return path.split('.').map(segmentToCamel).join('.')
}

const escapeRegExpChars = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * 给定一个 vars/values 访问路径（pathToAccessor 的输出，如 "color.bg.brandSubtle"），构造一个
 * 能在源码文本里匹配 `vars.<path>` 引用的全局正则——点号写法（`vars.color.bg.brandSubtle`）与
 * 方括号写法（`vars['color']['bg']['brandSubtle']`，单双引号皆可）混用都能识别，每段结尾都是
 * 词边界（`\b`），不会把 `vars.space.oldSchool` 误判成对 `vars.space.old` 的引用。
 *
 * token-lint 的 TL_DEPRECATED（发现引用就报警告）与 `pnpm tokens:migrate`（发现引用就改写成
 * 替代路径）共用这一份识别逻辑；不支持整段用变量表达式当键（如 `vars[key]`）——那种写法本来
 * 就没法静态改写，只能人工处理，两处调用方对此都没有例外。
 */
export function accessorRefPattern(accessor: string, flags = 'g'): RegExp {
  // 方括号两侧的引号不要求成对（用 \1 反向引用会按"整条正则里第几个捕获组"编号，多段拼接后
  // 后面每一段的引号组都不是全局第 1 个，写死 \1 会指向前一段的捕获组，混用点号/方括号、
  // 混用单双引号时就会误判失配）——这里只做启发式扫描，不是严格的 JS 语法校验，两侧引号
  // 允许不同字符，换来不必为每一段动态计算反向引用编号。
  const body = accessor
    .split('.')
    .map((seg) => {
      const esc = escapeRegExpChars(seg)
      return `(?:\\.${esc}\\b|\\[['"]${esc}['"]\\])`
    })
    .join('')
  return new RegExp(`\\bvars${body}`, flags)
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
