import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { build, requireFirstUtility } from '../scripts/build.js'
import { cssVarFromPathSegments, tokenManifestSchema } from '../src/manifest.js'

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

/**
 * 独立扫描一个 tier 目录下的真实 JSON 源文件，得出它实际定义了哪些设计变量路径——不依赖
 * build.ts 自己的 tierFromFilePath 计算，用于反向验证 tokens.json 里的 tier 字段没有算错
 * （阶段 1 任务 6：build.test.ts 曾经的 `expectedDir` 是个没有实际用到的死断言）。
 */
function collectTokenPathsFromDir(dir: string): Set<string> {
  const paths = new Set<string>()
  function walkNode(node: unknown, prefix: string[]): void {
    if (!node || typeof node !== 'object') return
    if ('$type' in (node as Record<string, unknown>)) {
      paths.add(prefix.join('.'))
      return
    }
    for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
      if (key.startsWith('$')) continue
      walkNode(value, [...prefix, key])
    }
  }
  function walkDir(d: string): void {
    for (const entry of readdirSync(d, { withFileTypes: true })) {
      const full = join(d, entry.name)
      if (entry.isDirectory()) walkDir(full)
      else if (entry.isFile() && entry.name.endsWith('.json')) walkNode(JSON.parse(readFileSync(full, 'utf8')), [])
    }
  }
  walkDir(dir)
  return paths
}

// ── 接口 A/D：设计变量清单 zod 校验，改用 src/manifest.ts 里唯一的一份定义（阶段 2 任务 4
// 需求 4）——此前这里单独维护一份本地 schema，tier 枚举没有同步阶段 2 新增的 'app'，一旦真实
// 清单里出现 app 级别的变量（本次任务把 docs.*/viewer.* 移到 src/app/）就会在这里校验失败。

