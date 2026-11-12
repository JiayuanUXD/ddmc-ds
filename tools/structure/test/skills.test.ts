// 技能包守卫（设计说明 2026-11-10 §4）：`.claude/skills/ddmc-prototype/SKILL.md` 是写给 AI 的「做高保真页面原型」流程，
// 只讲流程、指向 AGENTS.md 和各 rules.md，不重抄规则。这里守三件事，防止它悄悄变成错的：
//   1. 格式对：开头的名称与目录名一致、描述不为空且不超长（Claude Code 按它决定什么时候用这份手册）；
//   2. 文中提到的每个仓库文件路径、每条 pnpm 命令都真实存在（文件挪了、命令改名了，这里立刻报）；
//   3. 别处写到这份手册的位置（AGENTS.md、快速入门文章）都指向真实存在的文件。
// `dist-manifest/`、`dist-html/` 是 git 忽略的生成目录，路径里的这两处不查是否存在。
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { REPO_ROOT } from './current-files.js'

const SKILL_DIR = '.claude/skills/ddmc-prototype'
const SKILL_FILE = `${SKILL_DIR}/SKILL.md`
const read = (rel: string) => readFileSync(join(REPO_ROOT, rel), 'utf8')

/** 手册开头 --- 之间的字段：只认「键: 值」的单行写法（SKILL.md 的名称与描述都是单行） */
function frontmatter(text: string): Record<string, string> {
  const block = /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1]
  expect(block, 'SKILL.md 要以 --- 包住的头部开始').toBeTruthy()
  const fields: Record<string, string> = {}
  for (const line of block!.split('\n')) {
    const match = /^([a-z-]+):\s*(.*)$/.exec(line)
    if (match) fields[match[1]!] = match[2]!.trim()
  }
  return fields
}

describe('技能包 ddmc-prototype', () => {
  const text = read(SKILL_FILE)

  it('头部：名称与目录名一致（小写字母、数字、短横线），描述不为空、不超过 1024 字', () => {
    const fields = frontmatter(text)
    expect(fields.name).toBe('ddmc-prototype')
    expect(fields.name).toMatch(/^[a-z0-9-]{1,64}$/)
    expect(fields.description?.length ?? 0).toBeGreaterThan(20)
    expect(fields.description!.length).toBeLessThanOrEqual(1024)
    expect(Object.keys(fields).sort(), '头部只放名称和描述').toEqual(['description', 'name'])
  })

  it('文中写的每条 pnpm 命令都在根 package.json 的 scripts 里（或是 pnpm 自带命令）', () => {
    const scripts = (JSON.parse(read('package.json')) as { scripts: Record<string, string> }).scripts
    const found = new Set<string>()
    for (const match of text.matchAll(/\bpnpm\s+([a-z][a-z0-9:-]*)\b/g)) {
      const name = match[1]!
      found.add(name)
      expect(name in scripts || name === 'install' || name === 'exec', `「pnpm ${name}」不是根 package.json 的脚本`).toBe(true)
    }
    expect([...found], '前提：手册里确实写了这些命令').toEqual(expect.arrayContaining(['manifest', 'check:pages', 'docs:dev', 'export']))
  })

  it('文中用反引号写的仓库文件路径都真实存在（带 <占位符> 的、生成目录里的除外）', () => {
    const checked: string[] = []
    for (const match of text.matchAll(/`([^`\n]+)`/g)) {
      const span = match[1]!
      if (span.includes('<') || /^(?:dist-manifest|dist-html)\//.test(span)) continue
      if (!/^(?:AGENTS\.md|CONTRIBUTING\.md|\.gitlab\/|docs\/|packages\/|content\/|tools\/)[\w./-]*$/.test(span)) continue
      checked.push(span)
      expect(existsSync(join(REPO_ROOT, span)), `SKILL.md 里写的 ${span} 不存在`).toBe(true)
    }
    expect(checked, '前提：手册里确实写了这些路径').toEqual(
      expect.arrayContaining(['.gitlab/CODEOWNERS', 'docs/guides/page-config.mdx', 'packages/page/schema/page.schema.json', 'packages/page/README.md', 'content/assets/PROVENANCE.json']),
    )
  })

  it('目录里只有 SKILL.md（手册自己讲完整，不依赖旁边的脚本）', () => {
    expect(readdirSync(join(REPO_ROOT, SKILL_DIR))).toEqual(['SKILL.md'])
  })
})

describe('别处写到技能包的位置', () => {
  it('AGENTS.md 指向这份手册，让不认 .claude/skills 的工具也能找到它', () => {
    expect(read('AGENTS.md')).toContain(SKILL_FILE)
  })

  it('文档里写到的每个 .claude/skills/<名称>/SKILL.md 都真实存在', () => {
    const sources = ['AGENTS.md', ...readdirSync(join(REPO_ROOT, 'docs/quick-start')).map((name) => `docs/quick-start/${name}`)]
    const mentioned: string[] = []
    for (const rel of sources) {
      for (const match of read(rel).matchAll(/\.claude\/skills\/[\w-]+\/SKILL\.md/g)) {
        mentioned.push(match[0])
        expect(existsSync(join(REPO_ROOT, match[0])), `${rel} 里写的 ${match[0]} 不存在`).toBe(true)
      }
    }
    expect(mentioned, '前提：AGENTS.md 与快速入门文章里确实写了这个位置').toEqual(expect.arrayContaining([SKILL_FILE]))
  })
})
