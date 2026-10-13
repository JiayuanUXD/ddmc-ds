// manifest：生成 dist-manifest/{tokens,components,blocks,pages}.json（阶段方案 §6，任务 9 需求 3）。
// 本脚本用纯 tsx/node 跑，不经过 Vite（裁决 1）：只导入 node 安全入口（@ddmc-ds/blocks/contracts、
// @ddmc-ds/ui/contracts、@ddmc-ds/biz/contracts），页面配置直接按 JSON 读取，不导入任何包的主入口。
//
// 用法：pnpm manifest [--root <content 目录>] [--out <输出目录>]
//（默认分别是仓库根目录下的 content/ 与 dist-manifest/）
//
// 「用到的设计变量」算法（需求 5，final-fix D3 修订，三步都是字符串层面的匹配，不做真正的
// 类型/作用域分析）：
//   1. 读该组件/楼层/骨架目录下"实现代码"源码文件（`isImplementationSourceFile`：.ts/.tsx，排除
//      `*.demos.tsx`/`*.stories.tsx`/`*.test.ts(x)`/`*.contract.ts`——与 apps/export 的图标子集扫描
//      共用同一个过滤器，见 component-scan.ts），提取每一处字符串字面量/模板字面量，按空白拆分成
//      候选 class token；命中 tokens.json 某条目 `utilities` 列表里的类名，就算用到了该条目
//      （覆盖颜色/排版/z/opacity/圆角单值这类"一个变量对应一个固定类名"的 Tailwind 工具类，如
//      text-primary、type-standard-12、rounded-card）。排除示例/契约文件是因为它们不是组件真正
//      渲染时会执行到的代码：Squircle 的设计变量列表曾经因为 demos 里一处示例背景色
//      `bg-status-warning` 而多出 `color.status.warning`，NavBar/StatusBar/HomeIndicator 同理
//      多出 `color.brand.pressed`，三处都只是 demos 给示例内容打的背景装饰，组件自己从未用过。
//   2. 数值阶梯类变量（space.*/size.*/radius.*/shadow.*/blur.*/font.family.*）不对应固定类名，而是
//      被 Tailwind 一整族工具类前缀共用同一条主题刻度（如 `--spacing-9` 同时被 p-9/gap-9/w-9/…
//      消费）——用 Track A 的 `themeKey` 反查：候选 token 先去掉变体前缀（`hover:`、`focus:` 这类
//      `xxx:` 前缀、`!` 重要标记、负值的前导 `-`），再从最长到最短匹配一张"类名前缀 → themeKey
//      命名空间"表（`namespace-prefix.md` 数据即 packages/tokens/README.md 的对照表：p/px/…/gap/…/
//      w/h/size/min-w/… → spacing；rounded/rounded-t/…→ radius；shadow → shadow；blur/backdrop-blur
//      → blur；font → font），前缀之后剩下的部分当作 themeKey.key 去查（如 `p-9` → spacing/9，
//      `rounded-t-12` → radius/12，`w-icon-24` → spacing/icon-24）。
//   3. 同时提取源码里形如 `vars.aaa.bbb['c-d']` 的属性访问链，各段原样用点号拼成访问路径（如
//      "promoBar.surgeBg"、"size.0-5"），去匹配每条变量按 tokens 构建脚本生成 vars 时用的同一个
//      `pathToAccessor`（@ddmc-ds/tokens/path-utils）算出的访问路径（覆盖组件值，它们没有生成 utilities，
//      只能通过 vars.* 内联样式消费）。2026-10-09 之前是反过来把驼峰还原成连字符再按 path 查，带数字段的
//      访问（vars.qualityTraceability.cardBgGradient1 → card-bg-gradient1 ≠ card-bg-gradient-1、
//      vars.shadow.level1 → level1 ≠ level-1）因此漏掉。
//   4. 实现代码里值恰好等于某条变量 path 的字符串字面量（用 TypeScript 解析，只看真正的字符串与不带插值的
//      模板字符串，注释不算）：Tag 的 tone/gradient 收的就是设计变量路径（如 PromoBar 的
//      `tone={{ bg: 'promo-bar.discount-bg', … }}`），这样传进去的变量也算调用方用到（2026-10-09 起）。
//   5. 组件目录里 .css 文件的 `var(--…)` 引用，按 cssVar 匹配（2026-10-09 起）：antd-mobile 的包装层
//      （Toast、Swiper、Sheet）在 css 里把设计变量映射到 antd 的 CSS 变量，原来完全看不到。
//   以上途径命中的条目取并集，按 path 排序去重。第 3–5 条是舍弃文档站「设计变量 · 组件值」页时补的：
//   那个页面去掉以后，组件值只在组件页的「设计变量」一节（读本清单）与使用规则（rules.md）里出现，
//   扫描漏掉的组件值就哪里都看不到了。`space.<n>`/`size.<n>` 是同一个 `dimension.<n>`
//   的两个别名、themeKey 完全相同（如 `space.9`/`size.9` 都是 spacing/9），仅凭 themeKey 反查不出
//   内容作者当初写的是哪个别名——但类名前缀本身携带着这个信息：padding/gap/margin/inset/translate
//   这类"间距"前缀（`p`/`px`/…/`gap`/…/`m`/…/`inset`/…/`top`/…/`translate-x`/…）应该归到
//   `space.*`，`w`/`h`/`size`/`min-w`/`min-h`/`max-w`/`max-h` 这类"尺寸"前缀应该归到 `size.*`
//   （final-fix D2 需求 1；此前按 path 字母序固定取 "size" 那个，`px-24`/`gap-6` 这类 padding/gap
//   类名会被错误地报成 size.24/size.6，把"用到的设计变量"清单里 space/size 的语义混在一起）。
//   `buildTokenIndex` 按 `namespace::key` 保留全部候选（通常最多两个：一个 space 别名、一个 size
//   别名），`resolveThemeKeyClass` 按类名前缀所属的族优先选对应别名；如果偏好的那个族在这个 key 上
//   其实不存在（比如 `size.icon.24`/`size.touch.min` 只登记了 size 别名，没有对应的 space 别名——
//   参见 packages/tokens/README.md 的 dimension 表），落回另一个族现有的那个候选，不返回"找不到"。
//   radius/shadow/blur/font 这几个命名空间不存在"同一个 key 两个别名"的情况，每个 key 通常只有
//   一个候选，不受这条消歧规则影响。
//
// 「每页用到的组件」算法（需求 6）：页面用到的每个骨架/楼层类型，先换算成契约名（骨架的页面配置
// 用的是注册表键如 "secondary"，契约名是 "SecondaryTemplate"），再用 `component-scan.ts` 共享的
// `componentsUsedBy` 按 JSX 标签展开可达的 ui/biz 组件闭包（同一份逻辑 `apps/export` 的导出期图标
// 子集插件也在用，见 component-scan.ts 顶部注释，fix round 1 #2）。
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { z, type ZodRawShape } from 'zod'
import { contracts as bizContracts } from '@ddmc-ds/biz/contracts'
import { blockContracts, templateContracts } from '@ddmc-ds/blocks/contracts'
import { loadTokenManifest, type ThemeKey, type TokenEntry, type TokenManifest } from '@ddmc-ds/tokens/manifest'
import { contracts as uiContracts } from '@ddmc-ds/ui/contracts'
import type { Contract, ContractCallback, ContractEvent, ContractFigmaRef, ContractState, ContractVariant } from '@ddmc-ds/ui/contracts'
import { pathToAccessor } from '@ddmc-ds/tokens/path-utils'
import ts from 'typescript'
import { buildComponentDirIndex, componentsUsedBy, extractStringLiterals, isImplementationSourceFile, readImplementationSourceText } from './component-scan.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