// 阶段 3 修复轮 Track D：源文件层面直接断言——上面构建产物层面的等值断言即使字面量重复也会通过
// （两份独立字面量凑巧相同时同样"相等"），这里额外钉住"确实改成了别名写法"这件事本身，源文件里不应该
// 再各自维护一份独立字面量。typography 是复合类型，本仓库的既有惯例是整份 $value 用一个字符串别名
// （而不是逐字段分别别名——那是弃用流程"新旧两个不同路径需要分别核对"时才用的写法，见
// 已删除（2026-10-09）的 product-image-tag-single.json 的 text 字段；这里是"消灭重复定义"，两者语义完全相同，直接整份
// 别名最简单、构建期 Style Dictionary 原生支持解析出同一个对象）。
describe('组件值字面量去重：badge.label-text-small / keyboard.key-text 改为别名（Track D，源文件层面）', () => {
  it('badge.json 的 label-text-small.$value 是字符串别名 "{text.header.10}"，不是独立的字面量对象', () => {
    const raw = JSON.parse(readFileSync(join(REAL_SRC, 'component/badge.json'), 'utf8')) as { badge: Record<string, { $value: unknown }> }
    expect(raw.badge['label-text-small']?.$value).toBe('{text.header.10}')
  })

  it('keyboard.json 的 key-text.$value 是字符串别名 "{color.neutral.1000}"，不是独立的 "#000000" 字面量', () => {
    const raw = JSON.parse(readFileSync(join(REAL_SRC, 'component/keyboard.json'), 'utf8')) as { keyboard: Record<string, { $value: unknown }> }
    expect(raw.keyboard['key-text']?.$value).toBe('{color.neutral.1000}')
  })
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
    for (const f of [
      'tokens.css', 'primitives.css', 'theme.css', 'index.js', 'index.d.ts', 'tokens.json', 'tokens-lite.json',
      'figma/primitive.json', 'figma/semantic.json', 'figma/component.json', 'figma/composite.json',
      'figma/composite-checklist.md',
      // 跟进计划 F3：文档站「只缩小汉字」的字体别名（见 test/docs-cjk-fonts.test.ts）
      'docs-cjk-fonts.css',
    ]) {
      expect(existsSync(join(outDir, f)), `缺少产物 ${f}`).toBe(true)
    }
  })

  it('tokens-lite.json：按 $type 分组的路径列表，与 tokens.json 条目一一对应（数量、分组都不漏不多）', () => {
    const full = JSON.parse(readFileSync(join(outDir, 'tokens.json'), 'utf8')) as { tokens: Array<{ path: string; type: string }> }
    const lite = JSON.parse(readFileSync(join(outDir, 'tokens-lite.json'), 'utf8')) as { version: number; generatedAt: string; byType: Record<string, string[]> }

    const expectedByType: Record<string, string[]> = {}
    for (const e of full.tokens) (expectedByType[e.type] ??= []).push(e.path)
    expect(lite.byType).toEqual(expectedByType)

    const liteTotal = Object.values(lite.byType).reduce((sum, arr) => sum + arr.length, 0)
    expect(liteTotal).toBe(full.tokens.length)
  })

  // Track F（final-review.md I3）：packages/ui/src/token-values.ts 只需要 values.space/
  // values.radius/values.menu.arrowRight 这几个数值，却要 import 整份 values（~70KB，含全部
  // 600+ 组件值分组，如 location-bar.welfareStampText），运行时 bundle 因此白白背上一份从未用到
  // 的数据。构建脚本改为额外产出一份小的数值模块（numeric.js/numeric.d.ts），只含
  // token-values.ts 真正需要的几个分组，token-values.ts 改从这里导入。
  describe('numeric 数值小模块（Track F，取代 token-values.ts 对整份 values 的依赖）', () => {
    it('产出 numeric.js 与 numeric.d.ts', () => {
      expect(existsSync(join(outDir, 'numeric.js')), '缺少产物 numeric.js').toBe(true)
      expect(existsSync(join(outDir, 'numeric.d.ts')), '缺少产物 numeric.d.ts').toBe(true)
    })

    it('只含 token-values.ts 需要的顶层分组（space/radius/menu/noticeBar），不含其它任何组件值分组', async () => {
      const mod = (await import(pathToFileURL(join(outDir, 'numeric.js')).href)) as { numeric: Record<string, unknown> }
      expect(Object.keys(mod.numeric).sort()).toEqual(['menu', 'noticeBar', 'radius', 'space'])
    })

    it('space/radius 子树与完整 values 里的对应子树逐字段一致，menu.arrowRight、noticeBar 的跑马灯速度与停顿也一致——不是另外维护一份、可能漂移的副本', async () => {
      const full = (await import(pathToFileURL(join(outDir, 'index.js')).href)) as {
        values: { space: unknown; radius: unknown; menu: { arrowRight: unknown }; noticeBar: { marqueeSpeed: unknown; marqueeHold: unknown; marqueeRounds: unknown } }
      }
      const numericMod = (await import(pathToFileURL(join(outDir, 'numeric.js')).href)) as {
        numeric: { space: unknown; radius: unknown; menu: { arrowRight: unknown }; noticeBar: unknown }
      }
      expect(numericMod.numeric.space).toEqual(full.values.space)
      expect(numericMod.numeric.radius).toEqual(full.values.radius)
      expect(numericMod.numeric.menu).toEqual({ arrowRight: full.values.menu.arrowRight })
      expect(numericMod.numeric.noticeBar).toEqual({
        marqueeHold: full.values.noticeBar.marqueeHold,
        marqueeRounds: full.values.noticeBar.marqueeRounds,
        marqueeSpeed: full.values.noticeBar.marqueeSpeed,
      })
      expect((numericMod.numeric.noticeBar as { marqueeSpeed: unknown }).marqueeSpeed).toBe(40)
      expect(typeof full.values.noticeBar.marqueeSpeed).toBe('number')
      expect(full.values.noticeBar.marqueeRounds).toBe(3)
    })

    it('numeric.js 体积远小于含全部分组的 index.js（证明真的是"小模块"，不是整份 values 换个文件名）', () => {
      const numericBytes = statSync(join(outDir, 'numeric.js')).size
      const indexBytes = statSync(join(outDir, 'index.js')).size
      expect(numericBytes).toBeLessThan(indexBytes * 0.1)
      expect(numericBytes).toBeLessThan(3000)
    })

    it('不包含无关组件值分组的痕迹（如 welfareStampText，location-bar 的字段，只是众多例子之一）', () => {
      const text = readFileSync(join(outDir, 'numeric.js'), 'utf8')
      expect(text).not.toContain('welfareStampText')
      expect(text).not.toContain('locationBar')
      expect(text).not.toContain('tabBar')
    })
  })

  it('index.d.ts：ColorTokenPath/GradientTokenPath 包含 Tag 自定义色调/渐变真实用到的路径（P3-R17，验证真的覆盖了促销栏这类 TSX 调用方，见 packages/ui/src/tag/Tag.tsx）', () => {
    const dts = readFileSync(join(outDir, 'index.d.ts'), 'utf8')
    const interfaceMatch = dts.match(/export interface TokenPathsByType \{([^}]*)\}/)
    expect(interfaceMatch, 'index.d.ts 应该有 TokenPathsByType 接口').toBeTruthy()
    const fields = new Map(
      interfaceMatch![1]!
        .trim()
        .split('; ')
        .map((field) => {
          const idx = field.indexOf(': ')
          return [field.slice(0, idx), field.slice(idx + 2)] as const
        }),
    )
    const colorPaths = fields.get('color')!.split(' | ')
    const gradientPaths = fields.get('gradient')!.split(' | ')
    expect(colorPaths).toEqual(expect.arrayContaining(['"promo-bar.discount-bg"', '"promo-bar.surge-text"', '"color.text.inverse"']))
    expect(gradientPaths).toEqual(expect.arrayContaining(['"promo-bar.surge-bg"', '"promo-bar.top-tag-bg"']))
    // 颜色/渐变互斥：同一个路径不会同时出现在两个联合里（$type 只能是其中一个）
    expect(colorPaths.some((p) => gradientPaths.includes(p))).toBe(false)
    expect(dts).toContain(`export type ColorTokenPath = TokenPathOf<'color'>`)
    expect(dts).toContain(`export type GradientTokenPath = TokenPathOf<'gradient'>`)
  })

  // 阶段 3 修复轮 Track D（final-review.md minor："badge.label-text-small is a literal equal to
  // text.header.10. keyboard.key-text is a literal #000000"）：两处组件值原来是独立字面量，恰好与
  // 别处已登记的设计变量取值相同——改成别名后两者不会再悄悄各自漂移（改其中一个，另一个自动跟着变），
  // 且解析出的最终取值必须与"被别名的那个"完全一致（构建产物层面验证，不只是源文件字符串对不对）。
  it('badge.label-text-small 解析后的最终取值与 text.header.10 完全一致（Track D：改字面量为别名）', () => {
    const full = JSON.parse(readFileSync(join(outDir, 'tokens.json'), 'utf8')) as { tokens: Array<{ path: string; value: unknown }> }
    const byPath = new Map(full.tokens.map((t) => [t.path, t.value]))
    expect(byPath.get('badge.label-text-small')).toEqual(byPath.get('text.header.10'))
  })

  it('keyboard.key-text 解析后的最终取值与 color.neutral.1000（纯黑 #000000）完全一致（Track D：改字面量为别名）', () => {
    const full = JSON.parse(readFileSync(join(outDir, 'tokens.json'), 'utf8')) as { tokens: Array<{ path: string; value: unknown }> }
    const byPath = new Map(full.tokens.map((t) => [t.path, t.value]))
    expect(byPath.get('keyboard.key-text')).toBe('#000000')
    expect(byPath.get('keyboard.key-text')).toEqual(byPath.get('color.neutral.1000'))
  })

  it('cssVarFromPathSegments 算出的 CSS 变量名与 tokens.json 里对应条目的 cssVar 字段一致（tokens-lite.json 省略了 cssVar，消费方靠这个函数从路径自己算，两者不能对不上）', () => {
    const full = JSON.parse(readFileSync(join(outDir, 'tokens.json'), 'utf8')) as { tokens: Array<{ path: string; cssVar: string }> }
    for (const e of full.tokens) {
      expect(cssVarFromPathSegments(e.path.split('.')), e.path).toBe(e.cssVar)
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
    // 阶段 2 任务 5：新增 text.standard.12-tight、text.price.14-tight 两种组合样式，34 → 36
    // final-fix-D（D3，ruling P2-R6 第①类）：新增 text.header.10、text.paragraph.14-loose，36 → 38
    // 2026-10-15：按用户提供的字体规范补齐 Header 11px、12px。
    expect(typeBlocks.length).toBe(40)
    for (const block of typeBlocks) {
      expect(block, `${block} 应引用 var(--text-...)，不能展开成 font-family/font-size/line-height/font-weight 字面量`).toMatch(
        /font:\s*var\(--text-[\w-]+\);/,
      )
    }
  })

  it('tokens.json 满足共享接口 A', () => {
    const manifest = tokenManifestSchema.parse(JSON.parse(readFileSync(join(outDir, 'tokens.json'), 'utf8')))
    const byPath = new Map(manifest.tokens.map((t) => [t.path, t]))

    // tier 与源目录一致：独立扫描 src/{primitive,semantic,component,app} 下的真实 JSON 源文件得出
    // 每个路径实际定义在哪个目录，而不是信任 build.ts 自己算出来的 tier（阶段 1 任务 6；阶段 2
    // 任务 4 需求 1 新增 app 级别，扫描目录同步加上）
    const pathsByTier = {
      primitive: collectTokenPathsFromDir(join(REAL_SRC, 'primitive')),
      semantic: collectTokenPathsFromDir(join(REAL_SRC, 'semantic')),
      component: collectTokenPathsFromDir(join(REAL_SRC, 'component')),
      app: collectTokenPathsFromDir(join(REAL_SRC, 'app')),
    } as const

    for (const t of manifest.tokens) {
      expect(t.label.length, `${t.path} 缺少中文名`).toBeGreaterThan(0)
      // font.family.*：cssVar 是 --font-<名>，不是通用的 --font-family-<名>（阶段 2 任务 4 需求 5，
      // 见下面专门的「字族变量命名」describe 块），是唯一不遵循通用换算规则的例外。
      const expectedCssVar = t.path.startsWith('font.family.') ? `--font-${t.path.split('.').at(-1)}` : `--${t.path.replace(/\./g, '-')}`
      expect(t.cssVar).toBe(expectedCssVar)
      expect(t.figmaPath).toBe(t.path.replace(/\./g, '/'))
      expect(pathsByTier[t.tier].has(t.path), `${t.path} 的 tier 是 ${t.tier}，但 src/${t.tier}/ 下找不到这个路径`).toBe(true)
    }

    const textPrimary = byPath.get('color.text.primary')
    expect(textPrimary, 'color.text.primary 应存在').toBeTruthy()
    expect(textPrimary!.tier).toBe('semantic')
    expect(textPrimary!.utilities).toContain('text-primary')

    const green500 = byPath.get('color.green.500')
    expect(green500!.tier).toBe('primitive')
  })

  it('语义颜色条目都带 modes.light（阶段 2 任务 4 需求 6：color.light.json 命名的模式文件）', () => {
    const manifest = tokenManifestSchema.parse(JSON.parse(readFileSync(join(outDir, 'tokens.json'), 'utf8')))
    const textPrimary = manifest.tokens.find((t) => t.path === 'color.text.primary')
    // 组件暗黑模式 D1 起有了 semantic/color.dark.json：modes 恰好是 light、dark 两键，light 就是主流程（:root）的取值；
    // dark 的具体取值由 test/dark-mode.test.ts 按对照表钉住
    expect(textPrimary?.modes?.light).toBe(textPrimary?.value)
    expect(Object.keys(textPrimary?.modes ?? {}).sort()).toEqual(['dark', 'light'])
    // 没有模式后缀文件的普通阶梯变量不该带 modes 字段
    const space9 = manifest.tokens.find((t) => t.path === 'space.9')
    expect(space9?.modes).toBeUndefined()
  })

  it('渐变变量还原设计稿的真实角度与色标位置，不再统一按 90deg/两段生成（阶段 1 任务 1）', () => {
    const css = readFileSync(join(outDir, 'tokens.css'), 'utf8')
    // 语义层：按钮品牌渐变实测就是 90deg（bg-gradient-to-r），首尾各占 0%/100%
    expect(css).toContain('--gradient-brand: linear-gradient(90deg, #24D64E 0%, #2DBA59 100%);')
    // 促销栏「膨胀」「TOP」：设计取值是 180deg 竖向渐变，TOP 还有一个 55% 的中间色标
    expect(css).toContain('--promo-bar-surge-bg: linear-gradient(180deg, #FFEFC8 0%, #FFE19E 100%);')
    expect(css).toContain('--promo-bar-top-tag-bg: linear-gradient(180deg, #ECDEC8 0%, #BD9C72 55%, #BD9C72 100%);')
    // 优惠券卡片：斜向小角度渐变与非对称色标位置，cta-bg 的第二个色标超过 100%（合法 CSS，原样还原）
    expect(css).toContain('--coupon-card-member-bg: linear-gradient(-1.07deg, #FFF4D9 9.6%, #FFFAED 63.5%);')
    expect(css).toContain('--coupon-card-member-button-bg: linear-gradient(92.53deg, #FFECBE 0.79%, #F1CE7C 99.18%);')
    expect(css).toContain('--coupon-card-regular-bg: linear-gradient(-0.91deg, #FFEDED 9.6%, #FFF0F0 63.5%);')
    expect(css).toContain('--coupon-card-cta-bg: linear-gradient(-70.14deg, #FF0D01 0%, #FFA439 110.95%);')
    expect(css).toContain('--coupon-card-expand-bg: linear-gradient(-70.66deg, #FF3133 0%, #FFA439 100%);')
    // 标题前标签「新品」渐变：设计取值也是 90deg
    expect(css).toContain('--title-tag-gradient-new: linear-gradient(90deg, #9DFF4C 0%, #CBF529 100%);')
  })

  it('space.9/size.9 与 radius 变量都带 themeKey，标注对应的 Tailwind 主题命名空间（阶段 1 任务 5）', () => {
    const manifest = tokenManifestSchema.parse(JSON.parse(readFileSync(join(outDir, 'tokens.json'), 'utf8')))
    const byPath = new Map(manifest.tokens.map((t) => [t.path, t]))
    expect(byPath.get('space.9')?.themeKey).toEqual({ namespace: 'spacing', key: '9' })
    expect(byPath.get('size.9')?.themeKey).toEqual({ namespace: 'spacing', key: '9' })
    expect(byPath.get('radius.card')?.themeKey).toEqual({ namespace: 'radius', key: 'card' })
    // radius.smoothing 是 number 类型的平滑度系数，不进 theme.css，不该有 themeKey
    expect(byPath.get('radius.smoothing')?.themeKey).toBeUndefined()
  })

  it('fix round 1（P3-R11）：motion.duration.* 是 duration 类型，tokens.css 带 ms 单位，dist/figma 仍是纯毫秒数', () => {
    // 根因回归：改之前 $type 是 "number"、$value 是裸数字 200，tokens.css 输出 "--motion-duration-normal: 200;"
    // ——不带单位的 200 不是合法的 CSS <time>，拼进 Switch.tsx 的 transition 简写会让整条声明失效，
    // 过渡永远不生效（Switch.tsx 那一半的修复见 packages/ui 的浏览器测试）。这里锁定 tokens.css 的
    // 输出必须带 ms 单位。
    const css = readFileSync(join(outDir, 'tokens.css'), 'utf8')
    expect(css).toContain('--motion-duration-fast: 100ms;')
    expect(css).toContain('--motion-duration-normal: 200ms;')
    expect(css).toContain('--motion-duration-slow: 250ms;')

    const manifest = tokenManifestSchema.parse(JSON.parse(readFileSync(join(outDir, 'tokens.json'), 'utf8')))
    const byPath = new Map(manifest.tokens.map((t) => [t.path, t]))
    expect(byPath.get('motion.duration.fast')?.type).toBe('duration')
    expect(byPath.get('motion.duration.normal')?.type).toBe('duration')
    expect(byPath.get('motion.duration.slow')?.type).toBe('duration')

    // Figma 变量没有 duration 类型：dist/figma 的三个时长条目必须保持 fix 前的纯数字（毫秒数）、
    // $type 降级写成 "number"，数值本身不能变——这是「Figma 回写数值不变」的直接证据。
    const figmaSemantic = JSON.parse(readFileSync(join(outDir, 'figma/semantic.json'), 'utf8')) as {
      motion: { duration: Record<'fast' | 'normal' | 'slow', { $type: string; $value: unknown }> }
    }
    expect(figmaSemantic.motion.duration.fast).toMatchObject({ $type: 'number', $value: 100 })
    expect(figmaSemantic.motion.duration.normal).toMatchObject({ $type: 'number', $value: 200 })
    expect(figmaSemantic.motion.duration.slow).toMatchObject({ $type: 'number', $value: 250 })
  })

  it('产物新鲜度：临时构建结果与仓库中提交的 dist/ 逐文件一致（忽略 generatedAt）', () => {
    expect(existsSync(REAL_DIST), '仓库中缺少已提交的 packages/tokens/dist/，请先运行 pnpm tokens:build').toBe(true)
    for (const f of [
      'tokens.css', 'primitives.css', 'theme.css', 'index.js', 'index.d.ts',
      'figma/primitive.json', 'figma/semantic.json', 'figma/component.json', 'figma/composite.json',
      'figma/composite-checklist.md', 'docs-cjk-fonts.css',
    ]) {
      const committed = readFileSync(join(REAL_DIST, f), 'utf8')
      const fresh = readFileSync(join(outDir, f), 'utf8')
      expect(fresh, `${f} 与已提交产物不一致，请重新运行 pnpm tokens:build`).toBe(committed)
    }
    // tokens.json/tokens-lite.json 都带 generatedAt 时间戳，逐字节比较必然失败，解析后去掉这个
    // 字段再比较结构化内容（与其它产物的处理方式不同，原因见上面的循环只覆盖不带时间戳的产物）。
    for (const f of ['tokens.json', 'tokens-lite.json']) {
      const committedManifest = JSON.parse(readFileSync(join(REAL_DIST, f), 'utf8'))
      const freshManifest = JSON.parse(readFileSync(join(outDir, f), 'utf8'))
      delete committedManifest.generatedAt
      delete freshManifest.generatedAt
      expect(freshManifest, `${f} 与已提交产物不一致，请重新运行 pnpm tokens:build`).toEqual(committedManifest)
    }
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

describe('build：final-fix A2——非 app 层级设计变量缺少 $description 时构建失败', () => {
  it('semantic 层级缺少 $description 时报中文错误并指明路径（label 齐全也不放行）', async () => {
    const srcDir = tmpSrcRepo({
      'primitive/color.json': {
        color: { ok: { $type: 'color', $value: '#123456', $extensions: { 'com.ddmc': { label: '占位色', provisional: true } } } },
      },
      'semantic/widget.json': {
        widget: {
          bg: { $type: 'color', $value: '{color.ok}', $extensions: { 'com.ddmc': { label: '示例·背景', provisional: true } } },
        },
      },
    })
    const outDir = tmpOutDir()
    try {
      await expect(build({ srcDir, outDir })).rejects.toThrow(/缺少说明/)
      await expect(build({ srcDir, outDir })).rejects.toThrow('widget.bg')
    } finally {
      rmSync(srcDir, { recursive: true, force: true })
      rmSync(outDir, { recursive: true, force: true })
    }
  })

  it('primitive/component 层级同样受约束；一次列出全部缺失路径，不是只报第一个', async () => {
    const srcDir = tmpSrcRepo({
      'primitive/color.json': {
        color: { ok: { $type: 'color', $value: '#123456', $extensions: { 'com.ddmc': { label: '占位色', provisional: true } } } },
      },
      'component/widget.json': {
        widget: { bg: { $type: 'color', $value: '{color.ok}', $extensions: { 'com.ddmc': { label: '示例·组件背景', provisional: true } } } },
      },
    })
    const outDir = tmpOutDir()
    try {
      await expect(build({ srcDir, outDir })).rejects.toThrow('color.ok')
      await expect(build({ srcDir, outDir })).rejects.toThrow('widget.bg')
    } finally {
      rmSync(srcDir, { recursive: true, force: true })
      rmSync(outDir, { recursive: true, force: true })
    }
  })

  it('app 层级豁免：docs/viewer 这类应用自用变量没有 $description 不影响构建', async () => {
    const srcDir = tmpSrcRepo({
      'primitive/color.json': {
        color: { ok: { $type: 'color', $value: '#123456', $extensions: { 'com.ddmc': { label: '占位色' }, }, $description: '占位说明' } },
      },
      'app/docs.json': {
        docs: { 'sidebar-width': { $type: 'dimension', $value: '200px', $extensions: { 'com.ddmc': { label: '文档站·侧边栏宽度' } } } },
      },
    })
    const outDir = tmpOutDir()
    try {
      await expect(build({ srcDir, outDir })).resolves.toBeUndefined()
    } finally {
      rmSync(srcDir, { recursive: true, force: true })
      rmSync(outDir, { recursive: true, force: true })
    }
  })

  it('带 $description 时正常通过（对照组）', async () => {
    const srcDir = tmpSrcRepo({
      'primitive/color.json': {
        color: { ok: { $type: 'color', $value: '#123456', $extensions: { 'com.ddmc': { label: '占位色' } }, $description: '占位说明' } },
      },
    })
    const outDir = tmpOutDir()
    try {
      await expect(build({ srcDir, outDir })).resolves.toBeUndefined()
    } finally {
      rmSync(srcDir, { recursive: true, force: true })
      rmSync(outDir, { recursive: true, force: true })
    }
  })
})

/** 用临时源目录跑一次 build()，跑完（不论成功失败）自动清理临时目录；返回 build() 的结果（含拒绝） */
async function withTmpBuild<T>(files: Record<string, unknown>, fn: (outDir: string) => Promise<T> | T): Promise<T> {
  const srcDir = tmpSrcRepo(files)
  const outDir = tmpOutDir()
  try {
    await build({ srcDir, outDir })
    return await fn(outDir)
  } finally {
    rmSync(srcDir, { recursive: true, force: true })
    rmSync(outDir, { recursive: true, force: true })
  }
}
/** 只关心 build() 是否拒绝、拒绝信息是什么，不需要构建产物 */
function expectBuildRejects(files: Record<string, unknown>) {
  const srcDir = tmpSrcRepo(files)
  const outDir = tmpOutDir()
  const cleanup = () => {
    rmSync(srcDir, { recursive: true, force: true })
    rmSync(outDir, { recursive: true, force: true })
  }
  return expect(build({ srcDir, outDir }).finally(cleanup)).rejects
}

// 一个完全合法、不参与任何冲突的基础色，混进每个 fixture 里，确认冲突检查不会误伤无关变量
const OK_COLOR = {
  'primitive/ok-color.json': {
    color: { ok: { $type: 'color', $value: '#123456', $extensions: { 'com.ddmc': { label: '占位色' } }, $description: '测试夹具：占位色，混进各 fixture 只为满足冲突检查之外的正常校验' } },
  },
}

describe('build：文字样式字间距（letterSpacing，阶段 2 任务 5）', () => {
  const LETTER_SPACING_FIXTURE = {
    ...OK_COLOR,
    // text.* 路径：会生成 type-* 工具类，letter-spacing 应该在 @utility 块里通过 CSS 变量引用
    'semantic/text-tracked.json': {
      text: {
        tracked: {
          14: {
            $type: 'typography',
            $value: { fontFamily: 'PingFang SC', fontSize: '14px', lineHeight: '18px', fontWeight: 700, letterSpacing: '0.6px' },
            $extensions: { 'com.ddmc': { label: '文字·紧跟·14' } },
            $description: '测试夹具：带字间距的语义文字样式',
          },
        },
      },
    },
    // 组件值：路径第一段不是 "text"，不会生成 type-* 工具类，但 tokens.css 仍应输出字间距变量
    // 供组件将来直接以 CSS 变量引用（阶段 2 任务 5 简报：组件 typography 值也可能带字间距）
    'component/widget.json': {
      widget: {
        label: {
          $type: 'typography',
          $value: { fontFamily: 'DdmcSans', fontSize: '9px', lineHeight: '8px', fontWeight: 700, letterSpacing: '-0.5px' },
          $extensions: { 'com.ddmc': { label: '组件·文字' } },
          $description: '测试夹具：带字间距的组件文字样式',
        },
      },
    },
    // 对照组：不带 letterSpacing 的既有写法必须继续可用，且不应该凭空长出字间距变量
    'semantic/text-plain.json': {
      text: {
        plain: {
          14: {
            $type: 'typography',
            $value: { fontFamily: 'PingFang SC', fontSize: '14px', lineHeight: '18px', fontWeight: 400 },
            $extensions: { 'com.ddmc': { label: '文字·普通·14' } },
            $description: '测试夹具：不带字间距的对照组',
          },
        },
      },
    },
  }

  it('tokens.css 为带 letterSpacing 的文字样式额外输出一条 "<cssVar>-letter-spacing" 变量，值原样透传', async () => {
    await withTmpBuild(LETTER_SPACING_FIXTURE, (outDir) => {
      const css = readFileSync(join(outDir, 'tokens.css'), 'utf8')
      expect(css).toContain('--text-tracked-14-letter-spacing: 0.6px;')
      expect(css).toContain('--widget-label-letter-spacing: -0.5px;')
    })
  })

  it('不带 letterSpacing 的文字样式不会生成对应的 letter-spacing 变量', async () => {
    await withTmpBuild(LETTER_SPACING_FIXTURE, (outDir) => {
      const css = readFileSync(join(outDir, 'tokens.css'), 'utf8')
      expect(css).not.toContain('--text-plain-14-letter-spacing')
    })
  })

  it('theme.css 的 type-* 工具类在存在字间距时引用该 CSS 变量；不存在时不出现 letter-spacing 声明', async () => {
    await withTmpBuild(LETTER_SPACING_FIXTURE, (outDir) => {
      const css = readFileSync(join(outDir, 'theme.css'), 'utf8')
      const trackedBlock = css.match(/@utility type-tracked-14\s*\{[^}]*\}/)?.[0]
      expect(trackedBlock, 'type-tracked-14 工具类应该存在').toBeTruthy()
      expect(trackedBlock).toContain('font: var(--text-tracked-14);')
      expect(trackedBlock).toContain('letter-spacing: var(--text-tracked-14-letter-spacing);')

      const plainBlock = css.match(/@utility type-plain-14\s*\{[^}]*\}/)?.[0]
      expect(plainBlock, 'type-plain-14 工具类应该存在').toBeTruthy()
      expect(plainBlock).not.toContain('letter-spacing')
    })
  })

  it('tokens.json 里字间距原样保留在 $value（供 coverage/manifest 读取）', async () => {
    await withTmpBuild(LETTER_SPACING_FIXTURE, (outDir) => {
      const manifest = JSON.parse(readFileSync(join(outDir, 'tokens.json'), 'utf8'))
      const byPath = new Map(manifest.tokens.map((t: { path: string; value: unknown }) => [t.path, t.value]))
      expect(byPath.get('text.tracked.14')).toMatchObject({ letterSpacing: '0.6px' })
      expect(byPath.get('widget.label')).toMatchObject({ letterSpacing: '-0.5px' })
      expect(byPath.get('text.plain.14')).not.toHaveProperty('letterSpacing')
    })
  })

  it('final-fix A5：组件文字样式的字间距通过 vars 可达，跟语义文字样式一样——不再只能靠手写 CSS 变量名', async () => {
    // type-* Tailwind 工具类只给路径第一段是 "text" 的语义文字样式生成（见 computeUtilities），
    // 组件值（如这里的 widget.label）拿不到这个工具类，字间距原来只能在组件自己的样式里手写
    // "<cssVar>-letter-spacing" 这个 CSS 变量名字符串，绕开了 vars——不是真正"可达"，改名/迁移
    // 时也没有类型检查能帮忙发现。修复后 vars 树在同一层级下多一个 "<字段>LetterSpacing" 兄弟键
    // （驼峰化规则与其它路径段一致），语义文字样式一并获得这个能力（同时保留原有的 type-* 工具类，
    // 两种消费方式并存，互不影响）。
    await withTmpBuild(LETTER_SPACING_FIXTURE, (outDir) => {
      const indexJs = readFileSync(join(outDir, 'index.js'), 'utf8')
      expect(indexJs).toContain('"14LetterSpacing": "var(--text-tracked-14-letter-spacing)"')
      expect(indexJs).toContain('"labelLetterSpacing": "var(--widget-label-letter-spacing)"')
    })
  })

  it('final-fix A5：不带字间距的文字样式不会凭空长出 vars 的 LetterSpacing 兄弟键', async () => {
    await withTmpBuild(LETTER_SPACING_FIXTURE, (outDir) => {
      const indexJs = readFileSync(join(outDir, 'index.js'), 'utf8')
      const plainBlockMatch = indexJs.match(/"plain":\s*\{[^}]*\}/)
      expect(plainBlockMatch?.[0], 'plain 分组应该存在').toBeTruthy()
      expect(plainBlockMatch![0]).not.toContain('LetterSpacing')
    })
  })
})

