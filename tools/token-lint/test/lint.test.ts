import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { main } from '../src/cli.js'
import { loadAppTier, loadDeprecated, loadLintConfig, loadPrimitives } from '../src/config.js'
import { lint } from '../src/lint.js'

const configPath = fileURLToPath(new URL('../exemptions.json', import.meta.url))
const cfg = loadLintConfig(configPath)

// final-fix E4：每个 mkdtempSync 都要有配对的清理，否则每次跑测试都会在系统临时目录下留一个不会
// 自己消失的目录（同 packages/page/test/content.test.ts 顶部注释的 D7 做法）——用一个模块级数组
// 记录本文件创建过的每一个临时目录，afterEach 逐个删除。
const createdRoots: string[] = []
function mkTmp(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  createdRoots.push(dir)
  return dir
}
afterEach(() => {
  for (const dir of createdRoots.splice(0)) rmSync(dir, { recursive: true, force: true })
})

function repo(files: Record<string, string>): string {
  const root = mkTmp('lint-')
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), content)
  }
  return root
}

function capture() {
  const logs: string[] = []
  return { logs, out: { log: (s: string) => logs.push(s), error: (s: string) => logs.push(s) } }
}

// 设计变量清单夹具：@ddmc-ds/tokens/manifest 的 loadTokenManifest() 现在会用 zod 校验完整结构
// （阶段 2 任务 4 需求 4），这里不能再像此前那样只写 { cssVar, tier } 两个字段——用这个 helper
// 补全 path/type/value/label/provisional/figmaPath 等必填字段，调用方只需要关心测试真正在意的
// cssVar/tier（以及偶尔要覆盖的 path，用来算 TL_APP 的路径顶层分段）。
function manifestJson(
  tokens: Array<{ path?: string; cssVar: string; tier: string; utilities?: string[]; deprecated?: { replacedBy: string; since: string } }>,
): string {
  return JSON.stringify({
    version: 1,
    generatedAt: '',
    tokens: tokens.map((t, i) => {
      const path = t.path ?? `x.${i}`
      return {
        path,
        cssVar: t.cssVar,
        tier: t.tier,
        type: 'color',
        value: '#000000',
        label: `标签${i}`,
        provisional: false,
        figmaPath: path.replace(/\./g, '/'),
        ...(t.utilities ? { utilities: t.utilities } : {}),
        ...(t.deprecated ? { deprecated: t.deprecated } : {}),
      }
    }),
  })
}

// 注：本文件里所有夹具仓库都建在系统临时目录（os.tmpdir()）下，不在本仓库树内——从那里向上找
// node_modules 永远找不到真实的 tailwindcss，`loadKnownClasses`（阶段 3 任务 3）会因为找不到
// `packages/ui/src/styles.css` 而优雅返回 null（见 known-classes.ts 的图注），TL_UNKNOWN 在这些
// 夹具测试里天然不生效——这些测试本来就不是测 TL_UNKNOWN 的，行为不受影响。TL_UNKNOWN 的真实
// 加载机制由 known-classes.test.ts 直接对 REPO_ROOT 验证，AST 找类名表达式的逻辑由
// scan-ts.test.ts 用假的 KnownClasses 验证，三份测试分工不重叠。

describe('lint', () => {
  it('按范围扫描：示例、测试、tokens 包不检查；清单存在时启用原始值检查', async () => {
    const root = repo({
      'packages/ui/src/button/Button.tsx': 'export const B = () => <button style={{ padding: 12 }} />',
      'packages/ui/src/button/button.demos.tsx': 'export const D = () => <div style={{ width: 300 }} />',
      'packages/ui/src/button/Button.test.tsx': "const c = '#fff'",
      'packages/tokens/src/x.ts': "export const c = '#fff'",
      'packages/ui/src/theme.css': '.a { color: var(--color-green-500); }',
      'packages/tokens/dist/tokens.json': manifestJson([{ cssVar: '--color-green-500', tier: 'primitive' }]),
    })
    const result = await lint(root, cfg)
    expect(result.files).toEqual(['packages/ui/src/button/Button.tsx', 'packages/ui/src/theme.css'])
    expect(result.primitiveCheck).toBe(true)
    expect(result.violations.map((v) => `${v.file}:${v.rule}`)).toEqual([
      'packages/ui/src/button/Button.tsx:TL_LENGTH',
      'packages/ui/src/theme.css:TL_PRIMITIVE',
    ])
  })
})

