import { describe, expect, it } from 'vitest'
import { blockReadiness, hasWhenToUse } from './readiness.js'

describe('hasWhenToUse', () => {
  it('有「## 什么时候用」且下面有正文才算', () => {
    expect(hasWhenToUse('# 标题\n\n## 什么时候用\n\n用于首页顶部。\n')).toBe(true)
    expect(hasWhenToUse('## 什么时候用\n用于首页顶部。')).toBe(true)
  })

  it('标题下面是空的，或紧接着下一节，不算', () => {
    expect(hasWhenToUse('## 什么时候用\n\n## 常见误用\n\n别这样。')).toBe(false)
    expect(hasWhenToUse('## 什么时候用\n')).toBe(false)
  })

  it('没有这一节、空值、别的标题，都不算', () => {
    expect(hasWhenToUse('## 什么时候不用\n\n别用。')).toBe(false)
    expect(hasWhenToUse('')).toBe(false)
    expect(hasWhenToUse(null)).toBe(false)
    expect(hasWhenToUse(undefined)).toBe(false)
  })

  it('三级标题「### 什么时候用」不算二级节', () => {
    expect(hasWhenToUse('### 什么时候用\n\n正文')).toBe(false)
  })
})

describe('blockReadiness', () => {
  const rules = '## 什么时候用\n\n用于某处。'

  it('三项都满足就是 ready，missing 为空', () => {
    expect(blockReadiness({ pageCount: 1, variantCount: 1, rules })).toEqual({ ready: true, missing: [] })
  })

  it('缺哪项就列哪项，不满足任何一项都不是 ready', () => {
    expect(blockReadiness({ pageCount: 0, variantCount: 1, rules })).toEqual({ ready: false, missing: ['page'] })
    expect(blockReadiness({ pageCount: 2, variantCount: 0, rules })).toEqual({ ready: false, missing: ['variant'] })
    expect(blockReadiness({ pageCount: 2, variantCount: 3, rules: '## 常见误用\n\n别。' })).toEqual({ ready: false, missing: ['whenToUse'] })
    expect(blockReadiness({ pageCount: 0, variantCount: 0, rules: null })).toEqual({ ready: false, missing: ['page', 'variant', 'whenToUse'] })
  })
})
