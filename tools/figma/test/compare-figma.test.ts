// Figma 变量核对（阶段 2 任务 6，fix round 1 修订）：与 dist/figma/{primitive,semantic,component}.json
// 逐条比对设计负责人从 Figma 导出的变量 JSON。fix round 1 的动机：走查确认了三条比对规则本身、也在
// "把我们自己的三个文件手工拼在一起"这种夹具上跑通了，但真实插件导出会暴露三处误报（数字/单位、
// rgba() 颜色、只传一个文件）与一处数据丢失（识别不出形状的条目被静默跳过）——这份测试文件在原有
// 覆盖基础上，为这四类问题各自加了失败测试（当时对应实现还没改，测试先红）。
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  compareFigmaFile,
  compareFigmaFiles,
  compareFigmaVariables,
  detectFormat,
  flattenFigmaExport,
  formatCompareReport,
  hasDifferences,
  loadCodeSideTokens,
  type CompareResult,
} from '../src/compare-figma.js'
import { main } from '../src/cli.js'
import { REPO_ROOT } from '../src/paths.js'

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

/** 造一份 "Figma 导出" 文件（内容任意，可以是嵌套 DTCG、Tokens Studio 原生、也可以是扁平映射），
 * 每次调用独立的临时目录，返回文件路径。 */
function tmpFigmaFile(content: unknown): string {
  const dir = mkdtempSync(join(tmpdir(), 'ddmc-compare-figma-input-'))
  createdDirs.push(dir)
  const file = join(dir, 'export.json')
  writeFileSync(file, JSON.stringify(content, null, 2))
  return file
}

/** DTCG 叶子夹具 */
function leaf(value: unknown, label = '标签') {
  return { $type: typeof value === 'number' ? 'number' : 'color', $value: value, $extensions: { 'com.ddmc': { label, provisional: true, figmaPath: 'x/y' } } }
}

/** Tokens Studio 原生叶子夹具（没有 $ 前缀，fix round 1 新支持的第三种格式） */
function tsLeaf(value: unknown, type = 'color') {
  return { value, type }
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

    expect(result.formats).toEqual([{ file: figmaFile, format: 'nested-dtcg' }])
    expect(result.warnings).toEqual([])
    expect(result.missing).toEqual(['color.text.disabled'])
    expect(result.extra).toEqual(['color.text.unknown'])
    expect(result.valueDiffs).toEqual([
      { path: 'space.9', codeValue: '20px', figmaValue: '22px' },
      { path: 'widget.radius', codeValue: '7px', figmaValue: '8px' },
    ])
    expect(result.aliasDiffs).toEqual([
      { path: 'color.bg.brand', codeTarget: 'color.brand.default', figmaTarget: 'color.brand.hover', codeResolved: '#00B740', figmaResolved: '#00A339' },
    ])
  })

  it('完全一致（含别名目标相同）时四类差异都是空，hasDifferences 为 false', () => {
    const codeDir = tmpCodeDir({
      primitive: { color: { ok: leaf('#334455', '占位色') } },
      semantic: { color: { alias: leaf('{color.ok}', '占位别名') } },
    })
    const figmaFile = tmpFigmaFile({ color: { ok: leaf('#334455'), alias: leaf('{color.ok}') } })

    const result = compareFigmaFile(codeDir, figmaFile)

    expect(result).toEqual<CompareResult>({
      formats: [{ file: figmaFile, format: 'nested-dtcg' }],
      missing: [],
      extra: [],
      valueDiffs: [],
      aliasDiffs: [],
      warnings: [],
    })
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

    expect(result.formats).toEqual([{ file: figmaFile, format: 'flat-slash' }])
    expect(result.missing).toEqual(['cell.width'])
    expect(result.extra).toEqual(['color.text.unknown-flat'])
    expect(result.valueDiffs).toEqual([{ path: 'cell.height', codeValue: '44px', figmaValue: '48px' }])
    expect(result.aliasDiffs).toEqual([]) // 扁平映射没有别名概念，这一类永远是空
  })

  it('完全一致时四类差异都是空', () => {
    const codeDir = tmpCodeDir({ component: { btn: { radius: leaf('6px', '按钮·圆角') } } })
    const figmaFile = tmpFigmaFile({ 'btn/radius': '6px' })

    const result = compareFigmaFile(codeDir, figmaFile)

    expect(result).toEqual<CompareResult>({
      formats: [{ file: figmaFile, format: 'flat-slash' }],
      missing: [],
      extra: [],
      valueDiffs: [],
      aliasDiffs: [],
      warnings: [],
    })
    expect(hasDifferences(result)).toBe(false)
  })

  it('点号路径变体：键里没有斜杠时按点号路径识别，同样能比对出取值不同（"比较划算"的第二种扁平写法）', () => {
    const codeDir = tmpCodeDir({ primitive: { opacity: { disabled: leaf(0.5, '透明度·禁用'), hover: leaf(0.8, '透明度·悬停') } } })
    const figmaFile = tmpFigmaFile({ 'opacity.disabled': 0.5, 'opacity.hover': 0.9 })

    const result = compareFigmaFile(codeDir, figmaFile)

    expect(result.formats).toEqual([{ file: figmaFile, format: 'flat-dot' }])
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

  it('flattenFigmaExport 对扁平映射按分隔符切分、用点号重新拼接路径；unrecognized 为空', () => {
    const { map, unrecognized } = flattenFigmaExport({ 'a/b/c': 1, d: 2 }, 'flat-slash')
    expect([...map.entries()]).toEqual([
      ['a.b.c', { value: 1 }],
      ['d', { value: 2 }],
    ])
    expect(unrecognized).toEqual([])
  })

  it('loadCodeSideTokens 缺文件时报中文错误并点名路径与构建命令', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ddmc-compare-figma-missing-'))
    createdDirs.push(dir)
    mkdirSync(dir, { recursive: true })
    expect(() => loadCodeSideTokens(dir)).toThrow(/primitive\.json[\s\S]*pnpm tokens:build/)
  })
})

