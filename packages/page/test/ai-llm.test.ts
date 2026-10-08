// DeepSeek 调用器（接手 T6，D-1：设计负责人 2026-09-30 决定 AI 生成只接 DeepSeek；交接 §4.4 密钥安全）。
// 全部用假密钥与注入的 fetch 替身，不产生任何真实网络请求。
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { createDeepSeekCaller, extractModelText, resolveDeepSeekConfig, safeErrorMessage, type DeepSeekConfig } from '../src/ai/llm.js'

const FAKE_KEY = 'sk-test-not-a-real-key'

function readyConfig(env: Record<string, string | undefined>): DeepSeekConfig {
  const r = resolveDeepSeekConfig(env)
  if (r.kind !== 'ready') throw new Error(`期望 ready，实际 ${r.kind}`)
  return r.config
}

describe('DeepSeek 配置：只认 DEEPSEEK_*（D-1）', () => {
  it('什么都没配 → none', () => expect(resolveDeepSeekConfig({})).toEqual({ kind: 'none' }))

  it('其它厂商的密钥一律不启用（D-1）', () => {
    expect(resolveDeepSeekConfig({ OPENAI_API_KEY: FAKE_KEY, ANTHROPIC_API_KEY: FAKE_KEY, DDMC_LLM_API_KEY: FAKE_KEY })).toEqual({ kind: 'none' })
  })

  it('有密钥没模型名 → invalid，提示 DEEPSEEK_MODEL，且不含密钥（不写死默认模型）', () => {
    const r = resolveDeepSeekConfig({ DEEPSEEK_API_KEY: FAKE_KEY })
    expect(r.kind).toBe('invalid')
    if (r.kind === 'invalid') {
      expect(r.message).toContain('DEEPSEEK_MODEL')
      expect(r.message).not.toContain(FAKE_KEY)
    }
  })

  it('密钥 + 模型名 → ready；默认端点 https://api.deepseek.com/v1，可用 DEEPSEEK_BASE_URL 覆盖（去掉末尾斜杠）', () => {
    expect(resolveDeepSeekConfig({ DEEPSEEK_API_KEY: FAKE_KEY, DEEPSEEK_MODEL: 'm1' })).toEqual({
      kind: 'ready',
      config: { label: 'deepseek:m1', apiKey: FAKE_KEY, baseUrl: 'https://api.deepseek.com/v1', model: 'm1' },
    })
    expect(readyConfig({ DEEPSEEK_API_KEY: FAKE_KEY, DEEPSEEK_MODEL: 'm1', DEEPSEEK_BASE_URL: 'https://proxy.example.com/v1//' }).baseUrl).toBe(
      'https://proxy.example.com/v1',
    )
  })

  it('label 只有厂商与模型名', () => {
    const { label } = readyConfig({ DEEPSEEK_API_KEY: FAKE_KEY, DEEPSEEK_MODEL: 'm1' })
    expect(label).toBe('deepseek:m1')
    expect(label).not.toContain(FAKE_KEY)
  })

  it('源码里没有写死任何模型名', () => {
    const src = readFileSync(fileURLToPath(new URL('../src/ai/llm.ts', import.meta.url)), 'utf8')
    expect(src).not.toMatch(/deepseek-chat|deepseek-reasoner|gpt-|claude-/)
  })
})

describe('DeepSeek 调用（注入 fetch 替身）', () => {
  const config = readyConfig({ DEEPSEEK_API_KEY: FAKE_KEY, DEEPSEEK_MODEL: 'm1' })

  it('请求发往 `${baseUrl}/chat/completions`，Bearer 头，model 取配置', async () => {
    const calls: { url: string; init?: { method?: string; headers?: Record<string, string>; body?: string } }[] = []
    const caller = createDeepSeekCaller(config, async (url, init) => {
      calls.push({ url, init })
      return { ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: '{"ok":true}' } }] }) }
    })
    expect(await caller('sys', 'usr')).toBe('{"ok":true}')
    expect(calls).toHaveLength(1)
    expect(calls[0]!.url).toBe('https://api.deepseek.com/v1/chat/completions')
    expect(calls[0]!.init?.method).toBe('POST')
    expect(calls[0]!.init?.headers?.authorization).toBe(`Bearer ${FAKE_KEY}`)
    const body = JSON.parse(calls[0]!.init!.body!) as { model: string; messages: { role: string; content: string }[] }
    expect(body.model).toBe('m1')
    expect(body.messages).toEqual([
      { role: 'system', content: 'sys' },
      { role: 'user', content: 'usr' },
    ])
  })

  it('HTTP 失败与网络异常的报错里都不出现密钥', async () => {
    const httpFail = createDeepSeekCaller(config, async () => ({
      ok: false,
      status: 401,
      text: async () => `{"error":"invalid api key: ${FAKE_KEY}"}`,
    }))
    const httpError = await httpFail('sys', 'usr').then(
      () => undefined,
      (e: Error) => e,
    )
    expect(httpError).toBeInstanceOf(Error)
    expect(httpError!.message).toContain('HTTP 401')
    expect(httpError!.message).toContain('deepseek:m1')
    expect(httpError!.message).not.toContain(FAKE_KEY)

    const netFail = createDeepSeekCaller(config, async () => {
      throw new Error(`connect ECONNREFUSED Authorization: Bearer ${FAKE_KEY}`)
    })
    const netError = await netFail('sys', 'usr').then(
      () => undefined,
      (e: Error) => e,
    )
    expect(netError).toBeInstanceOf(Error)
    expect(netError!.message).toContain('deepseek:m1')
    expect(netError!.message).not.toContain(FAKE_KEY)
  })
})

describe('响应解析与报错脱敏', () => {
  it('OpenAI 兼容结构取 choices[0].message.content', () => {
    expect(extractModelText({ choices: [{ message: { content: 'hi' } }] })).toBe('hi')
  })

  it('内容为空时抛错', () => {
    expect(() => extractModelText({ choices: [] })).toThrow(/没有文本内容/)
  })

  it('密钥不以 sk- 开头时，按真实密钥值替换那一层同样把它去掉（T6 复审 Minor-3）', () => {
    // 不带 sk- 前缀、也不跟在 Bearer 后面：兜底正则匹配不到，只有「按 apiKey 原值替换」能去掉它
    const plainKey = 'plainFakeKey0123456789abcdef'
    expect(safeErrorMessage(new Error(`upstream said: key ${plainKey} is invalid`), plainKey)).not.toContain(plainKey)
    expect(safeErrorMessage(`x-api-key=${plainKey}`, plainKey)).toBe('x-api-key=***')
  })

  it('不带 sk- 前缀的密钥：HTTP 失败的报错里也不出现', async () => {
    const plainKey = 'plainFakeKey0123456789abcdef'
    const caller = createDeepSeekCaller(readyConfig({ DEEPSEEK_API_KEY: plainKey, DEEPSEEK_MODEL: 'm1' }), async () => ({
      ok: false,
      status: 401,
      text: async () => `{"error":"invalid api key: ${plainKey}"}`,
    }))
    let message = ''
    try {
      await caller('sys', 'usr')
    } catch (e) {
      message = (e as Error).message
    }
    expect(message.length).toBeGreaterThan(0)
    expect(message).not.toContain(plainKey)
  })

  it('safeErrorMessage 兜底处理 sk- 片段与 Bearer 头', () => {
    expect(safeErrorMessage('Bearer abcdefghijklmn')).not.toContain('abcdefghijklmn')
    expect(safeErrorMessage('key=sk-abcdefghijkl')).not.toContain('sk-abcdefghijkl')
  })
})