describe('build：$type "duration"（fix round 1，P3-R11）', () => {
  // number 类型输出的 CSS 变量是不带单位的裸数字（如 "200"），拼进 CSS <time> 需要的位置（如
  // transition 简写）不是合法值，浏览器会整条声明一起丢弃。duration 类型必须让 CSS 变量的值本身
  // 就带单位——与 dimension 类型「$value 直接写 "4px"，cssVar 原样透传」是同一种约定；这里额外验证
  // DTCG 规范里 { value, unit } 的结构化对象形式也要支持，两种 $value 写法都要能产出合法的 <time>。
  const DURATION_FIXTURE = {
    ...OK_COLOR,
    'semantic/duration-test.json': {
      duration: {
        'string-form': {
          $type: 'duration',
          $value: '200ms',
          $extensions: { 'com.ddmc': { label: '测试·时长·字符串形式' } },
          $description: '测试夹具：$value 直接是带单位的字符串（与 dimension 类型 "4px" 同一种约定）',
        },
        'object-form': {
          $type: 'duration',
          $value: { value: 200, unit: 'ms' },
          $extensions: { 'com.ddmc': { label: '测试·时长·DTCG 对象形式' } },
          // 注意：这段说明文字不能写字面量花括号（如 "{ value, unit }"）——usesDtcg 的别名解析会
          // 扫描包括 $description 在内的字符串字段找花括号模式，误当成别名引用去解析，构建直接报错
          // "not defined"（Task 5 报告已经点过这个坑，这里是它在测试夹具里的一次真实复现）。
          $description: '测试夹具：$value 是 DTCG 规范的结构化对象形式，带 value 与 unit 两个字段',
        },
      },
    },
  }

  it('tokens.css 里两种 $value 写法都输出带单位的合法 <time>，不是裸数字、也不是 "[object Object]"', async () => {
    await withTmpBuild(DURATION_FIXTURE, (outDir) => {
      const css = readFileSync(join(outDir, 'tokens.css'), 'utf8')
      expect(css).toContain('--duration-string-form: 200ms;')
      expect(css).toContain('--duration-object-form: 200ms;')
      // 回归防呆：不能退化回 number 类型的裸数字输出
      expect(css).not.toContain('--duration-string-form: 200;')
      expect(css).not.toContain('--duration-object-form: 200;')
    })
  })

  it('tokens.json 的 value 原样保留 $value（供 dist/figma 回写读取原始形式）', async () => {
    await withTmpBuild(DURATION_FIXTURE, (outDir) => {
      const manifest = tokenManifestSchema.parse(JSON.parse(readFileSync(join(outDir, 'tokens.json'), 'utf8')))
      const byPath = new Map(manifest.tokens.map((t) => [t.path, t]))
      expect(byPath.get('duration.string-form')?.value).toBe('200ms')
      expect(byPath.get('duration.object-form')?.value).toEqual({ value: 200, unit: 'ms' })
    })
  })
})

