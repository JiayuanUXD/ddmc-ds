import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { sdkBlockRules } from './block-rules.js'

const REPO_ROOT = fileURLToPath(new URL('../../', import.meta.url))
const BLOCKS_DIR = join(REPO_ROOT, 'packages/blocks/src')

/** 前面垫一大段标题和「组件状态」说明（真实 rules.md 就是这样），使用场景在 300 字之后 */
const LONG_STATUS = '按 P3-R25 四条逐条列事实。'.repeat(40)
const SAMPLE = [
  '# 示例楼层（Sample）使用规则',
  '',
  '参考：Figma AJikPirZmrpaP59L6Gqhnn 1:2。',
  '',
  '## 组件状态：draft',
  '',
  LONG_STATUS,
  '',
  '## 什么时候用',
  '',
  '- 商品详情首屏需要展示主图和价格时用它。',
  '',
  '## 常见误用',
  '',
  '- 不要拿它做购物车里的商品行。',
].join('\n')

describe('sdkBlockRules：SDK 楼层目录里的使用规则', () => {
  it('取「什么时候用」「常见误用」两节，不再被前面的标题和状态说明挤掉', () => {
    expect(SAMPLE.indexOf('## 什么时候用')).toBeGreaterThan(300)
    const text = sdkBlockRules({ rules: SAMPLE, source: 'packages/blocks/src/sample' })
    expect(text).toContain('什么时候用：')
    expect(text).toContain('商品详情首屏需要展示主图和价格时用它')
    expect(text).toContain('常见误用：')
    expect(text).toContain('不要拿它做购物车里的商品行')
    expect(text).not.toContain('P3-R25')
  })

  it('两节都没有时，取一级标题后的第一段正文，跳过「组件状态」', () => {
    const md = ['# 示例（Sample）', '', '## 组件状态：draft', '', '状态说明', '', '## 概述', '', '这是第一段正文。'].join('\n')
    expect(sdkBlockRules({ rules: md, source: 'packages/blocks/src/sample' })).toBe('这是第一段正文。')
  })

  it('没有 rules.md 时是空字符串', () => {
    expect(sdkBlockRules({ rules: null })).toBe('')
    expect(sdkBlockRules({})).toBe('')
  })

  it('仓库里每个写了「什么时候用」的楼层，摘要里都带着它', () => {
    const missing: string[] = []
    let checked = 0
    for (const dir of readdirSync(BLOCKS_DIR, { withFileTypes: true })) {
      if (!dir.isDirectory()) continue
      const file = join(BLOCKS_DIR, dir.name, 'rules.md')
      if (!existsSync(file)) continue
      const md = readFileSync(file, 'utf8')
      if (!/^## 什么时候用\s*$/m.test(md)) continue
      checked += 1
      if (!sdkBlockRules({ rules: md, source: `packages/blocks/src/${dir.name}` }).includes('什么时候用：')) missing.push(dir.name)
    }
    expect(checked, '至少要检查到若干个楼层，否则这条测试没意义').toBeGreaterThan(30)
    expect(missing, `这些楼层写了「什么时候用」，但没进 SDK 摘要：${missing.join('、')}`).toEqual([])
  })
})
