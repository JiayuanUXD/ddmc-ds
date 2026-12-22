import { execSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { build, esmExternalRequirePlugin } from 'vite'
import { dropDefaultedRequired } from '@ddmc-ds/page/ai'
import { sdkBlockRules } from './block-rules.js'
import { countPagesPerBlock } from './page-usage.js'
import { blockReadiness } from './readiness.js'
import { createSdkPackageJson, createSdkReadme, normalizeGitUrlToHttp } from './package-manifest.js'
import { scopeSdkCss } from './scope-css.js'

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)))
const OUT = path.join(ROOT, 'dist-sdk')
const DIST = path.join(OUT, 'dist')
const CATALOG = path.join(DIST, 'catalog')
const CLIENT_EXTERNAL = [/^react($|\/)/, /^react-dom($|\/)/, /^zod($|\/)/]

const PAGE_CATEGORIES: Record<string, string> = {
  home: '导购核心',
  category: '导购核心',
  search: '导购核心',
  'product-detail': '导购核心',
  'product-reviews': '导购核心',
  supermarket: '导购核心',
  cart: '交易履约',
  checkout: '交易履约',
  'pay-success': '交易履约',
  'order-list': '交易履约',
  'order-detail': '交易履约',
  'address-select': '交易履约',
  'frenzy-landing': '营销会场',
  'new-arrivals': '营销会场',
  'full-discount': '营销会场',
  'quality-love': '营销会场',
  'green-card': '营销会场',
  coupons: '营销会场',
  profile: '我的与服务',
  'message-center': '我的与服务',
  'customer-service': '我的与服务',
  'ai-diet-butler': '我的与服务',
}

function compactSchema(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(compactSchema)
  if (!node || typeof node !== 'object') return node
  const record = node as Record<string, unknown>
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(record)) {
    if (key === '$schema') continue
    if (key === 'additionalProperties' && value === false) continue
    if (key === 'description' && typeof record.label === 'string' && value === record.label) continue
    out[key] = compactSchema(value)
  }
  return out
}

function stripDataUris(value: unknown): unknown {
  return JSON.parse(
    JSON.stringify(value, (_k, v) => (typeof v === 'string' && v.startsWith('data:') ? '<示例图片>' : v)),
  )
}

function readGitCommit(): string {
  try {
    return execSync('git rev-parse --short HEAD', { cwd: ROOT, encoding: 'utf8' }).trim()
  } catch {
    return 'unknown'
  }
}

function readRepositoryHttpUrl(): string | undefined {
  if (process.env.SDK_REPOSITORY_URL) {
    return normalizeGitUrlToHttp(process.env.SDK_REPOSITORY_URL)
  }
  try {
    const raw = execSync('git remote get-url origin', { cwd: ROOT, encoding: 'utf8' }).trim()
    return normalizeGitUrlToHttp(raw)
  } catch {
    return undefined
  }
}