export interface Output {
  log: (s: string) => void
  error: (s: string) => void
}

function parseArgs(argv: string[]): { root: string; outDir: string; tokensPath: string } {
  let root = join(REPO_ROOT, 'content')
  let outDir = join(REPO_ROOT, 'dist-manifest')
  let tokensPath = join(REPO_ROOT, 'packages/tokens/dist/tokens.json')
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--root' && argv[i + 1] !== undefined) {
      root = argv[i + 1]!
      i++
    } else if (argv[i] === '--out' && argv[i + 1] !== undefined) {
      outDir = argv[i + 1]!
      i++
    } else if (argv[i] === '--tokens' && argv[i + 1] !== undefined) {
      // 主要给测试用：指向一个不存在的路径，验证"缺少 tokens.json"这条报错路径（任务 9 fix round 1 #3），
      // 不需要真的删掉仓库里的 packages/tokens/dist/tokens.json。
      tokensPath = argv[i + 1]!
      i++
    }
  }
  return { root, outDir, tokensPath }
}

// ── 设计变量清单：改用 @ddmc-ds/tokens/manifest 的唯一定义（阶段 2 任务 4 需求 4） ──────────
// 此前这里各自复制一份 ThemeKey/TokenEntry/TokenManifest 形状、自己写一个不做格式校验的
// loadTokenManifest；现在改成直接引用共享类型与经过 zod 校验的 loadTokenManifest（顶部 import），
// 格式错误时能报出具体哪个字段不对，不再是"能 JSON.parse 就当合法"。继续原样导出这三个类型：
// manifest.test.ts 的 space/size 归属单元测试（final-fix D2 需求 1）直接构造一份最小
// TokenManifest 夹具喂给 buildTokenIndex，不用整个走一遍"生成 dist-manifest/ 再读文件"的
// CLI 集成测试流程，导入路径不用跟着改。
export type { ThemeKey, TokenEntry, TokenManifest }

