// 设计变量清单读取入口（共享接口 E，阶段 2 任务 4 需求 4）：`loadTokenManifest()` 用 zod 校验
// packages/tokens/dist/tokens.json（共享接口 D）的结构，取代 tools/governance、tools/figma、
// packages/page/scripts、tools/token-lint、apps/docs 里各自实现的重复读取代码——此前每处都各自
// JSON.parse 一遍、各自声明一份 TokenEntry/TokenManifest 类型（字段时常悄悄不同步），格式错误
// 或清单缺失时报的错也不一致。本文件是唯一定义：其余各处一律从这里 import。
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { z } from './zod-zh.js'

// ── 共享接口 D：设计变量清单条目 ────────────────────────────────────
// 阶段 1 字段不变（path…themeKey）；阶段 2 新增 tier 里的 'app'、deprecated、modes。
// deprecated/modes 是任务 4 第二部分（弃用机制、模式结构，本次不做）的字段，这里先把形状定好、
// 声明成可选——本次构建脚本不会产出这两个字段，可选字段缺失时 zod 照常通过校验，后续接手弃用/
// 模式结构时可以直接复用这份类型与 schema，不需要再扩一次共享接口。
export interface ThemeKey {
  namespace: string
  key: string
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
}

export interface TokenManifest {
  version: 1
  generatedAt: string
  tokens: TokenEntry[]
}

// ── zod 校验：字段约束与阶段 1 起在 packages/tokens/test/build.test.ts、
// tools/token-lint/src/config.ts 里各自维护的校验保持一致，这里合并成唯一一份 ──────────────
const themeKeySchema = z.object({ namespace: z.string().min(1), key: z.string().min(1) })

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
