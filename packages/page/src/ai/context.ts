import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { blockContracts, templateContracts } from '@ddmc-ds/blocks/contracts'
import type { ContractRegistry } from '../registry.js'
import { ACTION_NAMES } from '../schema.js'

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

export interface AIContext {
  templates: Record<string, AITemplateInfo>
  blocks: Record<string, AIBlockInfo>
  actions: AIActionInfo[]
}

const ACTION_DESCRIPTIONS: Record<string, { description: string; signature: string }> = {
  toast: {
    description: '弹出轻提示 Toast',
    signature: '{ action: "toast", text: string }',
  },
  navigate: {
    description: '页面路由跳转',
    signature: '{ action: "navigate", to: string }',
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

/** 仓库根目录定位（从当前文件向上 4 级：packages/page/src/ai/ -> repo root） */
const REPO_ROOT = fileURLToPath(new URL('../../../../', import.meta.url))

/**
 * 构建并提取 AI 生成页面所需的系统上下文。
 * 包含所有模板（Primary/Secondary/Sheet）、业务楼层（契约、插槽、事件、示例入参）、可用动作列表。
 * 若提供了 manifestDir 或仓库根目录下的 dist-manifest/blocks.json 存在，会自动融合 propsSchema。
 */
export function loadAIContext(manifestDir?: string): AIContext {
  const targetDir = manifestDir ?? join(REPO_ROOT, 'dist-manifest')
  const blocksJsonPath = join(targetDir, 'blocks.json')

  let manifestBlocks: Record<string, any> = {}
  if (existsSync(blocksJsonPath)) {
    try {
      const raw = JSON.parse(readFileSync(blocksJsonPath, 'utf8'))
      if (Array.isArray(raw)) {
        for (const item of raw) {
          if (item?.name) {
            manifestBlocks[item.name] = item
          }
        }
      }
    } catch {
      // 容错忽略格式错误，直接以 contracts 运行
    }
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
    }
  }

  // 3. 动作列表映射
  const actions: AIActionInfo[] = ACTION_NAMES.map((name) => ({
    action: name,
    description: ACTION_DESCRIPTIONS[name]?.description ?? name,
    signature: ACTION_DESCRIPTIONS[name]?.signature ?? `{ action: "${name}" }`,
  }))

  return {
    templates,
    blocks,
    actions,
  }
}