// ── 「用到的设计变量」：类名 token 匹配 utilities，vars. 访问路径匹配 accessor，路径字符串匹配 path，
// css 的 var(--…) 匹配 cssVar ─────────
// （buildComponentDirIndex/readDirSourceText/extractStringLiterals 已抽到
// component-scan.ts 共享，见文件顶部 import）

/** 源码里每一处 `vars.aaa.bbb['c-d']` 访问链，各段原样用点号拼起来（"aaa.bbb.c-d"）——与 tokens 构建脚本生成 vars 时
 * 用的 `pathToAccessor` 同一种写法，直接拿去查 `TokenIndex.accessorMap`，不再把驼峰还原成连字符（还原不了数字段，见文件头第 3 条）。 */
function extractVarsAccessors(source: string): string[] {
  const accessors: string[] = []
  const re = /\bvars((?:\.[A-Za-z_$][\w$]*|\[['"][^'"]+['"]\])+)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(source))) {
    const chain = m[1]!
    const segRe = /\.([A-Za-z_$][\w$]*)|\[['"]([^'"]+)['"]\]/g
    const segments: string[] = []
    let sm: RegExpExecArray | null
    while ((sm = segRe.exec(chain))) segments.push((sm[1] ?? sm[2])!)
    accessors.push(segments.join('.'))
  }
  return accessors
}

/** 目录下「实现代码」（与 readImplementationSourceText 同一个过滤器）里每个字符串字面量的值：普通字符串（含 JSX 属性值）与不带插值的
 * 模板字符串。用 TypeScript 解析而不是正则——注释里举例写的路径（如 Tag.tsx 的 JSDoc）不算用到。目录不存在时返回空数组。 */
function implementationStringValues(dir: string): string[] {
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return []
  }
  const values: string[] = []
  for (const entry of entries) {
    if (!entry.isFile() || !isImplementationSourceFile(entry.name)) continue
    const file = join(dir, entry.name)
    const kind = entry.name.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
    const sourceFile = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, false, kind)
    const visit = (node: ts.Node): void => {
      if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) values.push(node.text)
      ts.forEachChild(node, visit)
    }
    visit(sourceFile)
  }
  return values
}

/** 目录下（只看这一层，与实现代码的读取范围一致）.css 文件里 `var(--name…)` 引用的 CSS 变量名；块注释先去掉，注释里提到的变量不算。 */
function cssVarReferences(dir: string): string[] {
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return []
  }
  const names: string[] = []
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.css')) continue
    const css = readFileSync(join(dir, entry.name), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    for (const m of css.matchAll(/var\(\s*(--[A-Za-z0-9_-]+)/g)) names.push(m[1]!)
  }
  return names
}

// ── themeKey 反查表（final-fix D3；数据来自 packages/tokens/README.md 「themeKey」一节的
// namespace → Tailwind 工具类前缀对照表） ───────────────────────────
// 按前缀长度从长到短匹配（如先试 "min-w" 再试 "w"、先试 "rounded-tl" 再试 "rounded-t" 再试
// "rounded"），避免短前缀抢先命中导致把剩余部分切错（"min-w-24" 如果先被 "w" 匹配，会把
// "in-w-24" 当成 key，肯定查不到任何 themeKey）。
const SPACING_PREFIXES = [
  'min-w',
  'min-h',
  'max-w',
  'max-h',
  'translate-x',
  'translate-y',
  'gap-x',
  'gap-y',
  'space-x',
  'space-y',
  'inset-x',
  'inset-y',
  'px',
  'py',
  'pt',
  'pr',
  'pb',
  'pl',
  'mx',
  'my',
  'mt',
  'mr',
  'mb',
  'ml',
  'p',
  'm',
  'gap',
  'inset',
  'top',
  'right',
  'bottom',
  'left',
  'w',
  'h',
  'size',
]
const RADIUS_PREFIXES = ['rounded-tl', 'rounded-tr', 'rounded-br', 'rounded-bl', 'rounded-t', 'rounded-r', 'rounded-b', 'rounded-l', 'rounded']
const BLUR_PREFIXES = ['backdrop-blur', 'blur']
const SHADOW_PREFIXES = ['shadow']
const FONT_PREFIXES = ['font']

