import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { blockContracts, templateContracts } from '@ddmc-ds/blocks/contracts'
import type { ContractRegistry } from '../registry.js'
import { ACTION_NAMES } from '../schema.js'
import { loadAssetCatalog, type AIAssetInfo } from './assets.js'

export type { AIAssetInfo }

export interface AIBlockEvent {
  name: string
  label: string
}

export interface AIBlockInfo {
  name: string
  label: string
  summary: string
  slots: string[]
  events: AIBlockEvent[]
  sampleProps: Record<string, unknown>
  propsSchema?: Record<string, unknown>
  /** rules.md 的使用规则摘要（来自 blocks.json 的 rules，见 `rulesExcerpt`）；清单缺失时为空字符串 */
  rulesExcerpt: string
}

/** ui/biz 组件（来自 components.json）：只用来让模型理解楼层由什么组成，页面配置里只能写楼层（接手 T6） */
export interface AIComponentInfo {
  name: string
  label: string
  layer: string
  summary: string
  rulesExcerpt: string
}

export interface AITemplateInfo {
  type: string
  name: string
  label: string
  summary: string
  slots: string[]
  events: AIBlockEvent[]
  sampleProps: Record<string, unknown>
}

export interface AIActionInfo {
  action: string
  description: string
  signature: string
}

/** 内容目录里真实存在的页面（`<contentDir>/pages/<id>/page.json`，接手整修 B）：navigate 优先写这些 id（P9） */
export interface AIPageInfo {
  id: string
  /** page.json 的 title；读不出来时为空字符串 */
  title: string
}

export interface AIContext {
  templates: Record<string, AITemplateInfo>
  blocks: Record<string, AIBlockInfo>
  /** components.json 里的全部 ui/biz 组件；清单缺失时为空数组 */
  components: AIComponentInfo[]
  actions: AIActionInfo[]
  /** 可用图片（`<contentDir>/assets/PROVENANCE.json`，接手 T15 修复）；没有该文件时为空数组 */
  assets: AIAssetInfo[]
  /** 可跳转的真实页面（`<contentDir>/pages/`，接手整修 B）；没有页面时为空数组 */
  pages: AIPageInfo[]
  /** 没读到的清单文件（如 `blocks.json`），生成时作为诊断提示「先运行 pnpm manifest」 */
  missingManifests?: string[]
}

/** 楼层使用规则摘要每节的字数上限（超系统提示词预算时按 prompt.ts 的压缩顺序第 ① 步调小） */
export const BLOCK_RULES_EXCERPT_LIMIT = 300
/** 组件使用规则摘要每节的字数上限 */
export const COMPONENT_RULES_EXCERPT_LIMIT = 200

/** 摘要优先取的两节（按这个顺序拼接） */
const RULES_SECTIONS = ['什么时候用', '常见误用'] as const
/** 兜底取「一级标题后第一段」时跳过的节：这是治理状态记录（接手 T3 加到每份 rules.md），不是使用规则 */
const NON_USAGE_SECTION = /^##\s*组件状态/
/** 兜底同样跳过 Markdown 表格段（以 `|` 开头）：多是 ddds/Figma 对照表，表头对模型没用（T6 复审 Minor-1）；表格前后的空行按段落切分自然跳过 */
const MARKDOWN_TABLE = /^\|/

function truncate(text: string, limit: number, source: string): string {
  return text.length <= limit ? text : `${text.slice(0, limit)}…（全文见 ${source}/rules.md）`
}

