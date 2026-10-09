import { existsSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { localDate } from '@ddmc-ds/governance'
import { FigmaClient, RateLimitError } from './client.js'
import { compareFigmaFiles, formatCompareReport, hasDifferences } from './compare-figma.js'
import { loadCensusConfig, loadToken } from './config.js'
import { coverageBaselineNotice, findLatestCensusDir, runCoverage } from './coverage.js'
import { describeSourcesTolerant } from './fetch-sources.js'
import { REPO_ROOT, TOOL_ROOT } from './paths.js'
import { pullNodes } from './pull-nodes.js'
import { loadSnapRules } from './rules.js'
import { runCensus, runProxyCensus } from './run.js'

const USAGE = `用法：
  pnpm census pages                                   列出各来源文件的页面，以及是否纳入普查（✓）
  pnpm census run [--offline] [--refresh] [--no-images] [--date YYYY-MM-DD] [--phase N]
                                                      执行普查，输出到 governance/census/<日期>/
    --offline     只用本地缓存，不访问 Figma（调整规则后重新分析时用）
    --refresh     忽略节点与页面缓存，重新抓取并覆盖缓存
    --no-images   不下载候选组件截图
    --phase       决定读写哪个阶段的 governance/pending、governance/decisions 文件，默认 0
  pnpm census proxy [--date YYYY-MM-DD] [--phase N]   代理普查：数据来自 census/proxy/（离线来源，
                                                      不访问网络、不需要令牌），输出到 governance/census/<日期>-proxy/
    --phase       同上，默认 2（本阶段——设计变量全量）
  pnpm tokens:coverage [--census <目录名>]              设计变量覆盖率：比对普查取值与设计变量清单，
                                                      写 coverage.json、coverage.md 到普查目录里
    --census      governance/census/ 下的目录名，如 2026-09-26-proxy；不传则取按名字排序最新的一个
  pnpm tokens:compare-figma <文件1> [文件2 …]           核对设计变量与 Figma 导出的变量：可传一个或
                                                      多个文件，每个各自识别格式（嵌套 DTCG／
                                                      Tokens Studio 原生／扁平映射）后合并，与
                                                      dist/figma/{primitive,semantic,component}.json
                                                      逐条比对，输出缺失/多余/取值不同/别名不同四类差异
  pnpm census nodes --file <key> --ids <id,…> --out <目录> [--images <id,…>] [--scale 3] [--resolve-remote]
                                                      取指定节点的完整子树（不限深度）：nodes/<id>.json 原始 JSON、
                                                      trees/<id>.txt 可读树；--images 另导出 PNG 到 images/（下载不带令牌）。
                                                      文件名里的「:」「;」换成「-」；--out 按敲命令时所在目录解析
    --resolve-remote  远程库组件（及子树为空的组件集）经 /v1/components、/v1/component_sets 找到库文件，
                      再取库文件里的节点，写到 library/<库文件 key>/，对应关系写 remote-map.json；
                      按 key 查不到（404）的存证后记入 remote-unresolved.json 继续；403 或库文件取不到时存证并停下`

const OPTIONS = {
  offline: { type: 'boolean', default: false },
  refresh: { type: 'boolean', default: false },
  'no-images': { type: 'boolean', default: false },
  date: { type: 'string' },
  phase: { type: 'string' },
  census: { type: 'string' },
  file: { type: 'string' },
  ids: { type: 'string' },
  out: { type: 'string' },
  images: { type: 'string' },
  scale: { type: 'string' },
  'resolve-remote': { type: 'boolean', default: false },
} as const

function splitIds(raw: string | undefined): string[] {
  return (raw ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

function parseDate(raw: string | undefined): string | null {
  const date = raw ?? localDate()
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null
}

function parsePhase(raw: string | undefined, fallback: number): number | null {
  const phase = raw !== undefined ? Number(raw) : fallback
  return Number.isInteger(phase) && phase >= 0 ? phase : null
}

export async function main(argv: string[]): Promise<number> {
  const log = (message: string): void => console.log(message)
  try {
    const { positionals, values } = parseArgs({ args: argv, allowPositionals: true, options: OPTIONS })
    const cmd = positionals[0]
    if (cmd !== 'pages' && cmd !== 'run' && cmd !== 'proxy' && cmd !== 'coverage' && cmd !== 'compare-figma' && cmd !== 'nodes') {
      console.log(USAGE)
      return cmd ? 1 : 0
    }

    if (cmd === 'compare-figma') {
      // 根脚本经 `pnpm --filter … exec` 在 tools/figma 下运行，相对路径要按用户敲命令时所在的目录解析：
      // pnpm 把那个目录放在 INIT_CWD 环境变量里（直接在本包运行时没有它，退回当前目录）。
      const invokedFrom = process.env.INIT_CWD ?? process.cwd()
      const filePaths = positionals.slice(1).map((p) => resolve(invokedFrom, p))
      if (filePaths.length === 0) {
        console.error('缺少参数：核对文件路径（可以传一个或多个）。用法：pnpm tokens:compare-figma <文件1> [文件2 …]')
        return 1
      }
      const missingFiles = filePaths.filter((p) => !existsSync(p))
      if (missingFiles.length > 0) {
        console.error(`核对文件不存在：${missingFiles.join('、')}`)
        return 1
      }
      const codeDir = join(REPO_ROOT, 'packages/tokens/dist/figma')
      const result = compareFigmaFiles(codeDir, filePaths)
      console.log(formatCompareReport(result))
      return hasDifferences(result) ? 1 : 0
    }

    if (cmd === 'nodes') {
      const ids = splitIds(values.ids)
      const images = splitIds(values.images)
      const scale = values.scale !== undefined ? Number(values.scale) : 3
      if (!values.file || !values.out || (ids.length === 0 && images.length === 0)) {
        console.error('缺少参数。用法：pnpm census nodes --file <key> --ids <id,…> --out <目录> [--images <id,…>] [--scale 3]')
        return 1
      }
      if (!(scale >= 0.01 && scale <= 4)) {
        console.error(`--scale 应在 0.01–4 之间：${values.scale}`)
        return 1
      }
      const outDir = resolve(process.env.INIT_CWD ?? process.cwd(), values.out)
      const result = await pullNodes({
        fileKey: values.file,
        ids,
        images,
        scale,
        outDir,
        token: loadToken(REPO_ROOT),
        resolveRemote: values['resolve-remote'] === true,
        log,
      })
      console.log(`\n取数完成：${outDir}`)
      console.log(`  写出 ${result.files.length} 个文件；接口请求 ${result.requestCount} 次`)
      if (result.componentSetIds.length > 0) console.log(`  返回的组件所属组件集：${result.componentSetIds.join(',')}`)
      if (result.unresolved.length > 0)
        console.log(`  按 key 查不到的远程组件/组件集 ${result.unresolved.length} 个（404，原始响应在 remote-errors/，名单在 remote-unresolved.json）`)
      if (result.remote.length > 0) console.log(`  远程库组件 ${result.remote.length} 个，已从库文件取回（remote-map.json）`)
      if (result.missingImages.length > 0) console.log(`  没有导出地址的切图：${result.missingImages.join(',')}`)
      return 0
    }

    if (cmd === 'coverage') {
      const censusRoot = join(REPO_ROOT, 'governance', 'census')
      const censusName = values.census ?? findLatestCensusDir(censusRoot)
      const outcome = runCoverage({
        root: REPO_ROOT,
        censusDir: join(censusRoot, censusName),
        censusName,
        rules: loadSnapRules(join(TOOL_ROOT, 'snap-rules.json')),
        log,
      })
      const r = outcome.report
      console.log(`\n覆盖率计算完成：${outcome.outDir}`)
      console.log(`  总体覆盖率 ${(r.total.ratio * 100).toFixed(1)}%（${r.total.covered}/${r.total.occurrences} 次）`)
      for (const cat of Object.keys(r.byCategory) as (keyof typeof r.byCategory)[]) {
        const c = r.byCategory[cat]
        console.log(`  ${cat}：${(c.ratio * 100).toFixed(1)}%（${c.covered}/${c.occurrences} 次）`)
      }
      return 0
    }

    const config = loadCensusConfig(join(TOOL_ROOT, 'census.config.json'))
    const cacheDir = join(TOOL_ROOT, '.cache')

    if (cmd === 'pages') {
      const client = new FigmaClient({ token: loadToken(REPO_ROOT), cacheDir, minIntervalMs: config.minIntervalMs, log })
      let failed = false
      const infos = await describeSourcesTolerant(client, config.sources, (source, e) => {
        failed = true
        console.error(`「${source.label}」出错：${e.message}`)
      })
      for (const info of infos) {
        console.log(`\n「${info.label}」${info.fileName}（${info.fileKey}，版本 ${info.version}）`)
        for (const p of info.pages) console.log(`  ${p.selected ? '✓' : ' '} ${p.id}  ${p.name}`)
      }
      console.log(`\n共发出 ${client.requestCount} 次接口请求。`)
      return failed ? 1 : 0
    }

    const date = parseDate(values.date)
    if (!date) {
      console.error('日期格式应为 YYYY-MM-DD')
      return 1
    }

    if (cmd === 'proxy') {
      const phase = parsePhase(values.phase, 2)
      if (phase === null) {
        console.error(`阶段编号不对：${values.phase}`)
        return 1
      }
      const outcome = await runProxyCensus({
        root: REPO_ROOT,
        date,
        phase,
        rules: loadSnapRules(join(TOOL_ROOT, 'snap-rules.json')),
        structure: config.structure,
        log,
      })
      const r = outcome.result
      console.log(`\n代理普查完成：${outcome.outDir}`)
      console.log(`  来源：${r.sources.map((s) => s.label).join('、') || '无'}；取值 ${r.occurrenceCount} 次；候选覆盖率 ${(r.snap.overall * 100).toFixed(1)}%`)
      console.log(`  候选色 ${r.candidates.colors.clusters.length} 个；文字样式 ${r.candidates.typography.styles.length} 个`)
      console.log(`  待确认项 ${outcome.pendingCount} 条（governance/pending/phase-${phase}.json）`)
      const notice = coverageBaselineNotice(relative(REPO_ROOT, outcome.outDir))
      if (notice) console.log(`\n${notice}`)
      return 0
    }

    const offline = values.offline === true
    const phase = parsePhase(values.phase, 0)
    if (phase === null) {
      console.error(`阶段编号不对：${values.phase}`)
      return 1
    }
    const outcome = await runCensus({
      root: REPO_ROOT,
      cacheDir,
      config,
      rules: loadSnapRules(join(TOOL_ROOT, 'snap-rules.json')),
      offline,
      refresh: values.refresh === true,
      images: values['no-images'] !== true,
      date,
      phase,
      token: offline ? null : loadToken(REPO_ROOT),
      log,
    })
    const r = outcome.result
    console.log(`\n普查完成：${outcome.outDir}`)
    console.log(`  接口请求 ${outcome.requests} 次；取值 ${r.occurrenceCount} 次；候选覆盖率 ${(r.snap.overall * 100).toFixed(1)}%`)
    console.log(
      `  候选色 ${r.candidates.colors.clusters.length} 个；文字样式 ${r.candidates.typography.styles.length} 个；` +
        `候选组件 ${r.structures.candidates.length} 组；疑似拆散的实例 ${r.structures.detached.length} 组`,
    )
    console.log(`  待确认项 ${outcome.pendingCount} 条（governance/pending/phase-${phase}.json）`)
    return 0
  } catch (e) {
    console.error(e instanceof RateLimitError ? `限流：${e.message}` : `出错：${(e as Error).message}`)
    return 1
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then((code) => process.exit(code))
}
