import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { LLMConfigError, generatePage } from '../src/ai/generator.js'
import { safeErrorMessage } from '../src/ai/llm.js'
import type { PageConfig } from '../src/core.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

/** 落盘守卫的结果（阶段 4–5 修复波 Track 6，评审 I6）。 */
export interface WritePageResult {
  ok: boolean
  file: string
  /** `ok === false` 时的中文原因 */
  reason?: string
}

/**
 * 把生成结果写到 `content/pages/<id>/page.json`。
 *
 * 目标已存在时必须显式 `--force`（`force === true`）才覆盖：评审 I6 记录过
 * `pnpm page:generate "..." --output cart` 因为 `--output` 顺带开启写入而直接覆盖现有购物车页面。
 */
export function writeGeneratedPage(contentDir: string, page: PageConfig, force: boolean): WritePageResult {
  const pageDir = join(contentDir, 'pages', page.id)
  const file = join(pageDir, 'page.json')
  if (existsSync(file) && !force) {
    return { ok: false, file, reason: `${file} 已存在；确认要覆盖请加 --force` }
  }
  if (!existsSync(pageDir)) {
    mkdirSync(pageDir, { recursive: true })
  }
  writeFileSync(file, JSON.stringify(page, null, 2) + '\n', 'utf8')
  return { ok: true, file }
}

export interface GeneratePageCliArgs {
  prompt: string
  outputId?: string
  title?: string
  write: boolean
  /** 目标页面已存在时是否允许覆盖（阶段 4–5 修复波 Track 6，评审 I6：`--output cart` 曾直接覆盖购物车页） */
  force: boolean
  contentDir: string
}

export function parseArgs(argv: string[]): GeneratePageCliArgs {
  let prompt = ''
  let outputId: string | undefined
  let title: string | undefined
  let write = false
  let force = false
  let contentDir = join(REPO_ROOT, 'content')

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!
    if (arg === '--output' || arg === '-o') {
      // 评审 I6：`--output` 只指定页面 id，**不再**顺带开启写入（旧行为会让 `--output cart`
      // 直接覆盖现有的购物车页面）。要落盘必须显式 `--write`。
      outputId = argv[++i]
    } else if (arg === '--title' || arg === '-t') {
      title = argv[++i]
    } else if (arg === '--write' || arg === '-w') {
      write = true
    } else if (arg === '--force' || arg === '-f') {
      force = true
    } else if (arg === '--dir') {
      contentDir = argv[++i]!
    } else if (!arg.startsWith('-') && !prompt) {
      prompt = arg
    }
  }

  return { prompt, outputId, title, write, force, contentDir }
}

/**
 * 命令行入口。`env` 只给测试注入 DeepSeek 配置（不传时由生成管道按「进程环境优先，其次仓库根目录 .env.local」读取）。
 */
export async function main(argv: string[], out = console, env?: Record<string, string | undefined>): Promise<number> {
  const args = parseArgs(argv)

  if (!args.prompt) {
    out.log(`用法:
  pnpm page:generate "<需求描述>" [--output <页面id>] [--title <页面标题>] [--write] [--force]

说明:
  --output/-o  只指定页面 id（不会自动写文件）
  --write/-w   写入 content/pages/<id>/page.json
  --force/-f   目标页面已存在时允许覆盖（不传则拒绝写入）
  大模型只接 DeepSeek（D-1），配置放环境变量或仓库根目录 .env.local（不提交、不打印）：
    DEEPSEEK_API_KEY   必需；没有时明确提示"未使用大模型"，走离线关键词兜底
    DEEPSEEK_MODEL     有密钥时必需（不提供默认模型）；缺了报「配置错误」退出 1
    DEEPSEEK_BASE_URL  可选，默认 https://api.deepseek.com/v1

示例:
  pnpm page:generate "创建一个大促生鲜专场页面，包含顶部红色大促横幅、时令西瓜秒杀以及双列商品流" --output summer-watermelon
  pnpm page:generate "春日尝鲜果蔬集市" --output spring-fresh --write
`)
    return 1
  }

  out.log(`[页面生成] 需求：「${args.prompt}」`)

  try {
    const result = await generatePage(args.prompt, {
      id: args.outputId,
      title: args.title,
      contentDir: args.contentDir,
      onProgress: (message) => out.log(message),
      ...(env ? { env } : {}),
    })

    const errors = result.issues.filter((i) => i.level === 'error')
    const warnings = result.issues.filter((i) => i.level === 'warning')

    // 诊断（未使用大模型 / 哪些内容被原样保留等待修正）与规则化修正（大小写归一、吸底栏挪插槽……）
    // 一律打印出来，不做静默处理（评审 C1 第 4、5 条）。
    if (result.diagnostics.length > 0) {
      out.log(`\n[诊断] ${result.diagnostics.length} 条：`)
      for (const item of result.diagnostics) out.log(`  · ${item}`)
    }
    if (result.corrections.length > 0) {
      out.log(`\n[警告] 规则化修正 ${result.corrections.length} 处：`)
      for (const item of result.corrections) out.log(`  · ${item}`)
    }

    if (!result.fromLLM) {
      out.log('\n[重要] 本次未使用大模型（离线关键词兜底），结果只保证结构合法，不代表按需求生成。')
    }

    if (errors.length > 0) {
      out.error(`\n[生成失败] ${result.healingRounds} 轮后页面仍有 ${errors.length} 个错误，请人工处理：`)
      for (const err of errors) {
        out.error(`  - [${err.code}] ${err.path}: ${err.message}`)
      }
      return 1
    }

    const blockCount = (result.page.slots.content?.length ?? 0) + (result.page.slots.footer?.length ?? 0)
    // 评审 C1 第 5 条：离线兜底时不得宣称"生成成功"。
    out.log(
      result.fromLLM
        ? `\n[生成成功] 页面已通过全量结构校验`
        : `\n[离线兜底结果] 页面结构合法，但**未使用大模型**，不代表按需求生成`,
    )
    out.log(`  - 页面 ID: ${result.page.id}`)
    out.log(`  - 页面标题: ${result.page.title}`)
    out.log(`  - 骨架模板: ${result.page.template.type}`)
    out.log(`  - 楼层数量: ${blockCount} 个`)
    out.log(`  - 生成方式: ${result.fromLLM ? `大模型（${result.model}），${result.healingRounds} 轮` : '离线关键词兜底（未使用大模型）'}`)
    if (warnings.length > 0) {
      out.log(`  - 校验警告: ${warnings.length} 条`)
    }

    if (args.write) {
      const written = writeGeneratedPage(args.contentDir, result.page, args.force)
      if (!written.ok) {
        out.error(`\n[拒绝写入] ${written.reason}`)
        return 1
      }
      out.log(`\n[已写入文件] ${written.file}`)
    } else {
      out.log('\n--- PageConfig JSON ---')
      out.log(JSON.stringify(result.page, null, 2))
    }

    return 0
  } catch (e) {
    if (e instanceof LLMConfigError) {
      out.error(`[配置错误] ${e.message}`)
      return 1
    }
    // 只输出脱敏后的消息，不输出堆栈（堆栈里可能带请求参数）
    out.error(`[页面生成异常] ${safeErrorMessage(e)}`)
    return 1
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then((code) => process.exit(code))
}
