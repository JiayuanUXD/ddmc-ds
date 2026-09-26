// 节点安全核心入口测试（裁决 1）：用 `pnpm exec tsx` 在纯 node 环境里动态 import，而不是在 Vitest
// 里 import——Vitest 的 "unit" project 展开了 uiVitestPreset，会把 antd-mobile 内联处理掉，掩盖
// "没有 Vite 的转换管线时到底会不会崩"这个问题。做法与 packages/blocks/test/node-safe-contracts.test.ts
// 完全一致。
import { execFileSync } from 'node:child_process'
import { rmSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const script = `
import { pageConfigSchema, validatePage } from '@ddmc-ds/page/core'
import { loadContent } from '@ddmc-ds/page/node'
import { defineBlockContract, defineTemplateContract } from '@ddmc-ds/blocks/contracts'
import { z } from 'zod'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const block = defineBlockContract({
  name: 'Fixture',
  label: '夹具',
  version: '1.0.0',
  status: 'draft',
  summary: '仅供 node 安全测试使用',
  source: 'packages/page/test/fixtures/fixture',
  props: z.object({ text: z.string().meta({ label: '文案' }) }),
  slots: ['content'],
})
const template = defineTemplateContract({
  name: 'FixtureTemplate',
  label: '夹具骨架',
  version: '1.0.0',
  status: 'draft',
  summary: '仅供 node 安全测试使用',
  source: 'packages/page/test/fixtures/fixture-template',
  props: z.object({}),
  slots: ['content'],
})
const registry = { blocks: { Fixture: block }, templates: { page: template } }
const content = { mocks: {}, assetUrl: () => undefined }
const config = {
  id: 'node-safe-fixture',
  title: '测试',
  dsVersion: '1.0.0',
  template: { type: 'page' },
  slots: { content: [{ id: 'a', type: 'Fixture', props: { text: 'hi' } }] },
}
const issues = validatePage(config, registry, content)
// @ddmc-ds/page/node 也在同一个纯 node 环境里验证一遍（fix round 1 #1）：loadContent 对一个
// 空的临时目录应该返回"空但可用"的 ContentSource，而不是抛异常
const emptyRoot = mkdtempSync(join(tmpdir(), 'ddmc-page-node-safe-'))
const loaded = loadContent(emptyRoot)
// D7（final-fix）：emptyRoot 是子进程里创建的临时目录，进程退出后仍留在磁盘上——脚本把它的路径
// 一并打印回来，外层测试用完就删，不然每跑一次这个测试就在系统临时目录下留一个空目录。
console.log(JSON.stringify({
  issueCount: issues.length,
  hasPageConfigSchema: typeof pageConfigSchema === 'object',
  loadContentWorks: typeof loaded.mocks === 'object' && typeof loaded.assetUrl === 'function',
  emptyRoot,
}))
`

function run(): { issueCount: number; hasPageConfigSchema: boolean; loadContentWorks: boolean; emptyRoot: string } {
  const output = execFileSync('pnpm', ['exec', 'tsx', '-e', script], { cwd: packageRoot, encoding: 'utf8' })
  return JSON.parse(output.trim())
}

describe('node 安全入口（不经过 Vite/Vitest，直接用 tsx 跑）', () => {
  it(
    '@ddmc-ds/page/core 可在纯 node 环境加载；validatePage 对合法夹具配置返回空数组；@ddmc-ds/page/node 的 loadContent 同样可用',
    () => {
      const result = run()
      try {
        expect(result.issueCount).toBe(0)
        expect(result.hasPageConfigSchema).toBe(true)
        expect(result.loadContentWorks).toBe(true)
      } finally {
        rmSync(result.emptyRoot, { recursive: true, force: true })
      }
    },
    20000,
  )
})