describe('build：composite-checklist.md（阶段 2 任务 6：Figma 复合类型清单）', () => {
  // Figma 变量装不下 typography/shadow/gradient 这类结构化取值（见 docs/guides/figma-writeback.md
  // §3），composite.json 只是原始存档；这份清单是给设计负责人手工建文本/效果样式用的对照表，
  // 按类型分组、每条给中文名 + 取值摘要（复用 tokens.css 那套 cssValue 换算，跟设计负责人平时看到的
  // CSS 值是一套东西）+ Figma 路径 + 是否暂定。
  const CHECKLIST_FIXTURE = {
    ...OK_COLOR,
    'semantic/text-heading.json': {
      text: {
        heading: {
          '14': {
            $type: 'typography',
            $value: { fontFamily: 'PingFang SC', fontSize: '14px', lineHeight: '18px', fontWeight: 500 },
            $extensions: { 'com.ddmc': { label: '文字·标题·14', provisional: true } },
            $description: '测试夹具：复合类型清单——文字样式',
          },
        },
      },
    },
    'semantic/shadow-card.json': {
      shadow: {
        card: {
          $type: 'shadow',
          $value: { offsetX: '0px', offsetY: '2px', blur: '8px', spread: '0px', color: 'rgba(0,0,0,0.12)' },
          $extensions: { 'com.ddmc': { label: '投影·卡片', provisional: false } },
          $description: '测试夹具：复合类型清单——投影',
        },
      },
    },
    'component/widget-gradient.json': {
      widget: {
        gradient: {
          main: {
            $type: 'gradient',
            $value: [{ color: '#111111', position: 0 }, { color: '#222222', position: 1 }],
            $extensions: { 'com.ddmc': { label: '组件·主渐变', provisional: true, angle: 45 } },
            $description: '测试夹具：复合类型清单——渐变',
          },
        },
      },
    },
  }

  it('按类型分组（文字样式/投影/渐变），每条带中文名、取值摘要、Figma 路径、暂定标记', async () => {
    await withTmpBuild(CHECKLIST_FIXTURE, (outDir) => {
      const md = readFileSync(join(outDir, 'figma/composite-checklist.md'), 'utf8')
      expect(md.startsWith('# Figma 复合类型清单')).toBe(true)
      expect(md).toContain('## 文字样式（1 个）')
      expect(md).toContain('## 投影（1 个）')
      expect(md).toContain('## 渐变（1 个）')
      expect(md).toContain('| 文字·标题·14 | 500 14px/18px PingFang SC | text/heading/14 | 是 |')
      expect(md).toContain('| 投影·卡片 | 0px 2px 8px 0px rgba(0,0,0,0.12) | shadow/card | 否 |')
      expect(md).toContain('| 组件·主渐变 | linear-gradient(45deg, #111111 0%, #222222 100%) | widget/gradient/main | 是 |')
      // 普通颜色变量（非组合类型）不属于这份清单
      expect(md).not.toContain('占位色')
    })
  })

  it('fix round 1：同一组内按路径自然排序（数字感知），不是纯字典序——"9" 不会因为字典序排到 "24" 后面', async () => {
    // 真实清单里就有这个问题：text.standard.9 之前一直被排到 text.standard.24 后面（'9' > '2'
    // 按字符比较），而不是排在 text.standard.10 前面。这里用同构的三个路径复现。
    await withTmpBuild(
      {
        ...OK_COLOR,
        'semantic/text-demo.json': {
          text: {
            demo: {
              '9': {
                $type: 'typography',
                $value: { fontFamily: 'PingFang SC', fontSize: '9px', lineHeight: '10px', fontWeight: 400 },
                $extensions: { 'com.ddmc': { label: '文字·示例·9' } },
                $description: '测试夹具：自然排序',
              },
              '10': {
                $type: 'typography',
                $value: { fontFamily: 'PingFang SC', fontSize: '10px', lineHeight: '12px', fontWeight: 400 },
                $extensions: { 'com.ddmc': { label: '文字·示例·10' } },
                $description: '测试夹具：自然排序',
              },
              '24': {
                $type: 'typography',
                $value: { fontFamily: 'PingFang SC', fontSize: '24px', lineHeight: '28px', fontWeight: 400 },
                $extensions: { 'com.ddmc': { label: '文字·示例·24' } },
                $description: '测试夹具：自然排序',
              },
            },
          },
        },
      },
      (outDir) => {
        const md = readFileSync(join(outDir, 'figma/composite-checklist.md'), 'utf8')
        const idx9 = md.indexOf('文字·示例·9 ')
        const idx10 = md.indexOf('文字·示例·10 ')
        const idx24 = md.indexOf('文字·示例·24 ')
        expect([idx9, idx10, idx24].every((i) => i >= 0)).toBe(true)
        expect(idx9).toBeLessThan(idx10)
        expect(idx10).toBeLessThan(idx24)
      },
    )
  })

  it('某种组合类型一个都没有时跳过该分组标题，不留空表格', async () => {
    await withTmpBuild(
      {
        ...OK_COLOR,
        'semantic/shadow-only.json': {
          shadow: {
            only: {
              $type: 'shadow',
              $value: { offsetX: '0px', offsetY: '1px', blur: '2px', spread: '0px', color: '#000000' },
              $extensions: { 'com.ddmc': { label: '投影·唯一' } },
              $description: '测试夹具：单独一个投影分组',
            },
          },
        },
      },
      (outDir) => {
        const md = readFileSync(join(outDir, 'figma/composite-checklist.md'), 'utf8')
        expect(md).not.toContain('## 文字样式')
        expect(md).not.toContain('## 渐变')
        expect(md).toContain('## 投影（1 个）')
      },
    )
  })
})