describe('命令行', () => {
  it('没有文件时通过并提示', async () => {
    const { logs, out } = capture()
    expect(await main([], repo({}), configPath, out)).toBe(0)
    expect(logs).toContain('没有需要检查的文件。')
  })

  it('有问题时列出位置并以非零状态退出；缺清单时提示跳过原始值检查', async () => {
    const { logs, out } = capture()
    const root = repo({ 'packages/ui/src/a.tsx': "const c = '#fff'" })
    expect(await main([], root, configPath, out)).toBe(1)
    expect(logs.some((l) => l.startsWith('packages/ui/src/a.tsx:1:11  TL_COLOR'))).toBe(true)
    expect(logs.some((l) => l.includes('跳过「引用原始值」检查'))).toBe(true)
  })

  it('可以只检查指定文件', async () => {
    const { out } = capture()
    const root = repo({ 'packages/ui/src/a.tsx': "const c = '#fff'", 'packages/ui/src/b.tsx': 'export const ok = 1' })
    expect(await main(['packages/ui/src/b.tsx'], root, configPath, out)).toBe(0)
  })

  it('指定的文件路径不在 files.include/exclude 范围内时跳过，并给出中文提示', async () => {
    const { logs, out } = capture()
    const root = repo({
      'packages/ui/src/a.tsx': 'export const ok = 1',
      'packages/tokens/src/x.ts': "const c = '#fff'", // 在 exclude 范围内（tokens 包）
      'scripts/build.ts': "const c = '#fff'", // 不在 include 范围内
    })
    const code = await main(['packages/ui/src/a.tsx', 'packages/tokens/src/x.ts', 'scripts/build.ts'], root, configPath, out)
    expect(code).toBe(0)
    expect(logs.some((l) => l.includes('跳过') && l.includes('packages/tokens/src/x.ts') && l.includes('scripts/build.ts'))).toBe(true)
  })
})

describe('ruleExemptions：按规则与路径豁免', () => {
  it('命中路径只跳过配置里指定的规则，同一文件的其他规则照常报告', async () => {
    const root = repo({
      'apps/docs/src/pages/tokens/x.tsx': "const a = 'var(--color-green-500)'\nconst b = '#fff'",
      'packages/tokens/dist/tokens.json': manifestJson([{ cssVar: '--color-green-500', tier: 'primitive' }]),
    })
    const result = await lint(root, cfg)
    expect(result.violations.map((v) => v.rule)).toEqual(['TL_COLOR'])
  })

  it('不在豁免路径内的文件，规则照常生效', async () => {
    const root = repo({
      'packages/ui/src/x.tsx': "const a = 'var(--color-green-500)'",
      'packages/tokens/dist/tokens.json': manifestJson([{ cssVar: '--color-green-500', tier: 'primitive' }]),
    })
    const result = await lint(root, cfg)
    expect(result.violations.map((v) => v.rule)).toEqual(['TL_PRIMITIVE'])
  })
})

describe('检查范围：exclude 新增 **/*.stories.tsx', () => {
  it('.stories.tsx 不检查', async () => {
    const root = repo({ 'packages/ui/src/a.stories.tsx': "const c = '#fff'" })
    const result = await lint(root, cfg)
    expect(result.files).toEqual([])
  })
})

