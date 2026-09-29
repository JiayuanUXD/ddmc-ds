import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { generatePage } from '../src/ai/generator.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

export interface GeneratePageCliArgs {
  prompt: string
  outputId?: string
  title?: string
  write: boolean
  contentDir: string
}

export function parseArgs(argv: string[]): GeneratePageCliArgs {
  let prompt = ''
  let outputId: string | undefined
  let title: string | undefined
  let write = false
  let contentDir = join(REPO_ROOT, 'content')

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!
    if (arg === '--output' || arg === '-o') {
      outputId = argv[++i]
      write = true
    } else if (arg === '--title' || arg === '-t') {
      title = argv[++i]
    } else if (arg === '--write' || arg === '-w') {
      write = true
    } else if (arg === '--dir') {
      contentDir = argv[++i]!
    } else if (!arg.startsWith('-') && !prompt) {
      prompt = arg
    }
  }

  return { prompt, outputId, title, write, contentDir }
}

export async function main(argv: string[], out = console): Promise<number> {
  const args = parseArgs(argv)

  if (!args.prompt) {
    out.log(`用法:
  pnpm page:generate "<需求描述>" [--output <页面id>] [--title <页面标题>] [--write]

示例:
  pnpm page:generate "创建一个大促生鲜专场页面，包含顶部红色大促横幅、时令西瓜秒杀以及双列商品流" --output summer-watermelon
  pnpm page:generate "春日尝鲜果蔬集市" --output spring-fresh -w
`)
    return 1
  }

  out.log(`[AI 生成] 正在分析页面需求: "${args.prompt}"...`)

  try {
    const result = await generatePage(args.prompt, {
      id: args.outputId,
      title: args.title,
      contentDir: args.contentDir,
    })

    const { page, healingRounds, issues } = result
    const errors = issues.filter((i) => i.level === 'error')
    const warnings = issues.filter((i) => i.level === 'warning')

    if (errors.length > 0) {
      out.error(`[生成失败] 页面未能通过结构校验 (自愈 ${healingRounds} 轮后仍有 ${errors.length} 个错误):`)
      for (const err of errors) {
        out.error(`  - [${err.code}] ${err.path}: ${err.message}`)
      }
      return 1
    }

    const blockCount = (page.slots.content?.length ?? 0) + (page.slots.footer?.length ?? 0)
    out.log(`[生成成功] 页面已就绪！`)
    out.log(`  - 页面 ID: ${page.id}`)
    out.log(`  - 页面标题: ${page.title}`)
    out.log(`  - 骨架模板: ${page.template.type}`)
    out.log(`  - 楼层数量: ${blockCount} 个`)
    out.log(`  - 自愈轮次: ${healingRounds} 轮`)
    if (warnings.length > 0) {
      out.log(`  - 校验警告: ${warnings.length} 条`)
    }

    if (args.write) {
      const pageDir = join(args.contentDir, 'pages', page.id)
      if (!existsSync(pageDir)) {
        mkdirSync(pageDir, { recursive: true })
      }
      const targetFile = join(pageDir, 'page.json')
      writeFileSync(targetFile, JSON.stringify(page, null, 2) + '\n', 'utf8')
      out.log(`[已写入文件] ${targetFile}`)
    } else {
      out.log('\n--- PageConfig JSON ---')
      out.log(JSON.stringify(page, null, 2))
    }

    return 0
  } catch (e) {
    out.error(`[AI 生成异常]: ${(e as Error).stack}`)
    return 1
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then((code) => process.exit(code))
}
