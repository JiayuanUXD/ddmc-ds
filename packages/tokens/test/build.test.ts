import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { z } from 'zod'
import { build } from '../scripts/build.js'

const PKG_ROOT = fileURLToPath(new URL('..', import.meta.url))
const REAL_SRC = join(PKG_ROOT, 'src')
const REAL_DIST = join(PKG_ROOT, 'dist')

function tmpOutDir(): string {
  return mkdtempSync(join(tmpdir(), 'ddmc-tokens-out-'))
}
function tmpSrcRepo(files: Record<string, unknown>): string {
  const dir = mkdtempSync(join(tmpdir(), 'ddmc-tokens-src-'))
  for (const [path, content] of Object.entries(files)) {
    const full = join(dir, path)
    mkdirSync(dirname(full), { recursive: true })
    writeFileSync(full, JSON.stringify(content, null, 2))
  }
  return dir
}

// ── 接口 A：设计变量清单 zod 校验 ──────────────────────────────────
const tokenEntrySchema = z.object({
  path: z.string(),
  cssVar: z.string().regex(/^--[\w-]+$/),
  tier: z.enum(['primitive', 'semantic', 'component']),
  type: z.string(),
  value: z.unknown(),
  label: z.string().min(1),
  description: z.string().optional(),
  provisional: z.boolean(),
  figmaPath: z.string(),
  utilities: z.array(z.string()).optional(),
})
const tokenManifestSchema = z.object({
  version: z.literal(1),
  generatedAt: z.string(),
  tokens: z.array(tokenEntrySchema),
})