const THEME_KEY_PREFIX_TABLE: Array<{ prefix: string; namespace: string }> = [
  ...SPACING_PREFIXES.map((prefix) => ({ prefix, namespace: 'spacing' })),
  ...RADIUS_PREFIXES.map((prefix) => ({ prefix, namespace: 'radius' })),
  ...BLUR_PREFIXES.map((prefix) => ({ prefix, namespace: 'blur' })),
  ...SHADOW_PREFIXES.map((prefix) => ({ prefix, namespace: 'shadow' })),
  ...FONT_PREFIXES.map((prefix) => ({ prefix, namespace: 'font' })),
].sort((a, b) => b.prefix.length - a.prefix.length)

/** spacing 命名空间内部再分的两个"族"：`size.<n>`/`space.<n>` 是同一个 dimension.<n> 的两个别名
 * （final-fix D2 需求 1）。size-preferring 前缀（任务简报枚举的 w/h/size/min-w/min-h/max-w/max-h）
 * 明确登记在这个集合里；SPACING_PREFIXES 里其余的都是 space-preferring（padding/margin/gap/inset/
 * 偏移/位移这类），不需要再重复列一遍——新增的 spacing 前缀只要不是尺寸类，默认落进 space 族。 */
const SIZE_FAMILY_PREFIXES = new Set(['w', 'h', 'size', 'min-w', 'min-h', 'max-w', 'max-h'])
type SpacingFamily = 'space' | 'size'
function spacingFamilyOf(prefix: string): SpacingFamily {
  return SIZE_FAMILY_PREFIXES.has(prefix) ? 'size' : 'space'
}

/** 从类名解析出的候选：比 tokens.json 里的 `ThemeKey` 多一个 `family`——只有 `namespace === 'spacing'`
 * 时才有意义，记录这个类名前缀属于 space 族还是 size 族，供 `pickThemeKeyToken` 在两个别名之间选择。 */
interface ThemeKeyCandidate extends ThemeKey {
  family?: SpacingFamily
}

/** 去掉变体前缀（`hover:`/`focus:` 这类任意数量的 `xxx:` 段）、`!` 重要标记与负值的前导 `-`
 * （如 `hover:-mt-6` → `mt-6`），得到可以直接拿去匹配前缀表的候选类名。 */
function stripVariants(token: string): string {
  return token.replace(/^(?:[a-z0-9-]+:)+/i, '').replace(/^!/, '').replace(/^-/, '')
}

/** 候选类名按前缀表最长匹配，返回剩余部分作为 themeKey.key；一个都不匹配返回 null（不是数值阶梯
 * 类的类名，比如颜色类，交给上面按 utilities 精确匹配那条路径处理，两边不重叠）。 */
function themeKeyCandidateOf(token: string): ThemeKeyCandidate | null {
  const stripped = stripVariants(token)
  for (const { prefix, namespace } of THEME_KEY_PREFIX_TABLE) {
    if (stripped.startsWith(`${prefix}-`)) {
      const key = stripped.slice(prefix.length + 1)
      return namespace === 'spacing' ? { namespace, key, family: spacingFamilyOf(prefix) } : { namespace, key }
    }
  }
  return null
}

/** 三张反查表打包在一起传递，省得每个用到"某个组件/楼层/页面用到了哪些设计变量"的函数都要单独
 * 收三个 Map 参数（manifestEntryFor、pageManifestEntryFor 都要用）。`themeKeyMap` 的值是数组
 * （final-fix D2 需求 1）：同一个 `namespace::key` 可能有多个候选（`space.<n>`/`size.<n>` 两个
 * 别名），不能再像以前那样先到先得只留一个，要留到 `pickThemeKeyToken` 按类名前缀的族去挑。 */
export interface TokenIndex {
  utilityMap: Map<string, TokenEntry>
  pathMap: Map<string, TokenEntry>
  themeKeyMap: Map<string, TokenEntry[]>
  /** `pathToAccessor(path)` → 条目：源码里 `vars.<访问路径>` 的反查（文件头第 3 条） */
  accessorMap: Map<string, TokenEntry>
  /** `cssVar`（如 `--toast-bg`）→ 条目：组件目录 css 文件里 `var(--…)` 的反查（文件头第 5 条） */
  cssVarMap: Map<string, TokenEntry>
}

