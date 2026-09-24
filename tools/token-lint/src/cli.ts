import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { loadLintConfig } from './config.js'
import { lint } from './lint.js'

const TOOL_ROOT = fileURLToPath(new URL('../', import.meta.url))
const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

export interface Output {
  log: (s: string) => void
  error: (s: string) => void
}

export function main(argv: string[], root: string = REPO_ROOT, configPath: string = join(TOOL_ROOT, 'exemptions.json'), out: Output = console): number {
  try {
    const cfg = loadLintConfig(configPath)
    const result = lint(root, cfg, argv)
    if (result.skipped.length > 0) out.log(`不在检查范围内，已跳过：${result.skipped.join('、')}`)
    if (result.files.length === 0) {
      out.log('没有需要检查的文件。')
      return 0
    }
    if (!result.primitiveCheck) out.log(`未找到设计变量清单（${cfg.tokensManifest}），跳过「引用原始值」检查。`)
    for (const v of result.violations) out.log(`${v.file}:${v.line}:${v.column}  ${v.rule}  ${v.message}（${v.text}）`)
    if (result.violations.length > 0) {
      out.error(`共 ${result.violations.length} 处问题，涉及 ${new Set(result.violations.map((v) => v.file)).size} 个文件。`)
      return 1
    }
    out.log(`检查了 ${result.files.length} 个文件，没有发现写死的数值。`)
    return 0
  } catch (e) {
    out.error(`出错：${(e as Error).message}`)
    return 1
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit(main(process.argv.slice(2)))
}
