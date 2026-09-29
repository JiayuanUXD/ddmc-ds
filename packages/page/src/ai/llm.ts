/**
 * 环境变量驱动的大模型调用器（阶段 4–5 修复波 Track 6，评审 C1 第 1 条）。
 *
 * 评审 C1：此前的"AI 生成"完全没有大模型调用——`llmCaller` 是可选参数，命令行从来不传，
 * 实际跑的是关键词匹配 + 写死页面。这里补上真实的调用链路，同时守住两条边界：
 *
 * 1. **不选厂商**（D-1 尚未决定）：只按"环境变量里配了谁的密钥"来探测，探测顺序固定、可预期，
 *    不在代码里表达任何一个厂商的偏好；支持任意 OpenAI 兼容端点（`DDMC_LLM_BASE_URL`），
 *    也支持 Anthropic Messages 协议。
 * 2. **密钥只从环境变量读**（交接 §4.4）：不打印、不写日志、不落盘；报错信息里出现密钥时
 *    一律替换成 `***`（`safeErrorMessage`）。
 */

/** 大模型调用器：给系统提示词与用户提示词，返回模型输出的原始文本。 */
export type LLMCaller = (systemPrompt: string, userPrompt: string) => Promise<string>

export interface EnvLLMConfig {
  /** 用于日志的标识，如 `openai:gpt-4o-mini`；**不含密钥** */
  label: string
  apiKey: string
  /** 调用协议：`openai`（/chat/completions）或 `anthropic`（/v1/messages） */
  protocol: 'openai' | 'anthropic'
  baseUrl: string
  model: string
}

const DEFAULT_OPENAI_BASE_URL = 'https://api.openai.com/v1'
const DEFAULT_OPENAI_MODEL = 'gpt-4o-mini'
const DEFAULT_ANTHROPIC_BASE_URL = 'https://api.anthropic.com'
const DEFAULT_ANTHROPIC_MODEL = 'claude-3-5-sonnet-latest'
const DEFAULT_DEEPSEEK_BASE_URL = 'https://api.deepseek.com/v1'
const DEFAULT_DEEPSEEK_MODEL = 'deepseek-chat'

/** 去掉行尾多余的 `/`，保证与 `/chat/completions` 拼起来不会出现 `//`。 */
function trimSlash(url: string): string {
  return url.replace(/\/+$/, '')
}

/**
 * 从环境变量解析大模型配置。顺序固定（先读通用的 `DDMC_LLM_*`，再按字母序探测各家密钥），
 * 返回 `undefined` 表示"没有配置任何大模型"——调用方必须明确提示走离线兜底（C1 第 5 条）。
 */
export function resolveEnvLLM(env: NodeJS.ProcessEnv = process.env): EnvLLMConfig | undefined {
  // 1. 通用配置：显式指定 baseUrl/model 的写法（可以指向任意 OpenAI 兼容网关）
  if (env.DDMC_LLM_API_KEY) {
    const baseUrl = trimSlash(env.DDMC_LLM_BASE_URL ?? DEFAULT_OPENAI_BASE_URL)
    const model = env.DDMC_LLM_MODEL ?? DEFAULT_OPENAI_MODEL
    return {
      label: `custom:${model}`,
      apiKey: env.DDMC_LLM_API_KEY,
      protocol: env.DDMC_LLM_PROTOCOL === 'anthropic' ? 'anthropic' : 'openai',
      baseUrl,
      model,
    }
  }

  // 2. Anthropic（Anthropic 与 OpenAI 的请求/响应结构不同，走独立协议分支）
  if (env.ANTHROPIC_API_KEY) {
    const model = env.ANTHROPIC_MODEL ?? DEFAULT_ANTHROPIC_MODEL
    return {
      label: `anthropic:${model}`,
      apiKey: env.ANTHROPIC_API_KEY,
      protocol: 'anthropic',
      baseUrl: trimSlash(env.ANTHROPIC_BASE_URL ?? DEFAULT_ANTHROPIC_BASE_URL),
      model,
    }
  }

  // 3. DeepSeek
  if (env.DEEPSEEK_API_KEY) {
    const model = env.DEEPSEEK_MODEL ?? DEFAULT_DEEPSEEK_MODEL
    return {
      label: `deepseek:${model}`,
      apiKey: env.DEEPSEEK_API_KEY,
      protocol: 'openai',
      baseUrl: trimSlash(env.DEEPSEEK_BASE_URL ?? DEFAULT_DEEPSEEK_BASE_URL),
      model,
    }
  }

  // 4. OpenAI
  if (env.OPENAI_API_KEY) {
    const model = env.OPENAI_MODEL ?? DEFAULT_OPENAI_MODEL
    return {
      label: `openai:${model}`,
      apiKey: env.OPENAI_API_KEY,
      protocol: 'openai',
      baseUrl: trimSlash(env.OPENAI_BASE_URL ?? DEFAULT_OPENAI_BASE_URL),
      model,
    }
  }

  return undefined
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

interface FetchLike {
  (input: string, init?: { method?: string; headers?: Record<string, string>; body?: string }): Promise<{
    ok: boolean
    status: number
    text: () => Promise<string>
    json?: () => Promise<unknown>
  }>
}

/** 解析 OpenAI 兼容 / Anthropic 两种响应体，取出文本内容。导出供测试直接验证。 */
export function extractModelText(protocol: 'openai' | 'anthropic', payload: unknown): string {
  if (protocol === 'anthropic') {
    const content = (payload as { content?: { type?: string; text?: string }[] })?.content
    const text = (content ?? []).filter((part) => part?.type === 'text' && typeof part.text === 'string').map((part) => part.text).join('')
    if (!text) throw new Error('大模型响应里没有文本内容（content[].text 为空）')
    return text
  }
  const choices = (payload as { choices?: { message?: { content?: unknown } }[] })?.choices
  const content = choices?.[0]?.message?.content
  if (typeof content !== 'string' || content.length === 0) {
    throw new Error('大模型响应里没有文本内容（choices[0].message.content 为空）')
  }
  return content
}

/** 请求体构造（导出供测试断言"事件名/参数种子没有写死在请求里"，也便于离线检查协议形状）。 */
export function buildRequestBody(config: EnvLLMConfig, systemPrompt: string, userPrompt: string): string {
  if (config.protocol === 'anthropic') {
    return JSON.stringify({
      model: config.model,
      max_tokens: 4096,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    })
  }
  return JSON.stringify({
    model: config.model,
    temperature: 0.2,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
  })
}

/**
 * 构造真正会发网络请求的调用器。`fetchImpl` 可注入（测试用替身），默认用全局 `fetch`。
 * 失败时抛出的错误已经过 `safeErrorMessage`，密钥不会出现在消息里。
 */
export function createEnvLLMCaller(config: EnvLLMConfig, fetchImpl: FetchLike = fetch as unknown as FetchLike): LLMCaller {
  return async (systemPrompt: string, userPrompt: string) => {
    const url = config.protocol === 'anthropic' ? `${config.baseUrl}/v1/messages` : `${config.baseUrl}/chat/completions`
    const headers: Record<string, string> = { 'content-type': 'application/json' }
    if (config.protocol === 'anthropic') {
      headers['x-api-key'] = config.apiKey
      headers['anthropic-version'] = '2023-06-01'
    } else {
      headers.authorization = `Bearer ${config.apiKey}`
    }

    let response: Awaited<ReturnType<FetchLike>>
    try {
      response = await fetchImpl(url, { method: 'POST', headers, body: buildRequestBody(config, systemPrompt, userPrompt) })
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
    return extractModelText(config.protocol, payload)
  }
}
