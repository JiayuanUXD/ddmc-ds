import { existsSync, readFileSync } from 'node:fs'
import { isAbsolute, join, relative } from 'node:path'
import { globSync } from 'tinyglobby'
import type { RuleId, Violation } from './checks.js'
import { loadAppTier, loadPrimitives, type LintConfig } from './config.js'
import { scanCss } from './scan-css.js'
import { scanTs } from './scan-ts.js'

export interface LintResult {
  files: string[]
  violations: Violation[]
  /** 是否找到了设计变量清单（决定 TL_PRIMITIVE 是否生效） */
  primitiveCheck: boolean
  /** 是否找到了设计变量清单（决定 TL_APP 是否生效，阶段 2 任务 4 需求 1） */
  appTierCheck: boolean
  /** 显式指定但不在 files.include/exclude 范围内、因而没有检查的路径 */
  skipped: string[]
}

/** paths 为空时按配置范围扫描；否则只检查给定文件里落在 files.include/exclude 范围内的那些（相对仓库根目录） */
export function lint(root: string, cfg: LintConfig, paths: string[] = []): LintResult {
  let files: string[]
  let skipped: string[] = []
  if (paths.length > 0) {
    const requested = paths.map((p) => (isAbsolute(p) ? relative(root, p) : p))
    const inScope = new Set(globSync(cfg.files.include, { cwd: root, ignore: cfg.files.exclude }))
    files = requested.filter((p) => inScope.has(p))
    skipped = requested.filter((p) => !inScope.has(p))
  } else {
    files = globSync(cfg.files.include, { cwd: root, ignore: cfg.files.exclude }).sort()
  }
  const primitives = loadPrimitives(root, cfg.tokensManifest)
  const appTier = loadAppTier(root, cfg.tokensManifest)
  // 每条豁免配置命中的文件集合：提前算好，避免每条 violation 都重新 glob。TL_APP 靠这套既有的
  // 「规则 + 路径」豁免机制实现"只允许 apps/*/src 使用"——exemptions.json 给 TL_APP 登记一条
  // `apps/*/src/**` 的豁免，规则本身对所有范围内文件生效，豁免路径之外就是禁止。
  const exemptions = cfg.ruleExemptions.map((e) => ({ rule: e.rule, files: new Set(globSync(e.paths, { cwd: root })) }))
  const isExempt = (rule: RuleId, file: string): boolean => exemptions.some((e) => e.rule === rule && e.files.has(file))
  const violations: Violation[] = []
  for (const file of files) {
    const abs = join(root, file)
    if (!existsSync(abs)) throw new Error(`文件不存在：${file}`)
    const text = readFileSync(abs, 'utf8')
    const found = file.endsWith('.css')
      ? scanCss(file, text, cfg, primitives, appTier)
      : /\.tsx?$/.test(file)
        ? scanTs(file, text, cfg, primitives, appTier)
        : []
    violations.push(...found.filter((v) => !isExempt(v.rule, v.file)))
  }
  return { files, violations, primitiveCheck: primitives !== null, appTierCheck: appTier !== null, skipped }
}
