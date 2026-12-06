// eval-pages：页面生成的评测集（优化清单 3.1）。
//
// 为什么要有它：改使用规则、改 SDK 目录、改楼层契约之后，agent 生成页面的质量是变好还是变差，没有一个能反复跑的尺子。
// 这里放一组典型需求（`eval/cases.json`），每条写明「这个页面应该用什么骨架、必须有哪些楼层、不该出现哪些楼层、楼层数大概多少」，
// 对生成出来的页面逐条核对并打分。
//
// 两种用法：
//   pnpm eval:pages                      自检（离线、不花钱）：复刻类用例用仓库里对应的参考页面打分，确认用例本身成立；
//                                        新页面类用例没有参考页面，只检查用例的写法。改了 cases.json 一定要先跑这个。
//   pnpm eval:pages --generate           让生成管道（同 pnpm page:generate）按每条需求真的生成一遍再打分。
//                                        需要 DeepSeek 配置（见 pnpm page:generate 的说明）；没有时走离线关键词兜底，会逐条标出「兜底」，分数不可当作大模型的水平。
//     --case <id>   只跑某一条（可重复）      --limit <n>   只跑前 n 条
//     --json <文件> 把结果写成 JSON（比较两次改动前后的分数用）
//     --min-pass <0~1>  通过率低于这个值就以非 0 退出（接门禁时用；默认不检查）
//
// 每条用例的检查项：校验通过（没有 error 级问题）；骨架符合；每个必须出现的楼层各一项；不该出现的楼层；顶层插槽里的楼层数在范围内。
// 用例得分 = 通过的检查项 / 全部检查项；全部通过才算这条「通过」。
//
// 本脚本是纯 node/tsx 脚本，只导入 node 安全入口（与 check-pages 一样）。
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { blockContracts, templateContracts } from '@ddmc-ds/blocks/contracts'
import type { ContractRegistry, Issue, PageConfig } from '@ddmc-ds/page/core'
import { loadContent } from '@ddmc-ds/page/node'
import { validatePage } from '@ddmc-ds/page/core'
import { loadLiteTokenManifest } from '@ddmc-ds/tokens/manifest'
import type { ContentSource } from '../src/core.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
export const CASES_FILE = join(REPO_ROOT, 'packages/page/eval/cases.json')

export interface EvalExpect {
  /** 页面顶层骨架的注册名 */
  template: string
  /** 必须出现的楼层（顶层插槽或浮层里出现都算） */
  mustUse: string[]
  /** 不该出现的楼层 */
  mustNotUse: string[]
  /** 顶层插槽里的楼层数范围（含两端；浮层里的不计） */
  blocks: { min: number; max: number }
}

export interface EvalCase {
  id: string
  title: string
  /** 给生成管道的需求描述，写法接近产品经理真的会输入的话 */
  brief: string
  /** 复刻类：仓库里对应的页面 id；新页面类为 null */
  reference: string | null
  expect: EvalExpect
}

export interface EvalCheck {
  name: string
  pass: boolean
  detail?: string
}

export interface EvalResult {
  id: string
  title: string
  checks: EvalCheck[]
  /** 通过的检查项 / 全部检查项，0~1 */
  score: number
  /** 全部检查项都通过 */
  pass: boolean
  /** 校验通过（没有 error 级问题）这一项单独记，汇总「可渲染率」用 */
  valid: boolean
}

export interface EvalSummary {
  total: number
  passed: number
  /** 通过率：全部检查项都通过的用例数 / 总数 */
  passRate: number
  /** 可渲染率：校验通过的用例数 / 总数 */
  validRate: number
  /** 平均得分：各用例得分的平均 */
  meanScore: number
}

/** 页面里用到的全部楼层：顶层插槽与浮层插槽，按出现顺序、含重复 */
export function topLevelFloors(page: PageConfig): string[] {
  return Object.values(page.slots).flatMap((entries) => entries.map((e) => e.type))
}

export function allFloors(page: PageConfig): string[] {
  const overlayFloors = Object.values(page.overlays ?? {}).flatMap((o) => Object.values(o.slots).flatMap((entries) => entries.map((e) => e.type)))
  return [...topLevelFloors(page), ...overlayFloors]
}