describe('detectFormat / flattenFigmaExport：Tokens Studio 原生格式（{ value, type } 叶子，fix round 1 新增第三种格式）', () => {
  it('叶子是 { value, type }（没有 $ 前缀）时识别为 tokens-studio，并从 value 字段取值', () => {
    const data = { color: { text: { primary: tsLeaf('#1A1A1A') } } }
    expect(detectFormat(data)).toBe('tokens-studio')
    const { map, unrecognized } = flattenFigmaExport(data, 'tokens-studio')
    expect([...map.entries()]).toEqual([['color.text.primary', { value: '#1A1A1A' }]])
    expect(unrecognized).toEqual([])
  })

  it('Tokens Studio 格式下别名字符串同样能被识别、解析——"别名不同"这一类也适用', () => {
    const codeMap = new Map([
      ['color.bg.brand', { value: '{color.brand.default}' }],
      ['color.brand.default', { value: '#00B740' }],
      ['color.brand.hover', { value: '#00A339' }],
    ])
    const figmaMap = new Map([
      ['color.bg.brand', { value: '{color.brand.hover}' }],
      ['color.brand.default', { value: '#00B740' }],
      ['color.brand.hover', { value: '#00A339' }],
    ])
    const result = compareFigmaVariables(codeMap, figmaMap, 'tokens-studio')
    expect(result.aliasDiffs).toEqual([
      { path: 'color.bg.brand', codeTarget: 'color.brand.default', figmaTarget: 'color.brand.hover', codeResolved: '#00B740', figmaResolved: '#00A339' },
    ])
  })
})

describe('flattenFigmaExport：识别不出形状的条目进 unrecognized，不静默丢弃（fix round 1）', () => {
  it('嵌套树里混进一个裸标量（既不是 DTCG/Tokens Studio 叶子，也不能再往下走）：记进 unrecognized，其余正常叶子不受影响', () => {
    const data = {
      color: {
        text: {
          primary: leaf('#1A1A1A'),
          stray: '#OOPS', // 裸标量，不是任何一种支持的叶子形状，也不是能继续递归的分组对象
        },
      },
    }
    expect(detectFormat(data)).toBe('nested-dtcg') // 树里确实有正常叶子，格式识别不受这一条影响
    const { map, unrecognized } = flattenFigmaExport(data, 'nested-dtcg')
    expect([...map.keys()]).toEqual(['color.text.primary'])
    expect(unrecognized).toEqual(['color.text.stray'])
  })

  it('扁平映射里某个键的取值是对象/数组（不是字面量）：记进 unrecognized，不当成字面量塞进结果', () => {
    const data = { 'color/text/primary': '#1A1A1A', 'color/text/weird': { nested: true }, 'color/text/list': [1, 2] }
    expect(detectFormat(data)).toBe('flat-slash')
    const { map, unrecognized } = flattenFigmaExport(data, 'flat-slash')
    expect([...map.keys()]).toEqual(['color.text.primary'])
    expect(unrecognized.sort()).toEqual(['color.text.list', 'color.text.weird'])
  })
})

