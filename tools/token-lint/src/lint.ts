import { existsSync, readFileSync } from 'node:fs'
import { isAbsolute, join, relative } from 'node:path'
import { globSync } from 'tinyglobby'
import type { Violation } from './checks.js'
import { loadPrimitives, type LintConfig } from './config.js'
import { scanCss } from './scan-css.js'
import { scanTs } from './scan-ts.js'

export interface LintResult {
  files: string[]
  violations: Violation[]
  /** 是否找到了设计变量清单（决定 TL_PRIMITIVE 是否生效） */
  primitiveCheck: boolean
}

/** paths 为空时按配置范围扫描；否则只检查给定文件（相对仓库根目录） */
export function lint(root: string, cfg: LintConfig, paths: string[] = []): LintResult {
  const files =
    paths.length > 0
      ? paths.map((p) => (isAbsolute(p) ? relative(root, p) : p))
      : globSync(cfg.files.include, { cwd: root, ignore: cfg.files.exclude }).sort()
  const primitives = loadPrimitives(join(root, cfg.tokensManifest))
  const violations: Violation[] = []
  for (const file of files) {
    const abs = join(root, file)
    if (!existsSync(abs)) throw new Error(`文件不存在：${file}`)
    const text = readFileSync(abs, 'utf8')
    if (file.endsWith('.css')) violations.push(...scanCss(file, text, cfg, primitives))
    else if (/\.tsx?$/.test(file)) violations.push(...scanTs(file, text, cfg, primitives))
  }
  return { files, violations, primitiveCheck: primitives !== null }
}
