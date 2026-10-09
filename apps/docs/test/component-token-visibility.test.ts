// 组件值都能在组件页上看到（2026-10-09，设计负责人同意舍弃「设计变量 · 组件值」页）。
//
// 那个页面去掉以后，组件值（tier: component）在文档站只出现在组件页上的两处：
//   - 「设计变量」一节：读 pnpm manifest 生成的使用清单（dist-manifest/{components,blocks}.json 的 tokens，组件代码真正用到的）；
//   - 「使用规则」一节：组件目录里的 rules.md 全文。组件代码没用到、又要保留的组件值，写在 rules.md 的两节之一：
//       「## 已登记、尚未使用的设计变量」——没人用，但最新代理普查里有取值只靠它算作已覆盖，删掉覆盖率会下降；
//       「## 间接使用的设计变量」——组件确实用到，但用法在组件目录之外（清单扫不到）。
// 这里守住三件事：每一条组件值都落在其中一处（不会再出现「只在组件值页上看得到」的变量）；两节里列的路径都是真实存在的组件值、
// 「取值」一列与设计变量的当前取值一致（取值改了 rules.md 要跟着改）；两节里列的变量不在使用清单里（已经被清单列出就该从这两节删掉）。
// 使用清单每次都重新生成到临时目录（与 browser project 的 globalSetup 同一个函数），不读仓库里可能过期的 dist-manifest/。
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import tokensManifest from '@ddmc-ds/tokens/tokens.json'
import { allContracts } from '../src/data/contracts.js'
import type { TokenEntry } from '../src/data/tokens.js'
import { formatTokenValue } from '../src/data/tokens.js'
import { generateManifest } from './global-setup.js'

const allTokens = tokensManifest.tokens as TokenEntry[]
const componentTier = allTokens.filter((t) => t.tier === 'component')
const tokenByPath = new Map(allTokens.map((t) => [t.path, t]))

/** rules.md 里列组件值的两节（标题照抄，测试按标题找） */
const UNUSED_HEADING = '已登记、尚未使用的设计变量'
const INDIRECT_HEADING = '间接使用的设计变量'

interface ManifestEntry {
  name: string
  source: string
  rules: string | null
  tokens: Array<{ path: string }>
}

interface ListedToken {
  contract: string
  heading: string
  path: string
  /** 「取值」一列反引号里的文字 */
  value: string
}