describe('lint：显式路径按 files.include/exclude 过滤', () => {
  it('结果里的 files 与 skipped 分别列出通过范围过滤、被跳过的路径', async () => {
    const root = repo({
      'packages/ui/src/a.tsx': 'export const ok = 1',
      'packages/tokens/src/x.ts': 'export const ok = 1',
    })
    const result = await lint(root, cfg, ['packages/ui/src/a.tsx', 'packages/tokens/src/x.ts'])
    expect(result.files).toEqual(['packages/ui/src/a.tsx'])
    expect(result.skipped).toEqual(['packages/tokens/src/x.ts'])
  })
})

describe('loadPrimitives：原始值检查失败关闭 vs 失败打开', () => {
  it('tokens 包还不存在（阶段 0）：清单缺失时跳过检查，不报错', () => {
    const root = repo({})
    expect(loadPrimitives(root, 'packages/tokens/dist/tokens.json')).toBeNull()
  })

  it('tokens 包已存在但清单缺失：报错而不是静默跳过', () => {
    const root = repo({ 'packages/tokens/package.json': '{}' })
    expect(() => loadPrimitives(root, 'packages/tokens/dist/tokens.json')).toThrow('已存在 tokens 包')
    expect(() => loadPrimitives(root, 'packages/tokens/dist/tokens.json')).toThrow('packages/tokens/dist/tokens.json')
  })

  it('清单存在且格式正确时正常读取', () => {
    const root = repo({
      'packages/tokens/package.json': '{}',
      'packages/tokens/dist/tokens.json': manifestJson([{ cssVar: '--color-a', tier: 'primitive' }]),
    })
    expect(loadPrimitives(root, 'packages/tokens/dist/tokens.json')).toEqual(new Set(['--color-a']))
  })

  it('清单里 cssVar 格式不对（不是 --开头）时报格式错误', () => {
    const root = repo({ 'packages/tokens/dist/tokens.json': manifestJson([{ cssVar: 'color-a', tier: 'primitive' }]) })
    expect(() => loadPrimitives(root, 'packages/tokens/dist/tokens.json')).toThrow('设计变量清单格式错误')
  })

  it('命令行遇到「tokens 包存在但清单缺失」时以非零状态退出并报中文错误', async () => {
    const { logs, out } = capture()
    const root = repo({ 'packages/tokens/package.json': '{}', 'packages/ui/src/a.tsx': 'export const ok = 1' })
    expect(await main([], root, configPath, out)).toBe(1)
    expect(logs.some((l) => l.includes('已存在 tokens 包，但找不到设计变量清单'))).toBe(true)
  })
})

describe('loadAppTier：app 级别设计变量的引用信息（阶段 2 任务 4 需求 1）', () => {
  it('清单缺失（tokens 包不存在）时返回 null', () => {
    const root = repo({})
    expect(loadAppTier(root, 'packages/tokens/dist/tokens.json')).toBeNull()
  })

  it('按 tier: app 筛出 cssVar 集合与路径顶层分段集合，不含其它层级的变量', () => {
    const root = repo({
      'packages/tokens/dist/tokens.json': manifestJson([
        { path: 'docs.sidebar-width', cssVar: '--docs-sidebar-width', tier: 'app' },
        { path: 'viewer.toolbar-height', cssVar: '--viewer-toolbar-height', tier: 'app' },
        { path: 'color.text.primary', cssVar: '--color-text-primary', tier: 'semantic' },
      ]),
    })
    const appTier = loadAppTier(root, 'packages/tokens/dist/tokens.json')
    expect(appTier?.cssVars).toEqual(new Set(['--docs-sidebar-width', '--viewer-toolbar-height']))
    expect(appTier?.segments).toEqual(new Set(['docs', 'viewer']))
  })
})

