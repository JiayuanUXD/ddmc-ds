import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { localDate } from './local-date.js'
import {
  AUTHORIZED, DELEGATED, DESIGN_LEAD,
  checkPhase, detectSeedDrift, loadDecisions, loadPending, mergeItems, pruneDecidedDuplicates, resolveItems,
  saveDecisions, savePending,
  type Decision, type DecisionStatus,
} from './pending.js'
import { SEEDS } from './seeds.js'

const DECISION_STATUS_ZH: Record<'accepted' | 'rejected' | 'modified', string> = { accepted: '已接受', rejected: '已推翻', modified: '已修改' }

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
const STATUSES: DecisionStatus[] = ['accepted', 'rejected', 'modified']
const OPTIONS = {
  phase: { type: 'string', default: '0' },
  status: { type: 'string' },
  note: { type: 'string', default: '' },
  by: { type: 'string' },
} as const

const USAGE = `用法：
  pnpm governance list    [--phase 0]      列出待确认项，以及代为决定、待设计负责人追认的项
  pnpm governance check   [--phase 0]      以下任一种情况都以非零状态退出（设计负责人有事要做）：
                                              · 还有真正待确认的项；
                                              · 有「主会话（代为决定）」做的决定，设计负责人还没追认/推翻；
                                              · 该阶段动态生成的固定项（如阶段 1 的 tokens.provisional）内容
                                                已经变化但还没重新 seed（摘要漂移，打印中文提示）
  pnpm governance seed    [--phase 0]      写入该阶段固定要确认的项（取舍规则、豁免清单、命名规范）
  pnpm governance resolve <id 或 前缀*>... --status accepted|rejected|modified [--note 说明] [--by ${DESIGN_LEAD}|${DELEGATED}|${AUTHORIZED}] [--phase 0]
                                            记录决定：从待确认项移到决策记录；也可以对最新一条决定是
                                            「主会话（代为决定）」的 id 追认/推翻，即使它已经不在待确认
                                            列表里（此时不传 --by 默认记作「设计负责人」）；
                                            驳回或修改必须写说明；「${AUTHORIZED}」只用于
                                            设计负责人明确授权按推荐方案执行的项，note 写明所取的选项
  pnpm governance prune   [--phase 0]      清理内容与最新决定完全一致、但仍滞留在待确认列表里的重复项`

export interface Output {
  log: (s: string) => void
  error: (s: string) => void
}

const parse = (argv: string[]) => parseArgs({ args: argv, allowPositionals: true, options: OPTIONS })

export function run(
  argv: string[],
  root: string = REPO_ROOT,
  out: Output = console,
  today: () => string = () => localDate(),
): number {
  let parsed: ReturnType<typeof parse>
  try {
    parsed = parse(argv)
  } catch (e) {
    out.error((e as Error).message)
    out.log(USAGE)
    return 1
  }
  const { positionals, values } = parsed
  const [cmd, ...rest] = positionals
  const phase = Number(values.phase)
  if (!Number.isInteger(phase) || phase < 0) {
    out.error(`阶段编号不对：${values.phase}`)
    return 1
  }
  try {
    const pending = loadPending(root, phase)
    switch (cmd) {
      case 'list':
      case 'check': {
        const decisions = loadDecisions(root, phase)
        const freshSeeds = SEEDS[phase] ?? []
        if (cmd === 'check') {
          const known = new Set([...pending.items.map((i) => i.id), ...decisions.decisions.map((d) => d.id)])
          const missingSeeds = freshSeeds.some((s) => !known.has(s.id))
          if (missingSeeds) {
            out.error(`尚未写入阶段 ${phase} 的固定待确认项，请先运行 pnpm governance seed --phase ${phase}`)
            return 1
          }
        }
        const { ok, open, delegatedAwaitingRatification } = checkPhase(pending, decisions)
        // final-fix-C（I7）：重建该阶段的动态 seed（如 tokens.provisional），与当前记录在案的内容比对摘要，
        // 漂移（内容变了但还没重新 seed）即使 open/delegatedAwaitingRatification 都为空也要报告。
        const drift = detectSeedDrift(freshSeeds, pending, decisions)
        if (ok && drift.length === 0) {
          out.log(`阶段 ${phase} 没有待确认项。`)
          return 0
        }
        if (open.length > 0) {
          out.log(`阶段 ${phase} 还有 ${open.length} 条待确认：`)
          for (const i of open) out.log(`  - ${i.id}  ${i.title}：${i.summary}（见 ${i.ref}）`)
        }
        if (delegatedAwaitingRatification.length > 0) {
          out.log(`阶段 ${phase} 有 ${delegatedAwaitingRatification.length} 条代为决定、待设计负责人追认：`)
          for (const d of delegatedAwaitingRatification) {
            const note = d.note.trim().length > 0 ? `；说明：${d.note}` : ''
            out.log(`  - ${d.id}（当前状态：${DECISION_STATUS_ZH[d.status]}${note}）  ${d.title}：${d.summary}（见 ${d.ref}）`)
          }
        }
        for (const drifted of drift) {
          out.log(
            `提示：待确认项 ${drifted.id} 的内容已经漂移（当前摘要 ${drifted.storedDigest} ≠ 最新构建的摘要 ${drifted.freshDigest}），` +
              `请重新运行 pnpm governance seed --phase ${phase} 后再确认`,
          )
        }
        return cmd === 'check' && (open.length > 0 || delegatedAwaitingRatification.length > 0 || drift.length > 0) ? 1 : 0
      }
      case 'prune': {
        const { file, pruned } = pruneDecidedDuplicates(pending, loadDecisions(root, phase))
        if (pruned.length === 0) {
          out.log(`阶段 ${phase} 没有内容与最新决定重复的待确认项。`)
          return 0
        }
        savePending(root, phase, file)
        out.log(`已清理 ${pruned.length} 条与最新决定内容重复的待确认项：${pruned.join('、')}`)
        return 0
      }
      case 'seed': {
        const merged = mergeItems(pending, loadDecisions(root, phase), SEEDS[phase] ?? [])
        savePending(root, phase, merged.file)
        out.log(`已写入阶段 ${phase} 的固定待确认项，当前共 ${merged.file.items.length} 条待确认。`)
        return 0
      }
      case 'resolve': {
        const status = values.status as DecisionStatus | undefined
        if (!status || !STATUSES.includes(status)) {
          out.error('请用 --status 指定 accepted、rejected 或 modified')
          return 1
        }
        if (rest.length === 0) {
          out.error('请指定要处理的待确认项 id（可用「前缀*」批量处理）')
          return 1
        }
        const result = resolveItems(
          pending, loadDecisions(root, phase), rest, status, values.note ?? '', today(), values.by as Decision['decidedBy'],
        )
        // 决策记录先落盘：即使随后写待确认失败，已经记下的决定也不会丢
        saveDecisions(root, phase, result.decisions)
        savePending(root, phase, result.pending)
        out.log(`已记录 ${result.resolved.length} 条决定（${status}）；还剩 ${result.pending.items.length} 条待确认。`)
        return 0
      }
      default:
        out.log(USAGE)
        return cmd ? 1 : 0
    }
  } catch (e) {
    out.error((e as Error).message)
    return 1
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit(run(process.argv.slice(2)))
}
