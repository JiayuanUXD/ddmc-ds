import { colorKey, hexToRgb } from './color.js'
import { GROUP_LABELS, groupAnchor, structureTitle } from './labels.js'
import { figmaLink, MULTI_VERSION_NOTE, pct, sampleIndex, typographyLabel, versionsCell } from './report-md.js'
import type {
  AnalysisResult, ColorCluster, ColorValue, GradientValue, NumericScale, ShadowValue, SourceRef, StructureGroup, TypographyValue,
} from './types.js'

export function esc(s: string | number): string {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

function rgba(c: ColorValue): string {
  const [r, g, b] = hexToRgb(c.hex)
  return `rgba(${r}, ${g}, ${b}, ${c.alpha})`
}

function gradientCss(v: GradientValue): string {
  const stops = v.stops.map((s) => `${rgba(s.color)} ${Math.round(s.position * 100)}%`).join(', ')
  return v.type === 'GRADIENT_LINEAR' ? `linear-gradient(${v.angle ?? 90}deg, ${stops})` : `radial-gradient(circle, ${stops})`
}

function shadowCss(v: ShadowValue): string {
  return `${v.type === 'INNER_SHADOW' ? 'inset ' : ''}${v.x}px ${v.y}px ${v.blur}px ${v.spread}px ${rgba(v.color)}`
}

/** 覆盖率最高的基数；并列时取较大的基数 */
function bestBase(scale: NumericScale): number | null {
  let best: { base: number; share: number } | null = null
  for (const b of scale.baseUnits) {
    if (!best || b.share > best.share || (b.share === best.share && b.base > best.base)) best = b
  }
  return best && best.share > 0 ? best.base : null
}

function link(ref: SourceRef | undefined, text?: string): string {
  if (!ref) return '—'
  const label = text ?? `${ref.frameName ?? ref.pageName} / ${ref.nodeName}`
  return `<a href="${esc(figmaLink(ref.fileKey, ref.nodeId))}" target="_blank" rel="noopener">${esc(label)}</a>`
}

/** rows 里的内容是 HTML 片段，由调用方负责转义 */
function table(head: string[], rows: string[][]): string {
  if (rows.length === 0) return '<p class="muted">无</p>'
  const th = head.map((h) => `<th>${esc(h)}</th>`).join('')
  const body = rows.map((row) => `<tr>${row.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')
  return `<table><thead><tr>${th}</tr></thead><tbody>${body}</tbody></table>`
}

const CSS = `
:root { --fg: #1a1a1a; --muted: #6b6b6b; --line: #e6e6e6; --bg: #ffffff; --panel: #f7f7f8; --accent: #00b740; --warn: #f5a623; }
* { box-sizing: border-box; }
body { margin: 0; font: 14px/1.6 -apple-system, "PingFang SC", "Helvetica Neue", sans-serif; color: var(--fg); background: var(--bg); }
header { padding: 24px 32px 8px; }
header h1 { margin: 0 0 4px; font-size: 22px; }
nav { position: sticky; top: 0; z-index: 1; display: flex; flex-wrap: wrap; gap: 4px 12px; padding: 8px 32px; background: var(--bg); border-bottom: 1px solid var(--line); }
nav a { color: var(--muted); text-decoration: none; font-size: 13px; }
nav a:hover { color: var(--accent); }
main { padding: 8px 32px 64px; max-width: 1280px; }
section { margin-top: 32px; scroll-margin-top: 48px; }
h2 { font-size: 18px; margin: 0 0 12px; }
h3 { font-size: 15px; margin: 16px 0 8px; }
table { border-collapse: collapse; width: 100%; font-size: 13px; }
th, td { text-align: left; padding: 6px 8px; border-bottom: 1px solid var(--line); vertical-align: top; }
th { color: var(--muted); font-weight: 500; }
code { font: 12px/1.4 ui-monospace, Menlo, monospace; }
a { color: var(--accent); }
.muted { color: var(--muted); }
.kpis { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 12px; margin-bottom: 16px; }
.kpi { padding: 12px; border-radius: 10px; background: var(--panel); }
.kpi b { display: block; font-size: 20px; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 12px; }
.swatch { border: 1px solid var(--line); border-radius: 8px; overflow: hidden; background: var(--panel); }
.chip { height: 56px; background-image: conic-gradient(#ddd 25%, #fff 0 50%, #ddd 0 75%, #fff 0); background-size: 12px 12px; }
.chip > div { height: 100%; }
.swatch .meta { padding: 6px 8px; font-size: 12px; }
.bar-row { display: grid; grid-template-columns: 180px 1fr 72px; gap: 8px; align-items: center; font-size: 13px; margin: 2px 0; }
.bar { height: 10px; border-radius: 5px; background: var(--accent); }
.bar.off { background: var(--warn); }
.tag { display: inline-block; padding: 0 6px; border-radius: 4px; background: #fff4e0; color: #a86400; font-size: 12px; }
.specimen { padding: 8px 0; border-bottom: 1px solid var(--line); }
.cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 16px; }
.card { border: 1px solid var(--line); border-radius: 10px; overflow: hidden; scroll-margin-top: 48px; }
.card .shot { height: 180px; display: flex; align-items: center; justify-content: center; background: var(--panel); }
.card .shot img { max-width: 100%; max-height: 100%; object-fit: contain; }
.card .body { padding: 10px 12px; font-size: 13px; }
.shadow-box { width: 120px; height: 64px; margin: 16px; border-radius: 8px; background: #fff; }
`

export function renderHtml(r: AnalysisResult): string {
  const date = r.generatedAt.slice(0, 10)
  const samples = sampleIndex(r.values)
  const parts: { id: string; title: string; body: string }[] = []
  const none = '<p class="muted">无</p>'

  // 概览
  const frames = r.stats.sources.reduce((sum, s) => sum + s.frames, 0)
  const kpi = (label: string, value: string): string => `<div class="kpi"><span class="muted">${esc(label)}</span><b>${esc(value)}</b></div>`
  parts.push({
    id: 'overview',
    title: '概览',
    body:
      `<div class="kpis">${[
        kpi('扫描节点', String(r.stats.totalNodes)),
        kpi('屏', String(frames)),
        kpi('已绑定变量或样式的取值', pct(r.occurrenceCount ? r.boundCount / r.occurrenceCount : 0)),
        kpi('容器使用自动布局', pct(r.stats.containers ? r.stats.autoLayoutContainers / r.stats.containers : 0)),
        kpi('候选覆盖率', pct(r.snap.overall)),
      ].join('')}</div>` +
      table(
        ['来源', '文件', '角色', '版本', '扫描的页面'],
        r.sources.map((s) => [esc(s.label), esc(s.fileName), s.role === 'library' ? '组件库' : '页面', esc(versionsCell(s)), esc(s.pages.join('、'))]),
      ) +
      (r.sources.some((s) => s.versions.length > 1) ? `<p class="muted">${esc(MULTI_VERSION_NOTE)}</p>` : ''),
  })

  // 各分组覆盖率
  parts.push({
    id: 'coverage',
    title: '各分组候选覆盖率',
    body: table(
      ['分组', '取值次数', '完全一致', '自动归并', '待确认', '覆盖率'],
      r.snap.coverage.map((c) => [
        `<a href="#${groupAnchor(c.group)}">${esc(GROUP_LABELS[c.group])}</a>`,
        esc(c.total),
        esc(c.exact),
        esc(c.auto),
        esc(c.pending),
        esc(pct(c.coverage)),
      ]),
    ),
  })

  // 颜色
  const swatch = (c: ColorCluster): string =>
    `<div class="swatch"><div class="chip"><div style="background:${rgba(c.representative)}"></div></div>` +
    `<div class="meta"><b>${esc(c.id)}</b> <code>${esc(colorKey(c.representative))}</code><br>` +
    `<span class="muted">${esc(c.count)} 次 · ${esc(c.members.length)} 个取值 · 已绑定 ${esc(pct(c.boundRatio))}</span></div></div>`
  const colors = r.candidates.colors
  parts.push({
    id: groupAnchor('color'),
    title: `颜色（候选 ${colors.clusters.length} 个，低频 ${colors.lowFrequency.length} 个）`,
    body:
      (colors.clusters.length ? `<div class="grid">${colors.clusters.map(swatch).join('')}</div>` : none) +
      (colors.lowFrequency.length
        ? `<h3>低频（需要归并或删除）</h3><div class="grid">${colors.lowFrequency.slice(0, 60).map(swatch).join('')}</div>`
        : ''),
  })

  // 文字样式
  const t = r.candidates.typography
  const specimen = (id: string, v: TypographyValue, count: number): string => {
    const lineHeight = v.lineHeight === 'auto' ? 'normal' : `${v.lineHeight}px`
    const style = `font-family: "${v.fontFamily}", -apple-system, sans-serif; font-size: ${v.fontSize}px; font-weight: ${v.fontWeight}; line-height: ${lineHeight}; letter-spacing: ${v.letterSpacing}px`
    return `<div class="specimen"><div style="${esc(style)}">叮咚买菜 新鲜到家 Aa 0123</div><span class="muted">${esc(id)} · ${esc(typographyLabel(v))} · ${esc(count)} 次</span></div>`
  }
  const dist = (label: string, list: { value: unknown; count: number }[]): string =>
    `<p><b>${esc(label)}</b>：${esc(list.map((s) => `${String(s.value)}（${s.count}）`).join(' · ') || '—')}</p>`
  parts.push({
    id: groupAnchor('typography'),
    title: `文字样式（候选组合 ${t.styles.length} 个，低频 ${t.lowFrequencyStyles.length} 个）`,
    body:
      dist('字号', t.fontSizes.steps) +
      dist('字重', t.fontWeights.steps) +
      dist('行高', t.lineHeights.steps) +
      dist('字族', t.fontFamilies.steps) +
      (t.styles.map((s) => specimen(s.id, s.value, s.count)).join('') || none),
  })

  // 数值阶梯：每个有数据的分组一节
  for (const scale of r.candidates.numeric) {
    if (scale.total === 0) continue
    const base = bestBase(scale)
    const max = Math.max(1, ...scale.steps.map((s) => s.count))
    const rows = scale.steps
      .map((s) => {
        const off = base !== null && Math.abs(s.value / base - Math.round(s.value / base)) > 1e-6
        const width = Math.max(2, Math.round((s.count / max) * 100))
        return (
          `<div class="bar-row"><span>${esc(s.value)}${off ? ' <span class="tag">不在基数体系内</span>' : ''}</span>` +
          `<div class="bar${off ? ' off' : ''}" style="width:${width}%"></div><span class="muted">${esc(s.count)} 次</span></div>`
        )
      })
      .join('')
    const bases = scale.baseUnits.length
      ? `<p class="muted">基数分析：${esc(scale.baseUnits.map((b) => `以 ${b.base} 为基数覆盖 ${pct(b.share)}`).join('；'))}</p>`
      : ''
    const low = scale.lowFrequency.length
      ? `<p class="muted">低频：${esc(scale.lowFrequency.slice(0, 40).map((s) => `${s.value}（${s.count}）`).join(' · '))}</p>`
      : ''
    parts.push({
      id: groupAnchor(scale.group),
      title: `${GROUP_LABELS[scale.group]}（取值 ${scale.total} 次，候选 ${scale.steps.length} 档）`,
      body: bases + (rows || '<p class="muted">没有达到候选次数的取值</p>') + low,
    })
  }

  // 渐变、阴影
  const g = r.candidates.gradients
  parts.push({
    id: groupAnchor('gradient'),
    title: `渐变（候选 ${g.items.length} 个，低频 ${g.lowFrequency.length} 个）`,
    body: g.items.length
      ? `<div class="grid">${g.items
          .map(
            (i) =>
              `<div class="swatch"><div class="chip"><div style="background:${esc(gradientCss(i.value))}"></div></div>` +
              `<div class="meta"><b>${esc(i.id)}</b> <span class="muted">${esc(i.count)} 次</span></div></div>`,
          )
          .join('')}</div>`
      : none,
  })
  const sh = r.candidates.shadows
  parts.push({
    id: groupAnchor('shadow'),
    title: `阴影（候选 ${sh.items.length} 个，低频 ${sh.lowFrequency.length} 个）`,
    body: sh.items.length
      ? `<div class="grid">${sh.items
          .map(
            (i) =>
              `<div class="swatch"><div class="shadow-box" style="box-shadow:${esc(shadowCss(i.value))}"></div>` +
              `<div class="meta"><b>${esc(i.id)}</b> <code>${esc(i.key)}</code><br><span class="muted">${esc(i.count)} 次</span></div></div>`,
          )
          .join('')}</div>`
      : none,
  })

  // 待确认的取值
  const pending = r.snap.decisions.filter((d) => d.outcome === 'pending').sort((a, b) => b.count - a.count)
  parts.push({
    id: 'pending-values',
    title: `待确认的取值（共 ${pending.length} 个，列前 100）`,
    body: table(
      ['分组', '取值', '出现次数', '最近的候选', '差距', '示例位置'],
      pending.slice(0, 100).map((d) => [
        esc(GROUP_LABELS[d.group]),
        `<code>${esc(d.key)}</code>`,
        esc(d.count),
        d.target ? `<code>${esc(d.target)}</code>` : '—',
        d.distance === null ? '—' : esc(d.distance),
        link(samples.get(`${d.group}|${d.key}`)),
      ]),
    ),
  })

  // 候选组件与疑似拆散的实例
  const card = (grp: StructureGroup, anchor: boolean): string => {
    const sample = grp.samples[0]
    const img = sample ? r.images[sample.nodeId] : undefined
    const shot = img ? `<img src="${esc(img)}" alt="" loading="lazy">` : '<span class="muted">无截图</span>'
    const names = grp.names.map((x) => `${x.name}×${x.count}`).join('、')
    const detached = grp.detachedFrom ? `<br><span class="tag">与库组件「${esc(grp.detachedFrom)}」结构一致</span>` : ''
    return (
      `<div class="card"${anchor ? ` id="component-${esc(grp.hash)}"` : ''}><div class="shot">${shot}</div><div class="body">` +
      `<b>${esc(structureTitle(grp.names))}</b> <code class="muted">${esc(grp.id)}</code><br>` +
      `出现 ${esc(grp.count)} 次 · ${esc(grp.frames)} 屏 · ${esc(grp.nodeCount)} 个节点<br>` +
      `<span class="muted">图层名：${esc(names)}</span><br><span class="muted">屏：${esc(grp.screens.join('、'))}</span>` +
      `${detached}<br>${link(sample, '在 Figma 中打开')}</div></div>`
    )
  }
  const s = r.structures
  parts.push({
    id: 'components',
    title: `候选组件（${s.candidates.length} 组）`,
    body: s.candidates.length ? `<div class="cards">${s.candidates.map((grp) => card(grp, true)).join('')}</div>` : none,
  })
  parts.push({
    id: 'detached',
    title: `疑似拆散的实例（${s.detached.length} 组）`,
    body: s.detached.length ? `<div class="cards">${s.detached.map((grp) => card(grp, false)).join('')}</div>` : none,
  })

  // 组件使用情况、未绑定取值最多的屏
  const unused = s.libraryUsage.filter((u) => u.inLibrary && u.instances === 0).length
  parts.push({
    id: 'library-usage',
    title: `组件使用情况（组件库中没被页面使用的有 ${unused} 个）`,
    body: table(['组件', '页面中的实例数', '来自组件库'], s.libraryUsage.map((u) => [esc(u.name), esc(u.instances), u.inLibrary ? '是' : '否'])),
  })
  parts.push({
    id: 'unbound',
    title: '未绑定取值最多的屏',
    body: table(
      ['页面', '屏', '取值次数', '未绑定', '链接'],
      r.unboundFrames.map((f) => [
        esc(f.pageName),
        esc(f.frameName),
        esc(f.total),
        esc(f.unbound),
        `<a href="${esc(figmaLink(f.fileKey, f.frameId))}" target="_blank" rel="noopener">打开</a>`,
      ]),
    ),
  })

  const nav = parts.map((p) => `<a href="#${esc(p.id)}">${esc(p.title.replace(/（.*$/, ''))}</a>`).join('')
  const sections = parts.map((p) => `<section id="${esc(p.id)}"><h2>${esc(p.title)}</h2>${p.body}</section>`).join('\n')
  return `<!doctype html>
<html lang="zh-CN">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Figma 普查报告 ${esc(date)}</title><style>${CSS}</style></head>
<body>
<header><h1>Figma 普查报告 ${esc(date)}</h1><p class="muted">生成时间 ${esc(r.generatedAt)}｜候选覆盖率 ${esc(pct(r.snap.overall))}</p></header>
<nav>${nav}</nav>
<main>
${sections}
</main>
</body>
</html>
`
}