/** 按二级标题切节：返回 [标题, 正文][]；一级标题与第一个二级标题之间的内容标题记为空字符串 */
function splitSections(markdown: string): Array<[string, string]> {
  const sections: Array<[string, string]> = []
  let heading = ''
  let body: string[] = []
  for (const line of markdown.split('\n')) {
    if (/^#\s/.test(line)) continue
    if (/^##\s/.test(line)) {
      sections.push([heading, body.join('\n')])
      heading = line
      body = []
    } else {
      body.push(line)
    }
  }
  sections.push([heading, body.join('\n')])
  return sections
}

/**
 * rules.md 的使用规则摘要（接手 T6）：取「## 什么时候用」「## 常见误用」两节（各截到 `limit` 字，截断处加
 * 「…（全文见 <source>/rules.md）」）；两节都没有时，取一级标题后第一段（跳过「组件状态」节、各级标题与 Markdown 表格）的前 `limit` 字。
 */
export function rulesExcerpt(markdown: string | null | undefined, source: string, limit: number): string {
  if (!markdown) return ''
  const sections = splitSections(markdown)
  const parts: string[] = []
  for (const name of RULES_SECTIONS) {
    const found = sections.find(([heading]) => heading.replace(/^##\s*/, '').trim() === name)
    const text = found?.[1].trim()
    if (text) parts.push(`${name}：${truncate(text, limit, source)}`)
  }
  if (parts.length > 0) return parts.join('\n')
  for (const [heading, body] of sections) {
    if (NON_USAGE_SECTION.test(heading)) continue
    const paragraph = body
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .find((p) => p.length > 0 && !/^#/.test(p) && !MARKDOWN_TABLE.test(p))
    if (paragraph) return truncate(paragraph, limit, source)
  }
  return ''
}

interface ManifestItemLike {
  name?: string
  label?: string
  layer?: string
  summary?: string
  source?: string
  rules?: string | null
  propsSchema?: Record<string, unknown>
}

function readManifestArray(file: string): ManifestItemLike[] | undefined {
  if (!existsSync(file)) return undefined
  try {
    const raw = JSON.parse(readFileSync(file, 'utf8'))
    return Array.isArray(raw) ? (raw as ManifestItemLike[]) : undefined
  } catch {
    // 格式错误按「没读到」处理，由 missingManifests 提示重新生成
    return undefined
  }
}

const ACTION_DESCRIPTIONS: Record<string, { description: string; signature: string }> = {
  toast: {
    description: '弹出轻提示 Toast（只能伴随真实动作，见事件绑定规则）',
    signature: '{ action: "toast", text: string }',
  },
  navigate: {
    description: '页面路由跳转（to 写页面 id；一级页 tabChange 这类按载荷决定去向的事件可写 { "$event": "page" }）',
    signature: '{ action: "navigate", to: string | { $event: string } }',
  },
  set: {
    description: '为页面状态变量赋值',
    signature: '{ action: "set", var: string, value: any }',
  },
  increment: {
    description: '为数值型状态变量递增或递减',
    signature: '{ action: "increment", var: string, by?: number }',
  },
  toggle: {
    description: '为布尔型状态变量取反',
    signature: '{ action: "toggle", var: string }',
  },
  openOverlay: {
    description: '打开指定名称的浮层面板',
    signature: '{ action: "openOverlay", overlay: string }',
  },
  closeOverlay: {
    description: '关闭当前处于打开状态的浮层面板',
    signature: '{ action: "closeOverlay" }',
  },
  setState: {
    description: '切换到页面配置中声明的命名状态',
    signature: '{ action: "setState", state: string }',
  },
}

/** 读 `<contentDir>/pages/` 下每个含 page.json 的直接子目录（id 取目录名，与 check:pages 一致），按 id 排序 */
export function loadPageCatalog(contentDir: string): AIPageInfo[] {
  const pagesDir = join(contentDir, 'pages')
  if (!existsSync(pagesDir)) return []
  const out: AIPageInfo[] = []
  for (const entry of readdirSync(pagesDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const file = join(pagesDir, entry.name, 'page.json')
    if (!existsSync(file)) continue
    let title = ''
    try {
      const raw = JSON.parse(readFileSync(file, 'utf8')) as { title?: unknown }
      if (typeof raw.title === 'string') title = raw.title
    } catch {
      // 格式错误的 page.json 仍算一个页面（check:pages 会报 E_JSON），标题留空
    }
    out.push({ id: entry.name, title })
  }
  return out.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
}

/** 仓库根目录定位（从当前文件向上 4 级：packages/page/src/ai/ -> repo root） */
const REPO_ROOT = fileURLToPath(new URL('../../../../', import.meta.url))

/**
 * 构建并提取页面生成所需的系统上下文。
 * 包含所有模板（Primary/Secondary/Sheet）、业务楼层（契约、插槽、事件、示例入参）、可用动作列表；
 * 从 manifestDir（默认仓库根目录 dist-manifest/）读 blocks.json（参数定义 propsSchema、使用规则 rules）与
 * components.json（ui/biz 组件清单与使用规则）——评审 C1 第 2 条、总体方案 §6.4 第 2 条（接手 T6）；
 * 从 contentDir（默认仓库根目录 content/）读 assets/PROVENANCE.json 作为可用图片清单（接手 T15 修复），读 pages/ 作为可跳转页面清单（接手整修 B）。
 */
export function loadAIContext(manifestDir?: string, contentDir?: string): AIContext {
  const targetDir = manifestDir ?? join(REPO_ROOT, 'dist-manifest')
  const blocksManifest = readManifestArray(join(targetDir, 'blocks.json'))
  const componentsManifest = readManifestArray(join(targetDir, 'components.json'))
  const missingManifests = [
    ...(blocksManifest ? [] : ['blocks.json']),
    ...(componentsManifest ? [] : ['components.json']),
  ]

  const manifestBlocks: Record<string, ManifestItemLike> = {}
  for (const item of blocksManifest ?? []) {
    if (item?.name) manifestBlocks[item.name] = item
  }

  // 1. 骨架模板映射
  const templates: Record<string, AITemplateInfo> = {
    primary: {
      type: 'primary',
      name: templateContracts.primary.name,
      label: templateContracts.primary.label,
      summary: templateContracts.primary.summary,
      slots: [...templateContracts.primary.slots],
      events: (templateContracts.primary.events ?? []).map((e) => ({ name: e.name, label: e.label })),
      sampleProps: templateContracts.primary.variants?.[0]?.props ?? { activeTab: 'home' },
    },
    secondary: {
      type: 'secondary',
      name: templateContracts.secondary.name,
      label: templateContracts.secondary.label,
      summary: templateContracts.secondary.summary,
      slots: [...templateContracts.secondary.slots],
      events: (templateContracts.secondary.events ?? []).map((e) => ({ name: e.name, label: e.label })),
      sampleProps: templateContracts.secondary.variants?.[0]?.props ?? {
        header: 'standard',
        title: '页面标题',
        showCart: false,
        showShare: false,
      },
    },
    sheet: {
      type: 'sheet',
      name: templateContracts.sheet.name,
      label: templateContracts.sheet.label,
      summary: templateContracts.sheet.summary,
      slots: [...templateContracts.sheet.slots],
      events: (templateContracts.sheet.events ?? []).map((e) => ({ name: e.name, label: e.label })),
      sampleProps: templateContracts.sheet.variants?.[0]?.props ?? { title: '面板', height: 'max85' },
    },
  }

  // 2. 业务楼层映射
  const blocks: Record<string, AIBlockInfo> = {}
  for (const [key, contract] of Object.entries(blockContracts)) {
    const manifestItem = manifestBlocks[contract.name]
    blocks[key] = {
      name: contract.name,
      label: contract.label,
      summary: contract.summary,
      slots: [...(contract.slots ?? ['content'])],
      events: (contract.events ?? []).map((e) => ({ name: e.name, label: e.label })),
      sampleProps: contract.variants?.[0]?.props ?? {},
      propsSchema: manifestItem?.propsSchema,
      rulesExcerpt: rulesExcerpt(manifestItem?.rules, manifestItem?.source ?? contract.source, BLOCK_RULES_EXCERPT_LIMIT),
    }
  }

  // 3. ui/biz 组件清单（components.json；只用来理解楼层）
  const components: AIComponentInfo[] = (componentsManifest ?? [])
    .filter((item) => typeof item?.name === 'string')
    .map((item) => ({
      name: item.name!,
      label: item.label ?? '',
      layer: item.layer ?? '',
      summary: item.summary ?? '',
      rulesExcerpt: rulesExcerpt(item.rules, item.source ?? '', COMPONENT_RULES_EXCERPT_LIMIT),
    }))

  // 4. 动作列表映射
  const actions: AIActionInfo[] = ACTION_NAMES.map((name) => ({
    action: name,
    description: ACTION_DESCRIPTIONS[name]?.description ?? name,
    signature: ACTION_DESCRIPTIONS[name]?.signature ?? `{ action: "${name}" }`,
  }))

  // 5. 可用图片清单（接手 T15 修复：不给清单时模型会编造资源名）
  const resolvedContentDir = contentDir ?? join(REPO_ROOT, 'content')
  const assets = loadAssetCatalog(resolvedContentDir)

  // 6. 可跳转的真实页面（接手整修 B，P9：navigate.to 优先写 content/pages/ 下存在的页面 id）
  const pages = loadPageCatalog(resolvedContentDir)

  return {
    templates,
    blocks,
    components,
    actions,
    assets,
    pages,
    ...(missingManifests.length > 0 ? { missingManifests } : {}),
  }
}
