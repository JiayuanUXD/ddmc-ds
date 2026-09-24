import { colorKey } from './color.js'
import { GROUP_LABELS } from './labels.js'
import type { AnalysisResult, SourceRef, SourceSummary, TypographyValue, ValueStat } from './types.js'

export function pct(x: number): string {
  return `${(x * 100).toFixed(1)}%`
}

export function figmaLink(fileKey: string, nodeId: string): string {
  return `https://www.figma.com/design/${fileKey}/?node-id=${encodeURIComponent(nodeId.replace(/:/g, '-'))}`
}

export function typographyLabel(v: TypographyValue): string {
  return `${v.fontFamily} ${v.fontWeight} ${v.fontSize}/${v.lineHeight}${v.letterSpacing ? ` 字距 ${v.letterSpacing}` : ''}`
}

/** 「分组|取值键」→ 第一个示例位置 */
export function sampleIndex(values: ValueStat[]): Map<string, SourceRef | undefined> {
  return new Map(values.map((v) => [`${v.group}|${v.key}`, v.samples[0]]))
}

/** 表格单元格里的纯文本：转义竖线、去掉换行 */
const cell = (s: string | number): string => String(s).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')

/** 链接文字：先转义反斜杠与方括号（否则会破坏 `[text](url)` 语法），再套用与 cell() 相同的竖线、换行处理 */
export function mdLinkText(s: string): string {
  return cell(s.replace(/\\/g, '\\\\').replace(/\[/g, '\\[').replace(/\]/g, '\\]'))
}

