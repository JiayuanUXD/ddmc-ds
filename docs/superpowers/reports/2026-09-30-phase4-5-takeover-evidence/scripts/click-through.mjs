#!/usr/bin/env node
// 接手 T16 Step 2：7 个导出页逐页、逐状态、逐个可交互元素点击记录（评审 C4 完成标准、复验收 §7 第 11 步）。
//
// 用法（在要验证的检出根目录先跑过 `pnpm export`，dist-html/ 里有 7 个 <id>.html）：
//   node click-through.mjs <检出根目录> <输出目录>
// 输出：<输出目录>/click-through.txt（逐条记录与汇总）、<输出目录>/shots/<页>--<状态>.png（每页每个状态一张手机框截图）。
// 调试时可设环境变量 CT_PAGES=home,cart 只跑部分页面（终验不设，记录头会列出实际跑了哪些页面）。
// 退出码：有任何 FAIL（只弹 toast、看起来可点却没有任何变化、点不到）、外部请求、坏图、页面错误或键盘焦点没有可见焦点环时为 1，否则 0。
//
// 做法（参考复验收证据 scripts/ra-click.mjs）：
// - playwright 从 <检出>/apps/export/package.json 解析（createRequire），不运行 playwright install；
// - 390×844（参考机型 layout.screen，D-7）打开 file://…/dist-html/<id>.html#state=<名>，`page.route(/^https?:\/\//)` 全部拦下并计数（断网）；
// - 对每页的每个状态（默认 + page.json 的 states，从查看器的状态下拉读出），在手机框 [data-ddmc-device] 里收集候选元素：
//   button、[role=button|checkbox|tab|switch|radio|link|menuitem|option]、a[href]、input、select、textarea、tabindex≥0 的元素，
//   以及「看起来可点」的元素（计算样式 cursor: pointer、自己和祖先都不是上面这些）；
// - 每个候选元素：重新加载页面（避免串扰）→ 记录点击前快照 → 真实鼠标点击（被遮挡时记下并改用 force）→ 等 400ms → 记录点击后快照；
//   快照 = 各楼层的可见文字、aria-checked/selected/pressed/expanded/current、表单值、滚动位置、去掉噪声属性后的 DOM、
//   打开的浮层（role=dialog 或第二个 data-ddmc-template）及其文字、toast 文字（.ddmc-toast）、地址；
// - 归类：状态变化（楼层文字/aria/表单/DOM/滚动有变化）、打开浮层、关闭浮层、跳转提示（toast「将跳转到 …」）、不可交互（disabled/aria-disabled）；
//   状态自带打开的模态浮层时（如商详「看优惠」），浮层外的元素在可视区里就按中心点做真实鼠标点击（点到的是浮层面板或遮罩，记下结果），
//   不在可视区（背后内容区锁定滚动）就不点；都归为「被模态浮层遮住」，不算失败——这些元素在没有浮层的状态里已逐个点过；
//   单选组里已选中的那一项（tab/radio/option 已 selected/checked、aria-current、同组 aria-pressed=true）再点一次不变，归为「已选中项」，不算失败；
//   「只有 toast、没有别的变化」「可聚焦/看起来可点却没有任何变化」「Tab 只换选中态、页面内容不变」（整体评审 I-1）判为 FAIL——
//   唯一例外是点之前与之后楼层都处在自己标出的空态（data-part="empty-state"），单列为「空态内切换」；
// - 点开浮层的元素，再对浮层里新出现的每个候选元素做同样的点击（重新加载 → 打开浮层 → 点击），一层；
// - 每页每个状态另记：外部请求数、坏图数（<img> 解码失败）、页面错误数（pageerror + console.error）、键盘 Tab 一圈里手机框内获得焦点的元素
//   有没有可见焦点环（与未聚焦时比较 outline/box-shadow/边框，含 ::before/::after 与父元素）。
import { createRequire } from 'node:module'
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'