describe('build：设计变量冲突/定义不完整时构建失败（架构风险 #2，阶段 1 任务 4）', () => {
  it('两个不同路径的取值想生成同一个 Tailwind 工具类、但取值不同时报中文错误并点名两个路径', async () => {
    // 复刻仓库里 color.bg.brand-subtle / color.brand.subtle 这种"单前缀词" vs "三态类目词" 都会
    // 算出同一个工具类名的既有模式，但故意取不同的颜色，验证的是"取值不同必须报错"这条新规则
    await expectBuildRejects({
      ...OK_COLOR,
      'component/clash.json': {
        color: {
          brand: { 'clash-x': { $type: 'color', $value: '#111111', $extensions: { 'com.ddmc': { label: '冲突·brand' } }, $description: '测试夹具：工具类撞名（取值不同）' } },
          bg: { 'brand-clash-x': { $type: 'color', $value: '#222222', $extensions: { 'com.ddmc': { label: '冲突·bg' } }, $description: '测试夹具：工具类撞名（取值不同）' } },
        },
      },
    }).toThrow(/color\.bg\.brand-clash-x/)
    await expectBuildRejects({
      ...OK_COLOR,
      'component/clash.json': {
        color: {
          brand: { 'clash-x': { $type: 'color', $value: '#111111', $extensions: { 'com.ddmc': { label: '冲突·brand' } }, $description: '测试夹具：工具类撞名（取值不同）' } },
          bg: { 'brand-clash-x': { $type: 'color', $value: '#222222', $extensions: { 'com.ddmc': { label: '冲突·bg' } }, $description: '测试夹具：工具类撞名（取值不同）' } },
        },
      },
    }).toThrow(/color\.brand\.clash-x/)
  })

  it('两个不同路径想生成同一个工具类、取值相同时静默去重（沿用既有的 bg-brand-subtle 式约定），不报错', async () => {
    await withTmpBuild(
      {
        ...OK_COLOR,
        'component/same.json': {
          color: {
            brand: { 'same-x': { $type: 'color', $value: '#333333', $extensions: { 'com.ddmc': { label: '同值·brand' } }, $description: '测试夹具：工具类撞名（取值相同）' } },
            bg: { 'brand-same-x': { $type: 'color', $value: '#333333', $extensions: { 'com.ddmc': { label: '同值·bg' } }, $description: '测试夹具：工具类撞名（取值相同）' } },
          },
        },
      },
      (outDir) => {
        const manifest = JSON.parse(readFileSync(join(outDir, 'tokens.json'), 'utf8'))
        const byPath = new Map(manifest.tokens.map((t: { path: string; utilities?: string[] }) => [t.path, t.utilities]))
        expect(byPath.get('color.bg.brand-same-x')).toEqual(['bg-brand-same-x'])
        expect(byPath.get('color.brand.same-x')).toEqual(expect.arrayContaining(['text-brand-same-x', 'border-brand-same-x']))
        expect(byPath.get('color.brand.same-x')).not.toContain('bg-brand-same-x')
      },
    )
  })

  it('点号与连字符转换后两个不同路径撞出同一个 CSS 变量名时报中文错误并点名两个路径', async () => {
    // "widget.foo-bar"（单段内带连字符）与 "widget.foo.bar"（两段）都会得到 --widget-foo-bar
    await expectBuildRejects({
      ...OK_COLOR,
      'component/widget.json': {
        widget: {
          'foo-bar': { $type: 'number', $value: 1, $extensions: { 'com.ddmc': { label: '撞名 A' } }, $description: '测试夹具：CSS 变量名撞名' },
          foo: { bar: { $type: 'number', $value: 2, $extensions: { 'com.ddmc': { label: '撞名 B' } }, $description: '测试夹具：CSS 变量名撞名' } },
        },
      },
    }).toThrow(/widget\.foo-bar[\s\S]*widget\.foo\.bar|widget\.foo\.bar[\s\S]*widget\.foo-bar/)
  })

  it('space.<n> 与 size.<n> 折进同一个 Tailwind 间距主题键、但取值不同时报中文错误并点名两个路径', async () => {
    await expectBuildRejects({
      ...OK_COLOR,
      'semantic/space-x.json': { space: { 'clash9': { $type: 'dimension', $value: '9px', $extensions: { 'com.ddmc': { label: '间距冲突' } }, $description: '测试夹具：间距主题键撞名' } } },
      'semantic/size-x.json': { size: { 'clash9': { $type: 'dimension', $value: '10px', $extensions: { 'com.ddmc': { label: '尺寸冲突' } }, $description: '测试夹具：间距主题键撞名' } } },
    }).toThrow(/space\.clash9[\s\S]*size\.clash9|size\.clash9[\s\S]*space\.clash9/)
  })

  it('渐变变量缺少 $extensions["com.ddmc"].angle 时报中文错误并点名路径', async () => {
    await expectBuildRejects({
      ...OK_COLOR,
      'component/badgrad.json': {
        badgrad: {
          test: {
            $type: 'gradient',
            $value: [{ color: '#ffffff', position: 0 }, { color: '#000000', position: 1 }],
            $extensions: { 'com.ddmc': { label: '坏渐变' } },
            $description: '测试夹具：缺少角度的坏渐变',
          },
        },
      },
    }).toThrow(/badgrad\.test[\s\S]*angle/)
  })

  it('渐变变量的 $value 不是合法的色标数组时报中文错误并点名路径', async () => {
    await expectBuildRejects({
      ...OK_COLOR,
      'component/badgrad2.json': {
        badgrad2: {
          test: {
            $type: 'gradient',
            $value: ['#ffffff', '#000000'],
            $extensions: { 'com.ddmc': { label: '坏渐变2', angle: 90 } },
            $description: '测试夹具：色标形状不合法的坏渐变',
          },
        },
      },
    }).toThrow(/badgrad2\.test/)
  })
})