/** 行内代码片段：围栏比 s 中最长的连续反引号多一个；首尾是反引号时两侧各补一个空格；同时按 cell() 处理竖线与换行 */
export function mdCode(s: string): string {
  const runs = s.match(/`+/g) ?? []
  const maxRun = runs.reduce((max, run) => Math.max(max, run.length), 0)
  const fence = '`'.repeat(maxRun + 1)
  const padded = s.startsWith('`') || s.endsWith('`') ? ` ${s} ` : s
  return cell(`${fence}${padded}${fence}`)
}

/** 版本列：只有一个 fetchedVersion 时显示来源版本，多个时列出全部（说明数据跨了文件版本） */
export function versionsCell(s: Pick<SourceSummary, 'version' | 'versions'>): string {
  return s.versions.length > 1 ? s.versions.join('、') : s.version
}

export const MULTI_VERSION_NOTE = '数据来自多个文件版本，可用 --refresh 重新抓取'

function where(ref: SourceRef | undefined): string {
  if (!ref) return '—'
  return `[${mdLinkText(ref.frameName ?? ref.pageName)} / ${mdLinkText(ref.nodeName)}](${figmaLink(ref.fileKey, ref.nodeId)})`
}

function steps(list: { value: unknown; count: number }[]): string {
  return list.map((s) => `${String(s.value)}（${s.count}）`).join(' · ') || '—'
}

export function renderMarkdown(r: AnalysisResult): string {
  const out: string[] = []
  const push = (...lines: string[]): void => {
    out.push(...lines)
  }
  /** rows 里的内容由调用方负责转义 */
  const table = (head: string[], rows: (string | number)[][]): void => {
    if (rows.length === 0) {
      push('无', '')
      return
    }
    push(`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`)
    for (const row of rows) push(`| ${row.join(' | ')} |`)
    push('')
  }

  push(
    `# Figma 普查报告（${r.generatedAt.slice(0, 10)}）`,
    '',
    `> 生成时间 ${r.generatedAt}｜可视化版本 report.html｜数据文件 values.json、candidates.json、simulation.json、structures.json、sources.json`,
    '',
  )

  push('## 概览', '')
  table(
    ['来源', '文件', '角色', '版本', '扫描的页面'],
    r.sources.map((s) => [cell(s.label), cell(s.fileName), s.role === 'library' ? '组件库' : '页面', cell(versionsCell(s)), cell(s.pages.join('、'))]),
  )
  const frames = r.stats.sources.reduce((sum, s) => sum + s.frames, 0)
  push(
    `- 扫描节点 ${r.stats.totalNodes} 个，屏 ${frames} 个`,
    `- 取值共 ${r.occurrenceCount} 次，已绑定 Figma 变量或样式的 ${r.boundCount} 次（${pct(r.occurrenceCount ? r.boundCount / r.occurrenceCount : 0)}）`,
    `- 有 2 个以上子节点的容器 ${r.stats.containers} 个，其中使用自动布局的 ${r.stats.autoLayoutContainers} 个（${pct(r.stats.containers ? r.stats.autoLayoutContainers / r.stats.containers : 0)}）`,
    `- 候选覆盖率（取值与候选完全一致或可自动归并的比例）：${pct(r.snap.overall)}`,
    ...(r.sources.some((s) => s.versions.length > 1) ? [`- ${MULTI_VERSION_NOTE}`] : []),
    '',
  )

  push('## 各分组候选覆盖率', '')
  table(
    ['分组', '取值次数', '完全一致', '自动归并', '待确认', '覆盖率'],
    r.snap.coverage.map((c) => [GROUP_LABELS[c.group], c.total, c.exact, c.auto, c.pending, pct(c.coverage)]),
  )

  const colors = r.candidates.colors
  push(`## 颜色（候选 ${colors.clusters.length} 个，低频 ${colors.lowFrequency.length} 个）`, '')
  table(
    ['ID', '代表色', '出现次数', '组内取值数', '已绑定占比'],
    colors.clusters.slice(0, 40).map((c) => [c.id, mdCode(colorKey(c.representative)), c.count, c.members.length, pct(c.boundRatio)]),
  )

  const t = r.candidates.typography
  push(
    `## 文字样式（候选组合 ${t.styles.length} 个，低频 ${t.lowFrequencyStyles.length} 个）`,
    '',
    `- 字号：${steps(t.fontSizes.steps)}`,
    `- 字重：${steps(t.fontWeights.steps)}`,
    `- 行高：${steps(t.lineHeights.steps)}`,
    `- 字族：${steps(t.fontFamilies.steps)}`,
    '',
  )
  table(
    ['ID', '字族', '字重', '字号', '行高', '字间距', '出现次数'],
    t.styles.map((s) => [s.id, cell(s.value.fontFamily), s.value.fontWeight, s.value.fontSize, String(s.value.lineHeight), s.value.letterSpacing, s.count]),
  )

  push('## 数值阶梯', '')
  for (const scale of r.candidates.numeric) {
    if (scale.total === 0) continue
    push(`### ${GROUP_LABELS[scale.group]}（取值 ${scale.total} 次）`, '', `- 候选档：${steps(scale.steps)}`, `- 低频：${steps(scale.lowFrequency.slice(0, 30))}`)
    if (scale.baseUnits.length > 0) push(`- 基数分析：${scale.baseUnits.map((b) => `以 ${b.base} 为基数覆盖 ${pct(b.share)}`).join('；')}`)
    push('')
  }

  const exactSection = (title: string, items: { id: string; key: string; count: number }[], lowCount: number): void => {
    push(`## ${title}（候选 ${items.length} 个，低频 ${lowCount} 个）`, '')
    table(['ID', '取值', '出现次数'], items.map((i) => [i.id, mdCode(i.key), i.count]))
  }
  exactSection('渐变', r.candidates.gradients.items, r.candidates.gradients.lowFrequency.length)
  exactSection('阴影', r.candidates.shadows.items, r.candidates.shadows.lowFrequency.length)

  const samples = sampleIndex(r.values)
  const pending = r.snap.decisions.filter((d) => d.outcome === 'pending').sort((a, b) => b.count - a.count)
  push(`## 待确认的取值（共 ${pending.length} 个，按出现次数列前 50）`, '')
  table(
    ['分组', '取值', '出现次数', '最近的候选', '差距', '示例位置'],
    pending.slice(0, 50).map((d) => [
      GROUP_LABELS[d.group],
      mdCode(d.key),
      d.count,
      d.target ? mdCode(d.target) : '—',
      d.distance ?? '—',
      where(samples.get(`${d.group}|${d.key}`)),
    ]),
  )

  const s = r.structures
  push(`## 候选组件（${s.candidates.length} 组，列前 40）`, '')
  table(
    ['ID', '出现次数', '屏数', '常用图层名', '屏', '疑似拆散自', '示例'],
    s.candidates.slice(0, 40).map((g) => [
      g.id,
      g.count,
      g.frames,
      cell(g.names.map((x) => `${x.name}×${x.count}`).join('、')),
      cell(g.screens.join('、')),
      g.detachedFrom ? cell(g.detachedFrom) : '—',
      where(g.samples[0]),
    ]),
  )

  push(`## 疑似拆散的实例（${s.detached.length} 组）`, '')
  table(['库组件', '出现次数', '示例'], s.detached.slice(0, 40).map((g) => [cell(g.detachedFrom ?? ''), g.count, where(g.samples[0])]))

  const unused = s.libraryUsage.filter((u) => u.inLibrary && u.instances === 0).length
  push(`## 组件使用情况（列前 40；组件库中没被页面使用的有 ${unused} 个）`, '')
  table(['组件', '页面中的实例数', '来自组件库'], s.libraryUsage.slice(0, 40).map((u) => [cell(u.name), u.instances, u.inLibrary ? '是' : '否']))

  push('## 未绑定取值最多的屏（列前 30）', '')
  table(
    ['页面', '屏', '取值次数', '未绑定', '链接'],
    r.unboundFrames.slice(0, 30).map((f) => [cell(f.pageName), cell(f.frameName), f.total, f.unbound, `[打开](${figmaLink(f.fileKey, f.frameId)})`]),
  )

  return `${out.join('\n')}\n`
}