describe('TL_APP：app 级别设计变量只能在 apps/*/src 使用（阶段 2 任务 4 需求 1）', () => {
  const appManifest = manifestJson([{ path: 'docs.sidebar-width', cssVar: '--docs-sidebar-width', tier: 'app' }])

  it('组件库代码里用 var(--docs-sidebar-width) 这类 CSS 变量引用报 TL_APP；apps/*/src 下豁免', async () => {
    const root = repo({
      'packages/ui/src/x.css': '.a { width: var(--docs-sidebar-width); }',
      'apps/docs/src/y.css': '.b { width: var(--docs-sidebar-width); }',
      'packages/tokens/dist/tokens.json': appManifest,
    })
    const result = await lint(root, cfg)
    expect(result.appTierCheck).toBe(true)
    expect(result.violations.map((v) => `${v.file}:${v.rule}`)).toEqual(['packages/ui/src/x.css:TL_APP'])
  })

  it('组件库代码里写 vars.docs.xxx 属性访问链同样报 TL_APP（app 级别变量在 vars 树里，不像原始值那样被排除）', async () => {
    const root = repo({
      'packages/ui/src/x.tsx': "import { vars } from '@ddmc-ds/tokens'\nexport const w = vars.docs.sidebarWidth",
      'apps/docs/src/y.tsx': "import { vars } from '@ddmc-ds/tokens'\nexport const w = vars.docs.sidebarWidth",
      'packages/tokens/dist/tokens.json': appManifest,
    })
    const result = await lint(root, cfg)
    expect(result.violations.map((v) => `${v.file}:${v.rule}`)).toEqual(['packages/ui/src/x.tsx:TL_APP'])
  })

  // 设计负责人 2026-10-13：手机外壳 DeviceShell（App 页面预览的展示层）放在 @ddmc-ds/ui，供文档站与导出查看器共用，它的样式表引用 app 级别的 device-shell.*。
  // exemptions.json 只放行这一份样式表，同目录别的文件、ui 包其它文件照常报
  it('手机外壳的样式表 packages/ui/src/device/device-shell.css 可以引用 app 级别变量；同目录别的文件、ui 包其它文件照常报 TL_APP', async () => {
    const root = repo({
      'packages/ui/src/device/device-shell.css': '.a { padding: var(--device-shell-bezel-width); }',
      'packages/ui/src/device/dark-only.css': '.b { padding: var(--device-shell-bezel-width); }',
      'packages/ui/src/button/button.css': '.c { padding: var(--device-shell-bezel-width); }',
      'packages/tokens/dist/tokens.json': manifestJson([{ path: 'device-shell.bezel-width', cssVar: '--device-shell-bezel-width', tier: 'app' }]),
    })
    const result = await lint(root, cfg)
    expect(result.violations.map((v) => `${v.file}:${v.rule}`).sort()).toEqual(['packages/ui/src/button/button.css:TL_APP', 'packages/ui/src/device/dark-only.css:TL_APP'])
    // 评审 M2：报错文字不再说「只能在 apps/*/src 下使用」就完了，要提到按文件登记的例外在 exemptions.json
    for (const v of result.violations) expect(v.message, v.file).toContain('exemptions.json')
  })

  it('没有引用 app 级别变量的普通代码不受影响', async () => {
    const root = repo({
      'packages/ui/src/x.tsx': 'export const ok = 1',
      'packages/tokens/dist/tokens.json': appManifest,
    })
    const result = await lint(root, cfg)
    expect(result.violations).toEqual([])
  })
})

