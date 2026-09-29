// 示例代码截取（方案 §5.2）：从 <kebab>.demos.tsx 的 export const demos = [...] 里按示例名截 render 的源码。
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { dedent, extractDemoSources } from '../scripts/demo-source.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

function demoFiles(): string[] {
  const out: string[] = []
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules') continue
      const full = join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (entry.name.endsWith('.demos.tsx')) out.push(full)
    }
  }
  for (const pkg of ['ui', 'biz', 'blocks']) walk(join(REPO_ROOT, 'packages', pkg, 'src'))
  return out.sort()
}

describe('extractDemoSources', () => {
  it('表达式体：去掉外层括号与公共缩进', () => {
    const text = [
      'export const demos: Demo[] = [',
      '  {',
      "    name: 'a',",
      "    label: '甲',",
      '    render: () => (',
      '      <div>',
      '        <Button>确认</Button>',
      '      </div>',
      '    ),',
      '  },',
      ']',
    ].join('\n')
    expect(extractDemoSources(text, 'x.demos.tsx')).toEqual([{ name: 'a', label: '甲', code: '<div>\n  <Button>确认</Button>\n</div>' }])
  })

  it('块体与方法简写：保留语句，去掉公共缩进', () => {
    const text = [
      'export const demos = [',
      "  { name: 'b', label: '乙', render: () => {",
      '      const n = 1',
      '      return <Badge count={n} />',
      '    } },',
      "  { name: 'c', label: '丙', render() {",
      '      return <Tag />',
      '    } },',
      ']',
    ].join('\n')
    expect(extractDemoSources(text, 'x.demos.tsx').map((d) => d.code)).toEqual(['const n = 1\nreturn <Badge count={n} />', 'return <Tag />'])
  })

  it('找不到 demos 数组、元素不是对象字面量、缺 name 时报错，不静默返回空', () => {
    expect(() => extractDemoSources('export const other = []', 'x.demos.tsx')).toThrow('没有找到')
    expect(() => extractDemoSources('export const demos = [...base]', 'x.demos.tsx')).toThrow('不是对象字面量')
    expect(() => extractDemoSources("export const demos = [{ label: 'a', render: () => null }]", 'x.demos.tsx')).toThrow('name')
  })

  it('dedent：空行不参与最小缩进计算', () => {
    expect(dedent('<a>\n\n    <b />\n  </a>')).toBe('<a>\n\n  <b />\n</a>')
  })
})

describe('仓库里全部示例文件都能截取', () => {
  const files = demoFiles()

  it('至少找到 80 个示例文件（交接时 83 个）', () => {
    expect(files.length).toBeGreaterThanOrEqual(80)
  })

  for (const file of files) {
    it(relative(REPO_ROOT, file), () => {
      const demos = extractDemoSources(readFileSync(file, 'utf8'), file)
      expect(demos.length).toBeGreaterThan(0)
      expect(new Set(demos.map((d) => d.name)).size).toBe(demos.length)
      for (const d of demos) expect(d.code.trim(), `${d.name} 截到的代码为空`).not.toBe('')
    })
  }
})