describe('build：plannedComponent（阶段 3 任务 4 需求 2——预先登记的组件值加结构化元数据）', () => {
  it('$extensions["com.ddmc"].plannedComponent 形状合法时，tokens.json 对应条目原样带出', async () => {
    await withTmpBuild(
      {
        ...OK_COLOR,
        'component/tab.json': {
          tab: {
            'padding-x': {
              $type: 'dimension',
              $value: '9px',
              $extensions: { 'com.ddmc': { label: '选项卡·内边距', plannedComponent: { name: 'Tabs', phase: 3 } } },
              $description: '测试夹具：plannedComponent 合法形状',
            },
          },
        },
      },
      (outDir) => {
        const manifest = JSON.parse(readFileSync(join(outDir, 'tokens.json'), 'utf8'))
        const entry = manifest.tokens.find((t: { path: string }) => t.path === 'tab.padding-x')
        expect(entry.plannedComponent).toEqual({ name: 'Tabs', phase: 3 })
      },
    )
  })

  it('没有声明 plannedComponent 的变量，条目上不出现这个字段', async () => {
    await withTmpBuild(OK_COLOR, (outDir) => {
      const manifest = JSON.parse(readFileSync(join(outDir, 'tokens.json'), 'utf8'))
      const entry = manifest.tokens.find((t: { path: string }) => t.path === 'color.ok')
      expect(entry.plannedComponent).toBeUndefined()
    })
  })

  it('name 缺失或为空字符串时报中文错误并点名路径', async () => {
    await expectBuildRejects({
      ...OK_COLOR,
      'component/badplan.json': {
        badplan: {
          x: {
            $type: 'dimension',
            $value: '9px',
            $extensions: { 'com.ddmc': { label: '坏计划·空名', plannedComponent: { name: '', phase: 3 } } },
            $description: '测试夹具：plannedComponent name 为空',
          },
        },
      },
    }).toThrow(/badplan\.x[\s\S]*plannedComponent/)
  })

  it('phase 不是整数时报中文错误并点名路径', async () => {
    await expectBuildRejects({
      ...OK_COLOR,
      'component/badplan2.json': {
        badplan2: {
          x: {
            $type: 'dimension',
            $value: '9px',
            $extensions: { 'com.ddmc': { label: '坏计划·非整数阶段', plannedComponent: { name: 'Badplan2', phase: 3.5 } } },
            $description: '测试夹具：plannedComponent phase 非整数',
          },
        },
      },
    }).toThrow(/badplan2\.x[\s\S]*plannedComponent/)
  })

  it('phase 不是数字时报中文错误', async () => {
    await expectBuildRejects({
      ...OK_COLOR,
      'component/badplan3.json': {
        badplan3: {
          x: {
            $type: 'dimension',
            $value: '9px',
            $extensions: { 'com.ddmc': { label: '坏计划·阶段非数字', plannedComponent: { name: 'Badplan3', phase: '3' } } },
            $description: '测试夹具：plannedComponent phase 不是数字',
          },
        },
      },
    }).toThrow(/badplan3\.x[\s\S]*plannedComponent/)
  })
})

describe('requireFirstUtility：z/opacity 工具类循环取不到 utilities 时报清晰的中文错误（阶段 1 任务 6）', () => {
  // z/opacity 目前按 computeUtilities 的规则总会有 utilities，构造一个缺失 utilities 的 TokenEntry
  // 属于"万一出现"的兜底场景，不代表真实数据会走到这里——见 build.ts 里 requireFirstUtility 的注释。
  it('utilities 缺失时抛出中文错误，点名变量路径与用途，而不是原生的 TypeError', () => {
    const fakeEntry = {
      path: 'z.fake', cssVar: '--z-fake', tier: 'semantic', type: 'number', value: 5, label: '假 z', provisional: false, figmaPath: 'z/fake',
    } as Parameters<typeof requireFirstUtility>[0]
    expect(() => requireFirstUtility(fakeEntry, 'z-index')).toThrow(/z\.fake/)
    expect(() => requireFirstUtility(fakeEntry, 'z-index')).toThrow(/z-index/)
  })

  it('utilities 是空数组时同样报错（而不是把 undefined 当成合法工具类名）', () => {
    const fakeEntry = {
      path: 'opacity.fake', cssVar: '--opacity-fake', tier: 'semantic', type: 'number', value: 0.5, label: '假 opacity', provisional: false, figmaPath: 'opacity/fake', utilities: [],
    } as Parameters<typeof requireFirstUtility>[0]
    expect(() => requireFirstUtility(fakeEntry, 'opacity')).toThrow(/opacity\.fake/)
  })

  it('utilities 存在时正常返回第一个工具类名', () => {
    const fakeEntry = {
      path: 'opacity.ok', cssVar: '--opacity-ok', tier: 'semantic', type: 'number', value: 0.5, label: '正常 opacity', provisional: false, figmaPath: 'opacity/ok', utilities: ['opacity-ok'],
    } as Parameters<typeof requireFirstUtility>[0]
    expect(requireFirstUtility(fakeEntry, 'opacity')).toBe('opacity-ok')
  })
})

describe('build：原始值层的渐变也按角度与色标输出（阶段 2 任务 4 需求 7）', () => {
  // primitives.css 曾经对每个原始值一律调用 2 参数的 cssValue(value, type)，遗漏了渐变必需的第 3 个
  // 参数（角度）——当前仓库里恰好没有任何 tier: primitive 的渐变变量，这个 bug 一直没有暴露；
  // 一旦有人登记一个原始值渐变，primitives.css 就会算出 "linear-gradient(undefineddeg, …)" 这种
  // 坏值。这里用一个合成的原始值渐变直接验证 primitives.css 与 tokens.css 对渐变的处理一致。
  it('tier: primitive 的渐变变量在 primitives.css 里也换算出正确的角度与百分比色标，不出现 "undefined"', async () => {
    await withTmpBuild(
      {
        ...OK_COLOR,
        'primitive/grad.json': {
          grad: {
            test: {
              $type: 'gradient',
              $value: [
                { color: '#111111', position: 0 },
                { color: '#222222', position: 1 },
              ],
              $extensions: { 'com.ddmc': { label: '原始·渐变测试', angle: 45 } },
              $description: '测试夹具：原始值层的渐变角度换算',
            },
          },
        },
      },
      (outDir) => {
        const css = readFileSync(join(outDir, 'primitives.css'), 'utf8')
        expect(css).toContain('--grad-test: linear-gradient(45deg, #111111 0%, #222222 100%);')
        expect(css).not.toContain('undefined')
      },
    )
  })
})

