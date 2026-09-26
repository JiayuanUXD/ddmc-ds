import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { localDate } from './local-date.js'
import {
  checkPhase, loadDecisions, loadPending, mergeItems, resolveItems, saveDecisions, savePending,
  type Decision, type DecisionStatus,
} from './pending.js'
import { SEEDS } from './seeds.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
const STATUSES: DecisionStatus[] = ['accepted', 'rejected', 'modified']
const OPTIONS = {
  phase: { type: 'string', default: '0' },
  status: { type: 'string' },
  note: { type: 'string', default: '' },
  by: { type: 'string' },
} as const

const USAGE = `用法：
  pnpm governance list    [--phase 0]      列出待确认项
  pnpm governance check   [--phase 0]      有待确认项时以非零状态退出
  pnpm governance seed    [--phase 0]      写入该阶段固定要确认的项（取舍规则、豁免清单、命名规范）
  pnpm governance resolve <id 或 前缀*>... --status accepted|rejected|modified [--note 说明] [--by 设计负责人|主会话（代为决定）] [--phase 0]
                                            记录决定：从待确认项移到决策记录；驳回或修改必须写说明；
                                            --by 标注决定人，设计负责人不在场时由主会话依据授权代为决定要写这个选项`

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
        if (cmd === 'check') {
          const decisions = loadDecisions(root, phase)
          const known = new Set([...pending.items.map((i) => i.id), ...decisions.decisions.map((d) => d.id)])
          const missingSeeds = (SEEDS[phase] ?? []).some((s) => !known.has(s.id))
          if (missingSeeds) {
            out.error(`尚未写入阶段 ${phase} 的固定待确认项，请先运行 pnpm governance seed --phase ${phase}`)
            return 1
          }
        }
        const { ok, open } = checkPhase(pending)
        if (ok) {
          out.log(`阶段 ${phase} 没有待确认项。`)
          return 0
        }
        out.log(`阶段 ${phase} 还有 ${open.length} 条待确认：`)
        for (const i of open) out.log(`  - ${i.id}  ${i.title}：${i.summary}（见 ${i.ref}）`)
        return cmd === 'check' ? 1 : 0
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
