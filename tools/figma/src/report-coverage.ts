// 阶段 2 任务 3：coverage.md 渲染——中文报告，开头写明普查来源与范围局限（阶段方案 §3、
// 任务简报「输出」一节），随后是总体与分类覆盖率、判定明细、已登记例外与未覆盖取值清单。
import type { CoverageCategory, CoverageReport, CoverageValue } from './coverage.js'
import { GROUP_LABELS } from './labels.js'
import type { ScaleGroup, SourceSummary } from './types.js'

export interface CoverageMdContext {
  /** 普查目录 sources.json 里的来源列表 */
  sources: SourceSummary[]
  /** census/proxy/dc/ 下实际的设计上下文文件数（代理普查特有；REST 普查不传） */
  dcFileCount?: number
}

const CATEGORY_LABELS: Record<CoverageCategory, string> = {
  color: '颜色',
  gradient: '渐变',
  typography: '文字',
  spacing: '间距',
  radius: '圆角',
  stroke: '描边宽度',
  shadow: '阴影',
  opacity: '透明度',
  blur: '模糊',
}

const STATUS_LABELS: Record<CoverageValue['status'], string> = {
  exact: '精确命中',
  snapped: '按规则归并',
  exception: '已登记例外',
  uncovered: '未覆盖',
}

function pct(x: number): string {
  return `${(x * 100).toFixed(1)}%`
}

/** 表格单元格里的纯文本：转义竖线、去掉换行（同 report-md.ts 的约定） */
function cell(s: string | number): string {
  return String(s).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')
}

