// Figma 回写文件（阶段 1 任务 3）：嵌套 DTCG，一个集合一个文件，供支持 DTCG 导入的 Figma 插件
// 按路径走嵌套分组解别名——不再是旧版 figma/variables.json 那种 "collections.<Tier>['a/b/c']"
// 斜杠字符串键的摊平结构（DTCG 解析器没法靠嵌套分组解出 {a.b.c} 这样的别名）。
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { build, buildFigmaWriteback } from '../scripts/build.js'
import type { TokenEntry } from '../src/manifest.js'

const PKG_ROOT = fileURLToPath(new URL('..', import.meta.url))
const REAL_SRC = join(PKG_ROOT, 'src')

type Tree = Record<string, unknown>

function isTokenObject(node: unknown): node is Record<string, unknown> {
  return !!node && typeof node === 'object' && '$type' in (node as Record<string, unknown>)
}

/** 递归收集一棵嵌套 DTCG 树里的每个 token 叶子，附带它的完整点路径（供逐个断言用） */
function collectTokens(tree: Tree, prefix: string[] = []): { path: string; token: Record<string, unknown> }[] {
  const out: { path: string; token: Record<string, unknown> }[] = []
  for (const [key, value] of Object.entries(tree)) {
    if (isTokenObject(value)) {
      out.push({ path: [...prefix, key].join('.'), token: value })
    } else if (value && typeof value === 'object') {
      out.push(...collectTokens(value as Tree, [...prefix, key]))
    }
  }
  return out
}

/** 按点分路径段依次往下走一棵嵌套树，中途断掉就返回 undefined */
function walkPath(tree: Tree, segs: string[]): unknown {
  let cur: unknown = tree
  for (const seg of segs) {
    if (!cur || typeof cur !== 'object') return undefined
    cur = (cur as Record<string, unknown>)[seg]
  }
  return cur
}

const ALIAS_RE = /^\{([^{}]+)\}$/