describe('build：弃用机制（阶段 2 任务 4 需求 2）', () => {
  const DEPRECATED_RADIUS = {
    ...OK_COLOR,
    'semantic/dep-radius.json': {
      radius: {
        'dep-new': { $type: 'dimension', $value: '9px', $extensions: { 'com.ddmc': { label: '新圆角' } }, $description: '测试夹具：弃用机制的替代变量' },
        'dep-old': {
          $type: 'dimension',
          $value: '{radius.dep-new}',
          $extensions: { 'com.ddmc': { label: '旧圆角', deprecated: { replacedBy: 'radius.dep-new', since: '2.0' } } },
          $description: '测试夹具：已弃用变量',
        },
      },
    },
  }

  it('已弃用变量仍然输出：CSS 变量、Tailwind 主题键与工具类都在，取值与替代变量一致', async () => {
    await withTmpBuild(DEPRECATED_RADIUS, (outDir) => {
      const tokensCss = readFileSync(join(outDir, 'tokens.css'), 'utf8')
      expect(tokensCss).toContain('--radius-dep-new: 9px;')
      expect(tokensCss).toContain('--radius-dep-old: 9px;')

      // radius 走 Tailwind v4 的内置 --radius-* 主题命名空间：@theme 里声明了这个变量，
      // rounded-<key> 工具类由 Tailwind 引擎自动生效，不像颜色/z/opacity 那样需要手写 @utility 块
      // （真实的 dist/theme.css 里也找不到任何 "@utility rounded-*"，见 README「themeKey」一节）。
      const themeCss = readFileSync(join(outDir, 'theme.css'), 'utf8')
      expect(themeCss).toContain('--radius-dep-new: 9px;')
      expect(themeCss).toContain('--radius-dep-old: 9px;')

      const manifest = JSON.parse(readFileSync(join(outDir, 'tokens.json'), 'utf8'))
      const byPath = new Map(manifest.tokens.map((t: { path: string }) => [t.path, t]))
      const oldEntry = byPath.get('radius.dep-old') as { deprecated?: unknown; utilities?: string[]; themeKey?: unknown }
      expect(oldEntry.deprecated).toEqual({ replacedBy: 'radius.dep-new', since: '2.0' })
      expect(oldEntry.utilities).toEqual(['rounded-dep-old'])
      expect(oldEntry.themeKey).toEqual({ namespace: 'radius', key: 'dep-old' })
      const newEntry = byPath.get('radius.dep-new') as { deprecated?: unknown }
      expect(newEntry.deprecated).toBeUndefined()
    })
  })

  it('已弃用变量的取值与替代变量的解析结果不一致时报中文错误，点名两个路径', async () => {
    await expectBuildRejects({
      ...OK_COLOR,
      'semantic/dep-radius-bad.json': {
        radius: {
          'bad-new': { $type: 'dimension', $value: '9px', $extensions: { 'com.ddmc': { label: '新圆角' } }, $description: '测试夹具：弃用取值不一致——替代变量' },
          'bad-old': {
            $type: 'dimension',
            $value: '10px',
            $extensions: { 'com.ddmc': { label: '旧圆角', deprecated: { replacedBy: 'radius.bad-new', since: '2.0' } } },
            $description: '测试夹具：弃用取值不一致——已弃用变量',
          },
        },
      },
    }).toThrow(/radius\.bad-old[\s\S]*radius\.bad-new|radius\.bad-new[\s\S]*radius\.bad-old/)
  })

  it('弃用信息指向的替代变量在清单里不存在时报中文错误', async () => {
    await expectBuildRejects({
      ...OK_COLOR,
      'semantic/dep-radius-dangling.json': {
        radius: {
          orphan: {
            $type: 'dimension',
            $value: '9px',
            $extensions: { 'com.ddmc': { label: '孤儿圆角', deprecated: { replacedBy: 'radius.does-not-exist', since: '2.0' } } },
            $description: '测试夹具：弃用信息指向不存在的替代变量',
          },
        },
      },
    }).toThrow(/radius\.orphan[\s\S]*radius\.does-not-exist/)
  })
})