/** rules.md 里某个二级标题下面那一节的正文（到下一个二级标题为止）；没有这一节返回 undefined */
function section(markdown: string, heading: string): string | undefined {
  const lines = markdown.split('\n')
  const start = lines.findIndex((line) => line.trim() === `## ${heading}`)
  if (start < 0) return undefined
  const end = lines.findIndex((line, i) => i > start && /^##\s/.test(line))
  return lines.slice(start + 1, end < 0 ? undefined : end).join('\n')
}

/** 一节里表格的数据行：第一列是反引号包着的变量路径，第二列是反引号包着的取值 */
function listedIn(entry: ManifestEntry, heading: string): ListedToken[] {
  const body = entry.rules ? section(entry.rules, heading) : undefined
  if (!body) return []
  const rows: ListedToken[] = []
  for (const line of body.split('\n')) {
    const m = /^\|\s*`([^`]+)`\s*\|\s*`([^`]+)`\s*\|/.exec(line)
    if (m) rows.push({ contract: entry.name, heading, path: m[1]!, value: m[2]! })
  }
  return rows
}

let outDir = ''
let entries: ManifestEntry[] = []

beforeAll(() => {
  outDir = mkdtempSync(join(tmpdir(), 'ddmc-docs-token-visibility-'))
  generateManifest(outDir)
  entries = ['components.json', 'blocks.json'].flatMap((file) => JSON.parse(readFileSync(join(outDir, file), 'utf8')) as ManifestEntry[])
}, 30000)

afterAll(() => {
  if (outDir) rmSync(outDir, { recursive: true, force: true })
})

describe('组件值都能在组件页上看到（舍弃「设计变量 · 组件值」页）', () => {
  it('每一条组件值都在某个组件/楼层的使用清单里，或列在某个 rules.md 的「已登记、尚未使用」「间接使用」一节里', () => {
    expect(componentTier.length, '前提：设计变量清单里有组件值').toBeGreaterThan(400)
    expect(entries.length, '前提：使用清单里有组件与楼层').toBeGreaterThan(80)
    const used = new Set(entries.flatMap((e) => e.tokens.map((t) => t.path)))
    const listed = new Set(entries.flatMap((e) => [...listedIn(e, UNUSED_HEADING), ...listedIn(e, INDIRECT_HEADING)]).map((row) => row.path))
    const invisible = componentTier.filter((t) => !used.has(t.path) && !listed.has(t.path)).map((t) => t.path)
    expect(invisible, '这些组件值在任何组件页上都看不到：没人用就删掉；只为覆盖率保留或间接用到的，写进所属组件 rules.md 的对应一节').toEqual([])
  })

  it('两节里列的都是真实存在的组件值，「取值」一列与设计变量的当前取值一致', () => {
    const rows = entries.flatMap((e) => [...listedIn(e, UNUSED_HEADING), ...listedIn(e, INDIRECT_HEADING)])
    expect(rows.length, '前提：至少有一个 rules.md 写了这两节之一').toBeGreaterThan(0)
    const problems: string[] = []
    for (const row of rows) {
      const token = tokenByPath.get(row.path)
      if (!token) problems.push(`${row.contract}「${row.heading}」：${row.path} 不是已登记的设计变量`)
      else if (token.tier !== 'component') problems.push(`${row.contract}「${row.heading}」：${row.path} 不是组件值（tier: ${token.tier}）`)
      else if (formatTokenValue(token) !== row.value) problems.push(`${row.contract}「${row.heading}」：${row.path} 写的取值是「${row.value}」，实际是「${formatTokenValue(token)}」`)
    }
    expect(problems).toEqual([])
  })

  it('两节里列的变量都不在使用清单里（已经被「设计变量」一节列出的，从这两节删掉）', () => {
    const used = new Set(entries.flatMap((e) => e.tokens.map((t) => t.path)))
    const stale = entries
      .flatMap((e) => [...listedIn(e, UNUSED_HEADING), ...listedIn(e, INDIRECT_HEADING)])
      .filter((row) => used.has(row.path))
      .map((row) => `${row.contract}「${row.heading}」：${row.path}`)
    expect(stale).toEqual([])
  })
})

// 原 component-tokens.test.ts 的「token 组不变式」（Task 14 裁决 4）：那个文件测的是「组件值」页的数据层 componentTokenGroups()，
// 随页面一起删掉；这两条不变式与页面无关，搬到这里，改成直接按变量路径的第一段分组，断言不变。
describe('组件值分组的不变式（Task 14 裁决 4，原 component-tokens.test.ts）', () => {
  const groupNames = new Set(componentTier.map((t) => t.path.split('.')[0]!))
  /** kebab-case 组名 → PascalCase 契约名（与 defineContract 要求的 PascalCase 命名配对） */
  const kebabToPascal = (kebab: string) =>
    kebab
      .split('-')
      .filter(Boolean)
      .map((segment) => segment[0]!.toUpperCase() + segment.slice(1))
      .join('')

  it('没有任何一条组件值在组件落地后还带着 plannedComponent（plannedComponent.name 对应已落地契约，或所在分组名就是已落地组件的目录名，都算遗漏）', () => {
    const contractNames = new Set(allContracts.map((c) => c.name))
    const landedKebabs = new Set(allContracts.map((c) => c.source.split('/').pop()))
    const offenders = componentTier
      .filter((t) => t.plannedComponent != null)
      .filter((t) => contractNames.has(t.plannedComponent!.name) || landedKebabs.has(t.path.split('.')[0]))
      .map((t) => `${t.path} → ${t.plannedComponent!.name}`)
    expect(offenders).toEqual([])
  })

  it('每个 ui/biz 契约，只要它有对应的组件值分组，分组的 kebab 名必须与契约 source 目录的 kebab 名一致（否则说明组名没有随组件落地一起改名）', () => {
    const mismatches: string[] = []
    for (const contract of allContracts) {
      if (contract.layer !== 'ui' && contract.layer !== 'biz') continue
      const group = [...groupNames].find((name) => kebabToPascal(name) === contract.name)
      if (!group) continue // 这个组件目前没有登记组件值，与本条不变式无关
      const kebabFromSource = contract.source.split('/').pop()
      if (group !== kebabFromSource) mismatches.push(`${contract.name}：组件值分组名 "${group}" ≠ 目录名 "${kebabFromSource}"`)
    }
    expect(mismatches).toEqual([])
  })
})