describe('Figma 回写：primitive/semantic/component/composite 嵌套 DTCG', () => {
  let outDir: string
  let primitive: Tree
  let semantic: Tree
  let component: Tree
  let composite: Tree

  beforeAll(async () => {
    outDir = mkdtempSync(join(tmpdir(), 'ddmc-tokens-figma-'))
    await build({ srcDir: REAL_SRC, outDir })
    primitive = JSON.parse(readFileSync(join(outDir, 'figma/primitive.json'), 'utf8')) as Tree
    semantic = JSON.parse(readFileSync(join(outDir, 'figma/semantic.json'), 'utf8')) as Tree
    component = JSON.parse(readFileSync(join(outDir, 'figma/component.json'), 'utf8')) as Tree
    composite = JSON.parse(readFileSync(join(outDir, 'figma/composite.json'), 'utf8')) as Tree
  })

  afterAll(() => {
    rmSync(outDir, { recursive: true, force: true })
  })

  it('不再生成旧版 figma/variables.json', () => {
    expect(existsSync(join(outDir, 'figma/variables.json'))).toBe(false)
  })

  it('三个变量文件按路径段嵌套分组，不是斜杠字符串键（能直接按对象路径访问）', () => {
    expect(walkPath(semantic, ['color', 'text', 'primary'])).toBeTruthy()
    expect(Object.keys(semantic)).not.toContain('color/text/primary')
    expect(walkPath(primitive, ['color', 'neutral', '900'])).toBeTruthy()
    expect(walkPath(component, ['coupon-card', 'amount-width'])).toBeTruthy()
  })

  it('每个 token 对象的键都 ⊆ {$type, $value, $description, $extensions}，没有非 $ 前缀字段（如旧版的 label）', () => {
    const allowed = new Set(['$type', '$value', '$description', '$extensions'])
    for (const tree of [primitive, semantic, component, composite]) {
      for (const { path, token } of collectTokens(tree)) {
        for (const key of Object.keys(token)) {
          expect(allowed.has(key), `${path} 的 token 对象有非法字段 "${key}"`).toBe(true)
        }
        expect(token.$type, `${path} 缺少 $type`).toBeTruthy()
        expect('$value' in token, `${path} 缺少 $value`).toBe(true)
      }
    }
  })

  it('走嵌套分组解析 primitive/semantic/component 里的每一处别名，全部能解析到；没有别名指向 composite.json', () => {
    const tiers: Array<[string, Tree]> = [['primitive', primitive], ['semantic', semantic], ['component', component]]
    let checkedAtLeastOneAlias = false
    for (const [tierName, tree] of tiers) {
      for (const { path, token } of collectTokens(tree)) {
        const value = token.$value
        if (typeof value !== 'string') continue
        const m = ALIAS_RE.exec(value)
        if (!m) continue
        checkedAtLeastOneAlias = true
        const targetSegs = m[1]!.split('.')
        const resolved = [primitive, semantic, component].some((t) => isTokenObject(walkPath(t, targetSegs)))
        expect(resolved, `${tierName}.${path} 的别名 ${value} 在 primitive/semantic/component 里都解析不到`).toBe(true)
        expect(isTokenObject(walkPath(composite, targetSegs)), `${tierName}.${path} 的别名 ${value} 只能在 composite.json 里找到`).toBe(false)
      }
    }
    expect(checkedAtLeastOneAlias, '这份数据里应该至少有一处别名，否则这条测试没有测到东西').toBe(true)
  })

  it('color.text.primary 保留别名写法（未被解析成字面量），顺着 semantic → primitive 能解出 #1A1A1A', () => {
    const token = walkPath(semantic, ['color', 'text', 'primary']) as Record<string, unknown>
    expect(token.$value).toBe('{color.neutral.900}')
    const resolved = walkPath(primitive, ['color', 'neutral', '900']) as Record<string, unknown>
    expect(resolved.$value).toBe('#1A1A1A')
  })

  it('typography/shadow/gradient 只出现在 composite.json，三个变量文件里完全没有这三种类型', () => {
    for (const tree of [primitive, semantic, component]) {
      for (const { path, token } of collectTokens(tree)) {
        expect(['typography', 'shadow', 'gradient'], `${path} 是组合类型 ${String(token.$type)}，不该出现在变量文件里`).not.toContain(token.$type)
      }
    }
    const compositeTypes = new Set(collectTokens(composite).map((t) => t.token.$type as string))
    expect(compositeTypes).toEqual(new Set(['typography', 'shadow', 'gradient']))
  })

  it('composite.json 保留组合值内部的别名子字段（如 typography 的 fontFamily），渐变额外带 angle 扩展', () => {
    const header14 = walkPath(composite, ['text', 'header', '14']) as Record<string, unknown>
    expect(header14.$type).toBe('typography')
    expect((header14.$value as Record<string, unknown>).fontFamily).toBe('{font.family.base}')

    const level1 = walkPath(composite, ['shadow', 'level-1']) as Record<string, unknown>
    expect(level1.$type).toBe('shadow')

    const brand = walkPath(composite, ['gradient', 'brand']) as Record<string, unknown>
    expect(brand.$type).toBe('gradient')
    const ext = (brand.$extensions as Record<string, unknown>)['com.ddmc'] as Record<string, unknown>
    expect(ext.angle).toBe(90)
    expect(ext.label).toBeTruthy()

    const titleTagNew = walkPath(composite, ['title-tag', 'gradient', 'new']) as Record<string, unknown>
    const titleTagExt = (titleTagNew.$extensions as Record<string, unknown>)['com.ddmc'] as Record<string, unknown>
    expect(titleTagExt.angle).toBe(90)
  })

  it('每个 token 的 $extensions["com.ddmc"] 都带 label/provisional/figmaPath（回写文件的元数据落点）', () => {
    const sample = walkPath(semantic, ['color', 'text', 'primary']) as Record<string, unknown>
    const ext = (sample.$extensions as Record<string, unknown>)['com.ddmc'] as Record<string, unknown>
    expect(ext.label).toBe('文字·主要')
    expect(typeof ext.provisional).toBe('boolean')
    expect(ext.figmaPath).toBe('color/text/primary')
  })

  it('app 级别的设计变量不进入任何回写文件（阶段 2 任务 4 需求 1）', () => {
    for (const tree of [primitive, semantic, component, composite]) {
      expect(walkPath(tree, ['docs', 'sidebar-width'])).toBeUndefined()
      expect(walkPath(tree, ['viewer', 'toolbar-height'])).toBeUndefined()
    }
  })
})

describe('Figma 回写：路径前缀冲突时报中文错误（阶段 2 任务 4 需求 7）', () => {
  // 直接单测 buildFigmaWriteback（不经过完整的 build()/Style Dictionary 源码合并）：两个设计变量的
  // 路径一个是另一个的前缀，这种冲突是「entries 列表本身的路径字符串关系」决定的，构造一个最小的
  // TokenEntry[] 就能精确复现，不需要费力搭一份会让 Style Dictionary 自己的源文件合并产生歧义的
  // 源码夹具（同 build.test.ts 里 requireFirstUtility 直接喂假 TokenEntry 的做法）。
  function entry(path: string): TokenEntry {
    return {
      path,
      cssVar: `--${path.replace(/\./g, '-')}`,
      tier: 'component',
      type: 'number',
      value: 1,
      label: `标签·${path}`,
      provisional: false,
      figmaPath: path.replace(/\./g, '/'),
    }
  }
  const emptyRaw = new Map<string, { original?: { $value?: unknown } }>()
  const emptyAngles = new Map<string, number>()

  it('先插入短路径（widget）、再插入以它为前缀的长路径（widget.foo）：短路径已经是完整变量，不能再往下挂子变量', () => {
    expect(() => buildFigmaWriteback([entry('widget'), entry('widget.foo')], emptyRaw, emptyAngles)).toThrow(
      /widget[\s\S]*widget\.foo|widget\.foo[\s\S]*widget/,
    )
  })

  it('先插入长路径（widget.foo，会建出 widget 这个分组）、再插入短路径（widget）：widget 已被当分组使用，不能再定义成完整变量', () => {
    expect(() => buildFigmaWriteback([entry('widget.foo'), entry('widget')], emptyRaw, emptyAngles)).toThrow(/widget/)
  })

  it('没有前缀关系的路径不受影响，正常各自写入', () => {
    const files = buildFigmaWriteback([entry('widget-a'), entry('widget-b.child')], emptyRaw, emptyAngles)
    expect(walkPath(files.component, ['widget-a'])).toBeTruthy()
    expect(walkPath(files.component, ['widget-b', 'child'])).toBeTruthy()
  })
})