export function buildTokenIndex(tokenManifest: TokenManifest): TokenIndex {
  const utilityMap = new Map<string, TokenEntry>()
  const pathMap = new Map<string, TokenEntry>()
  const themeKeyMap = new Map<string, TokenEntry[]>()
  const accessorMap = new Map<string, TokenEntry>()
  const cssVarMap = new Map<string, TokenEntry>()
  for (const t of tokenManifest.tokens) {
    pathMap.set(t.path, t)
    accessorMap.set(pathToAccessor(t.path), t)
    cssVarMap.set(t.cssVar, t)
    for (const utility of t.utilities ?? []) utilityMap.set(utility, t)
    if (t.themeKey) {
      const key = `${t.themeKey.namespace}::${t.themeKey.key}`
      const candidates = themeKeyMap.get(key)
      if (candidates) candidates.push(t)
      else themeKeyMap.set(key, [t])
    }
  }
  return { utilityMap, pathMap, themeKeyMap, accessorMap, cssVarMap }
}

/** 在同一个 `namespace::key` 的候选（0~2 个）里按族选一个。`family` 未指定（radius/shadow/blur/
 * font，这些命名空间不存在双别名）时直接取唯一的候选。指定了 family 时优先选 path 落在对应族
 * （`${family}.`前缀）的那个；如果这个 key 根本没有偏好族的别名（如只登记了 `size.icon.24`，没有
 * `space.icon.24`），落回候选列表里现有的那个，不返回"找不到"（final-fix D2 需求 1 的 fallback）。
 * `tokenManifest.tokens` 按 path 字母序排列（构建脚本的输出约定，"size" < "space"），candidates[0]
 * 在两个都不是偏好族时（理论上不会发生，因为 undefined family 走不到这个分支）也有确定的兜底。 */
function pickThemeKeyToken(candidates: TokenEntry[] | undefined, family: SpacingFamily | undefined): TokenEntry | undefined {
  if (!candidates || candidates.length === 0) return undefined
  if (family) {
    const preferred = candidates.find((t) => t.path.startsWith(`${family}.`))
    if (preferred) return preferred
  }
  return candidates[0]
}

/** 给一个类名 token（如 `"p-9"`、`"hover:w-24"`）在 index 里反查它归属的设计变量条目：先解析出
 * namespace/key/family，再按族挑出候选（见 `pickThemeKeyToken`）。不是数值阶梯类前缀（颜色类等）
 * 或反查不到时返回 undefined。导出给测试直接验证 space/size 归属规则（final-fix D2 需求 1），
 * 不用在测试里重复"先 themeKeyCandidateOf 再查 Map 再挑"这三步。 */
export function resolveThemeKeyClass(token: string, index: TokenIndex): TokenEntry | undefined {
  const candidate = themeKeyCandidateOf(token)
  if (!candidate) return undefined
  return pickThemeKeyToken(index.themeKeyMap.get(`${candidate.namespace}::${candidate.key}`), candidate.family)
}

function tokensUsedIn(dir: string | undefined, index: TokenIndex): TokenEntry[] {
  if (!dir) return []
  const source = readImplementationSourceText(dir)
  const found = new Map<string, TokenEntry>()
  for (const literal of extractStringLiterals(source)) {
    for (const token of literal.split(/\s+/)) {
      const hit = index.utilityMap.get(token)
      if (hit) {
        found.set(hit.path, hit)
        continue
      }
      const themeHit = resolveThemeKeyClass(token, index)
      if (themeHit) found.set(themeHit.path, themeHit)
    }
  }
  for (const accessor of extractVarsAccessors(source)) {
    const hit = index.accessorMap.get(accessor)
    if (hit) found.set(hit.path, hit)
  }
  for (const value of implementationStringValues(dir)) {
    const hit = index.pathMap.get(value)
    if (hit) found.set(hit.path, hit)
  }
  for (const name of cssVarReferences(dir)) {
    const hit = index.cssVarMap.get(name)
    if (hit) found.set(hit.path, hit)
  }
  return [...found.values()].sort((a, b) => a.path.localeCompare(b.path))
}

