// 跟进计划 F3（设计负责人 2026-09-30 的决定，计划「代为决定」R3）：文档站的中文字号降一级，只缩小汉字与全角标点，英文、数字、代码不变。
// 做法是每个 docs.text.<层级> 的字体列表最前面放一个只覆盖汉字的字体别名（ddmc-docs-cjk-<层级>），别名的 @font-face 由设计变量在构建期生成：
// `@font-face` 的描述符里不能写 var()，size-adjust、unicode-range、src 只能是字面量，所以由 pnpm tokens:build 写进 dist/docs-cjk-fonts.css，
// 文档站的 docs.css 引入它。这里测生成结果与构建期校验；字宽在浏览器里实测见 apps/docs/test/browser/cjk-typography.test.tsx。
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { build } from '../scripts/build.js'
import { DOCS_CJK_ALIAS_PREFIX, DOCS_CJK_FONTS_FILE, sizeAdjustPercent } from '../scripts/docs-cjk-fonts.js'

const PKG_ROOT = fileURLToPath(new URL('..', import.meta.url))
const REAL_SRC = join(PKG_ROOT, 'src')

interface ManifestToken {
  path: string
  type: string
  tier: string
  value: unknown
}

interface ParsedFontFace {
  family: string
  weight: string
  src: string
  sizeAdjust: string
  unicodeRange: string
  /** 声明的属性名，按出现顺序 */
  properties: string[]
}