describe('Figma 回写：final-fix A4——渐变色标 position 超过 1 时回写文件里截断为 1（DTCG 要求 0..1）', () => {
  // 仓库里 coupon-card.cta-bg（1.1095）、quality-traceability.card-bg-gradient-2（1.0168）两个真实
  // 渐变的第二个色标超过 100%——CSS 里这是合法写法（渐变在到达纯色前就被截断），tokens.css 必须
  // 照旧渲染真实值；但 DTCG/Figma 变量的 position 字段要求落在 0..1，原样回写会产出不合规的导出
  // 文件。做法：只在 Figma 回写这一步把超过 1 的 position 截断成 1，CSS 渲染路径（entryCssValue/
  // cssValue 读的是 e.value，跟 buildFigmaWriteback 读的 rawByPath 是两条互不影响的路径）完全不动。
  function gradientEntry(path: string): TokenEntry {
    return {
      path,
      cssVar: `--${path.replace(/\./g, '-')}`,
      tier: 'component',
      type: 'gradient',
      value: [{ color: '#FF0000', position: 0 }, { color: '#00FF00', position: 1.1095 }],
      label: `测试渐变·${path}`,
      provisional: false,
      figmaPath: path.replace(/\./g, '/'),
    }
  }
  const emptyRaw = new Map<string, { original?: { $value?: unknown } }>()
  const emptyAngles = new Map<string, number>()

  it('rawByPath 里 position 超过 1 的色标被截断为 1，其余字段（颜色、没超过 1 的色标）原样保留', () => {
    const path = 'widget.grad'
    const overStops = [{ color: '#FF0000', position: 0 }, { color: '#00FF00', position: 1.1095 }]
    const rawByPath = new Map([[path, { original: { $value: overStops } }]])
    const angles = new Map([[path, -70.14]])
    const files = buildFigmaWriteback([gradientEntry(path)], rawByPath, angles)
    const token = walkPath(files.composite, ['widget', 'grad']) as Record<string, unknown>
    expect(token.$value).toEqual([
      { color: '#FF0000', position: 0 },
      { color: '#00FF00', position: 1 },
    ])
  })

  it('position 都不超过 1 时原样保留，不引入多余的截断', () => {
    const path = 'widget.grad-ok'
    const okStops = [{ color: '#FF0000', position: 0 }, { color: '#00FF00', position: 0.55 }]
    const rawByPath = new Map([[path, { original: { $value: okStops } }]])
    const angles = new Map([[path, 90]])
    const files = buildFigmaWriteback([gradientEntry(path)], rawByPath, angles)
    const token = walkPath(files.composite, ['widget', 'grad-ok']) as Record<string, unknown>
    expect(token.$value).toEqual([
      { color: '#FF0000', position: 0 },
      { color: '#00FF00', position: 0.55 },
    ])
  })

  it('真实仓库数据：coupon-card.cta-bg、quality-traceability.card-bg-gradient-2 回写文件里的 position 都落在 0..1，tokens.css 仍渲染真实的超过 100% 的百分比', async () => {
    const outDir = mkdtempSync(join(tmpdir(), 'ddmc-tokens-figma-clamp-'))
    try {
      await build({ srcDir: REAL_SRC, outDir })
      const componentFigma = JSON.parse(readFileSync(join(outDir, 'figma/composite.json'), 'utf8')) as Tree
      const ctaBg = walkPath(componentFigma, ['coupon-card', 'cta-bg']) as Record<string, unknown>
      const stops = ctaBg.$value as Array<{ position: number }>
      expect(stops.every((s) => s.position <= 1)).toBe(true)
      expect(stops.at(-1)?.position).toBe(1)

      const cardBg2 = walkPath(componentFigma, ['quality-traceability', 'card-bg-gradient-2']) as Record<string, unknown>
      const stops2 = cardBg2.$value as Array<{ position: number }>
      expect(stops2.every((s) => s.position <= 1)).toBe(true)
      expect(stops2.at(-1)?.position).toBe(1)

      // CSS 渲染路径完全不受影响：真实百分比仍然超过 100%
      const css = readFileSync(join(outDir, 'tokens.css'), 'utf8')
      expect(css).toContain('--coupon-card-cta-bg: linear-gradient(-70.14deg, #FF0D01 0%, #FFA439 110.95%);')
    } finally {
      rmSync(outDir, { recursive: true, force: true })
    }
  })
})
