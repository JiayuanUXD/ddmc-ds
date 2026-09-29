// 环境变量大模型调用器（阶段 4–5 修复波 Track 6，评审 C1 第 1 条 / 交接 §4.4 密钥安全）：
// 这里全部用注入的 fetch 替身，不产生任何真实网络请求。
import { describe, expect, it } from 'vitest'
import { buildRequestBody, createEnvLLMCaller, extractModelText, resolveEnvLLM, safeErrorMessage } from '../src/ai/llm.js'

const SECRET = 'sk-super-secret-1234567890'

describe('大模型配置：只按环境变量探测，不选厂商', () => {
  it('什么都没有配置时返回 undefined（调用方据此走离线兜底并明确提示）', () => {
    expect(resolveEnvLLM({})).toBeUndefined()
  })

  it('通用配置 DDMC_LLM_* 优先级最高，可指向任意 OpenAI 兼容端点', () => {
    const config = resolveEnvLLM({
      DDMC_LLM_API_KEY: SECRET,
      DDMC_LLM_BASE_URL: 'https://gateway.example.com/v1/',
      DDMC_LLM_MODEL: 'my-model',
      OPENAI_API_KEY: 'sk-other-0000000000',
    })
    expect(config?.baseUrl).toBe('https://gateway.example.com/v1')
    expect(config?.model).toBe('my-model')
    expect(config?.protocol).toBe('openai')
  })

  it('Anthropic 走独立协议，其余厂商走 OpenAI 兼容协议', () => {
    expect(resolveEnvLLM({ ANTHROPIC_API_KEY: SECRET })?.protocol).toBe('anthropic')
    expect(resolveEnvLLM({ DEEPSEEK_API_KEY: SECRET })).toMatchObject({ protocol: 'openai', baseUrl: 'https://api.deepseek.com/v1' })
    expect(resolveEnvLLM({ OPENAI_API_KEY: SECRET })).toMatchObject({ protocol: 'openai', baseUrl: 'https://api.openai.com/v1' })
  })

  it('用于日志的 label 里只有厂商与模型名，不含密钥', () => {
    for (const config of [
      resolveEnvLLM({ DDMC_LLM_API_KEY: SECRET, DDMC_LLM_MODEL: 'm' }),
      resolveEnvLLM({ ANTHROPIC_API_KEY: SECRET }),
      resolveEnvLLM({ DEEPSEEK_API_KEY: SECRET }),
      resolveEnvLLM({ OPENAI_API_KEY: SECRET }),
    ]) {
      expect(config?.label).toBeTruthy()
      expect(config?.label).not.toContain(SECRET)
      expect(config?.label).not.toContain('sk-')
    }
  })
})

describe('大模型响应解析', () => {
  it('OpenAI 兼容结构', () => {
    expect(extractModelText('openai', { choices: [{ message: { content: 'hi' } }] })).toBe('hi')
  })

  it('Anthropic 结构（拼接多个 text 片段）', () => {
    expect(extractModelText('anthropic', { content: [{ type: 'text', text: 'a' }, { type: 'text', text: 'b' }] })).toBe('ab')
  })

  it('内容为空时抛错', () => {
    expect(() => extractModelText('openai', { choices: [] })).toThrow(/没有文本内容/)
  })
})

describe('请求体与密钥安全', () => {
  const config = resolveEnvLLM({ OPENAI_API_KEY: SECRET })!

  it('请求体里带 system/user 两条消息与模型名', () => {
    const body = JSON.parse(buildRequestBody(config, 'sys', 'usr')) as { model: string; messages: { role: string; content: string }[] }
    expect(body.model).toBe(config.model)
    expect(body.messages.map((m) => m.role)).toEqual(['system', 'user'])
  })

  it('HTTP 失败时错误信息里不出现密钥（交接 §4.4：不打印、不写日志）', async () => {
    const caller = createEnvLLMCaller(config, async () => ({
      ok: false,
      status: 401,
      text: async () => `{"error":"invalid api key: ${SECRET}"}`,
    }))
    await expect(caller('sys', 'usr')).rejects.toThrow(/\*\*\*/)
    await caller('sys', 'usr').catch((error: Error) => {
      expect(error.message).not.toContain(SECRET)
      expect(error.message).toContain('HTTP 401')
    })
  })

  it('网络异常时错误信息里也不出现密钥，且带上厂商:模型 标识', async () => {
    const caller = createEnvLLMCaller(config, async () => {
      throw new Error(`connect ECONNREFUSED ${SECRET}`)
    })
    await caller('sys', 'usr').catch((error: Error) => {
      expect(error.message).not.toContain(SECRET)
      expect(error.message).toContain(config.label)
    })
  })

  it('safeErrorMessage 兜底处理 sk- 片段与 Bearer 头', () => {
    expect(safeErrorMessage('Bearer abcdefghijklmn')).not.toContain('abcdefghijklmn')
    expect(safeErrorMessage('key=sk-abcdefghijkl')).not.toContain('sk-abcdefghijkl')
  })

  it('成功响应返回模型文本', async () => {
    const caller = createEnvLLMCaller(config, async () => ({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ choices: [{ message: { content: '{"ok":true}' } }] }),
    }))
    expect(await caller('sys', 'usr')).toBe('{"ok":true}')
  })
})