/** 把生成的 CSS 拆成一条条 @font-face：每条的描述符取值（去掉 font-family 的引号） */
function parseFontFaces(css: string): ParsedFontFace[] {
  return [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((match) => {
    const declarations = new Map<string, string>()
    for (const declaration of match[1]!.split(';')) {
      const colon = declaration.indexOf(':')
      if (colon === -1) continue
      declarations.set(declaration.slice(0, colon).trim(), declaration.slice(colon + 1).trim())
    }
    return {
      family: (declarations.get('font-family') ?? '').replace(/^"|"$/g, ''),
      weight: declarations.get('font-weight') ?? '',
      src: declarations.get('src') ?? '',
      sizeAdjust: declarations.get('size-adjust') ?? '',
      unicodeRange: declarations.get('unicode-range') ?? '',
      properties: [...declarations.keys()],
    }
  })
}

const px = (value: unknown) => {
  const match = /^(\d+(?:\.\d+)?)px$/.exec(String(value))
  if (!match) throw new Error(`不是像素值：${String(value)}`)
  return Number(match[1])
}

describe(`${DOCS_CJK_FONTS_FILE}：真实源目录构建出的「只缩小汉字」字体别名（跟进计划 F3）`, () => {
  let outDir: string
  let byPath: Map<string, ManifestToken>
  let faces: ParsedFontFace[]
  let css: string

  beforeAll(async () => {
    outDir = mkdtempSync(join(tmpdir(), 'ddmc-tokens-cjk-'))
    await build({ srcDir: REAL_SRC, outDir })
    const manifest = JSON.parse(readFileSync(join(outDir, 'tokens.json'), 'utf8')) as { tokens: ManifestToken[] }
    byPath = new Map(manifest.tokens.map((t) => [t.path, t]))
    css = readFileSync(join(outDir, DOCS_CJK_FONTS_FILE), 'utf8')
    faces = parseFontFaces(css)
  })

  afterAll(() => {
    rmSync(outDir, { recursive: true, force: true })
  })

  const cjkLevels = () =>
    [...byPath.keys()]
      .filter((p) => p.startsWith('docs.font.cjk-size.'))
      .map((p) => p.slice('docs.font.cjk-size.'.length))
      .sort()
  const weightKeys = () =>
    [...byPath.keys()]
      .filter((p) => p.startsWith('docs.font.cjk-local.'))
      .map((p) => p.slice('docs.font.cjk-local.'.length))

  it('每个登记了中文字号的层级 × 每个字重（400、500、600）恰好一条 @font-face，按层级、字重排好；代码（等宽）没有别名', () => {
    const levels = cjkLevels()
    expect(levels, '14 个层级登记了中文字号（docs.text.* 里除了代码的全部）').toEqual(
      ['badge', 'body', 'brand', 'button-sm', 'card-title', 'h1', 'h2', 'h3', 'label', 'nav', 'search-input', 'table', 'table-head', 'toc'].sort(),
    )
    expect(levels).not.toContain('code')
    const weights = weightKeys().map((key) => String(byPath.get(`font.weight.${key}`)?.value))
    expect([...weights].sort(), '字重就是 docs.text.* 用到的三档').toEqual(['400', '500', '600'])
    expect(faces.map((f) => `${f.family} ${f.weight}`)).toEqual(
      levels.flatMap((level) => [...weights].sort().map((weight) => `${DOCS_CJK_ALIAS_PREFIX}${level} ${weight}`)),
    )
    expect(faces.some((f) => f.family.endsWith('-code')), '代码不参与').toBe(false)
  })

  it('size-adjust = 中文字号 ÷ 原字号，写成百分比（四位小数、只进不舍）；乘回原字号不小于中文字号、多出不到万分之一像素', () => {
    for (const level of cjkLevels()) {
      const base = px((byPath.get(`docs.text.${level}`)!.value as { fontSize: string }).fontSize)
      const cjk = px(byPath.get(`docs.font.cjk-size.${level}`)!.value)
      expect(Number.isInteger(cjk), `${level} 的中文字号是整数像素`).toBe(true)
      for (const face of faces.filter((f) => f.family === `${DOCS_CJK_ALIAS_PREFIX}${level}`)) {
        expect(face.sizeAdjust, `${level} ${face.weight}`).toBe(sizeAdjustPercent(cjk, base))
        const rendered = (base * Number.parseFloat(face.sizeAdjust)) / 100
        // 只进不舍：渲染出的汉字字号不能比整数像素小一点点（浏览器按 1/64 像素向下取整排版，25/28 若舍成 89.2857%，两个汉字量出来是 49.984 而不是 50）
        expect(rendered, `${level}：${base} × ${face.sizeAdjust} = ${rendered}`).toBeGreaterThanOrEqual(cjk)
        expect(rendered - cjk, `${level}：${base} × ${face.sizeAdjust} = ${rendered}`).toBeLessThan(0.0001)
      }
    }
    // 两个具体的数，免得公式本身写反：一级标题 25/28（89.28571…% 进位为 89.2858%），正文 14/16
    expect(faces.find((f) => f.family === `${DOCS_CJK_ALIAS_PREFIX}h1`)?.sizeAdjust).toBe('89.2858%')
    expect(faces.find((f) => f.family === `${DOCS_CJK_ALIAS_PREFIX}body`)?.sizeAdjust).toBe('87.5%')
  })

  it('src 只有 local()（系统里装着的中文字体，不发网络请求），按字重取 docs.font.cjk-local.<字重> 登记的名字，顺序不变', () => {
    expect(css, '没有 url()：别名只用本机字体').not.toMatch(/url\(/)
    for (const key of weightKeys()) {
      const names = byPath.get(`docs.font.cjk-local.${key}`)!.value as string[]
      expect(Array.isArray(names) && names.length > 0, `docs.font.cjk-local.${key} 是一串字体名`).toBe(true)
      const expected = names.map((name) => `local("${name}")`).join(', ')
      const weight = String(byPath.get(`font.weight.${key}`)!.value)
      for (const face of faces.filter((f) => f.weight === weight)) expect(face.src, `${face.family} ${weight}`).toBe(expected)
    }
  })

  it('unicode-range 取 docs.font.cjk-unicode-range（每条都一样）；描述符只有这五个，没有 font-display 之类多余的东西', () => {
    const range = byPath.get('docs.font.cjk-unicode-range')!.value as string
    for (const face of faces) {
      expect(face.unicodeRange).toBe(range)
      expect(face.properties).toEqual(['font-family', 'src', 'font-weight', 'size-adjust', 'unicode-range'])
    }
  })

  it('docs.text.<层级> 的字体列表：最前面是该层级的别名，后面原样是共用的 font.family.base（它本身不改）；代码仍是等宽字体、不带别名', () => {
    const base = byPath.get('font.family.base')!.value
    expect(base, '共用的 font.family.base 不改（组件预览与导出页面也用它）').toBe('PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif')
    for (const level of cjkLevels()) {
      expect((byPath.get(`docs.text.${level}`)!.value as { fontFamily: string }).fontFamily).toBe(`${DOCS_CJK_ALIAS_PREFIX}${level}, ${String(base)}`)
    }
    const code = byPath.get('docs.text.code')!.value as { fontFamily: string }
    expect(code.fontFamily).not.toContain(DOCS_CJK_ALIAS_PREFIX)
    expect(code.fontFamily.startsWith('ui-monospace')).toBe(true)
  })

  it('文件开头写明由构建生成、请勿手改，以及出处（设计负责人 2026-09-30 的决定）', () => {
    expect(css.startsWith('/*')).toBe(true)
    expect(css).toContain('请勿手改')
    expect(css).toContain('2026-09-30')
  })
})

describe('sizeAdjustPercent：中文字号 ÷ 原字号，百分比四位小数、只进不舍，去掉多余的 0', () => {
  it('各层级的取值：除得尽的原样（87.5%、90%），除不尽的在第四位小数进位（25/28 = 89.28571…% → 89.2858%）', () => {
    expect(sizeAdjustPercent(25, 28)).toBe('89.2858%')
    expect(sizeAdjustPercent(21, 24)).toBe('87.5%')
    expect(sizeAdjustPercent(18, 20)).toBe('90%')
    expect(sizeAdjustPercent(14, 16)).toBe('87.5%')
    expect(sizeAdjustPercent(16, 18)).toBe('88.8889%')
    expect(sizeAdjustPercent(12, 14)).toBe('85.7143%')
    expect(sizeAdjustPercent(11, 13)).toBe('84.6154%')
    expect(sizeAdjustPercent(11, 12)).toBe('91.6667%')
    expect(sizeAdjustPercent(9, 10)).toBe('90%')
  })
})

describe('构建期校验：别名、中文字号、字体名、覆盖范围对不上时构建失败（夹具）', () => {
  const temps: string[] = []
  afterAll(() => {
    for (const dir of temps) rmSync(dir, { recursive: true, force: true })
  })

  const label = (text: string) => ({ 'com.ddmc': { label: text, provisional: true } })
  /** 最小的源目录：原始字体、字号、字重 + 给定的 app/docs.json */
  function fixture(docs: Record<string, unknown>): { srcDir: string; outDir: string } {
    const srcDir = mkdtempSync(join(tmpdir(), 'ddmc-tokens-cjk-src-'))
    const outDir = mkdtempSync(join(tmpdir(), 'ddmc-tokens-cjk-out-'))
    temps.push(srcDir, outDir)
    const files: Record<string, unknown> = {
      'primitive/typography.json': {
        font: {
          family: { base: { $type: 'fontFamily', $value: 'PingFang SC, sans-serif', $extensions: label('字族·基础'), $description: '夹具' } },
          size: {
            '14': { $type: 'dimension', $value: '14px', $extensions: label('字号·14'), $description: '夹具' },
            '16': { $type: 'dimension', $value: '16px', $extensions: label('字号·16'), $description: '夹具' },
          },
          weight: {
            regular: { $type: 'fontWeight', $value: 400, $extensions: label('字重·常规'), $description: '夹具' },
            semibold: { $type: 'fontWeight', $value: 600, $extensions: label('字重·中粗'), $description: '夹具' },
          },
        },
      },
      'app/docs.json': { docs },
    }
    for (const [path, content] of Object.entries(files)) {
      mkdirSync(dirname(join(srcDir, path)), { recursive: true })
      writeFileSync(join(srcDir, path), JSON.stringify(content, null, 2))
    }
    return { srcDir, outDir }
  }

  const bodyText = (fontFamily: string) => ({
    $type: 'typography',
    $value: { fontFamily, fontSize: '{font.size.16}', lineHeight: '24px', fontWeight: '{font.weight.regular}' },
    $extensions: label('文档站·文字·正文'),
  })
  const cjkFont = (overrides: Record<string, unknown> = {}) => ({
    'cjk-size': { body: { $type: 'dimension', $value: '{font.size.14}', $extensions: label('文档站·中文字号·正文') } },
    'cjk-local': {
      regular: { $type: 'fontFamily', $value: ['PingFangSC-Regular', 'PingFang SC Regular'], $extensions: label('文档站·中文别名·常规字体') },
      semibold: { $type: 'fontFamily', $value: ['PingFangSC-Semibold', 'PingFang SC Semibold'], $extensions: label('文档站·中文别名·中粗字体') },
    },
    'cjk-unicode-range': { $type: 'string', $value: 'U+3000-303F, U+4E00-9FFF', $extensions: label('文档站·中文别名·覆盖范围') },
    ...overrides,
  })

  it('合格的夹具：正文一条别名、两个字重；size-adjust 87.5%', async () => {
    const { srcDir, outDir } = fixture({ text: { body: bodyText(`${DOCS_CJK_ALIAS_PREFIX}body, {font.family.base}`) }, font: cjkFont() })
    await build({ srcDir, outDir })
    const faces = parseFontFaces(readFileSync(join(outDir, DOCS_CJK_FONTS_FILE), 'utf8'))
    expect(faces.map((f) => `${f.family} ${f.weight} ${f.sizeAdjust}`)).toEqual([`${DOCS_CJK_ALIAS_PREFIX}body 400 87.5%`, `${DOCS_CJK_ALIAS_PREFIX}body 600 87.5%`])
    expect(faces[0]!.src).toBe('local("PingFangSC-Regular"), local("PingFang SC Regular")')
    expect(faces[0]!.unicodeRange).toBe('U+3000-303F, U+4E00-9FFF')
  })

  it('一个中文字号都没登记（其它包、夹具的常见情形）：照样写出文件，只有开头的说明，没有 @font-face', async () => {
    const { srcDir, outDir } = fixture({ text: { body: bodyText('{font.family.base}') } })
    await build({ srcDir, outDir })
    const css = readFileSync(join(outDir, DOCS_CJK_FONTS_FILE), 'utf8')
    expect(parseFontFaces(css)).toEqual([])
    expect(css).toContain('请勿手改')
  })

  it('登记了中文字号，但 docs.text 的同名层级不存在：报错并点名', async () => {
    const { srcDir, outDir } = fixture({ text: {}, font: cjkFont() })
    await expect(build({ srcDir, outDir })).rejects.toThrow(/docs\.text\.body/)
  })

  it('登记了中文字号，但 docs.text.<层级> 的字体列表最前面不是该层级的别名：报错（别名就白生成了）', async () => {
    const { srcDir, outDir } = fixture({ text: { body: bodyText('{font.family.base}') }, font: cjkFont() })
    await expect(build({ srcDir, outDir })).rejects.toThrow(new RegExp(`${DOCS_CJK_ALIAS_PREFIX}body`))
  })

  it('docs.text.<层级> 用了别名，却没有登记它的中文字号：报错（引用了一个不存在的字体，会悄悄退回原字号）', async () => {
    const { srcDir, outDir } = fixture({
      text: { body: bodyText(`${DOCS_CJK_ALIAS_PREFIX}body, {font.family.base}`), nav: bodyText(`${DOCS_CJK_ALIAS_PREFIX}nav, {font.family.base}`) },
      font: cjkFont(),
    })
    await expect(build({ srcDir, outDir })).rejects.toThrow(/docs\.font\.cjk-size\.nav/)
  })

  it('中文字号或原字号不是像素值：报错', async () => {
    const { srcDir, outDir } = fixture({
      text: { body: bodyText(`${DOCS_CJK_ALIAS_PREFIX}body, {font.family.base}`) },
      font: cjkFont({ 'cjk-size': { body: { $type: 'dimension', $value: '0.875rem', $extensions: label('文档站·中文字号·正文') } } }),
    })
    await expect(build({ srcDir, outDir })).rejects.toThrow(/px/)
  })

  it('docs.font.cjk-local.<字重> 的字重名在 font.weight.* 里找不到：报错', async () => {
    const font = cjkFont()
    ;(font['cjk-local'] as Record<string, unknown>).heavy = { $type: 'fontFamily', $value: ['PingFangSC-Heavy'], $extensions: label('文档站·中文别名·特粗字体') }
    const { srcDir, outDir } = fixture({ text: { body: bodyText(`${DOCS_CJK_ALIAS_PREFIX}body, {font.family.base}`) }, font })
    await expect(build({ srcDir, outDir })).rejects.toThrow(/font\.weight\.heavy/)
  })

  it('登记了中文字号，却没有覆盖范围或本机字体名：报错', async () => {
    const noRange = cjkFont()
    delete (noRange as Record<string, unknown>)['cjk-unicode-range']
    const a = fixture({ text: { body: bodyText(`${DOCS_CJK_ALIAS_PREFIX}body, {font.family.base}`) }, font: noRange })
    await expect(build(a)).rejects.toThrow(/docs\.font\.cjk-unicode-range/)
    const noLocal = cjkFont()
    delete (noLocal as Record<string, unknown>)['cjk-local']
    const b = fixture({ text: { body: bodyText(`${DOCS_CJK_ALIAS_PREFIX}body, {font.family.base}`) }, font: noLocal })
    await expect(build(b)).rejects.toThrow(/docs\.font\.cjk-local/)
  })
})
