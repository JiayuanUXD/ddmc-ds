// manifest：生成 dist-manifest/{tokens,components,blocks,pages}.json（阶段方案 §6，任务 9 需求 3）。
// 本脚本用纯 tsx/node 跑，不经过 Vite（裁决 1）：只导入 node 安全入口（@ddmc-ds/page/core、
// @ddmc-ds/blocks/contracts、@ddmc-ds/ui/contracts、@ddmc-ds/biz/contracts），不导入任何包的主入口。
//
// 用法：pnpm manifest [--root <content 目录>] [--out <输出目录>]
//（默认分别是仓库根目录下的 content/ 与 dist-manifest/）
//
// 「用到的设计变量」算法（需求 5，两步都是字符串层面的匹配，不做真正的类型/作用域分析）：
//   1. 读该组件/楼层/骨架目录下全部 .ts/.tsx 源码文件（含契约、实现、示例——目录级而不是只看
//      实现文件），提取每一处字符串字面量/模板字面量，按空白拆分成候选 class token；命中
//      tokens.json 某条目 `utilities` 列表里的类名，就算用到了该条目（覆盖 Tailwind 工具类，
//      对应语义/原始层通过 @utility 生成的类名，如 text-primary、type-standard-12、rounded-12）。
//   2. 同时提取源码里形如 `vars.aaa.bbb['c-d']` 的属性访问链，把每一段按 tokens 构建脚本
//      `segmentToCamel` 的相反操作把驼峰还原成连字符（例如 promoBar → promo-bar），拼成
//      "aaa.bbb.c-d" 去匹配 tokens.json 条目的 `path`（覆盖组件值，它们没有生成 utilities，
//      只能通过 vars.* 内联样式消费）。
//   两种途径命中的条目取并集，按 path 排序去重。
//
// 「每页用到的组件」算法（需求 6）：页面用到的每个骨架/楼层类型，先换算成契约名（骨架的页面配置
// 用的是注册表键如 "secondary"，契约名是 "SecondaryTemplate"），再扫描它的源码目录，找出形如
// `<Xxx ...>`/`<Xxx/>` 的 JSX 标签，与 ui/biz 契约名取交集即为它直接用到的组件；新发现的组件
// （多数情况下是 biz 组件）再展开扫描它自己的源码目录，如此反复直到不再发现新组件——这是一个
// 通用的定点展开（不只是"biz 用到的 ui 组件"这一层，任何组件用到任何组件都会被发现），因为
// "扫描 JSX 标签" 是同一条规则在任意一层重复应用的结果。
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import type { ZodRawShape } from 'zod'
import { contracts as bizContracts } from '@ddmc-ds/biz/contracts'
import { blockContracts, templateContracts } from '@ddmc-ds/blocks/contracts'
import { contracts as uiContracts } from '@ddmc-ds/ui/contracts'
import type { Contract, ContractEvent, ContractFigmaRef, ContractVariant } from '@ddmc-ds/ui/contracts'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
const UI_SRC = join(REPO_ROOT, 'packages/ui/src')
const BIZ_SRC = join(REPO_ROOT, 'packages/biz/src')
const BLOCKS_SRC = join(REPO_ROOT, 'packages/blocks/src')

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

// ── 设计变量清单（复制自 tokens 包，需求 3） ────────────────────────
interface TokenEntry {
  path: string
  cssVar: string
  tier: 'primitive' | 'semantic' | 'component'
  type: string
  value: unknown
  label: string
  description?: string
  provisional: boolean
  figmaPath: string
  utilities?: string[]
}
interface TokenManifest {
  version: number
  generatedAt: string
  tokens: TokenEntry[]
}

function loadTokenManifest(path: string): TokenManifest {
  if (!existsSync(path)) throw new Error(`找不到设计变量清单：${path}，请先运行 pnpm tokens:build`)
  return JSON.parse(readFileSync(path, 'utf8')) as TokenManifest
}