// ── 组件/楼层清单条目（components.json、blocks.json 共用的形状） ───────────────
//
// 回调/事件条目（ManifestEventLike，任务 2 需求 2）：`ContractCallback`/`ContractEvent` 原样搬进
// 清单会带着 `payload` 这个 zod ZodObject 实例——`JSON.stringify` 对 zod 内部结构完全没有意义的
// 序列化结果（zod 实例的可枚举属性是内部实现细节，不是"这个 payload 长什么样"），清单的消费方
// （文档站、AI 提示）需要的是 JSON Schema，不是 zod 运行时对象本身，所以在写清单这一步转换好，
// 而不是留给每个消费方各自转换一遍。`description` 统一给 `null`（而不是省略这个键）：与
// `figma: c.figma ?? null` 是同一个约定（manifestEntryFor 原有写法）——消费方总能读到这个键，
// 不需要区分"没写"和"写了 undefined"。
interface ManifestEventLike {
  name: string
  label: string
  description: string | null
  /** payload 的 JSON Schema，没有 payload 时是 null（与 `jsonSchema: unknown` 用同一套宽类型，
   * 不写成 `unknown | null`——`unknown` 已经涵盖 `null`，多写只是让类型看起来像在区分两种情况，
   * 实际没有任何类型检查上的区别） */
  payloadSchema: unknown
}

function eventLikeEntries(list: readonly (ContractCallback | ContractEvent)[] | undefined): ManifestEventLike[] {
  return (list ?? []).map((item) => ({
    name: item.name,
    label: item.label,
    description: item.description ?? null,
    payloadSchema: item.payload ? z.toJSONSchema(item.payload, { unrepresentable: 'any' }) : null,
  }))
}

interface ManifestEntry {
  name: string
  label: string
  layer: string
  version: string
  status: string
  summary: string
  /** 组件/楼层/骨架所在目录，相对仓库根（任务 2 需求 2；契约 v2 新增字段，直接搬过来） */
  source: string
  /** `<source>/rules.md` 全文，没有这个文件时为 null（接手 T6，评审 C1 第 2 条：AI 上下文要读到使用规则） */
  rules: string | null
  propsSchema: unknown
  variants: ContractVariant[]
  /** 回调（onPress、onChange 等），contract.props 之外单独列出（任务 2 需求 2） */
  callbacks: ManifestEventLike[]
  events: ManifestEventLike[]
  figma: ContractFigmaRef | null
  /** 可视状态（带中文名，任务 2 需求 2；Task 1 的最小改动只搬了状态的英文名——states.map(s=>s.name)，
   * 见 68f94b4，中文名、回调、事件载荷进清单是本任务的范围） */
  states: ContractState[]
  tokens: Array<{ path: string; label: string; cssVar: string }>
}

// ── tokenKind 字段自动带 enum（阶段 3 修复轮 Track D，final-review.md I4："The manifest has a
// regex with no enum"）───────────────────────────────────────────────
//
// `tokenPathSchema(kind)`（packages/ui/src/contract/token-ref.ts）现在把 kind 标注成
// `.meta({ tokenKind: kind })`，`z.toJSONSchema` 把它透传进 `Contract.jsonSchema`（成为该字段 JSON
// Schema 节点上的一个 `tokenKind` 键，见 token-ref.ts 顶部注释的实测）。这里递归遍历这份已经生成好
// 的纯 JSON 结构（不是 zod schema——契约在 `defineContract` 时已经转换好了），找到每一处带
// `tokenKind` 的节点，按它的值（`'color'`/`'gradient'`）在 `pathsByType` 里查出该类型全部已登记的
// 设计变量路径，写成 `enum` 数组——供文档站/AI 提示做真正的下拉/自动完成，而不是只在字段说明里用
// 一句话描述"这里需要一个颜色类路径"却给不出候选列表。
//
// 只在对象/数组这两种容器类型里递归（`properties`/`items`），叶子节点（`tokenKind` 出现的位置）
// 不必是对象——直接在遇到 `tokenKind` 时原地写 `enum`，再继续按该节点自身是否还有 `properties`/
// `items` 决定要不要往下钻（tokenKind 字段本身是叶子字符串，不会再有 `properties`/`items`，这里
// 用 `continue` 的效果等同于"写完就是这条分支的终点"，写法上不特判、统一走同一段遍历逻辑）。
function injectTokenKindEnums(schemaNode: unknown, pathsByType: Record<string, string[]>): void {
  if (!schemaNode || typeof schemaNode !== 'object') return
  const node = schemaNode as Record<string, unknown>
  const tokenKind = node.tokenKind
  if (typeof tokenKind === 'string') {
    node.enum = [...(pathsByType[tokenKind] ?? [])].sort()
  }
  const properties = node.properties
  if (properties && typeof properties === 'object') {
    for (const child of Object.values(properties as Record<string, unknown>)) injectTokenKindEnums(child, pathsByType)
  }
  if (node.items) injectTokenKindEnums(node.items, pathsByType)
}