const [rootArg, outArg] = process.argv.slice(2)
if (!rootArg || !outArg) {
  console.error('用法：node click-through.mjs <检出根目录> <输出目录>')
  process.exit(2)
}
const ROOT = resolve(rootArg)
const OUT = resolve(outArg)
const DIST = join(ROOT, 'dist-html')
const SHOTS = join(OUT, 'shots')
mkdirSync(SHOTS, { recursive: true })
const require = createRequire(join(ROOT, 'apps/export/package.json'))
const { chromium } = require('playwright')
// 参考机型（layout.screen）：从构建产物读，不在脚本里写死
const tokens = require(join(ROOT, 'packages/tokens/dist/tokens.json'))
const screenToken = (name) => Number.parseFloat(tokens.tokens.find((t) => t.path === `layout.screen.${name}`).value)
const VIEWPORT = { width: screenToken('width'), height: screenToken('height') }

const PAGES = readdirSync(DIST)
  .filter((f) => f.endsWith('.html') && f !== 'index.html')
  .map((f) => f.replace(/\.html$/, ''))
  .filter((id) => !process.env.CT_PAGES || process.env.CT_PAGES.split(',').includes(id)) // 调试用：只跑部分页面；终验不设
  .sort()
const SETTLE_MS = 400
const commit = (() => {
  try {
    return execFileSync('git', ['-C', ROOT, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim()
  } catch {
    return '?'
  }
})()

const lines = []
const L = (s = '') => {
  lines.push(s)
  console.log(s)
}
const totals = { pages: 0, states: 0, elements: 0, overlayElements: 0, fail: 0, external: 0, brokenImages: 0, pageErrors: 0, focusNoRing: 0, focused: 0 }
const byCategory = new Map()
const failures = []

// ---------- 页面内函数（在浏览器里执行） ----------
const IN_PAGE = {
  // 标记候选元素：scopeSel 为空 = 整个手机框；attr 是标记属性名；skipMarked = 跳过已有 data-ct-id 的（浮层里只标新出现的）
  mark: ({ attr, scopeSel, skipMarked }) => {
    const dev = document.querySelector('[data-ddmc-device]')
    const scopes = scopeSel ? [...dev.querySelectorAll(scopeSel)] : [dev]
    const SEL = 'button, [role=button], [role=checkbox], [role=tab], [role=switch], [role=radio], [role=link], [role=menuitem], [role=option], a[href], input, select, textarea, [tabindex]'
    const isInteractive = (el) => el.matches(SEL) && !(el.matches('[tabindex]') && !el.matches(SEL.replace(', [tabindex]', '')) && el.tabIndex < 0)
    const visible = (el) => {
      const r = el.getBoundingClientRect()
      const s = getComputedStyle(el)
      return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && !el.closest('[aria-hidden="true"], [inert]')
    }
    // 打开着的模态浮层（role=dialog 或第二个 data-ddmc-template）：浮层外的元素在视觉上被遮罩盖住，用户点到的是遮罩
    const templates = [...dev.querySelectorAll('[data-ddmc-template]')]
    const modals = [...dev.querySelectorAll('[role=dialog]'), ...templates.slice(1)].filter((e) => e.getBoundingClientRect().height > 0)
    const out = []
    const seen = new Set()
    for (const scope of scopes) {
      for (const el of scope.querySelectorAll('*')) {
        if (seen.has(el) || el.closest('.ddmc-toast')) continue
        seen.add(el)
        if (skipMarked && el.hasAttribute('data-ct-id')) continue
        let kind = null
        if (isInteractive(el)) kind = 'interactive'
        else if (getComputedStyle(el).cursor === 'pointer') {
          // 自己和祖先、后代都不是交互元素：「看起来可点」的元素
          let a = el.parentElement
          let inside = false
          while (a && a !== dev) {
            if (isInteractive(a)) inside = true
            a = a.parentElement
          }
          if (!inside && !el.querySelector(SEL) && (getComputedStyle(el.parentElement).cursor !== 'pointer' || el.parentElement === dev)) kind = 'pointer'
        }
        if (!kind || !visible(el)) continue
        const id = String(out.length)
        el.setAttribute(attr, id)
        const label = (
          el.getAttribute('aria-label') ||
          (el.getAttribute('aria-labelledby') || '')
            .split(/\s+/)
            .map((x) => document.getElementById(x)?.textContent ?? '')
            .join(' ') ||
          el.innerText ||
          el.getAttribute('title') ||
          el.querySelector('img[alt]')?.getAttribute('alt') ||
          el.value ||
          ''
        )
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 40)
        const role = el.getAttribute('role') || el.tagName.toLowerCase() + (el.type ? `[${el.type}]` : '')
        const block = el.closest('[data-ddmc-block]')?.getAttribute('data-ddmc-block-id') || el.closest('[data-ddmc-component]')?.getAttribute('data-ddmc-component') || el.closest('[data-ddmc-template]')?.getAttribute('data-ddmc-template') || '?'
        const disabled = el.matches(':disabled') || el.getAttribute('aria-disabled') === 'true'
        // 单选组里已经选中的那一项（tab/radio/option 的 aria-selected|checked=true、aria-current，或同组兄弟都带 aria-pressed 的 aria-pressed=true）：
        // 再点一次保持不变是正确行为，不算「没有变化」的失败；多选（checkbox/switch）与单独的切换按钮不在此列
        const r = el.getAttribute('role')
        const groupPressed = el.getAttribute('aria-pressed') === 'true' && [...(el.parentElement?.children ?? [])].filter((x) => x.hasAttribute('aria-pressed')).length > 1
        const selectedBefore =
          (['tab', 'radio', 'option'].includes(r) && (el.getAttribute('aria-selected') === 'true' || el.getAttribute('aria-checked') === 'true')) ||
          (el.hasAttribute('aria-current') && el.getAttribute('aria-current') !== 'false') ||
          groupPressed
        const underModal = modals.length > 0 && !modals.some((m) => m.contains(el))
        out.push({ id, kind, role, label, block, disabled, selectedBefore, underModal })
      }
    }
    return out
  },
  snapshot: () => {
    const dev = document.querySelector('[data-ddmc-device]')
    const toast = [...document.querySelectorAll('.ddmc-toast')]
      .map((e) => e.innerText.trim())
      .filter(Boolean)
      .join(' | ')
    const clone = dev.cloneNode(true)
    clone.querySelectorAll('.ddmc-toast').forEach((n) => n.remove())
    for (const el of [clone, ...clone.querySelectorAll('*')]) {
      for (const a of [...el.attributes]) if (/^data-(ct-id|ct-oid|hovered|focused|focus-visible|pressed)$/.test(a.name) || a.name === 'tabindex') el.removeAttribute(a.name)
    }
    const regions = {}
    const regionOf = (el) => el.closest('[data-ddmc-block]')?.getAttribute('data-ddmc-block-id') ?? el.closest('[data-ddmc-component]')?.getAttribute('data-ddmc-component') ?? 'template'
    for (const b of dev.querySelectorAll('[data-ddmc-block], [data-ddmc-component="TabBar"], [data-ddmc-component="StatusBar"]')) {
      if (b.parentElement.closest('[data-ddmc-block]')) continue
      const key = b.getAttribute('data-ddmc-block-id') ?? b.getAttribute('data-ddmc-component')
      regions[key] = (regions[key] ?? '') + b.innerText.replace(/\s+/g, ' ').trim()
    }
    const aria = []
    for (const el of dev.querySelectorAll('[aria-checked], [aria-selected], [aria-pressed], [aria-expanded], [aria-current]')) {
      if (el.closest('.ddmc-toast')) continue
      const name = (el.getAttribute('aria-label') || el.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 20)
      const st = ['aria-checked', 'aria-selected', 'aria-pressed', 'aria-expanded', 'aria-current']
        .filter((a) => el.hasAttribute(a))
        .map((a) => `${a.slice(5)}=${el.getAttribute(a)}`)
        .join(',')
      aria.push(`${regionOf(el)}:${name}:${st}`)
    }
    const forms = [...dev.querySelectorAll('input, select, textarea')].map((e) => `${e.name || e.getAttribute('aria-label') || e.type}=${e.type === 'checkbox' || e.type === 'radio' ? e.checked : e.value}`)
    const scroll = [...dev.querySelectorAll('*')]
      .filter((e) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1)
      .map((e) => `${Math.round(e.scrollTop)},${Math.round(e.scrollLeft)}`)
      .join(';')
    const overlays = [...dev.querySelectorAll('[role=dialog], [data-ddmc-template]')]
      .filter((e, i, all) => (e.getAttribute('role') === 'dialog' || all.filter((x) => x.hasAttribute('data-ddmc-template')).indexOf(e) > 0) && e.getBoundingClientRect().height > 0)
      .map((e) => e.innerText.replace(/\s+/g, ' ').trim().slice(0, 80))
    // 楼层自己标出的空态（data-part="empty-state"，如分类页「该分类下暂无商品」）
    const emptyState = !!dev.querySelector('[data-part="empty-state"]')
    return { html: clone.outerHTML, regions, aria, forms, scroll, overlays: [...new Set(overlays)], toast, url: location.href, emptyState }
  },
  images: async () => {
    const imgs = [...document.querySelectorAll('[data-ddmc-device] img')]
    let broken = []
    for (const img of imgs) {
      img.loading = 'eager'
      try {
        await img.decode()
        if (img.naturalWidth === 0) broken.push(img.getAttribute('alt') || img.src.slice(0, 60))
      } catch {
        broken.push(img.getAttribute('alt') || img.src.slice(0, 60))
      }
    }
    return { total: imgs.length, broken }
  },
}

// ---------- 浏览器 ----------
const browser = await chromium.launch({ headless: true })
const context = await browser.newContext({ viewport: VIEWPORT })

async function open(id, state) {
  const page = await context.newPage()
  const stats = { external: [], errors: [] }
  await page.route(/^https?:\/\//, (r) => {
    stats.external.push(r.request().url().slice(0, 100))
    return r.abort('failed')
  })
  page.on('pageerror', (e) => stats.errors.push(`pageerror: ${String(e.message).slice(0, 120)}`))
  page.on('console', (m) => {
    if (m.type() === 'error') stats.errors.push(`console.error: ${m.text().slice(0, 120)}`)
  })
  await page.goto(`file://${DIST}/${id}.html${state ? `#state=${encodeURIComponent(state)}` : ''}`, { waitUntil: 'load' })
  await page.waitForSelector('[data-ddmc-device]')
  await page.waitForTimeout(SETTLE_MS)
  return { page, stats }
}

function diff(before, after) {
  const changes = []
  for (const k of new Set([...Object.keys(before.regions), ...Object.keys(after.regions)])) {
    const a = before.regions[k] ?? ''
    const b = after.regions[k] ?? ''
    if (a === b) continue
    let i = 0
    while (i < a.length && a[i] === b[i]) i++
    const from = Math.max(0, i - 12)
    changes.push(`文字[${k}] 「${a.slice(from, i + 24)}」→「${b.slice(from, i + 24)}」`)
  }
  const ariaBefore = new Set(before.aria)
  const ariaAfter = new Set(after.aria)
  const ariaChanged = [...ariaAfter].filter((x) => !ariaBefore.has(x))
  if (ariaChanged.length) changes.push(`状态属性 ${ariaChanged.slice(0, 4).join('；')}${ariaChanged.length > 4 ? ` 等 ${ariaChanged.length} 处` : ''}`)
  if (before.forms.join() !== after.forms.join()) changes.push(`表单值 ${after.forms.filter((x, i) => x !== before.forms[i]).slice(0, 3).join('；')}`)
  if (before.scroll !== after.scroll) changes.push('滚动位置变化')
  if (before.url !== after.url) changes.push(`地址 ${after.url.replace(/^.*\//, '')}`)
  const domChanged = before.html !== after.html
  if (!changes.length && domChanged) changes.push('DOM 变化（文字与状态属性不变，如图标/样式切换）')
  const overlayOpened = after.overlays.filter((o) => !before.overlays.includes(o))
  const overlayClosed = before.overlays.filter((o) => !after.overlays.includes(o))
  return { changes, overlayOpened, overlayClosed, toast: after.toast, emptyBoth: before.emptyState && after.emptyState }
}

function classify(item, d, clickNote) {
  const nav = /^将跳转到 /.test(d.toast)
  const cats = []
  if (d.overlayOpened.length) cats.push('打开浮层')
  if (d.overlayClosed.length) cats.push('关闭浮层')
  if (nav) cats.push('跳转提示')
  const overlayOnlyChanges = d.overlayOpened.length || d.overlayClosed.length
  if (d.changes.length && !(overlayOnlyChanges && d.changes.every((c) => c.startsWith('DOM 变化') || c.startsWith('文字[template]')))) cats.push('状态变化')
  let fail = null
  if (clickNote === 'mask-offscreen') return { cat: '被模态浮层遮住（不在可视区，未点击）', fail: null }
  // 注意（整体评审 Minor-12）：这一支对任何结果都不判失败。成立的前提是这些元素在「没有模态浮层的状态」里已经逐个点过；
  // 复用本脚本时，如果某个元素只在带模态浮层的状态里出现，它在这里得不到检验，要另加状态或改判定
  if (clickNote === 'mask') return { cat: `被模态浮层遮住（点到浮层面板或遮罩：${cats.join('+') || '无变化'}）`, fail: null }
  if (item.disabled) {
    if (cats.length) fail = `禁用元素点击后仍有变化：${cats.join('、')}`
    return { cat: '不可交互（禁用）', fail }
  }
  if (clickNote === 'forced') return { cat: cats.join('+') || '无变化', fail: '真实鼠标点击失败（被别的元素挡住或不可点），只能用 force 点到' }
  if (!cats.length && !d.toast && item.selectedBefore) return { cat: '已选中项（再次点击保持不变）', fail: null }
  // 整体评审 I-1：Tab（role=tab）点了只换选中态、页面内容没变（各楼层文字、表单、滚动、地址都不变，也没有跳转提示或浮层）——
  // 界面宣称「已经切过去了」，实际什么都没发生，与只弹 toast 同类，判失败（原来这种记录归为「状态变化」通过，一级页 TabBar 因此漏过）
  // 例外：点之前与点之后楼层都处在自己标出的空态（data-part="empty-state"）——空态下切分类，内容如实保持为空，单列归类、不判失败
  if (item.role === 'tab' && cats.length === 1 && cats[0] === '状态变化' && d.changes.every((c) => c.startsWith('状态属性') || c.startsWith('DOM 变化')) && d.emptyBoth) {
    return { cat: '空态内切换（内容本来就空）', fail: null }
  }
  if (item.role === 'tab' && cats.length === 1 && cats[0] === '状态变化' && d.changes.every((c) => c.startsWith('状态属性') || c.startsWith('DOM 变化'))) {
    return { cat: '只换选中态', fail: 'Tab 只换了选中态，页面内容没有变化，也没有跳转提示' }
  }
  if (!cats.length && d.toast) fail = `只弹 toast「${d.toast}」，没有别的变化`
  else if (!cats.length) fail = item.kind === 'pointer' ? '看起来可点（cursor: pointer）却没有任何变化' : '可交互元素点击后没有任何变化'
  return { cat: cats.join('+') || '无变化', fail }
}

/** 先把目标滚到可视区中间（在记录「点击前」快照之前做，滚动本身不算点击带来的变化） */
async function reveal(page, sel) {
  await page.locator(sel).first().evaluate((e) => e.scrollIntoView({ block: 'center', inline: 'center' }))
  await page.waitForTimeout(50)
}

async function clickOne(page, sel, underModal = false) {
  const loc = page.locator(sel).first()
  if (underModal) {
    // 模态浮层打开时浮层外的元素：用户的手指落在遮罩或浮层面板上（浮层骨架把遮罩也包在里面，脚本不区分两者）——
    // 元素中心在可视区里就在那里做一次真实的鼠标点击，记录结果；不在可视区（浮层打开时背后的内容区锁定滚动，滚不过来）就不点，如实记下
    const box = await loc.boundingBox()
    const x = box.x + box.width / 2
    const y = box.y + box.height / 2
    const vp = page.viewportSize()
    if (x < 0 || y < 0 || x >= vp.width || y >= vp.height) return 'mask-offscreen'
    await page.mouse.click(x, y)
    return 'mask'
  }
  try {
    await loc.click({ timeout: 2500 })
    return 'click'
  } catch (e) {
    await loc.click({ force: true, timeout: 2500 }).catch(() => {})
    return `force（真实点击失败：${String(e.message).split('\n')[0].slice(0, 90)}）`
  }
}

function record(prefix, item, d, how) {
  const { cat, fail } = classify(item, d, how.startsWith('mask') ? how : how.startsWith('force') ? 'forced' : 'click')
  byCategory.set(cat, (byCategory.get(cat) ?? 0) + 1)
  const detail = [
    d.changes.length ? d.changes.join('；') : '',
    d.overlayOpened.length ? `浮层「${d.overlayOpened.join(' / ')}」` : '',
    d.overlayClosed.length ? `关闭浮层「${d.overlayClosed.join(' / ').slice(0, 40)}」` : '',
    d.toast ? `toast「${d.toast}」` : '',
    how !== 'click' ? `点击方式：${how}` : '',
  ]
    .filter(Boolean)
    .join('｜')
  const line = `${fail ? 'FAIL' : 'ok  '} ${prefix} ${item.role}${item.kind === 'pointer' ? '(cursor:pointer)' : ''} 「${item.label}」 @${item.block} → ${cat}${detail ? `｜${detail}` : ''}${fail ? `｜失败原因：${fail}` : ''}`
  L(line)
  if (fail) {
    totals.fail++
    failures.push(line)
  }
}

async function focusRing(page) {
  // 记录未聚焦时的样式，再 Tab 一圈比较
  const MARK = 'data-ct-fid'
  await page.evaluate((attr) => {
    let n = 0
    const style = (el, pseudo) => {
      const s = getComputedStyle(el, pseudo)
      return [s.outlineStyle, s.outlineWidth, s.outlineColor, s.boxShadow, s.borderTopColor, s.borderBottomColor].join('|')
    }
    for (const el of document.querySelectorAll('*')) {
      el.setAttribute(attr, String(n++))
      el.__ct = [style(el), style(el, '::before'), style(el, '::after'), el.parentElement ? style(el.parentElement) : ''].join('#')
    }
  }, MARK)
  await page.evaluate(() => document.activeElement?.blur())
  let focused = 0
  const noRing = []
  const seen = new Set()
  for (let i = 0; i < 400; i++) {
    await page.keyboard.press('Tab')
    const f = await page.evaluate((attr) => {
      const e = document.activeElement
      if (!e || e === document.body) return null
      const dev = document.querySelector('[data-ddmc-device]')
      if (!dev.contains(e)) return { outside: true, key: e.getAttribute(attr) }
      const style = (el, pseudo) => {
        const s = getComputedStyle(el, pseudo)
        return [s.outlineStyle, s.outlineWidth, s.outlineColor, s.boxShadow, s.borderTopColor, s.borderBottomColor].join('|')
      }
      const now = [style(e), style(e, '::before'), style(e, '::after'), e.parentElement ? style(e.parentElement) : ''].join('#')
      const s = getComputedStyle(e)
      const outline = s.outlineStyle !== 'none' && Number.parseFloat(s.outlineWidth) > 0
      const label = (e.getAttribute('aria-label') || e.innerText || e.tagName).replace(/\s+/g, ' ').trim().slice(0, 24)
      return { key: e.getAttribute(attr), label, ring: outline || now !== e.__ct }
    }, MARK)
    if (!f) continue
    if (seen.has(f.key)) break
    seen.add(f.key)
    if (f.outside) continue
    focused++
    if (!f.ring) noRing.push(f.label)
  }
  return { focused, noRing }
}

L(`# 7 个导出页逐页点击记录（接手 T16 Step 2）`)
L(`# 检出：${ROOT}（提交 ${commit}）；生成：${new Date().toISOString()}`)
L(`# 视口 ${VIEWPORT.width}×${VIEWPORT.height}（layout.screen）；http(s) 请求一律拦截计数（断网）；每次点击前重新加载页面；点击后等 ${SETTLE_MS}ms`)
L(`# 页面：${PAGES.join('、')}（dist-html/index.html 是导出目录页，不在范围内）`)
L('')

for (const id of PAGES) {
  totals.pages++
  // 状态清单：从查看器的状态下拉读
  const probe = await open(id)
  const states = await probe.page.evaluate(() => [...document.querySelectorAll('select option')].map((o) => ({ value: o.value, label: o.textContent.trim() })))
  await probe.page.close()
  for (const st of states) {
    totals.states++
    const stateName = st.value || 'default'
    L(`== ${id} #state=${st.value || '（默认）'}（${st.label}）`)
    const { page, stats } = await open(id, st.value)
    const imgs = await page.evaluate(IN_PAGE.images)
    await page.locator('[data-ddmc-device]').screenshot({ path: join(SHOTS, `${id}--${stateName}.png`) })
    const items = await page.evaluate(IN_PAGE.mark, { attr: 'data-ct-id' })
    const ring = await focusRing(page)
    await page.close()
    totals.brokenImages += imgs.broken.length
    totals.focused += ring.focused
    totals.focusNoRing += ring.noRing.length
    L(`   图片 ${imgs.total} 张，坏图 ${imgs.broken.length}${imgs.broken.length ? `（${imgs.broken.join('、')}）` : ''}；键盘 Tab 一圈手机框内获得焦点 ${ring.focused} 个，没有可见焦点环 ${ring.noRing.length}${ring.noRing.length ? `（${ring.noRing.join('、')}）` : ''}`)
    L(`   候选元素 ${items.length} 个（交互元素 ${items.filter((x) => x.kind === 'interactive').length}、cursor:pointer 元素 ${items.filter((x) => x.kind === 'pointer').length}）；截图 shots/${id}--${stateName}.png`)
    const pageStats = { external: [...stats.external], errors: [...stats.errors] }
    for (const item of items) {
      totals.elements++
      const run = await open(id, st.value)
      await run.page.evaluate(IN_PAGE.mark, { attr: 'data-ct-id' })
      await reveal(run.page, `[data-ct-id="${item.id}"]`)
      const before = await run.page.evaluate(IN_PAGE.snapshot)
      const how = await clickOne(run.page, `[data-ct-id="${item.id}"]`, item.underModal)
      await run.page.waitForTimeout(SETTLE_MS)
      const after = await run.page.evaluate(IN_PAGE.snapshot)
      const d = diff(before, after)
      record(`[${id}/${stateName}#${item.id}]`, item, d, how)
      // 打开了浮层：对浮层里新出现的元素逐个点击（一层）
      if (d.overlayOpened.length && !item.disabled && !item.underModal) {
        const inner = await run.page.evaluate(IN_PAGE.mark, { attr: 'data-ct-oid', skipMarked: true })
        L(`     浮层里新出现的候选元素 ${inner.length} 个：`)
        for (const sub of inner) {
          totals.overlayElements++
          const r2 = await open(id, st.value)
          await r2.page.evaluate(IN_PAGE.mark, { attr: 'data-ct-id' })
          await reveal(r2.page, `[data-ct-id="${item.id}"]`)
          await clickOne(r2.page, `[data-ct-id="${item.id}"]`)
          await r2.page.waitForTimeout(SETTLE_MS)
          await r2.page.evaluate(IN_PAGE.mark, { attr: 'data-ct-oid', skipMarked: true })
          await reveal(r2.page, `[data-ct-oid="${sub.id}"]`)
          const b2 = await r2.page.evaluate(IN_PAGE.snapshot)
          const how2 = await clickOne(r2.page, `[data-ct-oid="${sub.id}"]`, sub.underModal)
          await r2.page.waitForTimeout(SETTLE_MS)
          const a2 = await r2.page.evaluate(IN_PAGE.snapshot)
          record(`  [${id}/${stateName}#${item.id}>${sub.id}]`, sub, diff(b2, a2), how2)
          pageStats.external.push(...r2.stats.external)
          pageStats.errors.push(...r2.stats.errors)
          await r2.page.close()
        }
      }
      pageStats.external.push(...run.stats.external)
      pageStats.errors.push(...run.stats.errors)
      await run.page.close()
    }
    totals.external += pageStats.external.length
    totals.pageErrors += pageStats.errors.length
    L(`   本状态外部请求 ${pageStats.external.length}${pageStats.external.length ? `（${[...new Set(pageStats.external)].slice(0, 5).join('、')}）` : ''}；页面错误 ${pageStats.errors.length}${pageStats.errors.length ? `（${[...new Set(pageStats.errors)].slice(0, 5).join('、')}）` : ''}`)
    L('')
  }
}
await browser.close()

L('## 汇总')
L(`页面 ${totals.pages}，状态 ${totals.states}，点击的候选元素 ${totals.elements}（另有浮层里的 ${totals.overlayElements}）`)
L(`归类：${[...byCategory].map(([k, v]) => `${k} ${v}`).join('、')}`)
L(`外部请求 ${totals.external}，坏图 ${totals.brokenImages}，页面错误 ${totals.pageErrors}，键盘焦点 ${totals.focused} 个中没有可见焦点环 ${totals.focusNoRing}`)
L(`FAIL ${totals.fail}`)
for (const f of failures) L(`  ${f}`)
const bad = totals.fail + totals.external + totals.brokenImages + totals.pageErrors + totals.focusNoRing
L(`结论：${bad === 0 ? '通过（失败 0，外部请求、坏图、页面错误、无焦点环均为 0）' : '不通过'}`)
writeFileSync(join(OUT, 'click-through.txt'), lines.join('\n') + '\n')
process.exit(bad === 0 ? 0 : 1)
