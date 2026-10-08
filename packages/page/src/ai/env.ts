/**
 * 读取 DeepSeek 配置（接手 T6，D-1 / 交接 §4.4）。
 *
 * 只挑 `DEEPSEEK_API_KEY`、`DEEPSEEK_MODEL`、`DEEPSEEK_BASE_URL` 三个键：先看进程环境，没有再看
 * `<root>/.env.local`（文件不存在返回空）。文件里的其它键（如 `FIGMA_TOKEN`）不读出、不返回。
 * 全程不打印；解析失败只说「无法解析」，不带出文件内容。
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseEnv } from 'node:util'

const LLM_ENV_KEYS = ['DEEPSEEK_API_KEY', 'DEEPSEEK_MODEL', 'DEEPSEEK_BASE_URL'] as const
type LlmEnvKey = (typeof LLM_ENV_KEYS)[number]
export type LlmEnv = Partial<Record<LlmEnvKey, string>>

export function loadLlmEnv(root: string, env: NodeJS.ProcessEnv = process.env): LlmEnv {
  const file = join(root, '.env.local')
  let fromFile: Record<string, string | undefined> = {}
  if (existsSync(file)) {
    try {
      fromFile = parseEnv(readFileSync(file, 'utf8')) as Record<string, string | undefined>
    } catch {
      throw new Error('.env.local 无法解析（内容不显示）')
    }
  }
  const result: LlmEnv = {}
  for (const key of LLM_ENV_KEYS) {
    const value = env[key] || fromFile[key]
    if (value) result[key] = value
  }
  return result
}