// ── 组件源码目录索引：按契约名查找它的源码目录 ──────────────────────
// 目录名不一定能从契约名机械推出（如骨架 SecondaryTemplate 的目录是 templates/secondary/，
// 不是 secondary-template/），所以不猜目录名，而是读每个 *.contract.ts 的内容找它定义的契约名
// （契约名固定是 PascalCase，用这一点跟同名的业务数据字段——如 giftSchema 里的 `name: z.string()`、
// 示例数据里的 `name: '中文文案'`——区分开：后两者要么值不是字符串字面量，要么不是 PascalCase）。
const CONTRACT_NAME_RE = /\bname:\s*['"]([A-Z][A-Za-z0-9]*)['"]/

function listComponentDirs(root: string): string[] {
  const dirs: string[] = []
  const walk = (dir: string, depth: number): void => {
    if (depth > 4) return
    let entries
    try {
      entries = readdirSync(dir, { withFileTypes: true })
    } catch {
      return
    }
    if (entries.some((e) => e.isFile() && e.name.endsWith('.contract.ts'))) dirs.push(dir)
    for (const e of entries) {
      if (e.isDirectory() && e.name !== 'node_modules' && e.name !== 'assets') walk(join(dir, e.name), depth + 1)
    }
  }
  walk(root, 0)
  return dirs
}

function buildContractDirIndex(root: string): Map<string, string> {
  const index = new Map<string, string>()
  for (const dir of listComponentDirs(root)) {
    for (const file of readdirSync(dir)) {
      if (!file.endsWith('.contract.ts')) continue
      const text = readFileSync(join(dir, file), 'utf8')
      const m = CONTRACT_NAME_RE.exec(text)
      if (m) index.set(m[1]!, dir)
    }
  }
  return index
}

function readDirSourceText(dir: string): string {
  let text = ''
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isFile() || !/\.(ts|tsx)$/.test(entry.name)) continue
    text += readFileSync(join(dir, entry.name), 'utf8')
    text += '\n'
  }
  return text
}

// ── 「用到的设计变量」：类名 token 匹配 utilities，vars. 访问路径匹配 path ─────────
function extractStringLiterals(source: string): string[] {
  const out: string[] = []
  const re = /'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`/g
  let m: RegExpExecArray | null
  while ((m = re.exec(source))) out.push(m[0].slice(1, -1))
  return out
}

/** segmentToCamel（packages/tokens/scripts/build.ts）的逆操作：大写字母前插入连字符再转小写；
 * "0-5" 这类纯数字-连字符段没有大写字母，原样返回，与构建脚本的特例保持对称。 */
function kebabFromCamelSegment(seg: string): string {
  return seg.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)
}

function extractVarsPaths(source: string): string[] {
  const paths: string[] = []
  const re = /\bvars((?:\.[A-Za-z_$][\w$]*|\[['"][^'"]+['"]\])+)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(source))) {
    const chain = m[1]!
    const segRe = /\.([A-Za-z_$][\w$]*)|\[['"]([^'"]+)['"]\]/g
    const segments: string[] = []
    let sm: RegExpExecArray | null
    while ((sm = segRe.exec(chain))) segments.push((sm[1] ?? sm[2])!)
    paths.push(segments.map(kebabFromCamelSegment).join('.'))
  }
  return paths
}

function tokensUsedIn(dir: string | undefined, utilityMap: Map<string, TokenEntry>, pathMap: Map<string, TokenEntry>): TokenEntry[] {
  if (!dir) return []
  const source = readDirSourceText(dir)
  const found = new Map<string, TokenEntry>()
  for (const literal of extractStringLiterals(source)) {
    for (const token of literal.split(/\s+/)) {
      const hit = utilityMap.get(token)
      if (hit) found.set(hit.path, hit)
    }
  }
  for (const path of extractVarsPaths(source)) {
    const hit = pathMap.get(path)
    if (hit) found.set(hit.path, hit)
  }
  return [...found.values()].sort((a, b) => a.path.localeCompare(b.path))
}

// ── 「每页用到的组件」：扫描 JSX 标签，命中 ui/biz 契约名后继续展开 ────────────
function jsxTagsIn(dir: string | undefined, knownNames: Set<string>): Set<string> {
  const found = new Set<string>()
  if (!dir) return found
  const source = readDirSourceText(dir)
  const re = /<([A-Z][A-Za-z0-9]*)\b/g
  let m: RegExpExecArray | null
  while ((m = re.exec(source))) {
    if (knownNames.has(m[1]!)) found.add(m[1]!)
  }
  return found
}

