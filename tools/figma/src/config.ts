import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { readJsonFile } from './json-file.js'
import { z } from './zod-zh.js'

const sourceSchema = z.object({
  fileKey: z.string().min(1),
  label: z.string().min(1),
  role: z.enum(['library', 'pages']),
  /** 'all' 或页面节点 id 列表 */
  pages: z.union([z.literal('all'), z.array(z.string().min(1)).min(1)]),
  /** pages 为 'all' 时，页面名包含这些文字的跳过 */
  excludePages: z.array(z.string()).default([]),
})

export const censusConfigSchema = z.object({
  sources: z.array(sourceSchema).min(1),
  batchSize: z.number().int().min(1).max(50).default(8),
  minIntervalMs: z.number().int().min(0).default(6500),
  imageScale: z.number().min(0.01).max(4).default(1),
  maxImages: z.number().int().min(0).default(60),
  structure: z
    .object({
      minOccurrences: z.number().int().min(2).default(3),
      minNodes: z.number().int().min(2).default(3),
    })
    .default({ minOccurrences: 3, minNodes: 3 }),
})

export type CensusConfig = z.infer<typeof censusConfigSchema>
export type CensusSource = CensusConfig['sources'][number]

export function parseCensusConfig(data: unknown, source = '普查配置'): CensusConfig {
  const parsed = censusConfigSchema.safeParse(data)
  if (!parsed.success) throw new Error(`普查配置格式错误：${source}\n${z.prettifyError(parsed.error)}`)
  return parsed.data
}

export function loadCensusConfig(path: string): CensusConfig {
  return parseCensusConfig(readJsonFile(path, '普查配置'), path)
}

const TOKEN_HINT =
  '未找到 FIGMA_TOKEN。请在仓库根目录新建 .env.local，写入一行 FIGMA_TOKEN=你的个人访问令牌（需 Dev 或 Full 席位账号生成；该文件已被 git 忽略）。'

/** 读取令牌：优先环境变量 FIGMA_TOKEN，其次仓库根目录的 .env.local。令牌不打印、不写日志。 */
export function loadToken(root: string, env: NodeJS.ProcessEnv = process.env): string {
  const fromEnv = env.FIGMA_TOKEN?.trim()
  if (fromEnv) return fromEnv
  const file = join(root, '.env.local')
  if (existsSync(file)) {
    for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = /^\s*(?:export\s+)?FIGMA_TOKEN\s*=\s*(.*?)\s*$/.exec(line)
      if (!m) continue
      const quoted = /^(['"])([\s\S]*)\1$/.exec(m[1])
      // 未加引号时，去掉以「空白 + #」开头的行内注释；加了引号则原样保留引号内的内容
      const value = (quoted ? quoted[2] : m[1].replace(/\s+#.*$/, '')).trim()
      if (value) return value
    }
  }
  throw new Error(TOKEN_HINT)
}