describe('loadDeprecated：已弃用设计变量的引用信息（阶段 2 任务 4 需求 2）', () => {
  it('清单缺失（tokens 包不存在）时返回 null', () => {
    const root = repo({})
    expect(loadDeprecated(root, 'packages/tokens/dist/tokens.json')).toBeNull()
  })

  it('按 deprecated 字段筛出 cssVar/utility/vars 属性访问路径三份索引，都指向替代变量信息', () => {
    const root = repo({
      'packages/tokens/dist/tokens.json': manifestJson([
        {
          path: 'space.old',
          cssVar: '--space-old',
          tier: 'semantic',
          deprecated: { replacedBy: 'space.9', since: '2.0' },
        },
        {
          path: 'radius.dep-old',
          cssVar: '--radius-dep-old',
          tier: 'semantic',
          utilities: ['rounded-dep-old'],
          deprecated: { replacedBy: 'radius.dep-new', since: '2.0' },
        },
        { path: 'color.text.primary', cssVar: '--color-text-primary', tier: 'semantic' },
      ]),
    })
    const dep = loadDeprecated(root, 'packages/tokens/dist/tokens.json')
    expect(dep?.byCssVar.get('--space-old')).toEqual({ path: 'space.old', replacedBy: 'space.9', since: '2.0' })
    expect(dep?.byCssVar.get('--radius-dep-old')).toEqual({ path: 'radius.dep-old', replacedBy: 'radius.dep-new', since: '2.0' })
    expect(dep?.byUtility.get('rounded-dep-old')).toEqual({ path: 'radius.dep-old', replacedBy: 'radius.dep-new', since: '2.0' })
    expect(dep?.byAccessor.get('space.old')).toEqual({ path: 'space.old', replacedBy: 'space.9', since: '2.0' })
    expect(dep?.byAccessor.get('radius.dep-old')).toBeUndefined() // pathToAccessor 会把连字符驼峰化
    expect(dep?.byAccessor.get('radius.depOld')).toEqual({ path: 'radius.dep-old', replacedBy: 'radius.dep-new', since: '2.0' })
    // 没有 deprecated 字段的普通变量不出现在任何一份索引里
    expect(dep?.byCssVar.has('--color-text-primary')).toBe(false)
  })
})

describe('TL_DEPRECATED：引用已弃用变量或工具类报警告，不影响退出码（阶段 2 任务 4 需求 2）', () => {
  const depManifest = manifestJson([
    { path: 'space.old', cssVar: '--space-old', tier: 'semantic', deprecated: { replacedBy: 'space.9', since: '2.0' } },
    {
      path: 'radius.dep-old',
      cssVar: '--radius-dep-old',
      tier: 'semantic',
      utilities: ['rounded-dep-old'],
      deprecated: { replacedBy: 'radius.dep-new', since: '2.0' },
    },
  ])

  it('CSS 里 var(--已弃用变量) 报 TL_DEPRECATED', async () => {
    const root = repo({
      'packages/ui/src/x.css': '.a { margin: var(--space-old); }',
      'packages/tokens/dist/tokens.json': depManifest,
    })
    const result = await lint(root, cfg)
    expect(result.violations.map((v) => `${v.file}:${v.rule}`)).toEqual(['packages/ui/src/x.css:TL_DEPRECATED'])
  })

  it('className 里的已弃用工具类报 TL_DEPRECATED（变体前缀不影响识别）', async () => {
    const root = repo({
      'packages/ui/src/x.tsx': "const a = <div className=\"hover:rounded-dep-old flex\" />",
      'packages/tokens/dist/tokens.json': depManifest,
    })
    const result = await lint(root, cfg)
    expect(result.violations.map((v) => `${v.file}:${v.rule}`)).toEqual(['packages/ui/src/x.tsx:TL_DEPRECATED'])
  })

  it('vars.<已弃用路径> 属性访问报 TL_DEPRECATED，不影响未弃用的兄弟路径', async () => {
    const root = repo({
      'packages/ui/src/x.tsx': "import { vars } from '@ddmc-ds/tokens'\nconst a = vars.space.old\nconst b = vars.space.nine",
      'packages/tokens/dist/tokens.json': depManifest,
    })
    const result = await lint(root, cfg)
    expect(result.violations.map((v) => `${v.file}:${v.rule}:${v.text}`)).toEqual(['packages/ui/src/x.tsx:TL_DEPRECATED:vars.space.old（已弃用，请改用 space.9）'])
  })

  it('只有 TL_DEPRECATED 违规时，命令行仍以状态码 0 退出，但照常打印警告', async () => {
    const { logs, out } = capture()
    const root = repo({
      'packages/ui/src/x.css': '.a { margin: var(--space-old); }',
      'packages/tokens/dist/tokens.json': depManifest,
    })
    const code = await main([], root, configPath, out)
    expect(code).toBe(0)
    expect(logs.some((l) => l.includes('TL_DEPRECATED'))).toBe(true)
  })

  it('TL_DEPRECATED 与其它错误规则同时命中时，仍以非零状态码退出（错误优先于警告）', async () => {
    const { out } = capture()
    const root = repo({
      'packages/ui/src/x.css': ".a { margin: var(--space-old); color: #fff; }",
      'packages/tokens/dist/tokens.json': depManifest,
    })
    expect(await main([], root, configPath, out)).toBe(1)
  })

  it('没有引用已弃用变量的普通代码不受影响', async () => {
    const root = repo({
      'packages/ui/src/x.tsx': 'export const ok = 1',
      'packages/tokens/dist/tokens.json': depManifest,
    })
    expect((await lint(root, cfg)).violations).toEqual([])
  })
})

