// .env.local 读取（接手 T6，D-1 / 交接 §4.4）：只挑 DeepSeek 的三个键，不碰 FIGMA_TOKEN 等其它键，
// 进程环境优先，加载过程不打印任何东西。全部在 mkdtempSync 临时目录里用假值，测试结束删除。
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadLlmEnv } from '../src/ai/env.js'

const FAKE_KEY = 'sk-test-not-a-real-key'
// 拼接写法：值是计划指定的假 Figma 令牌（figd 前缀加 fake_for_test），拆开写只为不让提交前的密钥扫描（P6）把夹具误报成真令牌
const FAKE_FIGMA = ['figd', 'fake_for_test'].join('_')

const created: string[] = []
function tmpRoot(withEnvFile: boolean): string {
  const dir = mkdtempSync(join(tmpdir(), 'ddmc-ai-env-'))
  created.push(dir)
  if (withEnvFile) {
    writeFileSync(join(dir, '.env.local'), `DEEPSEEK_API_KEY=${FAKE_KEY}\nDEEPSEEK_MODEL=m1\nFIGMA_TOKEN=${FAKE_FIGMA}\n`, 'utf8')
  }
  return dir
}

afterEach(() => {
  vi.restoreAllMocks()
  for (const dir of created.splice(0)) rmSync(dir, { recursive: true, force: true })
})

describe('loadLlmEnv', () => {
  it('只返回 DeepSeek 的键，不含 FIGMA_TOKEN', () => {
    const env = loadLlmEnv(tmpRoot(true), {})
    expect(env).toEqual({ DEEPSEEK_API_KEY: FAKE_KEY, DEEPSEEK_MODEL: 'm1' })
    expect(JSON.stringify(env)).not.toContain(FAKE_FIGMA)
    expect(Object.keys(env)).not.toContain('FIGMA_TOKEN')
  })

  it('进程环境优先于文件', () => {
    const env = loadLlmEnv(tmpRoot(true), { DEEPSEEK_MODEL: 'from-process', DEEPSEEK_BASE_URL: 'https://proxy.example.com/v1' })
    expect(env).toEqual({ DEEPSEEK_API_KEY: FAKE_KEY, DEEPSEEK_MODEL: 'from-process', DEEPSEEK_BASE_URL: 'https://proxy.example.com/v1' })
  })

  it('进程环境里的其它键也不带出来', () => {
    expect(loadLlmEnv(tmpRoot(false), { FIGMA_TOKEN: FAKE_FIGMA, OPENAI_API_KEY: FAKE_KEY })).toEqual({})
  })

  it('没有 .env.local 返回 {}', () => {
    expect(loadLlmEnv(tmpRoot(false), {})).toEqual({})
  })

  it('加载过程中 console.log/error 零调用', () => {
    const log = vi.spyOn(console, 'log')
    const error = vi.spyOn(console, 'error')
    const warn = vi.spyOn(console, 'warn')
    loadLlmEnv(tmpRoot(true), {})
    loadLlmEnv(tmpRoot(false), {})
    expect(log).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
  })
})
