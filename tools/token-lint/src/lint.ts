import { existsSync, readFileSync } from 'node:fs'
import { isAbsolute, join, relative } from 'node:path'
import { globSync } from 'tinyglobby'
import type { RuleId, Violation } from './checks.js'
import { loadAppTier, loadDeprecated, loadPrimitives, type LintConfig } from './config.js'
import { loadKnownClasses } from './known-classes.js'
import { scanCss } from './scan-css.js'
import { scanTs } from './scan-ts.js'

export interface LintResult {
  files: string[]
  violations: Violation[]
  /** 是否找到了设计变量清单（决定 TL_PRIMITIVE 是否生效） */
  primitiveCheck: boolean
  /** 是否找到了设计变量清单（决定 TL_APP 是否生效，阶段 2 任务 4 需求 1） */
  appTierCheck: boolean
  /** 是否找到了设计变量清单（决定 TL_DEPRECATED 是否生效，阶段 2 任务 4 需求 2） */
  deprecatedCheck: boolean
  /** 是否加载到了 Tailwind 设计系统（决定 TL_UNKNOWN 是否生效，阶段 3 任务 3）：
   * `packages/ui/src/styles.css`（主题入口）不存在时为 false，与其它检查一样优雅跳过。 */
  unknownClassCheck: boolean
  /** 显式指定但不在 files.include/exclude、valuesCheck.include/exclude 任一范围内、因而没有检查的路径 */
  skipped: string[]
}

/**
 * paths 为空时按配置范围扫描；否则只检查给定文件里落在范围内的那些（相对仓库根目录）。
 *
 * TL_VALUES（阶段 2 任务 4 需求 3）需要比其它规则更宽的扫描范围（覆盖 tools/**、
 * apps/*\/scripts/** 这些脚本目录），但又不能让那些目录里的代码被 TL_COLOR/TL_LENGTH 等其它
 * 规则检查——那些目录从来没有被要求过"零写死数值"。做法：主范围（cfg.files）与 values 专用范围
 * （cfg.valuesCheck）各自单独 glob，取并集决定"哪些文件要读一遍源码"，但按每条 violation 的
 * 规则分别判断它是否落在对应范围内：TL_VALUES 只看 valuesScope，其余规则只看 mainScope。
 * 两个范围通常大部分重叠（valuesCheck.include 是 files.include 的超集再加两个目录），
 * 对绝大多数文件这一步等价于"照常跑所有规则"。
 */
export async function lint(root: string, cfg: LintConfig, paths: string[] = []): Promise<LintResult> {
  const mainAll = globSync(cfg.files.include, { cwd: root, ignore: cfg.files.exclude })
  const valuesAll = globSync(cfg.valuesCheck.include, { cwd: root, ignore: cfg.valuesCheck.exclude })
  const mainScope = new Set(mainAll)
  const valuesScope = new Set(valuesAll)
  const unionAll = new Set([...mainAll, ...valuesAll])

  let files: string[]
  let skipped: string[] = []
  if (paths.length > 0) {
    const requested = paths.map((p) => (isAbsolute(p) ? relative(root, p) : p))
    files = requested.filter((p) => unionAll.has(p))
    skipped = requested.filter((p) => !unionAll.has(p))
  } else {
    files = [...unionAll].sort()
  }

  const primitives = loadPrimitives(root, cfg.tokensManifest)
  const appTier = loadAppTier(root, cfg.tokensManifest)
  const deprecated = loadDeprecated(root, cfg.tokensManifest)
  // TL_UNKNOWN（阶段 3 任务 3 裁决 1 最后一条）：Tailwind 设计系统与项目 CSS 类的扫描只在这里
  // 加载一次，下面逐文件调用 scanTs 时复用同一份 knownClasses，不重复加载。
  const knownClasses = await loadKnownClasses(root, cfg)
  // 每条豁免配置命中的文件集合：提前算好，避免每条 violation 都重新 glob。TL_APP 靠这套既有的
  // 「规则 + 路径」豁免机制实现"只允许 apps/*/src 使用"——exemptions.json 给 TL_APP 登记一条
  // `apps/*/src/**` 的豁免，规则本身对所有范围内文件生效，豁免路径之外就是禁止；另有按文件登记的例外
  // （2026-10-13 起只有手机外壳的样式表 packages/ui/src/device/device-shell.css，它放在 ui 包供两个 app 共用）；TL_VALUES 的
  // 白名单（packages/ui/src/token-values.ts、apps/docs/src/pages/tokens/**、tools/**、
  // apps/export/scripts/export.ts）用的是同一套机制。
  const exemptions = cfg.ruleExemptions.map((e) => ({ rule: e.rule, files: new Set(globSync(e.paths, { cwd: root })) }))
  const isExempt = (rule: RuleId, file: string): boolean => exemptions.some((e) => e.rule === rule && e.files.has(file))
  const violations: Violation[] = []
  for (const file of files) {
    const abs = join(root, file)
    if (!existsSync(abs)) throw new Error(`文件不存在：${file}`)
    const text = readFileSync(abs, 'utf8')
    const inMain = mainScope.has(file)
    const inValues = valuesScope.has(file)
    let found: Violation[]
    if (file.endsWith('.css')) {
      found = inMain ? scanCss(file, text, cfg, primitives, appTier, deprecated) : []
    } else if (/\.tsx?$/.test(file)) {
      found = scanTs(file, text, cfg, primitives, appTier, deprecated, knownClasses).filter((v) => (v.rule === 'TL_VALUES' ? inValues : inMain))
    } else {
      found = []
    }
    violations.push(...found.filter((v) => !isExempt(v.rule, v.file)))
  }
  return {
    files,
    violations,
    primitiveCheck: primitives !== null,
    appTierCheck: appTier !== null,
    deprecatedCheck: deprecated !== null,
    unknownClassCheck: knownClasses !== null,
    skipped,
  }
}