function table(head: string[], rows: (string | number)[][]): string[] {
  if (rows.length === 0) return ['无', '']
  return [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`), '']
}

function groupLabel(group: string): string {
  return GROUP_LABELS[group as ScaleGroup] ?? group
}

function sampleCell(v: CoverageValue): string {
  const s = v.samples[0]
  return s ? cell(`${s.source} / ${s.ref}`) : '—'
}

/** 普查来源与范围局限：写在报告最前面，供设计负责人判断这份覆盖率能不能直接采信 */
function scopeParagraph(ctx: CoverageMdContext): string[] {
  const isProxy = ctx.sources.some((s) => s.role === 'proxy')
  if (!isProxy) {
    const labels = ctx.sources.map((s) => s.label).join('、') || '未知'
    return [`本报告基于 Figma REST 普查，数据来源：${labels}。`, '']
  }
  const dcNote =
    ctx.dcFileCount !== undefined
      ? `${ctx.dcFileCount} 份 Figma 设计上下文导出（\`census/proxy/dc/\`，2026-09-23 从 Figma 桌面 MCP 取得）`
      : 'Figma 设计上下文导出（`census/proxy/dc/`）'
  return [
    `本报告基于**代理普查**（阶段 0 的 Figma REST 普查依赖的个人访问令牌至今未到位）：数据来源为 ${dcNote}，` +
      '加上旧仓库 `~/App/ddds` 的组件与楼层源码（当初按同一批设计上下文 1:1 还原实现）。',
    '',
    '**范围局限**：取材以商品详情页下半部楼层与其中用到的业务组件、原子组件为主，**不是全链路 54 屏的完整普查**，' +
      '全链路页面里没有出现在这些楼层的取值不在本报告覆盖范围内。设计负责人的 Figma 令牌到位后，应改用 REST 普查' +
      '重新计算（`pnpm tokens:coverage` 命令本身不变），届时覆盖率可能下降，差额进入下一批待确认项。',
    '',
  ]
}

export function renderCoverageMarkdown(report: CoverageReport, ctx: CoverageMdContext): string {
  const out: string[] = []
  const push = (...lines: string[]): void => {
    out.push(...lines)
  }

  push(
    `# 设计变量覆盖率报告（${report.generatedAt.slice(0, 10)}）`,
    '',
    `> 生成时间 ${report.generatedAt}｜普查目录 \`${report.census}\`｜数据文件 \`coverage.json\``,
    '',
  )
  push(...scopeParagraph(ctx))

  push('## 总体覆盖率', '')
  push(
    `- 普查取值共 ${report.total.occurrences} 次（按出现次数计，不是按不同取值计）`,
    `- 已覆盖（精确命中 + 按规则归并 + 已登记例外）${report.total.covered} 次，覆盖率 **${pct(report.total.ratio)}**`,
    '- 验收目标：≥ 95%（总体方案 §9）；未达标时差额见下方「未覆盖取值」，可据此批量处理',
    '',
  )

  push('## 按类别', '')
  push(
    ...table(
      ['类别', '出现次数', '已覆盖', '覆盖率'],
      (Object.keys(report.byCategory) as CoverageCategory[]).map((cat) => {
        const c = report.byCategory[cat]
        return [CATEGORY_LABELS[cat], c.occurrences, c.covered, pct(c.ratio)]
      }),
    ),
  )

  push('## 按层级（归属）', '')
  push(
    `- 已覆盖出现次数中：语义变量 ${report.byTier.semantic} 次、阶段 1 已有的组件层变量 ${report.byTier.componentPhase1} 次、` +
      `阶段 2 新增的组件层变量 ${report.byTier.componentPhase2} 次、已登记例外 ${report.byTier.exception} 次。`,
    `- **排除阶段 2 新增组件层变量后的覆盖率**：${pct(report.coverageWithoutPhase2Components)}——阶段 2 新增的组件层变量` +
      '还没有对应的真实组件实现（组件实现留给阶段 3），这个数字回答「如果暂不计入这批变量的归属，覆盖率还有多少」，' +
      '比总覆盖率更保守。',
    '',
  )

  const statusCount = (status: CoverageValue['status']): number =>
    report.values.filter((v) => v.status === status).reduce((sum, v) => sum + v.count, 0)
  push('## 判定明细（按出现次数）', '')
  push(
    ...table(
      ['判定', '出现次数'],
      (['exact', 'snapped', 'exception', 'uncovered'] as const).map((s) => [STATUS_LABELS[s], statusCount(s)]),
    ),
  )

  const exceptions = report.values.filter((v) => v.status === 'exception').sort((a, b) => b.count - a.count)
  push(`## 已登记例外（${exceptions.length} 个取值）`, '')
  push(
    ...table(
      ['分组', '取值', '出现次数', '示例出处'],
      exceptions.map((v) => [groupLabel(v.group), `\`${v.key}\``, v.count, sampleCell(v)]),
    ),
  )

  const uncovered = report.values.filter((v) => v.status === 'uncovered').sort((a, b) => b.count - a.count)
  push(`## 未覆盖取值（共 ${uncovered.length} 个，按出现次数列前 50；完整清单见 coverage.json 的 values 数组）`, '')
  push(
    ...table(
      ['分组', '取值', '出现次数', '示例出处'],
      uncovered.slice(0, 50).map((v) => [groupLabel(v.group), `\`${v.key}\``, v.count, sampleCell(v)]),
    ),
  )

  push('## 判定规则说明', '')
  push(
    '- **颜色**：ΔE2000 < 2 且透明度差 ≤ 0.01 算「按规则归并」；hex 与透明度都一致算「精确命中」；半透明颜色只与透明度接近的变量比较，不跨透明度找最近色。',
    '- **文字**：按「字号 + 行高 + 字重 + 字族 + 字距」比对设计变量；字号、字重要求完全一致；字族只比较双方栈里的第一个字族，`unknown`（普查没解析出字族）视为通配符，与任何字族都算一致；字距在 ±0.01 容差内算一致（变量没有字距字段时按 0 算）；只有行高允许 ≤ 1px 差，超出算未覆盖；行高为 `auto` 的取值目前不会命中任何变量（清单里的行高都是具体像素值）。',
    '- **间距、圆角**：与对应的语义阶梯（`space.*`、`radius.*`）比较像素差，差 0 算精确，≤ 1px 算归并；不与组件专有的一次性长度值比较。',
    '- **描边宽度**：与 `size.*` 下全部 dimension 变量（数值阶梯与 `size.icon.*` 等具名变量）按 `snap-rules.json` 的 `strokeWeight` 规则（exact 模式）比较，差 0 才算精确命中，不做像素容差。',
    '- **阴影、渐变**：按规范化字符串精确比对，没有归并档；渐变角度按 CSS 角度换算成 0–359 的整数后比较；两者各自独立成类，不与颜色合并统计。',
    '- **透明度**：±0.01 算归并（本命令按任务要求单独放宽，覆盖阶段 0 取舍规则里 exact 的模式）。',
    '- **模糊**：精确比对，没有归并档。',
    '- **不参与比对**：原始值（`tier: primitive`，组件不能直接用）、`app` 层级变量、已标记 `deprecated` 的变量。',
    '- **不计入本报告**：节点宽高（`size.width`/`size.height`）——布局结果，不是设计变量取值，按阶段方案 §3 的决定在组件层检查。',
    '- **归属（谁被记一次命中）**：颜色优先命中与出处角色（文字/填充/描边）匹配的语义变量，再退到任意语义变量，语义变量始终优先于组件层变量；组件层变量只有当取值出处能映射到与它同名的组件时才参与比对；命中并列的多个变量都会列出（coverage.json 的 `tokens[]`），本报告的「示例出处」只展示排在第一位的那个。',
    '',
  )

  push('## 计数口径', '')
  push(
    '- **计数颗粒度**：出现次数按「代码位置」计——设计上下文（Figma 导出）遇到复用的组件/楼层结构时，' +
      '同一处会被折叠成一次记录，不按视觉上重复渲染的次数展开；旧仓库 ddds 源码按静态扫描到的「行」计，' +
      '同一行只算一次，不区分这一行在运行时会渲染多少次。',
    '- **重复计数**：设计上下文与 ddds 源码是两个独立来源（阶段方案 §2），同一个真实设计决策如果两边都能' +
      '扫到，会被各计一次，即两份来源共同覆盖的节点计两次——这是代理普查固有的重复，等设计负责人的' +
      'Figma 令牌到位、改用单一的 REST 普查后才会消失。',
    '- **跳过与无法解析的取值**：省略角度或写法本身无法识别的渐变（如手写源码里省略角度的' +
      '`linear-gradient(...)`）目前在扫描阶段就跳过，不写进 `values.json`，因此也不计入下面「按类别」' +
      '的分母——本报告的渐变覆盖率是「能解析的渐变里有多少被覆盖」，不是「设计里全部渐变有多少被覆盖」，' +
      '两者之间的差额没有单独统计（仅在扫描日志里逐条提示「已跳过」），是本报告口径已知的局限，不在本次' +
      '覆盖率数字里体现。',
    '- **排除的来源**：候选组件清单、页面配置等不产出设计变量取值的产物不在普查范围内；`size.width`/' +
      '`size.height`（节点宽高）与 `smoothing`（圆角平滑度）不计入覆盖率（阶段方案 §3）。',
    '',
  )

  return `${out.join('\n')}\n`
}