/** 对一个页面按一条用例逐项打分。issues 是校验器给出的问题（调用方用同一个注册表算好传进来）。 */
export function scorePage(page: PageConfig, issues: Issue[], evalCase: EvalCase): EvalResult {
  const { expect: want } = evalCase
  const checks: EvalCheck[] = []

  const errors = issues.filter((i) => i.level === 'error')
  const valid = errors.length === 0
  checks.push({ name: '校验通过', pass: valid, detail: valid ? undefined : errors.slice(0, 3).map((e) => `${e.code} ${e.path} ${e.message}`).join('；') + (errors.length > 3 ? `；…共 ${errors.length} 条` : '') })

  const template = page.template.type
  checks.push({ name: `骨架是 ${want.template}`, pass: template === want.template, detail: template === want.template ? undefined : `实际是 ${template}` })

  const used = new Set(allFloors(page))
  for (const floor of want.mustUse) checks.push({ name: `用了 ${floor}`, pass: used.has(floor) })

  const forbidden = want.mustNotUse.filter((f) => used.has(f))
  checks.push({ name: '没有用不该用的楼层', pass: forbidden.length === 0, detail: forbidden.length === 0 ? undefined : `出现了 ${forbidden.join('、')}` })

  const count = topLevelFloors(page).length
  const inRange = count >= want.blocks.min && count <= want.blocks.max
  checks.push({ name: `楼层数在 ${want.blocks.min}~${want.blocks.max} 之间`, pass: inRange, detail: inRange ? undefined : `实际 ${count} 个` })

  const passedCount = checks.filter((c) => c.pass).length
  return { id: evalCase.id, title: evalCase.title, checks, score: passedCount / checks.length, pass: passedCount === checks.length, valid }
}

export function summarize(results: EvalResult[]): EvalSummary {
  const total = results.length
  if (total === 0) return { total: 0, passed: 0, passRate: 0, validRate: 0, meanScore: 0 }
  const passed = results.filter((r) => r.pass).length
  return {
    total,
    passed,
    passRate: passed / total,
    validRate: results.filter((r) => r.valid).length / total,
    meanScore: results.reduce((sum, r) => sum + r.score, 0) / total,
  }
}

/** 读用例并检查用例本身的写法：id 不重复、骨架和楼层都是真实存在的注册名、范围合理、复刻类的参考页面存在 */
export function loadCases(file = CASES_FILE, contentRoot = join(REPO_ROOT, 'content')): { cases: EvalCase[]; problems: string[] } {
  const raw = JSON.parse(readFileSync(file, 'utf8')) as { cases?: EvalCase[] }
  const cases = raw.cases ?? []
  const problems: string[] = []
  const seen = new Set<string>()
  for (const c of cases) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.id)) problems.push(`${c.id}：id 要是 kebab-case`)
    if (seen.has(c.id)) problems.push(`${c.id}：id 重复`)
    seen.add(c.id)
    if (!c.brief?.trim()) problems.push(`${c.id}：缺少需求描述 brief`)
    if (!(c.expect.template in templateContracts)) problems.push(`${c.id}：骨架「${c.expect.template}」不是已注册的骨架`)
    for (const f of [...c.expect.mustUse, ...c.expect.mustNotUse]) {
      if (!(f in blockContracts)) problems.push(`${c.id}：楼层「${f}」不是已注册的楼层`)
    }
    for (const f of c.expect.mustUse) if (c.expect.mustNotUse.includes(f)) problems.push(`${c.id}：楼层「${f}」同时在必须用和不该用里`)
    if (c.expect.mustUse.length === 0) problems.push(`${c.id}：mustUse 不能为空，否则这条用例什么也没约束`)
    const { min, max } = c.expect.blocks
    if (!(Number.isInteger(min) && Number.isInteger(max) && min >= 1 && min <= max)) problems.push(`${c.id}：楼层数范围不合理（${min}~${max}）`)
    if (c.reference !== null && !existsSync(join(contentRoot, 'pages', c.reference, 'page.json'))) problems.push(`${c.id}：参考页面「${c.reference}」不存在`)
  }
  return { cases, problems }
}

export interface Output {
  log: (s: string) => void
  error: (s: string) => void
}

interface Args {
  generate: boolean
  caseIds: string[]
  limit?: number
  json?: string
  minPass?: number
}

function parseArgs(argv: string[]): Args {
  const args: Args = { generate: false, caseIds: [] }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!
    if (a === '--generate') args.generate = true
    else if (a === '--case') args.caseIds.push(argv[++i] ?? '')
    else if (a === '--limit') args.limit = Number(argv[++i])
    else if (a === '--json') args.json = argv[++i]
    else if (a === '--min-pass') args.minPass = Number(argv[++i])
  }
  return args
}

function percent(x: number): string {
  return `${(x * 100).toFixed(0)}%`
}

function printResults(out: Output, results: EvalResult[], notes: Map<string, string>): void {
  for (const r of results) {
    const mark = r.pass ? '✓' : '✗'
    const note = notes.get(r.id)
    out.log(`${mark} ${r.id}  ${r.title}  ${r.checks.filter((c) => c.pass).length}/${r.checks.length}${note ? `  （${note}）` : ''}`)
    for (const c of r.checks.filter((c) => !c.pass)) out.log(`    - ${c.name}${c.detail ? `：${c.detail}` : ''}`)
  }
  const s = summarize(results)
  out.log(`\n共 ${s.total} 条：通过 ${s.passed}（${percent(s.passRate)}），可渲染 ${percent(s.validRate)}，平均得分 ${percent(s.meanScore)}`)
}