describe('build：模式结构（阶段 2 任务 4 需求 6）', () => {
  it('<名>.<模式>.json：light 模式随主流程解析写入 :root，tokens.json 对应条目带 modes.light，没有额外的 [data-theme] 覆盖块', async () => {
    await withTmpBuild(
      {
        ...OK_COLOR,
        'semantic/widget.light.json': {
          widget: { bg: { $type: 'color', $value: '{color.ok}', $extensions: { 'com.ddmc': { label: '示例·背景' } }, $description: '测试夹具：模式结构' } },
        },
      },
      (outDir) => {
        const css = readFileSync(join(outDir, 'tokens.css'), 'utf8')
        expect(css).toContain('--widget-bg: #123456;')
        expect(css).not.toContain('[data-theme=')

        const manifest = JSON.parse(readFileSync(join(outDir, 'tokens.json'), 'utf8'))
        const entry = manifest.tokens.find((t: { path: string }) => t.path === 'widget.bg')
        expect(entry.modes).toEqual({ light: '#123456' })
      },
    )
  })

  it('额外的非 light 模式文件（如 .dark.json）：取值合并进同路径条目的 modes，追加 [data-theme="<模式>"] 覆盖块，不影响 :root 与其它产物', async () => {
    await withTmpBuild(
      {
        ...OK_COLOR,
        'semantic/widget.light.json': {
          widget: { bg: { $type: 'color', $value: '{color.ok}', $extensions: { 'com.ddmc': { label: '示例·背景' } }, $description: '测试夹具：模式结构' } },
        },
        'semantic/widget.dark.json': {
          widget: { bg: { $type: 'color', $value: '#000000', $extensions: { 'com.ddmc': { label: '示例·背景（深色）' } }, $description: '测试夹具：模式结构（深色覆盖）' } },
        },
      },
      (outDir) => {
        const css = readFileSync(join(outDir, 'tokens.css'), 'utf8')
        expect(css).toContain(':root {\n  --widget-bg: #123456;\n}')
        expect(css).toContain('[data-theme="dark"] {\n  --widget-bg: #000000;\n}')

        const manifest = JSON.parse(readFileSync(join(outDir, 'tokens.json'), 'utf8'))
        const entry = manifest.tokens.find((t: { path: string }) => t.path === 'widget.bg')
        expect(entry.modes).toEqual({ light: '#123456', dark: '#000000' })

        const semantic = JSON.parse(readFileSync(join(outDir, 'figma/semantic.json'), 'utf8'))
        const token = semantic.widget.bg as { $extensions: { 'com.ddmc': { modes?: unknown } } }
        expect(token.$extensions['com.ddmc'].modes).toEqual({ light: '#123456', dark: '#000000' })
      },
    )
  })

  it('final-fix A3（Important）：模式必须穿透别名——只给基础语义色写 .dark.json，依赖它的语义别名与组件别名也要一起出现在覆盖块里', async () => {
    // 复刻真实 bug：旧实现的模式构建只用「原始值 + 这一批模式文件」单独跑一次 Style Dictionary，
    // sem.icon（语义别名，引用 {sem.color}）与 widget.bg（组件别名，引用 {sem.icon}）都不在
    // "这一批模式文件"里，永远拿不到解析结果，dark 覆盖块里只会有 sem.color 自己一条、遗漏另外
    // 两个跟着变了取值的别名——组件树间接引用了被覆盖的语义色却在深色模式下停留在浅色取值。
    await withTmpBuild(
      {
        ...OK_COLOR,
        'semantic/base.light.json': {
          sem: { color: { $type: 'color', $value: '{color.ok}', $extensions: { 'com.ddmc': { label: '示例·基础色' } }, $description: '测试夹具：模式穿透——基础语义色' } },
        },
        'semantic/base.dark.json': {
          sem: { color: { $type: 'color', $value: '#000000', $extensions: { 'com.ddmc': { label: '示例·基础色（深色）' } }, $description: '测试夹具：模式穿透——基础语义色（深色覆盖）' } },
        },
        // 这两个文件没有自己的 .dark.json，取值完全来自对 sem.color 的别名引用
        'semantic/alias.json': {
          sem: { icon: { $type: 'color', $value: '{sem.color}', $extensions: { 'com.ddmc': { label: '示例·图标（别名）' } }, $description: '测试夹具：模式穿透——语义别名' } },
        },
        'component/widget.json': {
          widget: { bg: { $type: 'color', $value: '{sem.icon}', $extensions: { 'com.ddmc': { label: '示例·组件背景（别名的别名）' } }, $description: '测试夹具：模式穿透——组件别名' } },
        },
      },
      (outDir) => {
        const css = readFileSync(join(outDir, 'tokens.css'), 'utf8')
        expect(css).toContain(':root {\n  --sem-color: #123456;\n  --sem-icon: #123456;\n  --widget-bg: #123456;\n}')
        expect(css).toContain('[data-theme="dark"] {\n  --sem-color: #000000;\n  --sem-icon: #000000;\n  --widget-bg: #000000;\n}')

        const manifest = JSON.parse(readFileSync(join(outDir, 'tokens.json'), 'utf8'))
        const byPath = new Map(manifest.tokens.map((t: { path: string }) => [t.path, t]))
        expect((byPath.get('sem.color') as { modes?: unknown }).modes).toEqual({ light: '#123456', dark: '#000000' })
        expect((byPath.get('sem.icon') as { modes?: unknown }).modes, '语义别名要跟着基础色一起被记录 dark 取值').toEqual({
          light: '#123456',
          dark: '#000000',
        })
        expect((byPath.get('widget.bg') as { modes?: unknown }).modes, '组件里别名的别名也要跟着穿透').toEqual({
          light: '#123456',
          dark: '#000000',
        })
      },
    )
  })

  // 组件暗黑模式 D1（计划 docs/superpowers/plans/2026-10-09-dark-mode.md，补充裁定 1）：组件与语义层的深色既写进 [data-theme="dark"]，
  // 也写进跟随系统的块（系统深色、且页面没有显式写 data-theme="light" 时生效）；app 层级（文档站外壳等）的深色只认 data-theme——
  // app 自己有主题切换（文档站的浅色/深色/跟随系统三态写 <html data-theme>），不能被系统深色绕过。app 块排在最前面。
  it('暗黑模式 D1：组件/语义层的深色同时进 [data-theme="dark"] 与跟随系统块，再写一份 [data-theme="light"] 浅色块；app 层级的只进 [data-theme="dark"]，排在最前面', async () => {
    await withTmpBuild(
      {
        ...OK_COLOR,
        'semantic/base.light.json': {
          sem: { color: { $type: 'color', $value: '{color.ok}', $extensions: { 'com.ddmc': { label: '示例·基础色' } }, $description: '测试夹具：跟随系统——基础语义色' } },
        },
        'semantic/base.dark.json': {
          sem: { color: { $type: 'color', $value: '#000000', $description: '测试夹具：跟随系统——基础语义色（深色）' } },
        },
        'component/widget.json': {
          widget: { bg: { $type: 'color', $value: '{sem.color}', $extensions: { 'com.ddmc': { label: '示例·组件背景' } }, $description: '测试夹具：跟随系统——组件别名' } },
        },
        'app/site.json': {
          site: { bg: { $type: 'color', $value: '{sem.color}', $extensions: { 'com.ddmc': { label: '示例·站点背景' } } } },
        },
        'app/site.dark.json': {
          site: { bg: { $type: 'color', $value: '#111111' } },
        },
      },
      (outDir) => {
        const css = readFileSync(join(outDir, 'tokens.css'), 'utf8')
        expect(css).toBe(
          ':root {\n  --sem-color: #123456;\n  --site-bg: #123456;\n  --widget-bg: #123456;\n}\n' +
            '\n/* app 自己的深色（文档站外壳等）：只认 data-theme，由 app 自己切换，不跟随系统 */\n' +
            '[data-theme="dark"] {\n  --site-bg: #111111;\n}\n' +
            '\n/* 组件与语义的深色：页面根节点写 data-theme="dark" */\n' +
            '[data-theme="dark"] {\n  --sem-color: #000000;\n  --widget-bg: #000000;\n}\n' +
            '\n/* 跟随系统：系统是深色、页面又没有写 data-theme="light" 时，用同一套深色取值 */\n' +
            '@media (prefers-color-scheme: dark) {\n  :root:not([data-theme="light"]) {\n    --sem-color: #000000;\n    --widget-bg: #000000;\n  }\n}\n' +
            // D1 评审 I1：同一组变量再写一份浅色取值，嵌套元素上的 data-theme="light" 才能压住外层的深色与系统深色（:root 只作用在根节点）
            '\n/* 显式浅色：嵌套元素上写 data-theme="light" 时用回浅色取值，压住外层的深色与系统深色 */\n' +
            '[data-theme="light"] {\n  --sem-color: #123456;\n  --widget-bg: #123456;\n}\n',
        )
      },
    )
  })

  it('暗黑模式 D1：只有 app 层级有深色时，不产出组件/语义深色块、跟随系统块与浅色块', async () => {
    await withTmpBuild(
      {
        ...OK_COLOR,
        'app/site.json': {
          site: { bg: { $type: 'color', $value: '{color.ok}', $extensions: { 'com.ddmc': { label: '示例·站点背景' } } } },
        },
        'app/site.dark.json': {
          site: { bg: { $type: 'color', $value: '#111111' } },
        },
      },
      (outDir) => {
        const css = readFileSync(join(outDir, 'tokens.css'), 'utf8')
        expect(css).toContain('[data-theme="dark"] {\n  --site-bg: #111111;\n}\n')
        expect(css).not.toContain('prefers-color-scheme')
        expect(css).not.toContain('[data-theme="light"] {')
        expect(css.match(/\[data-theme="dark"\] \{/g)).toHaveLength(1)
      },
    )
  })

  it('暗黑模式 D1：渐变的深色取值带上角度（与浅色同一个角度），不是 linear-gradient(undefineddeg, …)', async () => {
    await withTmpBuild(
      {
        ...OK_COLOR,
        'semantic/grad.light.json': {
          grad: {
            main: {
              $type: 'gradient',
              $value: [{ color: '#111111', position: 0 }, { color: '#222222', position: 1 }],
              $extensions: { 'com.ddmc': { label: '示例·渐变', angle: 135 } },
              $description: '测试夹具：渐变的深色取值',
            },
          },
        },
        'semantic/grad.dark.json': {
          grad: { main: { $type: 'gradient', $value: [{ color: '#333333', position: 0 }, { color: '#444444', position: 1 }], $description: '测试夹具：渐变的深色取值（深色）' } },
        },
      },
      (outDir) => {
        const css = readFileSync(join(outDir, 'tokens.css'), 'utf8')
        expect(css).not.toContain('undefineddeg')
        expect(css).toContain('[data-theme="dark"] {\n  --grad-main: linear-gradient(135deg, #333333 0%, #444444 100%);\n}')
      },
    )
  })

  it('非 light 模式文件定义了浅色模式里不存在的路径时报中文错误', async () => {
    await expectBuildRejects({
      ...OK_COLOR,
      'semantic/widget2.light.json': {
        widget2: { bg: { $type: 'color', $value: '#123456', $extensions: { 'com.ddmc': { label: '示例·背景' } }, $description: '测试夹具：模式文件凭空新增路径——浅色里已有的路径' } },
      },
      'semantic/widget2.dark.json': {
        widget2: { fg: { $type: 'color', $value: '#000000', $extensions: { 'com.ddmc': { label: '只在深色定义，应该报错' } }, $description: '测试夹具：模式文件凭空新增路径——只在深色定义' } },
      },
    }).toThrow(/widget2\.fg/)
  })

  it('文件名带一个不在已知模式白名单（light/dark）里的点号后缀时报中文错误，不会被静默当成一个新模式（fix round 1 问题 5b）', async () => {
    await expectBuildRejects({
      ...OK_COLOR,
      'component/button.v2.json': {
        button: { height: { $type: 'dimension', $value: '9px', $extensions: { 'com.ddmc': { label: '按钮·高度·v2' } } } },
      },
    }).toThrow(/button\.v2\.json[\s\S]*v2/)
  })
})

describe('build：设计变量路径字面量联合类型（P3-R17：TokenPathsByType/TokenPathOf/ColorTokenPath/GradientTokenPath）', () => {
  // 与 tokens-lite.json 的 byType 用同一份 pathsByType 分组结果（build.ts 里只算一次），这里单独验证
  // index.d.ts 里生成的字面量联合类型本身——TSX 调用方（如 Tag 的 tone.bg/border/text、gradient）靠它
  // 在编译期拒绝路径不存在/`$type` 不匹配的取值，见 packages/ui/src/tag/Tag.tsx 与
  // packages/ui/test/tag-token-path-types.test.ts 的类型级测试。
  function tokenPathsByTypeFields(dts: string): Map<string, string> {
    const interfaceMatch = dts.match(/export interface TokenPathsByType \{([^}]*)\}/)
    if (!interfaceMatch) throw new Error('index.d.ts 里找不到 export interface TokenPathsByType')
    return new Map(
      interfaceMatch[1]!
        .trim()
        .split('; ')
        .map((field) => {
          const idx = field.indexOf(': ')
          return [field.slice(0, idx), field.slice(idx + 2)] as const
        }),
    )
  }

  const TOKEN_PATH_TYPE_FIXTURE = {
    'primitive/color.json': {
      color: {
        a: { $type: 'color', $value: '#111111', $extensions: { 'com.ddmc': { label: '颜色 A' } }, $description: '测试夹具：路径联合类型——颜色 A' },
        b: { $type: 'color', $value: '#222222', $extensions: { 'com.ddmc': { label: '颜色 B' } }, $description: '测试夹具：路径联合类型——颜色 B' },
      },
    },
    'semantic/dep.json': {
      dep: {
        old: {
          $type: 'color',
          $value: '{color.a}',
          $extensions: { 'com.ddmc': { label: '旧颜色', deprecated: { replacedBy: 'color.a', since: '1.0' } } },
          $description: '测试夹具：路径联合类型——已弃用颜色仍应留在联合里（迁移期内仍是合法取值）',
        },
      },
    },
    'component/grad.json': {
      grad: {
        main: {
          $type: 'gradient',
          $value: [{ color: '#111111', position: 0 }, { color: '#222222', position: 1 }],
          $extensions: { 'com.ddmc': { label: '渐变', angle: 90 } },
          $description: '测试夹具：路径联合类型——渐变',
        },
      },
    },
    'component/dim.json': {
      dim: {
        x: { $type: 'dimension', $value: '4px', $extensions: { 'com.ddmc': { label: '尺寸' } }, $description: '测试夹具：路径联合类型——尺寸类不应混进颜色/渐变联合' },
      },
    },
  }

  it('按 $type 分组生成字面量联合：颜色联合含已弃用路径、不含渐变/尺寸路径；渐变/尺寸联合各自只含本类型路径', async () => {
    await withTmpBuild(TOKEN_PATH_TYPE_FIXTURE, (outDir) => {
      const dts = readFileSync(join(outDir, 'index.d.ts'), 'utf8')
      expect(dts).toContain(`export type TokenPathOf<T extends keyof TokenPathsByType> = TokenPathsByType[T]`)
      expect(dts).toContain(`export type ColorTokenPath = TokenPathOf<'color'>`)
      expect(dts).toContain(`export type GradientTokenPath = TokenPathOf<'gradient'>`)

      const fields = tokenPathsByTypeFields(dts)
      expect(fields.get('color')?.split(' | ')).toEqual(expect.arrayContaining(['"color.a"', '"color.b"', '"dep.old"']))
      expect(fields.get('gradient')).toBe('"grad.main"')
      expect(fields.get('dimension')).toBe('"dim.x"')
    })
  })

  it('$type 完全没有登记颜色/渐变类设计变量时，ColorTokenPath/GradientTokenPath 仍然是合法类型（never），不会因为 TokenPathsByType 缺字段而编译失败', async () => {
    await withTmpBuild(
      {
        'primitive/only-dimension.json': {
          dim: { y: { $type: 'dimension', $value: '8px', $extensions: { 'com.ddmc': { label: '尺寸 Y' } }, $description: '测试夹具：不含任何颜色/渐变变量' } },
        },
      },
      (outDir) => {
        const dts = readFileSync(join(outDir, 'index.d.ts'), 'utf8')
        const fields = tokenPathsByTypeFields(dts)
        expect(fields.get('color')).toBe('never')
        expect(fields.get('gradient')).toBe('never')
        expect(fields.get('dimension')).toBe('"dim.y"')
      },
    )
  })
})
