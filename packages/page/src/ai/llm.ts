/**
 * DeepSeek 调用器（接手 T6；D-1：设计负责人 2026-09-30 决定 AI 生成只接 DeepSeek）。
 *
 * 1. **只认 DeepSeek**：只读 `DEEPSEEK_API_KEY`（必需）、`DEEPSEEK_MODEL`（必需）、`DEEPSEEK_BASE_URL`（可选）。
 *    环境里有其它厂商的密钥也一律不启用（交接 §4.4、计划 G12）。
 * 2. **不写死模型名**：模型名由设计负责人给（D-1）。有密钥没模型名时返回 `invalid`，命令行报「配置错误」退出 1，
 *    不悄悄用某个默认模型。默认端点 `https://api.deepseek.com/v1` 是厂商官方地址，不是模型偏好。
 * 3. **密钥只从环境变量或仓库根目录 .env.local 读**（见 `env.ts`）：不打印、不写日志、不落盘；报错里出现密钥时
 *    一律替换成 `***`（`safeErrorMessage`）；用于日志的 `label` 只有 `deepseek:<模型名>`。
 *
 * 协议是 OpenAI 兼容的 `POST ${baseUrl}/chat/completions`。
 */

/** 大模型调用器：给系统提示词与用户提示词，返回模型输出的原始文本。 */
export type LLMCaller = (systemPrompt: string, userPrompt: string) => Promise<string>

export interface DeepSeekConfig {
  /** 用于日志的标识 `deepseek:<模型名>`；**不含密钥** */
  label: string
  apiKey: string
  baseUrl: string
  model: string
}

export type LLMConfigResult =
  /** 没有 DEEPSEEK_API_KEY → 离线兜底 */
  | { kind: 'none' }
  /** 有密钥但缺 DEEPSEEK_MODEL 等 → 命令行报错退出 1；message 不含密钥 */
  | { kind: 'invalid'; message: string }
  | { kind: 'ready'; config: DeepSeekConfig }

/** 配置不完整（有密钥、缺模型名）时由生成管道抛出，命令行据此输出「[配置错误]」并返回 1。 */
export class LLMConfigError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'LLMConfigError'
  }
}

const DEEPSEEK_OFFICIAL_BASE_URL = 'https://api.deepseek.com/v1'

/** 去掉行尾多余的 `/`，保证与 `/chat/completions` 拼起来不会出现 `//`。 */
function trimSlash(url: string): string {
  return url.replace(/\/+$/, '')
}

function present(value: string | undefined): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

export function resolveDeepSeekConfig(env: Record<string, string | undefined>): LLMConfigResult {
  const apiKey = env.DEEPSEEK_API_KEY
  if (!present(apiKey)) return { kind: 'none' }
  const model = env.DEEPSEEK_MODEL
  if (!present(model)) {
    return {
      kind: 'invalid',
      message: '已找到 DEEPSEEK_API_KEY，但没有 DEEPSEEK_MODEL；请在环境变量或仓库根目录 .env.local 里写明模型名（不提供默认模型）',
    }
  }
  const trimmedModel = model.trim()
  return {
    kind: 'ready',
    config: {
      label: `deepseek:${trimmedModel}`,
      apiKey: apiKey.trim(),
      baseUrl: trimSlash(present(env.DEEPSEEK_BASE_URL) ? env.DEEPSEEK_BASE_URL.trim() : DEEPSEEK_OFFICIAL_BASE_URL),
      model: trimmedModel,
    },
  }
}

/**
 * 把错误信息里的密钥替换掉再往外传：任何一层都不允许把密钥写进日志或异常消息。
 * 除了配置里的真实密钥，还兜底匹配常见的 `sk-...` / `Bearer ...` 片段。
 */
export function safeErrorMessage(error: unknown, apiKey?: string): string {
  let message = error instanceof Error ? error.message : String(error)
  if (apiKey && apiKey.length > 0) {
    message = message.split(apiKey).join('***')
  }
  message = message.replace(/\b(sk-[A-Za-z0-9_-]{8,})/g, '***').replace(/(Bearer\s+)[A-Za-z0-9._-]{8,}/g, '$1***')
  return message
}

export interface FetchLike {
  (input: string, init?: { method?: string; headers?: Record<string, string>; body?: string }): Promise<{
    ok: boolean
    status: number
    text: () => Promise<string>
  }>
}

/** 解析 OpenAI 兼容响应体，取出 `choices[0].message.content`。导出供测试直接验证。 */
export function extractModelText(payload: unknown): string {
  const choices = (payload as { choices?: { message?: { content?: unknown } }[] })?.choices
  const content = choices?.[0]?.message?.content
  if (typeof content !== 'string' || content.length === 0) {
    throw new Error('大模型响应里没有文本内容（choices[0].message.content 为空）')
  }
  return content
}

/**
 * 构造真正会发网络请求的调用器。`fetchImpl` 可注入（测试用替身），默认用全局 `fetch`。
 * 失败时抛出的错误已经过 `safeErrorMessage`，密钥不会出现在消息里。
 */
export function createDeepSeekCaller(config: DeepSeekConfig, fetchImpl: FetchLike = fetch as unknown as FetchLike): LLMCaller {
  return async (systemPrompt: string, userPrompt: string) => {
    const body = JSON.stringify({
      model: config.model,
      temperature: 0.2,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    })

    let response: Awaited<ReturnType<FetchLike>>
    try {
      response = await fetchImpl(`${config.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${config.apiKey}` },
        body,
      })
    } catch (error) {
      throw new Error(`调用大模型失败（${config.label}）：${safeErrorMessage(error, config.apiKey)}`)
    }

    const text = await response.text()
    if (!response.ok) {
      throw new Error(`调用大模型失败（${config.label}，HTTP ${response.status}）：${safeErrorMessage(text.slice(0, 500), config.apiKey)}`)
    }

    let payload: unknown
    try {
      payload = JSON.parse(text)
    } catch {
      throw new Error(`大模型响应不是合法 JSON（${config.label}）：${safeErrorMessage(text.slice(0, 200), config.apiKey)}`)
    }
    return extractModelText(payload)
  }
}