function componentsUsedBy(startNames: string[], dirIndex: Map<string, string>, knownNames: Set<string>): string[] {
  const found = new Set<string>()
  const queue = [...startNames]
  while (queue.length > 0) {
    const name = queue.shift()!
    for (const tag of jsxTagsIn(dirIndex.get(name), knownNames)) {
      if (!found.has(tag)) {
        found.add(tag)
        queue.push(tag)
      }
    }
  }
  return [...found].sort()
}

// ── 组件/楼层清单条目（components.json、blocks.json 共用的形状） ───────────────
interface ManifestEntry {
  name: string
  label: string
  layer: string
  version: string
  status: string
  summary: string
  propsSchema: unknown
  variants: ContractVariant[]
  events: ContractEvent[]
  figma: ContractFigmaRef | null
  tokens: Array<{ path: string; label: string; cssVar: string }>
}

function manifestEntryFor(
  c: Contract<ZodRawShape>,
  dirIndex: Map<string, string>,
  utilityMap: Map<string, TokenEntry>,
  pathMap: Map<string, TokenEntry>,
): ManifestEntry {
  const tokens = tokensUsedIn(dirIndex.get(c.name), utilityMap, pathMap)
  return {
    name: c.name,
    label: c.label,
    layer: c.layer,
    version: c.version,
    status: c.status,
    summary: c.summary,
    propsSchema: c.jsonSchema,
    variants: c.variants ?? [],
    events: c.events ?? [],
    figma: c.figma ?? null,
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
}

function pageManifestEntryFor(config: PageConfigLike, dirIndex: Map<string, string>, knownNames: Set<string>): PageManifestEntry {
  const templateKeys = new Set<string>([config.template.type])
  for (const overlay of Object.values(config.overlays ?? {})) templateKeys.add(overlay.template.type)

  const blockTypes = new Set<string>()
  collectBlockTypes(config.slots, blockTypes)
  for (const overlay of Object.values(config.overlays ?? {})) collectBlockTypes(overlay.slots, blockTypes)

  // 骨架注册表键（如 "secondary"）→ 契约名（如 "SecondaryTemplate"），组件扫描要用契约名去查源码目录
  const templateContractNames = [...templateKeys].map((key) => templateContracts[key]?.name).filter((n): n is string => Boolean(n))

  return {
    id: config.id,
    title: config.title,
    dsVersion: config.dsVersion,
    templates: [...templateKeys].sort(),
    blocks: [...blockTypes].sort(),
    components: componentsUsedBy([...templateContractNames, ...blockTypes], dirIndex, knownNames),
    states: Object.keys(config.states ?? {}),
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

    const utilityMap = new Map<string, TokenEntry>()
    const pathMap = new Map<string, TokenEntry>()
    for (const t of tokenManifest.tokens) {
      pathMap.set(t.path, t)
      for (const utility of t.utilities ?? []) utilityMap.set(utility, t)
    }

    const dirIndex = new Map<string, string>([
      ...buildContractDirIndex(UI_SRC),
      ...buildContractDirIndex(BIZ_SRC),
      ...buildContractDirIndex(BLOCKS_SRC),
    ])
    const knownComponentNames = new Set<string>([...uiContracts, ...bizContracts].map((c) => c.name))

    const components = [...uiContracts, ...bizContracts].map((c) => manifestEntryFor(c, dirIndex, utilityMap, pathMap))
    writeFileSync(join(outDir, 'components.json'), `${JSON.stringify(components, null, 2)}\n`)

    // 用 blockContracts/templateContracts（Record，值带 slots 字段的具体类型）而不是已经合并、
    // 类型收窄成纯 Contract<ZodRawShape>（不含 slots）的 `blocksContracts` 数组，避免额外的类型断言。
    const blocksAndTemplates = [...Object.values(blockContracts), ...Object.values(templateContracts)]
    const blocksManifest = blocksAndTemplates.map((c) => ({ ...manifestEntryFor(c, dirIndex, utilityMap, pathMap), slots: c.slots }))
    writeFileSync(join(outDir, 'blocks.json'), `${JSON.stringify(blocksManifest, null, 2)}\n`)

    const pages = findPageConfigs(join(root, 'pages')).map((config) => pageManifestEntryFor(config, dirIndex, knownComponentNames))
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
