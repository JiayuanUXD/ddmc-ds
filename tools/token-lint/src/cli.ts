import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { WARNING_RULES } from './checks.js'
import { loadLintConfig } from './config.js'
import { lint } from './lint.js'

const TOOL_ROOT = fileURLToPath(new URL('../', import.meta.url))
const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

export interface Output {
  log: (s: string) => void
  error: (s: string) => void
}

export async function main(
  argv: string[],
  root: string = REPO_ROOT,
  configPath: string = join(TOOL_ROOT, 'exemptions.json'),
  out: Output = console,
): Promise<number> {
  try {
    const cfg = loadLintConfig(configPath)
    const result = await lint(root, cfg, argv)
    if (result.skipped.length > 0) out.log(`不在检查范围内，已跳过：${result.skipped.join('、')}`)
    if (result.files.length === 0) {
      out.log('没有需要检查的文件。')
      return 0
    }
    if (!result.primitiveCheck) out.log(`未找到设计变量清单（${cfg.tokensManifest}），跳过「引用原始值」检查。`)
    if (!result.unknownClassCheck) out.log('未找到 Tailwind 主题入口（packages/ui/src/styles.css），跳过「未知工具类」检查。')
    for (const v of result.violations) out.log(`${v.file}:${v.line}:${v.column}  ${v.rule}  ${v.message}（${v.text}）`)
    // TL_DEPRECATED 只报警告、不影响退出码（阶段 2 任务 4 需求 2：弃用是渐进迁移过程，阶段 3
    // 开工前才升级为错误）——上面已经把它跟其它规则一样打印出来，这里只是把它从"是否失败"的
    // 判断里摘出去，警告本身不会因为摘出去而消失。
    const errors = result.violations.filter((v) => !WARNING_RULES.has(v.rule))
    const warnings = result.violations.filter((v) => WARNING_RULES.has(v.rule))
    if (errors.length > 0) {
      out.error(`共 ${errors.length} 处问题，涉及 ${new Set(errors.map((v) => v.file)).size} 个文件。`)
      return 1
    }
    if (warnings.length > 0) {
      out.log(`共 ${warnings.length} 处已弃用用法警告（不影响退出码，运行 pnpm tokens:migrate 可自动改写），涉及 ${new Set(warnings.map((v) => v.file)).size} 个文件。`)
      return 0
    }
    out.log(`检查了 ${result.files.length} 个文件，没有发现写死的数值。`)
    return 0
  } catch (e) {
    out.error(`出错：${(e as Error).message}`)
    return 1
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then((code) => process.exit(code))
}