describe('TL_VALUES：从 @ddmc-ds/tokens 导入 values 只允许白名单路径（阶段 2 任务 4 需求 3）', () => {
  it('packages/*/src 下非白名单文件导入 values 报错', async () => {
    const root = repo({ 'packages/ui/src/x.ts': "import { values } from '@ddmc-ds/tokens'\nexport const a = values.space['9']" })
    const result = await lint(root, cfg)
    expect(result.violations.map((v) => `${v.file}:${v.rule}`)).toEqual(['packages/ui/src/x.ts:TL_VALUES'])
  })

  it('别名导入（import { values as v }）同样报错', async () => {
    const root = repo({ 'packages/ui/src/x.ts': "import { values as v } from '@ddmc-ds/tokens'\nexport const a = v.space" })
    const result = await lint(root, cfg)
    expect(result.violations.map((v) => v.rule)).toEqual(['TL_VALUES'])
  })

  // final-fix A6：scan-ts.ts 原来只识别 `import { values } from '@ddmc-ds/tokens'`（含改名）这一种
  // 形式，命名空间导入（import * as t，再用 t.values）与 re-export（export { values } from ...）
  // 两种同样能把原始取值带进组件代码的写法都没有被检测到，能绕过这条检查。
  it('命名空间导入（import * as t from ...，再用 t.values）报错', async () => {
    const root = repo({ 'packages/ui/src/x.ts': "import * as t from '@ddmc-ds/tokens'\nexport const a = t.values.space['9']" })
    const result = await lint(root, cfg)
    expect(result.violations.map((v) => v.rule)).toEqual(['TL_VALUES'])
  })

  it('命名空间导入只用 t.vars（不含 .values）不受影响', async () => {
    const root = repo({ 'packages/ui/src/x.ts': "import * as t from '@ddmc-ds/tokens'\nexport const a = t.vars.space" })
    expect((await lint(root, cfg)).violations).toEqual([])
  })

  it('re-export（export { values } from "@ddmc-ds/tokens"）报错', async () => {
    const root = repo({ 'packages/ui/src/x.ts': "export { values } from '@ddmc-ds/tokens'" })
    const result = await lint(root, cfg)
    expect(result.violations.map((v) => v.rule)).toEqual(['TL_VALUES'])
  })

  it('改名 re-export（export { values as v } from "@ddmc-ds/tokens"）同样报错', async () => {
    const root = repo({ 'packages/ui/src/x.ts': "export { values as v } from '@ddmc-ds/tokens'" })
    const result = await lint(root, cfg)
    expect(result.violations.map((v) => v.rule)).toEqual(['TL_VALUES'])
  })

  it('re-export 只导出 vars 不受影响', async () => {
    const root = repo({ 'packages/ui/src/x.ts': "export { vars } from '@ddmc-ds/tokens'" })
    expect((await lint(root, cfg)).violations).toEqual([])
  })

  it('白名单路径下命名空间导入/re-export 同样放行（与具名导入的白名单待遇一致）', async () => {
    const root = repo({
      'packages/ui/src/token-values.ts': "import * as t from '@ddmc-ds/tokens'\nexport const a = t.values.space",
      'tools/figma/src/y.ts': "export { values } from '@ddmc-ds/tokens'",
    })
    expect((await lint(root, cfg)).violations).toEqual([])
  })

  it('只导入 vars 不受影响', async () => {
    const root = repo({ 'packages/ui/src/x.ts': "import { vars } from '@ddmc-ds/tokens'\nexport const a = vars.space" })
    expect((await lint(root, cfg)).violations).toEqual([])
  })

  it('白名单：packages/ui/src/token-values.ts 不报错', async () => {
    const root = repo({ 'packages/ui/src/token-values.ts': "import { values } from '@ddmc-ds/tokens'\nexport const a = values.space" })
    expect((await lint(root, cfg)).violations).toEqual([])
  })

  it('白名单：apps/docs/src/pages/tokens/** 不报错', async () => {
    const root = repo({ 'apps/docs/src/pages/tokens/Foo.tsx': "import { values } from '@ddmc-ds/tokens'\nexport const a = values.space" })
    expect((await lint(root, cfg)).violations).toEqual([])
  })

  it('白名单：tools/** 不报错（即便不在通用写死数值检查的扫描范围内，也要单独覆盖 values 导入检查）', async () => {
    const root = repo({ 'tools/figma/src/x.ts': "import { values } from '@ddmc-ds/tokens'\nexport const a = values.space" })
    const result = await lint(root, cfg)
    expect(result.violations).toEqual([])
    expect(result.files).toContain('tools/figma/src/x.ts')
  })

  it('测试文件不受影响（本来就在通用扫描范围之外）', async () => {
    const root = repo({ 'packages/ui/src/x.test.ts': "import { values } from '@ddmc-ds/tokens'\nexport const a = values.space" })
    expect((await lint(root, cfg)).violations).toEqual([])
  })

  it('apps/*/scripts/**：默认报错，未登记进白名单的脚本文件也要拦', async () => {
    const root = repo({ 'apps/export/scripts/other.ts': "import { values } from '@ddmc-ds/tokens'\nexport const a = values.space" })
    const result = await lint(root, cfg)
    expect(result.violations.map((v) => v.rule)).toEqual(['TL_VALUES'])
  })

  it('tools/**、apps/*/scripts/** 的其它规则（如写死颜色）不受这次扩大 TL_VALUES 扫描范围的影响——只多查 TL_VALUES 这一条', async () => {
    const root = repo({ 'tools/figma/src/x.ts': "export const c = '#ffffff'" })
    expect((await lint(root, cfg)).violations).toEqual([])
  })

  it('导入 @ddmc-ds/tokens/manifest 或 /tokens.json 不受 TL_VALUES 约束（不是同一个说明符）', async () => {
    const root = repo({
      'tools/figma/src/y.ts': "import { loadTokenManifest } from '@ddmc-ds/tokens/manifest'\nexport const m = loadTokenManifest",
    })
    expect((await lint(root, cfg)).violations).toEqual([])
  })
})

describe('检查配置', () => {
  it('配置格式错误时报出中文错误信息，不夹杂英文', () => {
    const root = mkTmp('lint-cfg-')
    const badPath = join(root, 'exemptions.json')
    writeFileSync(badPath, JSON.stringify({ files: { include: [] } }))
    let message = ''
    try {
      loadLintConfig(badPath)
      throw new Error('应当抛出格式错误')
    } catch (e) {
      message = (e as Error).message
    }
    expect(message).toContain('检查配置格式错误')
    expect(message).toContain('过小')
    expect(message).not.toContain('Invalid input')
    expect(message).not.toContain('Too small')
  })
})