describe('compareFigmaFiles：多文件核对（fix round 1，替代"只能传一个文件、我们自己三个文件里随便一个单独核对都会把另外两个文件才有的路径全报成缺失"的限制）', () => {
  it('两个文件各自贡献不同的路径，合并后一起参与比对；缺失/多余基于并集判断', () => {
    const codeDir = tmpCodeDir({
      primitive: { color: { a: leaf('#111111', 'A'), b: leaf('#222222', 'B') } },
      component: { widget: { c: leaf('9px', 'C') } },
    })
    const fileColors = tmpFigmaFile({ color: { a: leaf('#111111') } }) // 只带 color.a
    const fileRest = tmpFigmaFile({ color: { b: leaf('#222222') }, widget: { c: leaf('9px') } }) // 带 color.b、widget.c

    const result = compareFigmaFiles(codeDir, [fileColors, fileRest])

    expect(result.formats).toEqual([
      { file: fileColors, format: 'nested-dtcg' },
      { file: fileRest, format: 'nested-dtcg' },
    ])
    expect(result.missing).toEqual([]) // 三个路径分别由两个文件凑齐，并集覆盖了代码侧全部路径
    expect(result.extra).toEqual([])
    expect(result.valueDiffs).toEqual([])
    expect(result.warnings).toEqual([])
  })

  it('同一个路径在两个文件里取值冲突：产出中文告警，比对时使用先出现的文件的取值，不覆盖、不崩溃', () => {
    const codeDir = tmpCodeDir({ primitive: { color: { a: leaf('#111111', 'A') } } })
    const file1 = tmpFigmaFile({ color: { a: leaf('#111111') } }) // 与代码侧一致
    const file2 = tmpFigmaFile({ color: { a: leaf('#999999') } }) // 冲突

    const result = compareFigmaFiles(codeDir, [file1, file2])

    expect(result.valueDiffs).toEqual([]) // 用 file1 的取值（与代码侧一致），不受 file2 冲突影响
    expect(result.warnings).toHaveLength(1)
    expect(result.warnings[0]).toContain('color.a')
    expect(result.warnings[0]).toContain(file1)
    expect(result.warnings[0]).toContain(file2)
  })

  it('同一个路径在两个文件里取值一致：不产生告警', () => {
    const codeDir = tmpCodeDir({ primitive: { color: { a: leaf('#111111', 'A') } } })
    const file1 = tmpFigmaFile({ color: { a: leaf('#111111') } })
    const file2 = tmpFigmaFile({ color: { a: leaf('#111111') } })

    const result = compareFigmaFiles(codeDir, [file1, file2])
    expect(result.warnings).toEqual([])
  })

  it('某个文件里识别不出形状的条目：告警里带上是哪个文件、哪个路径', () => {
    const codeDir = tmpCodeDir({ primitive: { color: { a: leaf('#111111', 'A') } } })
    const file1 = tmpFigmaFile({ color: { a: leaf('#111111'), stray: 'oops' } })

    const result = compareFigmaFiles(codeDir, [file1])
    expect(result.warnings).toHaveLength(1)
    expect(result.warnings[0]).toContain(file1)
    expect(result.warnings[0]).toContain('color.stray')
  })
})