export async function main(argv: string[], out: Output = console): Promise<number> {
  const args = parseArgs(argv)
  const { cases: allCases, problems } = loadCases()
  if (problems.length > 0) {
    for (const p of problems) out.error(`用例有问题：${p}`)
    return 1
  }
  let cases = args.caseIds.length > 0 ? allCases.filter((c) => args.caseIds.includes(c.id)) : allCases
  const unknown = args.caseIds.filter((id) => !allCases.some((c) => c.id === id))
  if (unknown.length > 0) {
    out.error(`没有这些用例：${unknown.join('、')}`)
    return 1
  }
  if (args.limit !== undefined && Number.isFinite(args.limit)) cases = cases.slice(0, args.limit)

  const contentRoot = join(REPO_ROOT, 'content')
  const registry: ContractRegistry = { blocks: blockContracts, templates: templateContracts }
  const content: ContentSource = loadContent(contentRoot)
  const tokenManifest = loadLiteTokenManifest()

  const results: EvalResult[] = []
  const notes = new Map<string, string>()
  const jsonRows: unknown[] = []

  if (!args.generate) {
    out.log('自检：复刻类用例用仓库里对应的参考页面打分（离线）。要让生成管道真跑，加 --generate。\n')
    for (const c of cases) {
      if (c.reference === null) {
        notes.set(c.id, '新页面类，没有参考页面，自检只检查写法；要打分请用 --generate')
        continue
      }
      const page = JSON.parse(readFileSync(join(contentRoot, 'pages', c.reference, 'page.json'), 'utf8')) as PageConfig
      const result = scorePage(page, validatePage(page, registry, content, tokenManifest), c)
      results.push(result)
      jsonRows.push({ ...result, reference: c.reference })
    }
    const skipped = cases.length - results.length
    printResults(out, results, notes)
    if (skipped > 0) out.log(`另有 ${skipped} 条新页面类用例，自检不打分。`)
    if (args.json) writeJson(args.json, { mode: 'self-check', summary: summarize(results), results: jsonRows })
    // 自检里参考页面都该通过：不通过说明用例写得不对（或页面被改坏了），以非 0 退出
    return results.every((r) => r.pass) ? 0 : 1
  }

  const { generatePage } = await import('../src/ai/generator.js')
  const { safeErrorMessage } = await import('../src/ai/llm.js')
  out.log(`生成：共 ${cases.length} 条，逐条调用生成管道（每条最多几轮，耗时较长）。\n`)
  for (const c of cases) {
    try {
      const gen = await generatePage(c.brief, { id: `eval-${c.id}`, title: c.title, contentDir: contentRoot })
      const result = scorePage(gen.page, gen.issues, c)
      results.push(result)
      notes.set(c.id, gen.fromLLM ? `大模型 ${gen.model ?? ''}，${gen.healingRounds} 轮` : '离线关键词兜底，没有用大模型')
      jsonRows.push({ ...result, fromLLM: gen.fromLLM, model: gen.model, rounds: gen.healingRounds, failures: gen.failures })
    } catch (error) {
      // 生成失败也算这条没通过：记成全部检查项失败，不让一条出错中断整轮
      const message = safeErrorMessage(error)
      const result: EvalResult = { id: c.id, title: c.title, checks: [{ name: '校验通过', pass: false, detail: `生成失败：${message}` }], score: 0, pass: false, valid: false }
      results.push(result)
      notes.set(c.id, '生成失败')
      jsonRows.push({ ...result, error: message })
    }
  }
  printResults(out, results, notes)
  const offline = [...notes.values()].filter((n) => n.startsWith('离线')).length
  if (offline > 0) out.log(`注意：其中 ${offline} 条走的是离线关键词兜底，不是大模型的水平；配置 DeepSeek 后再跑。`)
  if (args.json) writeJson(args.json, { mode: 'generate', summary: summarize(results), results: jsonRows })
  if (args.minPass !== undefined && summarize(results).passRate < args.minPass) {
    out.error(`通过率 ${percent(summarize(results).passRate)} 低于要求的 ${percent(args.minPass)}`)
    return 1
  }
  return 0
}

function writeJson(file: string, data: unknown): void {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, JSON.stringify(data, null, 2) + '\n', 'utf8')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (error) => {
      console.error(error instanceof Error ? error.message : String(error))
      process.exit(1)
    },
  )
}