/** 读 `<仓库根>/<source>/rules.md`；没有这个文件返回 null。 */
function readRules(source: string): string | null {
  const file = join(REPO_ROOT, source, 'rules.md')
  return existsSync(file) ? readFileSync(file, 'utf8') : null
}

function manifestEntryFor(c: Contract<ZodRawShape>, dirIndex: Map<string, string>, index: TokenIndex, pathsByType: Record<string, string[]>): ManifestEntry {
  const tokens = tokensUsedIn(dirIndex.get(c.name), index)
  // 结构化克隆一份，不原地修改 `c.jsonSchema`——同一个 Contract 对象在契约定义那一刻只生成一次
  // `jsonSchema`（`defineContract` 内部），如果直接在原对象上写 `enum`，同一个进程里任何其它读过
  // 这份契约 `jsonSchema` 的代码（如 `packages/ui/test` 的契约断言）都会意外看到被本脚本"污染"过的
  // 结构——manifest.ts 是纯粹的"读契约、写 JSON 文件"消费方，不应该有连带的全局副作用。
  const propsSchema = structuredClone(c.jsonSchema)
  injectTokenKindEnums(propsSchema, pathsByType)
  return {
    name: c.name,
    label: c.label,
    layer: c.layer,
    version: c.version,
    status: c.status,
    summary: c.summary,
    source: c.source,
    rules: readRules(c.source),
    propsSchema,
    variants: c.variants ?? [],
    callbacks: eventLikeEntries(c.callbacks),
    events: eventLikeEntries(c.events),
    figma: c.figma ?? null,
    states: c.states ?? [],
    tokens: tokens.map((t) => ({ path: t.path, label: t.label, cssVar: t.cssVar })),
  }
}

// ── pages.json ──────────────────────────────────────────────────
interface BlockEntryLike {
  type: string
}
interface SurfaceLike {
  template: { type: string }
  slots?: Record<string, BlockEntryLike[]>
}
interface PageConfigLike {
  id: string
  title: string
  dsVersion: string
  template: { type: string }
  slots?: Record<string, BlockEntryLike[]>
  overlays?: Record<string, SurfaceLike>
  states?: Record<string, unknown>
}

function collectBlockTypes(slots: Record<string, BlockEntryLike[]> | undefined, out: Set<string>): void {
  for (const entries of Object.values(slots ?? {})) for (const entry of entries) out.add(entry.type)
}

interface PageManifestEntry {
  id: string
  title: string
  dsVersion: string
  templates: string[]
  blocks: string[]
  components: string[]
  states: string[]
  tokens: Array<{ path: string; label: string; cssVar: string }>
}

function pageManifestEntryFor(config: PageConfigLike, dirIndex: Map<string, string>, knownNames: Set<string>, index: TokenIndex): PageManifestEntry {
  const templateKeys = new Set<string>([config.template.type])
  for (const overlay of Object.values(config.overlays ?? {})) templateKeys.add(overlay.template.type)

  const blockTypes = new Set<string>()
  collectBlockTypes(config.slots, blockTypes)
  for (const overlay of Object.values(config.overlays ?? {})) collectBlockTypes(overlay.slots, blockTypes)

  // 骨架注册表键（如 "secondary"）→ 契约名（如 "SecondaryTemplate"），组件扫描要用契约名去查源码目录
  const templateContractNames = [...templateKeys].map((key) => templateContracts[key]?.name).filter((n): n is string => Boolean(n))
  const components = componentsUsedBy([...templateContractNames, ...blockTypes], dirIndex, knownNames)

  // 每页用到的设计变量并集（final-fix D3 需求 5 第二部分）：页面用到的每个骨架/楼层/ui/biz 组件各自的
  // 「用到的设计变量」取并集——一个页面实际用到的设计变量，就是它引用到的每一层东西各自用到的变量
  // 加起来，不需要重新扫描页面 JSON 本身（页面 JSON 里没有 className/vars.* 这类源码级用法）。
  const tokensByPath = new Map<string, TokenEntry>()
  for (const name of new Set([...templateContractNames, ...blockTypes, ...components])) {
    for (const t of tokensUsedIn(dirIndex.get(name), index)) tokensByPath.set(t.path, t)
  }
  const tokens = [...tokensByPath.values()].sort((a, b) => a.path.localeCompare(b.path))

  return {
    id: config.id,
    title: config.title,
    dsVersion: config.dsVersion,
    templates: [...templateKeys].sort(),
    blocks: [...blockTypes].sort(),
    components,
    states: Object.keys(config.states ?? {}),
    tokens: tokens.map((t) => ({ path: t.path, label: t.label, cssVar: t.cssVar })),
  }
}

