// 技能包文档守卫：`ddapp`（独立仓库）已取代早期的仓库内置技能包，这里守两件事：
//   1. 快速入门「Agent Skills」文档指向 ddapp 仓库，并保留安装与更新指引；
//   2. 文档或 AGENTS.md 中若写到 `.claude/skills/<名称>/SKILL.md` 路径，该文件必须真实存在，不留死路径。
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { REPO_ROOT } from './current-files.js'

const read = (rel: string) => readFileSync(join(REPO_ROOT, rel), 'utf8')

describe('Agent Skills 文档（ddapp）', () => {
  const doc = read('docs/quick-start/agent-skills.md')

  it('指向独立的 ddapp 技能包仓库并包含安装、校验与升级说明', () => {
    expect(doc).toContain('ddapp')
    expect(doc).toContain('https://git.ddxq.mobi/liujiayuan/ddapp')
    expect(doc).toContain('install_skill.py')
    expect(doc).toContain('validate_prototype.py')
    expect(doc).toContain('update_skill.py')
  })

  it('文档与 AGENTS.md 里不再残留已下线的旧技能名，也不留不存在的 .claude/skills 路径', () => {
    const sources = ['AGENTS.md', ...readdirSync(join(REPO_ROOT, 'docs/quick-start')).map((name) => `docs/quick-start/${name}`)]
    for (const rel of sources) {
      const text = read(rel)
      expect(text, `${rel} 不应残留旧技能名`).not.toContain('ddmc-prototype')
      for (const match of text.matchAll(/\.claude\/skills\/[\w-]+\/SKILL\.md/g)) {
        expect(existsSync(join(REPO_ROOT, match[0])), `${rel} 里写的 ${match[0]} 不存在`).toBe(true)
      }
    }
  })
})
