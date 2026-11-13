// llms.txt 里的组件说明与组件页「复制为 Markdown」逐字一致（设计说明 2026-11-10 §5）：
// 两边用同一个函数（buildComponentMarkdown）拼，但输入的来源不同——浏览器里是组件页按需加载的契约、使用规则、楼层用法，
// Node 端（scripts/llms-source.ts）是直接读三个包的契约和 rules.md。这里在浏览器里把组件页的加载函数跑一遍，再和开发服务器
// 提供的 /llms/components/<名称>.md 比对，任何一边的输入悄悄变了（参数表、使用规则、楼层用法、骨架的写法提示）都会在这里现形。
// 唯一的差别是首尾的空白：文件以一个换行结尾，复制出来的文本末尾空白不算内容。
import { describe, expect, it } from 'vitest'
import { loadBlockUsage, loadContractDetail, loadRulesMd } from '../../src/data/component-loaders.js'
import { allContracts, isTemplateContract } from '../../src/data/contracts.js'
import type { NavIndexEntry } from '../../src/data/contracts.js'
import { buildComponentMarkdown, markdownInputFrom } from '../../src/pages/components/component-markdown.js'

/** 组件页「复制为 Markdown」按钮会复制的文本：与 ComponentPage 的加载（ui、biz 不加载楼层用法）、CopyMarkdownButton 的拼法一致 */
async function copiedMarkdown(nav: NavIndexEntry): Promise<string> {
  const [contract, rulesMd, usage] = await Promise.all([loadContractDetail(nav.source, nav.name), loadRulesMd(nav.source), nav.layer === 'block' ? loadBlockUsage(nav.name) : undefined])
  return buildComponentMarkdown(markdownInputFrom(nav, { contract, rulesMd, usage }, { isTemplate: isTemplateContract(nav.name) }))
}

async function fetchText(path: string): Promise<{ status: number; type: string | null; text: string }> {
  const response = await fetch(path)
  return { status: response.status, type: response.headers.get('content-type'), text: await response.text() }
}

describe('llms.txt（开发服务器）', () => {
  it('每个组件、楼层、骨架的说明，与组件页「复制为 Markdown」逐字一致', async () => {
    expect(allContracts.length, '前提：有组件可比').toBeGreaterThan(50)
    for (const nav of allContracts) {
      const served = await fetchText(`/llms/components/${nav.name}.md`)
      expect(served.status, nav.name).toBe(200)
      expect(served.text, nav.name).toBe(`${(await copiedMarkdown(nav)).trim()}\n`)
    }
  }, 180_000)

  it('/llms.txt 与 /llms-full.txt 是 UTF-8 纯文本，目录里列着每个组件', async () => {
    const index = await fetchText('/llms.txt')
    expect(index.status).toBe(200)
    expect(index.type).toContain('text/plain')
    expect(index.type?.toLowerCase()).toContain('utf-8')
    for (const nav of allContracts) expect(index.text, nav.name).toContain(`(llms/components/${nav.name}.md)`)
    const full = await fetchText('/llms-full.txt')
    expect(full.status).toBe(200)
    expect(full.text).toContain('# 按钮（Button）')
  })

  it('快速入门的文章原文可以取到', async () => {
    const article = await fetchText('/llms/start/quick-start.md')
    expect(article.status).toBe(200)
    expect(article.text).toContain('# 快速开始')
    expect(article.text, '站内链接已换成相对的 .md 路径').toContain('(cli.md)')
  })
})