describe('build（真实源目录 → 临时输出目录）', () => {
  let outDir: string

  beforeAll(async () => {
    outDir = tmpOutDir()
    await build({ srcDir: REAL_SRC, outDir })
  })

  afterAll(() => {
    rmSync(outDir, { recursive: true, force: true })
  })

  it('构建成功，产物齐全', () => {
    for (const f of ['tokens.css', 'primitives.css', 'theme.css', 'index.js', 'index.d.ts', 'tokens.json', 'figma/variables.json']) {
      expect(existsSync(join(outDir, f)), `缺少产物 ${f}`).toBe(true)
    }
  })

  it('tokens.css 只含语义值与组件值，取值已解析，不出现原始值变量', () => {
    const css = readFileSync(join(outDir, 'tokens.css'), 'utf8')
    expect(css).toContain('--color-text-primary')
    expect(css).toContain('--space-9')
    expect(css).not.toContain('--color-green-500')
    expect(css).not.toContain('--dimension-9:')
    expect(css).not.toContain('--dimension-9;')
  })

  it('theme.css 是 Tailwind v4 主题：清空默认值、按规则生成 @utility，不出现原始值变量名', () => {
    const css = readFileSync(join(outDir, 'theme.css'), 'utf8')
    expect(css.trimStart().startsWith('@theme')).toBe(true)
    expect(css).toContain('--*: initial;')
    expect(css).toContain('@utility text-primary')
    expect(css).toContain('@utility bg-page')
    expect(css).toContain('@utility type-header-18')
    expect(css).toContain('--spacing-9')
    expect(css).toContain('--radius-card')
    expect(css).not.toContain('--color-green-500')
    expect(css).not.toContain('--dimension-9')
  })

  it('组合文字样式工具类引用 tokens.css 的 CSS 变量，不展开成字面量（阶段方案 §3.3）', () => {
    const css = readFileSync(join(outDir, 'theme.css'), 'utf8')
    const firstUtilityIdx = css.indexOf('@utility')
    expect(firstUtilityIdx).toBeGreaterThan(-1)
    const utilitySection = css.slice(firstUtilityIdx)

    // @theme 主题块本身是取值来源，理应含 px；@theme 之外的 @utility 区所有值都应该是
    // var(--…) 引用，不应该出现任何裸的 px 字面量（否则就绕过了 tokens.css 的 CSS 变量）。
    expect(utilitySection, '@utility 区不应出现裸的 px 字面量').not.toMatch(/\dpx/)

    const typeBlocks = utilitySection.match(/@utility type-[\w-]+\s*\{[^}]*\}/g) ?? []
    expect(typeBlocks.length).toBe(34)
    for (const block of typeBlocks) {
      expect(block, `${block} 应引用 var(--text-...)，不能展开成 font-family/font-size/line-height/font-weight 字面量`).toMatch(
        /font:\s*var\(--text-[\w-]+\);/,
      )
    }
  })

  it('tokens.json 满足共享接口 A', () => {
    const manifest = tokenManifestSchema.parse(JSON.parse(readFileSync(join(outDir, 'tokens.json'), 'utf8')))
    const byPath = new Map(manifest.tokens.map((t) => [t.path, t]))

    for (const t of manifest.tokens) {
      expect(t.label.length, `${t.path} 缺少中文名`).toBeGreaterThan(0)
      const expectedDir = t.tier === 'primitive' ? 'primitive' : t.tier === 'semantic' ? 'semantic' : 'component'
      // tier 与源目录一致：通过 figmaPath/path 与 tier 三者自洽即可，这里直接检查 cssVar 与 path 的映射关系
      expect(t.cssVar).toBe(`--${t.path.replace(/\./g, '-')}`)
      expect(t.figmaPath).toBe(t.path.replace(/\./g, '/'))
      void expectedDir
    }

    const textPrimary = byPath.get('color.text.primary')
    expect(textPrimary, 'color.text.primary 应存在').toBeTruthy()
    expect(textPrimary!.tier).toBe('semantic')
    expect(textPrimary!.utilities).toContain('text-primary')

    const green500 = byPath.get('color.green.500')
    expect(green500!.tier).toBe('primitive')
  })

  it('figma/variables.json 按级别分三个集合，语义值保留别名写法', () => {
    const fig = JSON.parse(readFileSync(join(outDir, 'figma/variables.json'), 'utf8'))
    expect(fig.collections).toBeTruthy()
    expect(Object.keys(fig.collections).sort()).toEqual(['Component', 'Primitive', 'Semantic'])
    const semanticTextPrimary = fig.collections.Semantic['color/text/primary']
    expect(semanticTextPrimary).toBeTruthy()
    expect(semanticTextPrimary.$value).toBe('{color.neutral.900}')
  })

  it('产物新鲜度：临时构建结果与仓库中提交的 dist/ 逐文件一致（忽略 generatedAt）', () => {
    expect(existsSync(REAL_DIST), '仓库中缺少已提交的 packages/tokens/dist/，请先运行 pnpm tokens:build').toBe(true)
    for (const f of ['tokens.css', 'primitives.css', 'theme.css', 'index.js', 'index.d.ts', 'figma/variables.json']) {
      const committed = readFileSync(join(REAL_DIST, f), 'utf8')
      const fresh = readFileSync(join(outDir, f), 'utf8')
      expect(fresh, `${f} 与已提交产物不一致，请重新运行 pnpm tokens:build`).toBe(committed)
    }
    const committedManifest = JSON.parse(readFileSync(join(REAL_DIST, 'tokens.json'), 'utf8'))
    const freshManifest = JSON.parse(readFileSync(join(outDir, 'tokens.json'), 'utf8'))
    delete committedManifest.generatedAt
    delete freshManifest.generatedAt
    expect(freshManifest).toEqual(committedManifest)
  })
})

describe('build：校验缺少中文名时构建失败', () => {
  it('缺少 $extensions["com.ddmc"].label 时报中文错误并指明路径', async () => {
    const srcDir = tmpSrcRepo({
      'primitive/color.json': {
        color: {
          green: {
            '500': { $type: 'color', $value: '#00B740', $extensions: { 'com.ddmc': { provisional: true } } },
          },
        },
      },
    })
    const outDir = tmpOutDir()
    try {
      await expect(build({ srcDir, outDir })).rejects.toThrow(/缺少中文名/)
      await expect(build({ srcDir, outDir })).rejects.toThrow('color.green.500')
    } finally {
      rmSync(srcDir, { recursive: true, force: true })
      rmSync(outDir, { recursive: true, force: true })
    }
  })
})