function findPageConfigs(pagesDir: string): PageConfigLike[] {
  if (!existsSync(pagesDir)) return []
  const configs: PageConfigLike[] = []
  for (const entry of readdirSync(pagesDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const file = join(pagesDir, entry.name, 'page.json')
    if (!existsSync(file)) continue
    configs.push(JSON.parse(readFileSync(file, 'utf8')) as PageConfigLike)
  }
  return configs.sort((a, b) => a.id.localeCompare(b.id))
}

export function main(argv: string[], out: Output = console): number {
  try {
    const { root, outDir, tokensPath } = parseArgs(argv)
    mkdirSync(outDir, { recursive: true })

    const tokenManifest = loadTokenManifest(tokensPath)
    writeFileSync(join(outDir, 'tokens.json'), `${JSON.stringify(tokenManifest, null, 2)}\n`)

    const tokenIndex = buildTokenIndex(tokenManifest)
    // tokenKind 字段的 enum 来源（Track D）：按 $type 分组的设计变量路径（遍历 tokenManifest.tokens 按 .type 分桶），
    // 不收 app 层变量（评审 M3，2026-10-13）：文档站的 docs.*、查看器的 viewer.*、手机外壳的 device-shell.* 是 app 自己的展示用变量，
    // 组件库代码不许引用（token-lint 的 TL_APP），也不该进 AI 上下文（components.json 是 AI 生成页面时读的清单）。所以这里与
    // tokens-lite.json 的 byType（含 app 层）不再是同一个分组结果；也没有直接复用那个文件——manifest.ts 手上已经有刚读进来的完整
    // tokenManifest（带 tier），不必多读一份精简清单。
    const pathsByType: Record<string, string[]> = {}
    for (const t of tokenManifest.tokens) if (t.tier !== 'app') (pathsByType[t.type] ??= []).push(t.path)

    const dirIndex = buildComponentDirIndex(
      [...uiContracts, ...bizContracts, ...Object.values(blockContracts), ...Object.values(templateContracts)],
      REPO_ROOT,
    )
    const knownComponentNames = new Set<string>([...uiContracts, ...bizContracts].map((c) => c.name))

    const components = [...uiContracts, ...bizContracts].map((c) => manifestEntryFor(c, dirIndex, tokenIndex, pathsByType))
    writeFileSync(join(outDir, 'components.json'), `${JSON.stringify(components, null, 2)}\n`)

    // 用 blockContracts/templateContracts（Record，值带 slots 字段的具体类型）而不是已经合并、
    // 类型收窄成纯 Contract<ZodRawShape>（不含 slots）的 `blocksContracts` 数组，避免额外的类型断言。
    const blocksAndTemplates = [...Object.values(blockContracts), ...Object.values(templateContracts)]
    const blocksManifest = blocksAndTemplates.map((c) => ({ ...manifestEntryFor(c, dirIndex, tokenIndex, pathsByType), slots: c.slots }))
    writeFileSync(join(outDir, 'blocks.json'), `${JSON.stringify(blocksManifest, null, 2)}\n`)

    const pages = findPageConfigs(join(root, 'pages')).map((config) => pageManifestEntryFor(config, dirIndex, knownComponentNames, tokenIndex))
    writeFileSync(join(outDir, 'pages.json'), `${JSON.stringify(pages, null, 2)}\n`)

    out.log(
      `已生成 ${outDir}/：tokens.json（${tokenManifest.tokens.length} 个设计变量）、` +
        `components.json（${components.length} 个组件）、blocks.json（${blocksManifest.length} 个楼层/骨架）、` +
        `pages.json（${pages.length} 个页面）`,
    )
    return 0
  } catch (e) {
    // 任务 9 fix round 1 #3：缺少 tokens.json（或其它任何构建/文件错误）都不应该让原始异常堆栈冒出去，
    // 统一收成一行中文错误 + 退出码 1（做法与 tools/token-lint/src/cli.ts 一致）。
    out.error(`出错：${(e as Error).message}`)
    return 1
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit(main(process.argv.slice(2)))
}
