import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { contracts, searchFieldContract, searchSuggestionItemContract } from '../src/contracts.js'

describe('本轮普通商品搜索提交范围', () => {
  it('公开契约仅包含普通搜索能力，排除专用输入和菜谱搜索', () => {
    for (const name of ['AiPromptInput', 'AiKeyword', 'AiScrollToLatest']) {
      expect(contracts.some(c => c.name === name)).toBe(false)
    }
    expect(searchFieldContract.props.shape.mode.safeParse('recipe').success).toBe(false)
    expect(searchFieldContract.variants?.map(v => v.name)).toEqual(['idle', 'editing', 'results'])
    expect(searchFieldContract.callbacks?.some(c => c.name === 'onHomePress')).toBe(false)
    expect(searchSuggestionItemContract.props.shape.kind.safeParse('ai').success).toBe(false)
  })

  it('排除的专用组件和变量不在源码树，也不在入口残留导出', () => {
    for (const name of ['ai-prompt-input', 'ai-keyword', 'ai-scroll-to-latest']) {
      expect(existsSync(fileURLToPath(new URL(`../src/${name}`, import.meta.url)))).toBe(false)
      expect(readFileSync(new URL('../src/index.ts', import.meta.url), 'utf8')).not.toContain(`./${name}/`)
    }
    for (const name of ['ai-prompt-input.json', 'ai-prompt-input.dark.json', 'ai-keyword.json']) {
      expect(existsSync(fileURLToPath(new URL(`../../tokens/src/component/${name}`, import.meta.url)))).toBe(false)
    }
  })
})