describe('compareFigmaFiles：集合名包裹层剥离（Primitive/Semantic/Component，大小写不限，可带 "/模式" 后缀，fix round 1）', () => {
  it('顶层按集合名分组（大小写混用）：剥掉包裹层后正常识别路径，比对结果与不带包裹层等价', () => {
    const codeDir = tmpCodeDir({
      primitive: { color: { neutral: { '900': leaf('#1A1A1A', '中性色·900') } } },
      semantic: { color: { text: { primary: leaf('{color.neutral.900}', '文字·主要') } } },
    })
    const figmaFile = tmpFigmaFile({
      Primitive: { color: { neutral: { '900': leaf('#1A1A1A') } } },
      semantic: { color: { text: { primary: leaf('{color.neutral.900}') } } },
    })

    const result = compareFigmaFile(codeDir, figmaFile)
    expect(result.formats).toEqual([{ file: figmaFile, format: 'nested-dtcg' }])
    expect(result.missing).toEqual([])
    expect(result.extra).toEqual([])
    expect(result.valueDiffs).toEqual([])
    expect(result.aliasDiffs).toEqual([])
  })

  it('包裹层键带 "/模式" 后缀（如 "Semantic/Light"）时同样能识别、剥离', () => {
    const codeDir = tmpCodeDir({ semantic: { color: { text: { primary: leaf('#1A1A1A', '文字·主要') } } } })
    const figmaFile = tmpFigmaFile({ 'Semantic/Light': { color: { text: { primary: leaf('#1A1A1A') } } } })

    const result = compareFigmaFile(codeDir, figmaFile)
    expect(result.missing).toEqual([])
    expect(result.valueDiffs).toEqual([])
  })

  it('两个集合各自定义 color 分组下不同的子路径：剥离后要深度合并成一棵树，不能互相浅覆盖', () => {
    const codeDir = tmpCodeDir({
      primitive: { color: { neutral: { '900': leaf('#1A1A1A', '中性色·900') } } },
      semantic: { color: { text: { primary: leaf('#1A1A1A', '文字·主要') } } },
    })
    const figmaFile = tmpFigmaFile({
      Primitive: { color: { neutral: { '900': leaf('#1A1A1A') } } },
      Semantic: { color: { text: { primary: leaf('#1A1A1A') } } },
    })

    const result = compareFigmaFile(codeDir, figmaFile)
    // 两个集合都往 "color" 分组底下写了东西：合并后两条路径都要认得出来，任何一条"丢了"都说明
    // 合并时发生了浅覆盖（后一个集合的 color 分组整体顶掉前一个）
    expect(result.missing).toEqual([])
    expect(result.extra).toEqual([])
  })

  it('顶层键不全是集合名（混入一个普通扁平路径键）：不当作包裹层，原样走正常的格式识别', () => {
    const codeDir = tmpCodeDir({ primitive: { color: { a: leaf('#111111', 'A') } } })
    // "Primitive" 与 "color/text/other" 混在一起：不是"清一色集合名"，不应该被剥包裹层
    const figmaFile = tmpFigmaFile({ Primitive: { color: { a: leaf('#111111') } }, 'color/text/other': '#222222' })

    const result = compareFigmaFile(codeDir, figmaFile)
    // 包裹层没有被剥掉：Figma 侧路径变成 "Primitive.color.a"，不是 "color.a"，代码侧的 color.a
    // 因此"缺失"；这是刻意的安全退路（宁可提示人核对，也不要在结构不像预期时悄悄猜错）
    expect(result.missing).toEqual(['color.a'])
  })
})

