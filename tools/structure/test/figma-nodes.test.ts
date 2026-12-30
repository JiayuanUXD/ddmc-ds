// Figma 节点与文件 key 必须对得上（解耦修复轮 1，评审 I-1）。
// 仓库曾把 DDMC APP UI Kits 里的节点写成组件库文件的 key：文档站组件页的「Figma」链接指向不存在的节点，
// 同一个文件的头注释与契约还自相矛盾。已核对的节点清单在 fixtures/figma-verified-nodes.json：
//   1. 契约的 figma 字段（文件 key + 节点）必须出现在清单里，文件 key 与清单一致；
//   2. 现行内容里凡写到清单里的节点，前面写的文件 key 也必须与清单一致（注释、rules.md、设计变量描述、
//      figma.com 链接都算）。
// 新增节点时先核对它在哪个文件，再加进清单。
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { contracts as bizContracts } from '@ddmc-ds/biz/contracts'
import { contracts as blockContracts } from '@ddmc-ds/blocks/contracts'
import { contracts as uiContracts } from '@ddmc-ds/ui/contracts'
import { describe, expect, it } from 'vitest'
import { listFiles, readText, REPO_ROOT } from './current-files.js'

interface VerifiedNode {
  node: string
  file: string | null
  name: string | null
  basis: 'figma-api' | 'design-link'
  note?: string
}

const FIXTURE = 'tools/structure/test/fixtures/figma-verified-nodes.json'
const verified = JSON.parse(readFileSync(join(REPO_ROOT, FIXTURE), 'utf8')) as { files: Record<string, string>; nodes: VerifiedNode[] }
const FILE_KEYS = Object.keys(verified.files)
const byNode = new Map(verified.nodes.map((n) => [n.node, n]))

