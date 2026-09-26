// Figma 变量核对（阶段 2 任务 6）：与 dist/figma/{primitive,semantic,component}.json 逐条比对
// 设计负责人从 Figma 导出的变量 JSON。同一份被测代码要覆盖两种输入格式（嵌套 DTCG／扁平映射），
// 每种格式下都要能报出缺失/多余/取值不同/别名不同四类差异，也要能在完全一致时什么都不报。
// 夹具的写法沿用 packages/tokens/test/build.test.ts 里 tmpSrcRepo 的思路：用一个 "相对路径 → JSON
// 内容对象" 的映射描述一批临时文件，而不是在仓库里新建一个 fixtures/ 目录（这个仓库目前没有这种
// 约定，几处现有测试都是把夹具内容内联写在测试文件里）。
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  compareFigmaFile,
  compareFigmaVariables,
  detectFormat,
  flattenFigmaExport,
  formatCompareReport,
  hasDifferences,
  loadCodeSideTokens,
  type CompareResult,
} from '../src/compare-figma.js'
import { main } from '../src/cli.js'

// 每个 mkdtempSync 都要有配对的清理，否则每次跑测试都会在系统临时目录下留一个不会自己消失的目录
// （同 tools/governance/test/cli.test.ts 顶部注释、packages/tokens/test/build.test.ts 的 withTmpBuild）。
const createdDirs: string[] = []
afterEach(() => {
  for (const dir of createdDirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

/** 造一份 "代码侧" 回写目录：primitive/semantic/component 三个文件，缺的当空对象。 */
function tmpCodeDir(files: { primitive?: object; semantic?: object; component?: object }): string {
  const dir = mkdtempSync(join(tmpdir(), 'ddmc-compare-figma-code-'))
  createdDirs.push(dir)
  writeFileSync(join(dir, 'primitive.json'), JSON.stringify(files.primitive ?? {}, null, 2))
  writeFileSync(join(dir, 'semantic.json'), JSON.stringify(files.semantic ?? {}, null, 2))
  writeFileSync(join(dir, 'component.json'), JSON.stringify(files.component ?? {}, null, 2))
  return dir
}

/** 造一份 "Figma 导出" 文件（内容任意，可以是嵌套 DTCG 也可以是扁平映射），返回文件路径。 */
function tmpFigmaFile(content: unknown): string {
  const dir = mkdtempSync(join(tmpdir(), 'ddmc-compare-figma-input-'))
  createdDirs.push(dir)
  const file = join(dir, 'export.json')
  writeFileSync(file, JSON.stringify(content, null, 2))
  return file
}

function leaf(value: unknown, label = '标签') {
  return { $type: typeof value === 'number' ? 'number' : 'color', $value: value, $extensions: { 'com.ddmc': { label, provisional: true, figmaPath: 'x/y' } } }
}

describe('compareFigmaFile：嵌套 DTCG 格式（自动识别 + 四类差异）', () => {
  it('同时报出缺失/多余/取值不同/别名不同，且颜色大小写与 8 位透明度不算差异', () => {
    const codeDir = tmpCodeDir({
      primitive: {
        color: {
          neutral: { '900': leaf('#1A1A1A', '中性色·900') },
          brand: { default: leaf('#00B740', '品牌色·默认'), hover: leaf('#00A339', '品牌色·悬停') },
        },
        space: { '9': leaf('20px', '间距·9') },
      },
      semantic: {
        color: {
          text: {
            primary: leaf('{color.neutral.900}', '文字·主要'),
            disabled: leaf('{color.neutral.900}', '文字·禁用'), // 只在代码侧 → 缺失
          },
          bg: {
            brand: leaf('{color.brand.default}', '背景·品牌'), // Figma 侧别名指向 hover → 别名不同
          },
        },
      },
      component: {
        widget: { radius: leaf('7px', '组件·圆角') }, // Figma 侧是 8px → 取值不同
      },
    })

    const figmaFile = tmpFigmaFile({
      color: {
        neutral: { '900': leaf('#1a1a1a') }, // 大小写不同，应视为相同
        brand: { default: leaf('#00B740FF'), hover: leaf('#00A339') }, // 8 位透明度 FF，应视为与 6 位相同
        text: {
          primary: leaf('{color.neutral.900}'), // 别名目标与代码侧相同
          unknown: leaf('#FFFFFF'), // 只在 Figma 侧 → 多余
        },
        bg: { brand: leaf('{color.brand.hover}') }, // 别名目标与代码侧（default）不同
      },
      space: { '9': leaf('22px') },
      widget: { radius: leaf('8px') },
    })

    const result = compareFigmaFile(codeDir, figmaFile)

    expect(result.format).toBe('nested-dtcg')
    expect(result.missing).toEqual(['color.text.disabled'])
    expect(result.extra).toEqual(['color.text.unknown'])
    expect(result.valueDiffs).toEqual([
      { path: 'space.9', codeValue: '20px', figmaValue: '22px' },
      { path: 'widget.radius', codeValue: '7px', figmaValue: '8px' },
    ])
    expect(result.aliasDiffs).toEqual([{ path: 'color.bg.brand', codeTarget: 'color.brand.default', figmaTarget: 'color.brand.hover' }])
  })

  it('完全一致（含别名目标相同）时四类差异都是空，hasDifferences 为 false', () => {
    const codeDir = tmpCodeDir({
      primitive: { color: { ok: leaf('#334455', '占位色') } },
      semantic: { color: { alias: leaf('{color.ok}', '占位别名') } },
    })
    const figmaFile = tmpFigmaFile({ color: { ok: leaf('#334455'), alias: leaf('{color.ok}') } })

    const result = compareFigmaFile(codeDir, figmaFile)

    expect(result.format).toBe('nested-dtcg')
    expect(result).toEqual<CompareResult>({ format: 'nested-dtcg', missing: [], extra: [], valueDiffs: [], aliasDiffs: [] })
    expect(hasDifferences(result)).toBe(false)
  })
})

describe('compareFigmaFile：扁平映射格式（斜杠路径 / 点号路径，自动识别，没有"别名不同"这一类）', () => {
  it('斜杠路径：报出缺失/多余/取值不同；别名在扁平映射里被当成普通字符串比较，两边字面量归一化后相同则不算差异', () => {
    const codeDir = tmpCodeDir({
      primitive: { color: { blue: { '200': leaf('#B3E1FF', '蓝·200') } } },
      semantic: { color: { text: { link: leaf('{color.blue.200}', '文字·链接') } } },
      component: { cell: { height: leaf('44px', '格子·高度'), width: leaf('120px', '格子·宽度') } },
    })
    const figmaFile = tmpFigmaFile({
      'color/blue/200': '#b3e1ff', // 大小写不同，应视为相同
      'color/text/link': '#B3E1FFFF', // 代码侧别名解析到 #B3E1FF；Figma 侧 8 位透明度 FF，应视为相同
      'cell/height': '48px', // 取值不同
      'color/text/unknown-flat': '#000000', // 多余
      // 'cell/width' 故意不出现 → 缺失
    })

    const result = compareFigmaFile(codeDir, figmaFile)

    expect(result.format).toBe('flat-slash')
    expect(result.missing).toEqual(['cell.width'])
    expect(result.extra).toEqual(['color.text.unknown-flat'])
    expect(result.valueDiffs).toEqual([{ path: 'cell.height', codeValue: '44px', figmaValue: '48px' }])
    expect(result.aliasDiffs).toEqual([]) // 扁平映射没有别名概念，这一类永远是空
  })

  it('完全一致时四类差异都是空', () => {
    const codeDir = tmpCodeDir({ component: { btn: { radius: leaf('6px', '按钮·圆角') } } })
    const figmaFile = tmpFigmaFile({ 'btn/radius': '6px' })

    const result = compareFigmaFile(codeDir, figmaFile)

    expect(result).toEqual<CompareResult>({ format: 'flat-slash', missing: [], extra: [], valueDiffs: [], aliasDiffs: [] })
    expect(hasDifferences(result)).toBe(false)
  })

  it('点号路径变体：键里没有斜杠时按点号路径识别，同样能比对出取值不同（"比较划算"的第二种扁平写法）', () => {
    const codeDir = tmpCodeDir({ primitive: { opacity: { disabled: leaf(0.5, '透明度·禁用'), hover: leaf(0.8, '透明度·悬停') } } })
    const figmaFile = tmpFigmaFile({ 'opacity.disabled': 0.5, 'opacity.hover': 0.9 })

    const result = compareFigmaFile(codeDir, figmaFile)

    expect(result.format).toBe('flat-dot')
    expect(result.missing).toEqual([])
    expect(result.extra).toEqual([])
    expect(result.valueDiffs).toEqual([{ path: 'opacity.hover', codeValue: 0.8, figmaValue: 0.9 }])
    expect(result.aliasDiffs).toEqual([])
  })
})

describe('detectFormat / flattenFigmaExport / loadCodeSideTokens：单独验证格式识别与摊平，不经过完整的文件读取', () => {
  it('顶层值是带 $type 的对象 → nested-dtcg；即使只有一处也算', () => {
    expect(detectFormat({ a: { b: leaf('1px') }, c: 2 })).toBe('nested-dtcg')
  })

  it('顶层全是字面量、键带斜杠 → flat-slash；不带斜杠 → flat-dot', () => {
    expect(detectFormat({ 'a/b': 1, c: 2 })).toBe('flat-slash')
    expect(detectFormat({ 'a.b': 1, c: 2 })).toBe('flat-dot')
  })

  it('flattenFigmaExport 对扁平映射按分隔符切分、用点号重新拼接路径', () => {
    const flat = flattenFigmaExport({ 'a/b/c': 1, d: 2 }, 'flat-slash')
    expect([...flat.entries()]).toEqual([['a.b.c', { value: 1 }], ['d', { value: 2 }]])
  })

  it('loadCodeSideTokens 缺文件时报中文错误并点名路径与构建命令', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ddmc-compare-figma-missing-'))
    createdDirs.push(dir)
    mkdirSync(dir, { recursive: true })
    expect(() => loadCodeSideTokens(dir)).toThrow(/primitive\.json[\s\S]*pnpm tokens:build/)
  })
})

describe('formatCompareReport：中文报告按四类分组，附路径与总数', () => {
  it('有差异时四个分组标题、每条差异、总数都在报告里', () => {
    const result: CompareResult = {
      format: 'nested-dtcg',
      missing: ['color.text.disabled'],
      extra: ['color.text.unknown'],
      valueDiffs: [
        { path: 'space.9', codeValue: '20px', figmaValue: '22px' },
        { path: 'widget.radius', codeValue: '7px', figmaValue: '8px' },
      ],
      aliasDiffs: [{ path: 'color.bg.brand', codeTarget: 'color.brand.default', figmaTarget: 'color.brand.hover' }],
    }
    const report = formatCompareReport(result)
    expect(report).toContain('检测到核对文件格式：嵌套 DTCG')
    expect(report).toContain('缺失（设计变量里有，Figma 导出里没有）：1 项')
    expect(report).toContain('  - color.text.disabled')
    expect(report).toContain('多余（Figma 导出里有，设计变量里没有）：1 项')
    expect(report).toContain('  - color.text.unknown')
    expect(report).toContain('取值不同：2 项')
    expect(report).toContain('  - space.9：设计变量 20px，Figma 22px')
    expect(report).toContain('  - widget.radius：设计变量 7px，Figma 8px')
    expect(report).toContain('别名不同：1 项')
    expect(report).toContain('  - color.bg.brand：设计变量指向 color.brand.default，Figma 指向 color.brand.hover')
    expect(report).toContain('核对完成：共发现 5 处差异。')
  })

  it('完全一致时报告明确说"完全一致"，不说"共发现 0 处差异"', () => {
    const result: CompareResult = { format: 'flat-dot', missing: [], extra: [], valueDiffs: [], aliasDiffs: [] }
    const report = formatCompareReport(result)
    expect(report).toContain('核对完成：设计变量与 Figma 导出完全一致。')
    expect(report).not.toContain('共发现')
  })
})

describe('compareFigmaVariables：直接喂已摊平的映射（不经过文件/格式识别），确认别名不同优先于取值不同判定', () => {
  it('两边都是别名、目标不同：即使解析后的字面量恰好相等，也报别名不同，不报取值不同', () => {
    const codeMap = new Map([
      ['a', { value: '{p.x}' }],
      ['p.x', { value: '#111111' }],
      ['p.y', { value: '#111111' }], // 与 p.x 取值恰好相同
    ])
    const figmaMap = new Map([
      ['a', { value: '{p.y}' }],
      ['p.x', { value: '#111111' }],
      ['p.y', { value: '#111111' }],
    ])
    const result = compareFigmaVariables(codeMap, figmaMap, 'nested-dtcg')
    expect(result.aliasDiffs).toEqual([{ path: 'a', codeTarget: 'p.x', figmaTarget: 'p.y' }])
    expect(result.valueDiffs).toEqual([])
  })
})

describe('CLI：pnpm tokens:compare-figma <文件>（main() 里的 compare-figma 子命令）', () => {
  it('缺少文件路径参数时报中文用法提示，退出码 1', async () => {
    const logSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      expect(await main(['compare-figma'])).toBe(1)
      expect(logSpy.mock.calls.flat().join('\n')).toContain('核对文件')
    } finally {
      logSpy.mockRestore()
    }
  })

  it('文件不存在时报中文错误，退出码 1', async () => {
    const logSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      expect(await main(['compare-figma', '/tmp/ddmc-does-not-exist-compare-figma.json'])).toBe(1)
      expect(logSpy.mock.calls.flat().join('\n')).toContain('不存在')
    } finally {
      logSpy.mockRestore()
    }
  })

  it('对真实仓库的 dist/figma/ 跑一次核对：故意给一个错误取值，能查出差异并以退出码 1 结束', async () => {
    // color.text.primary 是真实仓库里已经存在的设计变量（figma-writeback.test.ts 断言过它解析到
    // #1A1A1A），这里不需要自己搭一份完整的代码侧夹具，直接用 main() 走默认的真实 dist 目录，
    // 验证 cli.ts 里的参数解析、默认路径、退出码这几处"接线"是对的（比对算法本身已经在上面单独测过）。
    const figmaFile = tmpFigmaFile({ 'color.text.primary': '#000000' })
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
    try {
      expect(await main(['compare-figma', figmaFile])).toBe(1)
      const out = logSpy.mock.calls.flat().join('\n')
      expect(out).toContain('检测到核对文件格式：扁平映射（点号路径')
      expect(out).toContain('color.text.primary：设计变量 #1A1A1A，Figma #000000')
    } finally {
      logSpy.mockRestore()
    }
  })
})