describe('formatCompareReport：中文报告按四类分组，附路径与总数', () => {
  it('有差异时格式行、警告、四个分组标题、每条差异（含别名不同的双向解析值）、总数都在报告里', () => {
    const result: CompareResult = {
      formats: [{ file: 'export.json', format: 'nested-dtcg' }],
      missing: ['color.text.disabled'],
      extra: ['color.text.unknown'],
      valueDiffs: [
        { path: 'space.9', codeValue: '20px', figmaValue: '22px' },
        { path: 'widget.radius', codeValue: '7px', figmaValue: '8px' },
      ],
      aliasDiffs: [
        { path: 'color.bg.brand', codeTarget: 'color.brand.default', figmaTarget: 'color.brand.hover', codeResolved: '#00B740', figmaResolved: '#00A339' },
      ],
      warnings: [],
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
    expect(report).toContain('  - color.bg.brand：设计变量指向 color.brand.default（解析为 #00B740），Figma 指向 color.brand.hover（解析为 #00A339）')
    expect(report).toContain('核对完成：共发现 5 处差异。')
  })

  it('完全一致时报告明确说"完全一致"，不说"共发现 0 处差异"', () => {
    const result: CompareResult = { formats: [{ file: 'export.json', format: 'flat-dot' }], missing: [], extra: [], valueDiffs: [], aliasDiffs: [], warnings: [] }
    const report = formatCompareReport(result)
    expect(report).toContain('核对完成：设计变量与 Figma 导出完全一致。')
    expect(report).not.toContain('共发现')
  })

  it('多个核对文件时改用"检测到 N 个核对文件"，每个文件各自一行格式', () => {
    const result: CompareResult = {
      formats: [
        { file: 'a.json', format: 'nested-dtcg' },
        { file: 'b.json', format: 'flat-slash' },
      ],
      missing: [],
      extra: [],
      valueDiffs: [],
      aliasDiffs: [],
      warnings: [],
    }
    const report = formatCompareReport(result)
    expect(report).toContain('检测到 2 个核对文件：')
    expect(report).toContain('  - a.json：嵌套 DTCG（与回写文件同构）')
    expect(report).toContain('  - b.json：扁平映射（斜杠路径，如 "color/text/primary"）')
  })

  it('有警告时列出"警告：N 条"及每条内容', () => {
    const result: CompareResult = {
      formats: [{ file: 'a.json', format: 'nested-dtcg' }],
      missing: [],
      extra: [],
      valueDiffs: [],
      aliasDiffs: [],
      warnings: ['a.json 中路径 "color.stray" 的取值无法识别（不是受支持的变量叶子，也不是普通分组/字面量），已跳过，不参与比对。'],
    }
    const report = formatCompareReport(result)
    expect(report).toContain('警告：1 条')
    expect(report).toContain('  - a.json 中路径 "color.stray" 的取值无法识别')
  })
})

describe('compareFigmaVariables：直接喂已摊平的映射（不经过文件/格式识别）', () => {
  it('两边都是别名、目标不同：即使解析后的字面量恰好相等，也报别名不同（附双方解析值），不报取值不同', () => {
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
    expect(result.aliasDiffs).toEqual([{ path: 'a', codeTarget: 'p.x', figmaTarget: 'p.y', codeResolved: '#111111', figmaResolved: '#111111' }])
    expect(result.valueDiffs).toEqual([])
  })

  describe('数字与单位归一化（fix round 1：Figma Number 变量本来就是裸数字，之前逐字比较会把 9 与 "9px" 误报成差异）', () => {
    it('裸数字 vs 带 px/ms 单位的字符串、纯数字字符串，都不算差异', () => {
      const codeMap = new Map([
        ['space.9', { value: '9px' }],
        ['motion.duration.normal', { value: 200 }],
        ['opacity.disabled', { value: 0.4 }],
        ['font.weight.medium', { value: 500 }],
      ])
      const figmaMap = new Map([
        ['space.9', { value: 9 }], // 裸数字 vs "9px"
        ['motion.duration.normal', { value: '200ms' }], // 数字 vs 带 ms 单位的字符串
        ['opacity.disabled', { value: '0.4' }], // 数字 vs 纯数字字符串
        ['font.weight.medium', { value: '500' }],
      ])
      const result = compareFigmaVariables(codeMap, figmaMap, 'nested-dtcg')
      expect(result.valueDiffs).toEqual([])
    })

    it('数字比较允许 0.01 的容差，但不会掩盖真实差异', () => {
      const codeMap = new Map([
        ['a', { value: 0.4 }],
        ['b', { value: 0.4 }],
        ['space.9', { value: '20px' }],
      ])
      const figmaMap = new Map([
        ['a', { value: 0.405 }], // 差 0.005，容差内
        ['b', { value: 0.42 }], // 差 0.02，超出容差
        ['space.9', { value: 22 }], // 真实差异，不应该被单位归一化掩盖
      ])
      const result = compareFigmaVariables(codeMap, figmaMap, 'nested-dtcg')
      expect(result.valueDiffs.map((d) => d.path).sort()).toEqual(['b', 'space.9'])
    })
  })

  describe('颜色归一化：rgba()/RGBA() 与十六进制（含 3 位简写、8 位透明度）互相比较（fix round 1）', () => {
    it('至少 18 个真实回写取值是 rgba() 形式；这里验证它与等价的十六进制写法、以及大小写/空格不同的另一种 rgba() 写法都不算差异', () => {
      const codeMap = new Map([
        ['color.bg.mask', { value: 'rgba(0,0,0,0.5)' }],
        ['color.green.opacity9', { value: 'rgba(0,183,64,0.09)' }],
        ['color.white', { value: '#FFF' }], // 3 位简写
        ['color.loose', { value: 'RGBA(0, 0, 0, 0.50)' }], // 大写函数名、逗号后带空格
      ])
      const figmaMap = new Map([
        ['color.bg.mask', { value: '#00000080' }], // 8 位透明度十六进制
        ['color.green.opacity9', { value: '#00B74017' }], // 同一个颜色的 8 位十六进制写法
        ['color.white', { value: 'rgb(255,255,255)' }],
        ['color.loose', { value: 'rgba(0,0,0,0.5)' }],
      ])
      const result = compareFigmaVariables(codeMap, figmaMap, 'nested-dtcg')
      expect(result.valueDiffs).toEqual([])
    })

    it('颜色确实不同（RGB 或透明度）时仍然报出差异', () => {
      const codeMap = new Map([
        ['a', { value: 'rgba(0,0,0,0.5)' }],
        ['b', { value: '#FF0000' }],
      ])
      const figmaMap = new Map([
        ['a', { value: 'rgba(0,0,0,0.8)' }], // 透明度不同
        ['b', { value: 'rgb(0,255,0)' }], // 颜色不同
      ])
      const result = compareFigmaVariables(codeMap, figmaMap, 'nested-dtcg')
      expect(result.valueDiffs.map((d) => d.path).sort()).toEqual(['a', 'b'])
    })

    // fix round 1 item 3（review Minor #1）：compare-figma.ts 里 parseColor 在 parseColorToken 之上
    // 多做了一层 0-1 浮点范围校验（r/g/b 任一 < 0 或 > 1 就返回 null，越界的 rgb() 通道不会被当成
    // 合法颜色），但此前没有测试覆盖这条校验。r/g/b 越界时两侧都解析失败、退回按字符串逐字比较——
    // 只要字面写法不同就报差异，不依赖"越界数值刚好算出一个不相等的数"这种巧合（也不会被"数值凑巧
    // 不越界的另一种越界写法"误判成相同）。
    it('rgb() 通道越界（超过 255）时不会被当成合法颜色参与数值比较，退回字符串比较后仍然报出差异', () => {
      const codeMap = new Map([['a', { value: 'rgb(300,0,0)' }]])
      const figmaMap = new Map([['a', { value: '#FF0000' }]])
      const result = compareFigmaVariables(codeMap, figmaMap, 'nested-dtcg')
      expect(result.valueDiffs.map((d) => d.path)).toEqual(['a'])
    })

    // 非空判定（不是摆设）：两个数值不同、但按"不做越界校验、直接 Math.round(通道/255*255)"会
    // 舍入到同一个整数 300 的越界写法——去掉 parseColor 的越界校验之后实测验证过，这条用例会从
    // 失败变成通过（两者被误判成"同一个颜色"，valueDiffs 变成 []），证明这条校验确实在起作用，
    // 不是恰好通过的巧合断言。
    it('两个数值不同、但四舍五入后落在同一个越界整数（300）的 rgb() 字面量，不会被误判成相同颜色', () => {
      const codeMap = new Map([['a', { value: 'rgb(300,0,0)' }]])
      const figmaMap = new Map([['a', { value: 'rgb(300.4,0,0)' }]])
      const result = compareFigmaVariables(codeMap, figmaMap, 'nested-dtcg')
      expect(result.valueDiffs.map((d) => d.path)).toEqual(['a'])
    })

    // 透明度越界（负数或超过 1）：parseColor 的越界校验只检查 r/g/b（见上方两条用例覆盖的那段
    // 实现），从不检查 a，alpha 原样传递、不拒绝——按本任务简报"if the parser handles alpha range"
    // 的字面条件，这里不成立，不补一条"越界透明度被拒绝"的断言（那不是当前的真实行为，写这样的
    // 断言只会得到一条名不副实的假测试）。已在 fix round 1 报告的「关注点」一节记录这个调查结论。
  })

  describe('别名解析的健壮性：成环与悬空引用都不抛异常，原样体现成"取值不同"', () => {
    it('别名成环时不会死循环：超过层数上限后在取值里注明"解析层数过深"', () => {
      const codeMap = new Map([
        ['a', { value: '{b}' }],
        ['b', { value: '{a}' }],
      ])
      const figmaMap = new Map([['a', { value: '#111111' }]])
      const result = compareFigmaVariables(codeMap, figmaMap, 'nested-dtcg')
      expect(result.valueDiffs).toHaveLength(1)
      expect(result.valueDiffs[0]!.path).toBe('a')
      expect(result.valueDiffs[0]!.codeValue).toMatch(/解析层数过深/)
    })

    it('别名指向的路径不存在（悬空引用）时在取值里注明"无法解析"', () => {
      const codeMap = new Map([['x', { value: '{does.not.exist}' }]])
      const figmaMap = new Map([['x', { value: '#222222' }]])
      const result = compareFigmaVariables(codeMap, figmaMap, 'nested-dtcg')
      expect(result.valueDiffs).toHaveLength(1)
      expect(result.valueDiffs[0]!.codeValue).toMatch(/别名指向的路径不在比对范围内，无法解析/)
    })
  })
})

describe('CLI：pnpm tokens:compare-figma <文件1> [文件2 …]（main() 里的 compare-figma 子命令）', () => {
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

  it('fix round 1：多个路径里有几个不存在时，一次性把它们全部报出来，不是只报第一个', async () => {
    const logSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      const ok = tmpFigmaFile({ a: 1 })
      const code = await main(['compare-figma', ok, '/tmp/ddmc-nope-1.json', '/tmp/ddmc-nope-2.json'])
      expect(code).toBe(1)
      const out = logSpy.mock.calls.flat().join('\n')
      expect(out).toContain('/tmp/ddmc-nope-1.json')
      expect(out).toContain('/tmp/ddmc-nope-2.json')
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

  it('fix round 1：把仓库真实的三个回写文件本身依次作为三个核对参数，应与代码侧完全一致，退出码 0', async () => {
    // 回归验证：多文件合并、集合名包裹层探测（我们自己的文件顶层键从不是 Primitive/Semantic/
    // Component）在真实数据规模上都不会互相干扰、不会误报。
    const files = ['primitive.json', 'semantic.json', 'component.json'].map((f) => join(REPO_ROOT, 'packages/tokens/dist/figma', f))
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
    try {
      expect(await main(['compare-figma', ...files])).toBe(0)
      const out = logSpy.mock.calls.flat().join('\n')
      expect(out).toContain('核对完成：设计变量与 Figma 导出完全一致。')
    } finally {
      logSpy.mockRestore()
    }
  })

  it('fix round 1：扁平插件式导出（裸数字、8 位十六进制、需要顺着真实别名链解析才能对上的取值）只报出真实差异', async () => {
    // color.bg.mask 在真实仓库里是两跳别名（→ color.overlay.mask → color.neutral.1000-a50），
    // 最终解析到 "rgba(0,0,0,0.5)"；这里给它的 8 位十六进制等价写法，验证别名解析之后颜色归一化
    // 依然生效。space.9 真实取值别名解析到 "9px"（dimension.9）；给裸数字 9，验证数字归一化。
    // color.text.primary 给一个故意错误的值，验证真实差异不会被这两条归一化规则误吞掉。
    const figmaFile = tmpFigmaFile({ 'color.bg.mask': '#00000080', 'space.9': 9, 'color.text.primary': '#000000' })
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
    try {
      expect(await main(['compare-figma', figmaFile])).toBe(1)
      const out = logSpy.mock.calls.flat().join('\n')
      expect(out).not.toContain('color.bg.mask')
      expect(out).not.toContain('space.9：')
      expect(out).toContain('取值不同：1 项')
      expect(out).toContain('color.text.primary：设计变量 #1A1A1A，Figma #000000')
    } finally {
      logSpy.mockRestore()
    }
  })
})