describe('已核对的 Figma 节点清单', () => {
  // 组件暗黑模式 D1（2026-10-09）：加入第三个文件「暗黑模式」J8ggVhfJYKHceGctw21hOo（设计负责人给的暗色配色方案与白天/夜间成对设计稿）
  it('清单本身格式正确：节点不重复，文件 key 只能是十个已核对文件之一或 null（前两个文件里都没有）', () => {
    expect(FILE_KEYS.sort()).toEqual(['6dksV464M6HmGrNFG2Q52m', 'AJikPirZmrpaP59L6Gqhnn', 'An7YbG0EWIpL2ha3r1Wd0B', 'J8ggVhfJYKHceGctw21hOo', 'SqyZjJ4dOJ6cPnzsD5iDFP', 'Uj1oD0tCaUB7X71nbJKpWw', 'fucM4mOhsEJgHxHLEqcnhd', 'lcSmcl6cIywyLdfegvwEhl', 'qnVwwUMzep6qH9JTRcfC4m', 'usBvCSYldbv2uJ3lINQbgm'])
    expect(verified.nodes.length).toBeGreaterThan(50)
    expect(byNode.size).toBe(verified.nodes.length)
    for (const n of verified.nodes) {
      expect(n.node, JSON.stringify(n)).toMatch(/^\d+:\d+$/)
      expect([...FILE_KEYS, null], n.node).toContain(n.file)
      expect(['figma-api', 'design-link'], n.node).toContain(n.basis)
    }
  })

  it('契约的 figma 字段：文件 key + 节点出现在清单里，且文件 key 与清单一致', () => {
    const withFigma = [...uiContracts, ...bizContracts, ...blockContracts].filter((c) => c.figma)
    // 防止契约导入路径写错让这条空转（当前有 37 个契约写了 figma 字段）
    expect(withFigma.length).toBeGreaterThan(30)
    const offenders = withFigma.flatMap((c) => {
      const entry = byNode.get(c.figma!.node)
      if (!entry) return [`${c.name}：节点 ${c.figma!.node} 不在已核对清单里`]
      if (entry.file !== c.figma!.file) return [`${c.name}：节点 ${c.figma!.node} 在 ${entry.file ?? '两个文件里都没有'}，契约写的是 ${c.figma!.file}`]
      return []
    })
    expect(offenders).toEqual([])
  })

  it('现行内容里写到清单中的节点时，前面写的文件 key 与清单一致', () => {
    const KEY_RE = new RegExp(FILE_KEYS.join('|'), 'g')
    // 从文件 key 往后到下一个文件 key 或句末（。；; 换行）为止，算这个 key 管辖的范围。
    // 节点 id 前面紧挨着字母、数字、冒号、分号或 I 的是实例路径（I25708:176003;10204:23451）或别的数字，不算。
    const NODE_RE = /(?<![\w:;.\-/])(\d+:\d+)(?![\d:])/g
    // figma.com 链接：文件 key 在路径里，节点在 node-id=1234-5678
    const URL_RE = /figma\.com\/(?:design|file)\/([A-Za-z0-9]+)\/[^\s?)]*\?[^\s)]*?node-id=(\d+)-(\d+)/g
    const files = listFiles().filter((f) => f !== FIXTURE)
    expect(files.length).toBeGreaterThan(1000)
    const offenders: string[] = []
    for (const rel of files) {
      const text = readText(rel)
      if (text === null) continue
      text.split('\n').forEach((line, i) => {
        const keys = [...line.matchAll(KEY_RE)]
        keys.forEach((k, j) => {
          const start = k.index! + k[0].length
          const nextKey = j + 1 < keys.length ? keys[j + 1]!.index! : line.length
          const stop = line.slice(start, nextKey).search(/[。；;]/)
          const scope = line.slice(start, stop === -1 ? nextKey : start + stop)
          for (const m of scope.matchAll(NODE_RE)) {
            const entry = byNode.get(m[1]!)
            if (entry && entry.file !== null && entry.file !== k[0]) offenders.push(`${rel}:${i + 1} 节点 ${m[1]} 写成了 ${k[0]}，应为 ${entry.file}`)
          }
        })
        for (const m of line.matchAll(URL_RE)) {
          const entry = byNode.get(`${m[2]}:${m[3]}`)
          if (entry && entry.file !== null && entry.file !== m[1]) offenders.push(`${rel}:${i + 1} 链接节点 ${m[2]}:${m[3]} 写成了 ${m[1]}，应为 ${entry.file}`)
        }
      })
    }
    expect(offenders).toEqual([])
  })

  // 组件暗黑模式 D1：暗黑模式文件是新加的，现行内容里写到它的节点一律要先核对、登记进清单（Global Constraints），
  // 不只是「登记过的节点文件 key 要对」——写一个没登记的节点同样算错。
  it('现行内容里写在暗黑模式文件 J8ggVhfJYKHceGctw21hOo 后面的节点，都在清单里且属于这个文件', () => {
    const DARK_KEY = 'J8ggVhfJYKHceGctw21hOo'
    const NODE_RE = /(?<![\w:;.\-/])(\d+:\d+)(?![\d:])/g
    const files = listFiles().filter((f) => f !== FIXTURE)
    const offenders: string[] = []
    let mentions = 0
    for (const rel of files) {
      const text = readText(rel)
      if (text === null || !text.includes(DARK_KEY)) continue
      text.split('\n').forEach((line, i) => {
        let from = line.indexOf(DARK_KEY)
        while (from !== -1) {
          const start = from + DARK_KEY.length
          const stop = line.slice(start).search(/[。；;]/)
          const scope = line.slice(start, stop === -1 ? line.length : start + stop)
          for (const m of scope.matchAll(NODE_RE)) {
            mentions++
            const entry = byNode.get(m[1]!)
            if (!entry) offenders.push(`${rel}:${i + 1} 节点 ${m[1]} 不在已核对清单里`)
            else if (entry.file !== DARK_KEY) offenders.push(`${rel}:${i + 1} 节点 ${m[1]} 在清单里属于 ${entry.file}`)
          }
          from = line.indexOf(DARK_KEY, start)
        }
      })
    }
    expect(mentions, '前提：现行内容里写到了暗黑模式文件的节点').toBeGreaterThan(0)
    expect(offenders).toEqual([])
  })
})