async function buildBundle() {
  fs.rmSync(OUT, { recursive: true, force: true })
  fs.mkdirSync(CATALOG, { recursive: true })

  // 1. 浏览器端 client + styles.css（Vite 内联 209 个 SVG 与 antd-mobile）
  await build({
    root: ROOT,
    configFile: false,
    plugins: [tailwindcss(), react(), esmExternalRequirePlugin({ external: CLIENT_EXTERNAL }) as never],
    build: {
      outDir: DIST,
      emptyOutDir: false,
      cssCodeSplit: false,
      sourcemap: false,
      lib: {
        entry: path.join(ROOT, 'tools/sdk/entries/client.ts'),
        formats: ['es'],
        fileName: () => 'client.mjs',
      },
      rollupOptions: {
        output: {
          assetFileNames: (asset) => (asset.name?.endsWith('.css') ? 'styles.css' : 'assets/[name]-[hash][extname]'),
        },
      },
    },
  })

  // 2. 对 styles.css 做作用域后处理，防止全局 body 规则影响宿主工作台
  const cssPath = path.join(DIST, 'styles.css')
  if (fs.existsSync(cssPath)) {
    const rawCss = fs.readFileSync(cssPath, 'utf8')
    fs.writeFileSync(cssPath, scopeSdkCss(rawCss), 'utf8')
  }

  // 3. 纯 Node 安全 contracts 入口
  await build({
    root: ROOT,
    configFile: false,
    build: {
      outDir: DIST,
      emptyOutDir: false,
      sourcemap: false,
      lib: {
        entry: path.join(ROOT, 'tools/sdk/entries/contracts.ts'),
        formats: ['es'],
        fileName: () => 'contracts.mjs',
      },
      rollupOptions: {
        external: ['react', 'zod'],
      },
    },
  })

  // 4. 生成 catalog 静态产物（21 个基准页、mocks、精简楼层索引、素材清单、元信息）
  const pagesDir = path.join(ROOT, 'content/pages')
  const pageIds = fs
    .readdirSync(pagesDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(pagesDir, d.name, 'page.json')))
    .map((d) => d.name)
    .sort()

  const pagesMap: Record<string, Record<string, unknown>> = {}
  const pageTemplates: Array<{ id: string; title: string; category: string; frame: string }> = []
  for (const id of pageIds) {
    const cfg = JSON.parse(fs.readFileSync(path.join(pagesDir, id, 'page.json'), 'utf8')) as Record<string, unknown>
    pagesMap[id] = cfg
    const tpl = (cfg.template as { type?: string } | undefined)?.type ?? 'primary'
    pageTemplates.push({
      id,
      title: String(cfg.title ?? id),
      category: PAGE_CATEGORIES[id] ?? '其他',
      frame: tpl,
    })
  }

  const mocksDir = path.join(ROOT, 'content/mocks')
  const mocks: Record<string, unknown> = {}
  for (const file of fs.readdirSync(mocksDir).filter((f) => f.endsWith('.json')).sort()) {
    mocks[file.replace(/\.json$/, '')] = JSON.parse(fs.readFileSync(path.join(mocksDir, file), 'utf8'))
  }

  const rawBlocks = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'dist-manifest/blocks.json'), 'utf8'),
  ) as Array<{
    name: string
    label: string
    summary: string
    rules?: string | null
    source?: string
    slots?: string[]
    propsSchema: Record<string, unknown>
    variants?: Array<{ name: string; label: string; props: Record<string, unknown> }>
  }>

  const pageCountByBlock = countPagesPerBlock(pagesMap, rawBlocks)
  const readinessOf = (b: (typeof rawBlocks)[number]) => {
    const { ready, missing } = blockReadiness({ pageCount: pageCountByBlock[b.name] ?? 0, variantCount: (b.variants ?? []).length, rules: b.rules })
    return missing.length > 0 ? { ready, missing } : { ready }
  }
  const blocksIndex = rawBlocks.map((b) => ({
    name: b.name,
    label: b.label,
    summary: b.summary,
    slots: b.slots ?? ['content'],
    // 有几个基准页面用到它（0 = 还没有页面验证过）；只是事实计数，不是成熟度评级
    pageCount: pageCountByBlock[b.name] ?? 0,
    // agent 能不能放心直接用（三项事实条件，口径见 readiness.ts）；不满足时 missing 列出缺哪几项
    ...readinessOf(b),
    rules: sdkBlockRules(b),
    compactSchema: compactSchema(dropDefaultedRequired(b.propsSchema)),
    variants: (b.variants ?? []).map((v) => ({
      name: v.name,
      label: v.label,
      props: stripDataUris(v.props) as Record<string, unknown>,
    })),
  }))

  const provenance = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'content/assets/PROVENANCE.json'), 'utf8'),
  ) as Record<string, { subject: string | null }>

  const pagePkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'packages/page/package.json'), 'utf8')) as { version: string }
  const sdkVersion = process.env.SDK_VERSION?.trim() || pagePkg.version
  const meta = {
    dsVersion: sdkVersion,
    gitCommit: readGitCommit(),
    builtAt: new Date().toISOString(),
    pageCount: pageTemplates.length,
    blockCount: blocksIndex.length,
  }

  fs.writeFileSync(path.join(CATALOG, 'pages.json'), JSON.stringify(pagesMap), 'utf8')
  fs.writeFileSync(path.join(CATALOG, 'mocks.json'), JSON.stringify(mocks), 'utf8')
  fs.writeFileSync(path.join(CATALOG, 'blocks-index.json'), JSON.stringify(blocksIndex), 'utf8')
  fs.writeFileSync(path.join(CATALOG, 'assets-provenance.json'), JSON.stringify(provenance), 'utf8')
  fs.writeFileSync(path.join(CATALOG, 'meta.json'), JSON.stringify(meta, null, 2), 'utf8')

  fs.writeFileSync(
    path.join(CATALOG, 'index.mjs'),
    `import pages from './pages.json' with { type: 'json' }
import mocks from './mocks.json' with { type: 'json' }
import blocksIndex from './blocks-index.json' with { type: 'json' }
import assetsProvenance from './assets-provenance.json' with { type: 'json' }
import meta from './meta.json' with { type: 'json' }

export const PAGE_TEMPLATES = ${JSON.stringify(pageTemplates, null, 2)}
export const MOCKS = mocks
export const BLOCKS_INDEX = blocksIndex
export const ASSETS_PROVENANCE = assetsProvenance
export const SDK_META = meta

export function getBasePage(id) {
  const found = pages[id]
  if (!found) throw new Error(\`未知基准页面：\${id}\`)
  return structuredClone(found)
}

export function hasBasePage(id) {
  return Object.hasOwn(pages, id)
}
`,
    'utf8',
  )

  // 5. 类型声明文件（精简稳定接口）
  fs.writeFileSync(
    path.join(DIST, 'contracts.d.ts'),
    `import type { ZodType } from 'zod'
export type Json = null | boolean | number | string | Json[] | { [key: string]: Json }
export interface ContentSource { mocks: Record<string, unknown>; assetUrl: (path: string) => string | undefined }
export interface Issue { code: string; level: 'error' | 'warning'; path: string; message: string; hint?: string }
export interface BlockEntry { id: string; type: string; props?: Record<string, Json>; visible?: boolean | { $var: string }; on?: Record<string, unknown[]> }
export interface PageConfig {
  $schema?: string; id: string; title: string; dsVersion: string; source?: string;
  template: { type: string; props?: Record<string, Json>; on?: Record<string, unknown[]> };
  vars?: Record<string, Json>;
  slots: Record<string, BlockEntry[]>;
  overlays?: Record<string, { template: { type: string; props?: Record<string, Json>; on?: Record<string, unknown[]> }; slots: Record<string, BlockEntry[]> }>;
  defaultState?: string;
  states?: Record<string, { label: string; vars?: Record<string, Json>; patch?: Record<string, Record<string, Json>>; overlay?: string }>;
}
export interface BlockContract { name: string; label: string; slots: string[]; props: ZodType }
export interface ContractRegistry { blocks: Record<string, BlockContract>; templates: Record<string, { name: string; label: string; slots: string[]; props: ZodType }> }
export declare const contractRegistry: ContractRegistry
export declare const blockContracts: Record<string, BlockContract>
export declare const templateContracts: ContractRegistry['templates']
export declare const pageConfigSchema: ZodType<PageConfig>
export declare const blockEntrySchema: ZodType<BlockEntry>
export interface ValidatePageOptions { allowImageUrl?: (url: string) => boolean }
export declare function validatePage(config: unknown, registry: ContractRegistry, content: ContentSource, options?: ValidatePageOptions): Issue[]
export declare function resolveRefs(value: unknown, ctx: { content: ContentSource; vars: Record<string, unknown>; event?: Record<string, unknown> }): unknown
export declare function lookupMock(mocks: Record<string, unknown>, key: string): unknown
export declare function refOf(value: unknown): { kind: '$mock' | '$asset' | '$var' | '$event'; key: string } | null
export declare function applyState(config: PageConfig, state?: string): { vars: Record<string, unknown>; patch: Record<string, Record<string, unknown>>; overlay?: string }
export declare function applyPatch(props: Record<string, unknown> | undefined, patch: Record<string, unknown> | undefined): Record<string, unknown>
export declare function pointer(segments: readonly (string | number)[]): string
export declare function blockLabel(type: string): string
export declare function propPathLabel(type: string, prop: string): string
`,
    'utf8',
  )

  fs.writeFileSync(
    path.join(DIST, 'client.d.ts'),
    `import type { ReactElement, ReactNode } from 'react'
import type { ContentSource, Issue, PageConfig } from './contracts'
export interface Registry { blocks: Record<string, unknown>; templates: Record<string, unknown> }
export interface DeviceShellProps { children: ReactNode }
export interface PageViewProps {
  config: PageConfig
  registry: Registry
  content: ContentSource
  state?: string
  theme?: 'light' | 'dark'
  onIssue?: (issue: Issue) => void
  onNavigate?: (to: string) => void
}
export declare const registry: Registry
export declare function PageView(props: PageViewProps): ReactElement
export declare function DeviceShell(props: DeviceShellProps): ReactElement
export declare function showToast(text: string, options?: Record<string, unknown>): void
`,
    'utf8',
  )

  fs.writeFileSync(
    path.join(CATALOG, 'index.d.ts'),
    `import type { PageConfig } from '../contracts'
export interface PageTemplateMeta { id: string; title: string; category: string; frame: string }
export interface BlockIndexEntry {
  name: string; label: string; summary: string; slots: string[]; pageCount: number; ready: boolean; missing?: Array<'page' | 'variant' | 'whenToUse'>; rules: string;
  compactSchema: Record<string, unknown>;
  variants: Array<{ name: string; label: string; props: Record<string, unknown> }>;
}
export interface SdkMeta { dsVersion: string; gitCommit: string; builtAt: string; pageCount: number; blockCount: number }
export declare const PAGE_TEMPLATES: PageTemplateMeta[]
export declare const MOCKS: Record<string, unknown>
export declare const BLOCKS_INDEX: BlockIndexEntry[]
export declare const ASSETS_PROVENANCE: Record<string, { subject: string | null }>
export declare const SDK_META: SdkMeta
export declare function getBasePage(id: string): PageConfig
export declare function hasBasePage(id: string): boolean
`,
    'utf8',
  )

  // 6. 生成 dist-sdk/package.json 与 README.md
  fs.writeFileSync(
    path.join(OUT, 'package.json'),
    `${JSON.stringify(createSdkPackageJson(sdkVersion, { repositoryUrl: readRepositoryHttpUrl() }), null, 2)}\n`,
    'utf8',
  )
  fs.writeFileSync(path.join(OUT, 'README.md'), createSdkReadme(), 'utf8')

  console.log(`[build:sdk] built ${meta.pageCount} pages, ${meta.blockCount} blocks -> ${OUT}`)
}

await buildBundle()
