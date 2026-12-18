import { values } from '@ddmc-ds/tokens'
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { blocks, contracts, demoBlockContext, templateContracts } from '../../src/index.js'

// 触控热区守卫（阶段 4–5 修复波 Track 3，评审 C4 第 3 条 + CONVENTIONS §8）：
// 楼层里每一个可交互目标，只要它自己渲染出来的盒子在任一维度小于 `--size-touch-min`（44px），
// 就必须通过 `hit-area-*` 把命中盒扩到 44×44。
//
// 判定按 CONVENTIONS §8.2：**用 `document.elementFromPoint` 探针真实的命中元素**，不看
// `getBoundingClientRect()`（`::before` 是脱离文档流的生成内容，量不出探出去的热区）。探针同时暴露
// 两件事：热区被祖先裁掉了（§8.4）、热区落到了另一个元素上（§8.3 的"相邻目标不重叠"）。
//
// 期望命中盒的几何与 `packages/ui/src/styles.css` 的四个 `hit-area-*` 一一对应：
//   hit-area-min    四周对称扩展（尺寸 = `::before` 的计算宽高）
//   hit-area-min-y  纵向对称扩展，横向保持宿主自身宽度
//   hit-area-min-e  纵向对称扩展，横向左缘钉死在宿主左缘、往右扩
//   hit-area-min-s  纵向对称扩展，横向右缘钉死在宿主右缘、往左扩
// 没有挂任何工具类的元素，它的命中盒就是它自己的 border box（不探针：圆角控件的 border box 四角
// 本来就在圆角之外，拿四角去探针必然探到父元素，那是方法用错了，不是热区有问题）。
//
// 已知例外（WCAG 2.5.5 的 Inline 例外，以及"两侧都被相邻可交互目标/裁切祖先约束、扩不出 44px"
// 的场景）登记在 `TOUCH_EXCEPTIONS`：每条写明允许哪条轴不足 44px、约束来自哪里。CONVENTIONS §8.4
// 明确允许这种"具体案例具体判断"，对应楼层的 `rules.md` 里有更完整的说明。

const TEMPLATE_CONTRACT_NAMES = new Set(Object.values(templateContracts).map((t) => t.name))
const blockContracts = contracts.filter((c) => !TEMPLATE_CONTRACT_NAMES.has(c.name))

// 接手 T4（复验收 §4 次要-5、次要-6）：加 `[role="checkbox"]`——购物车的多选勾选要改成 checkbox 语义（接手 T7），
// 改完它们仍是这道探针要量的目标。
const INTERACTIVE_SELECTOR =
  'button, a[href], input, select, textarea, [role="radio"], [role="checkbox"], [role="tab"], [role="switch"], [role="button"], [tabindex]:not([tabindex="-1"])'

interface Exception {
  /** 命中盒的 aria-label / 文本里包含这个子串就认为命中该例外；`'*'` 表示该楼层里所有目标 */
  match: string
  /** 允许哪条轴不足 44px */
  axis?: 'width' | 'height' | 'both'
  /** 允许有几个探针落在别人身上（默认 0；用于"只被裁掉一角"的场景） */
  allowMisses?: number
  /** 约束来自哪里 */
  reason: string
}

const TOUCH_EXCEPTIONS: Record<string, Exception[]> = {
  SearchHeader: [
    {match:'返回',axis:'width',allowMisses:2,reason:'24px图标与相邻搜索页签/输入栏紧邻；38px导航行按已审核稿保留，纵向44px扩展被下方搜索/排序行裁去边角（§8.3/§8.4）'},
    {match:'搜商品',allowMisses:2,reason:'32px视觉页签置于38px导航行，44px热区下沿与紧接的搜索行冲突（§8.3/§8.4）'},
    {match:'购物车',allowMisses:2,reason:'24px图标置于38px搜索行，横向44px已扩展，纵向边角被相邻排序/输入行约束（§8.3）'},
    {match:'切换列表布局',allowMisses:2,reason:'24px图标置于38px搜索行，纵向扩展边角受相邻排序行约束（§8.3）'},
    {match:'清除搜索词',allowMisses:2,reason:'24px胶囊置于32px输入框，44px热区纵向下沿受紧接的排序行约束（§8.3）'},
    {match:'搜索关键词',axis:'width',reason:'发现页输入按内容宽展示酸奶及0添加，29px词宽不能横向挤占紧邻标签；纵向输入已扩到44px（Inline/§8.3）'},
    {match:'综合',allowMisses:4,reason:'原稿排序行36px，前后紧邻38px搜索行和图片快筛；44px热区上下边角会侵入相邻操作，视觉行保持已审核设计（§8.3）'},
    {match:'销量',allowMisses:4,reason:'原稿排序行36px，前后紧邻38px搜索行和图片快筛；44px热区上下边角会侵入相邻操作，视觉行保持已审核设计（§8.3）'},
    {match:'价格',allowMisses:4,reason:'原稿排序行36px，前后紧邻38px搜索行和图片快筛；44px热区上下边角会侵入相邻操作，视觉行保持已审核设计（§8.3）'},
  ],
  SearchContent: [{match:'酸奶',allowMisses:2,reason:'查询联想按稿42px行高连续排布，44px热区上下各1px与相邻查询冲突；横向铺满，保留原稿行高（§8.3）'}],
  CartItemGroup: [{match:'修改',axis:'width',reason:'compact 数字输入格宽32，两侧紧邻24px加减按钮，横向不能扩大而侵占相邻操作；纵向输入已扩到44px（CONVENTIONS §8.3）'}],
  // 锚点胶囊同一行、间距 9px，横向扩到 44px 会与相邻锚点重叠（§8.3），楼层 rules.md「触控热区」已写明用
  // hit-area-min-y 只加高、视觉宽可以小于 44px。真实商详页 `product.gallery` 是三个锚点（视频 / 图片 / 营养），
  // 未选中的锚点宽 22px，这里按文字逐个登记（补示例前只有「视频」一条，只覆盖到两个锚点的示例）
  ProductGallery: [
    { match: '视频', axis: 'width', reason: '同一行相邻锚点（gap 9px）之间横向扩不到 44px（§8.3）' },
    { match: '图片', axis: 'width', reason: '同一行相邻锚点（gap 9px）之间横向扩不到 44px（§8.3）' },
    { match: '营养', axis: 'width', reason: '同一行相邻锚点（gap 9px）之间横向扩不到 44px（§8.3）' },
  ],
  ProductSummary: [
    {
      match: '*',
      axis: 'height',
      reason: '规格胶囊在 overflow-x-auto 行里，腰封「有机汇」在 overflow-hidden 的 52px 腰封内且被上叠的信息卡盖住下沿，纵向都扩不到 44px（§8.4）。横向已超过 44px',
    },
  ],
  BottomActionBar: [
    {
      match: '收藏',
      axis: 'width',
      reason: '三个图标入口相邻（gap 18px）。购物车只往左扩、AI 助手只往右扩，中间的收藏横向两侧都被挡住，视觉 24×24，纵向已扩到 44（§8.3）',
    },
  ],
  ReviewArea: [
    { match: '*', axis: 'height', reason: '标题行下面是标签滚动行、标签行本身又被祖先 overflow-x-auto 纵向裁剪（§8.3/§8.4）' },
  ],
  HomeFeatures: [
    {
      match: '天天赢免单',
      axis: 'height',
      reason: '活动入口视觉高 18px，与下面的功能胶囊只隔 space.8，纵向扩展会压到相邻目标（§8.3）。横向 71px 已达标',
    },
  ],
  ProductWaterfall: [
    { match: '加入购物车', allowMisses: 1, reason: '商品卡的 overflow-hidden 会裁掉热区伸到卡片外的那一个角（§8.4），有效命中盒 ≈ 44×44 缺一角' },
  ],
  SupermarketFeed: [
    { match: '加入购物车', allowMisses: 1, reason: '同 ProductWaterfall：商品卡的 overflow-hidden 会裁掉热区伸到卡片外的那一个角（§8.4），有效命中盒 ≈ 44×44 缺一角' },
  ],
  CategoryHeader: [
    {
      match: '请输入商品名称',
      axis: 'height',
      reason: '搜索条视觉高 32px，与下面的分类行只隔 5px（ddds 分类页.tsx:261），纵向扩展的下沿会被分类行抢走（§8.3）。横向已超过 44px',
    },
  ],
  CategoryView: [
    {
      match: '全部',
      axis: 'both',
      reason: '三级胶囊行祖先 overflow-x-auto 会纵向裁剪，胶囊之间只隔 space.6（ddds 分类页.tsx:420），视觉约 38×22，两向都扩不到 44px（§8.3/§8.4）',
    },
    {
      match: '崇明好菜',
      axis: 'height',
      reason: '同上，胶囊视觉高 22px（ddds 分类页.tsx:431），横向已超过 44px',
    },
    {
      match: '绿叶蔬菜',
      axis: 'height',
      reason: '同上',
    },
    {
      match: '根茎菌菇',
      axis: 'height',
      reason: '同上',
    },
    {
      match: '综合',
      axis: 'width',
      reason: '排序文字间距 space.16，横向扩到 44px 会互相重叠。纵向已用 hit-area-min-y 扩到 44（§8.3）',
    },
    { match: '销量', axis: 'width', reason: '同上' },
    { match: '价格', axis: 'width', reason: '同上' },
  ],
  HomeHeader: [
    {
      match: '收货地址',
      allowMisses: 1,
      reason: '定位栏与下方搜索栏只隔 space.9，热区下沿有 1 个探针落在搜索按钮上（§8.3）',
    },
    {
      match: '消息',
      allowMisses: 3,
      reason: '消息图标贴在顶栏右上角，44px 热区有探针落在视口外（§8.4）',
    },
  ],
  ProfileHeader: [{ match: '设置', allowMisses: 2, reason: '设置与通知两个 22px 图标只隔 space.15（ddds 我的.tsx:228），中心距 37px，两个 44px 热区横向必然重叠，设置热区右侧 2 个探针落在通知按钮上（§8.3）' }],
  // 接手 T9：ProfileOrderBelt 重做后没有「全部订单」行（第 5 个入口「我的订单」与其它入口等分一行，探针全部命中），原例外删除；ProfileHeader 的原因按新布局改写
  // 接手 T12：CheckoutAddressDelivery 按 Figma 收货地址模块 25720:188907 重做后，原来的例外（未填地址时地址行与配送时段行热区重叠）删除——
  // 「未填地址」变体没有设计来源（Q7 取 C 删除），配送时段也移到了甬道商卡；现在的两个目标：「站点自提」页签（36 高，挂在不裁切的控件层上，
  // 热区向上下各伸出 4）、地址（40 高，hit-area-min-y），两者之间隔 12，热区不重叠，全部探针落在自身，不需要例外。
  // 同步 tools/governance/src/seeds-phase5.ts 的 TOUCH_TARGET_EXCEPTIONS 与治理项 rules.touchTargetExceptions（按授权重新入账）。
  //（下面空注释行占住原来例外的行数，不挪动本文件后面各行的行号——各 rules.md 按行号引用本文件）
  //
  //
  //
  //
  //
  // 接手 T11（Q3 订单部分）：OrderActionBar、OrderItemCorridor 按 Figma 节点重做后，全部目标的 5 个探针都落在自己身上，两条例外删除
  // （同步 tools/governance/src/seeds-phase5.ts 的 TOUCH_TARGET_EXCEPTIONS 与治理项 rules.touchTargetExceptions）。
  IngredientNutrition: [
    { match: '*', axis: 'both', reason: 'WCAG 2.5.5「Inline」例外：目标是配料表/营养成分表里的一段连续文本中的行内片段（含行内的放大镜图标），尺寸受行高约束。列表末尾的「营养特征说明」按钮不靠本条：已挂 hit-area-min 扩到 44×44，文件末尾单独钉住 5 个探针' },
  ],
}

const HIT_AREA_CLASSES = ['hit-area-min-y', 'hit-area-min-e', 'hit-area-min-s', 'hit-area-min']

function hitAreaClass(el: Element): string | undefined {
  const cls = el.getAttribute('class') ?? ''
  return HIT_AREA_CLASSES.find((name) => cls.includes(name))
}

function touchMin(): number {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--size-touch-min')
  const parsed = Number.parseFloat(raw)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 44
}

interface Box {
  left: number
  top: number
  right: number
  bottom: number
}

interface Measured {
  box: Box
  hitClass: string | undefined
  pseudoSize: string
  staticHost: boolean
  /** 需要探针吗（挂了工具类的才有探针意义） */
  probe: boolean
}

function parseCssTranslate(value: string): [number, number] {
  if (!value || value === 'none') return [0, 0]
  const parts = value.split(/\s+/).map((token) => Number.parseFloat(token))
  return [Number.isFinite(parts[0]) ? parts[0]! : 0, Number.isFinite(parts[1]) ? parts[1]! : 0]
}

/** 期望命中盒：按宿主实际挂的类 + `::before` 的计算宽高算出来（与 styles.css 的几何一致）。 */
function measure(el: Element): Measured {
  const rect = el.getBoundingClientRect()
  const hitClass = hitAreaClass(el)
  const before = getComputedStyle(el, '::before')
  const hasPseudo = before.content !== 'none' && before.content !== 'normal' && before.content !== ''
  const pseudoSize = `${Math.round(Number.parseFloat(before.width))}×${Math.round(Number.parseFloat(before.height))}`
  const staticHost = hitClass !== undefined && getComputedStyle(el).position === 'static'
  if (!hitClass || !hasPseudo) {
    const hitPart = el.querySelector<HTMLElement>('[data-part="coupon-scope-hit-label"]')
    if (hitPart) {
      const hRect = hitPart.getBoundingClientRect()
      return {
        box: { left: hRect.left, top: hRect.top, right: hRect.right, bottom: hRect.bottom },
        hitClass: 'data-part="coupon-scope-hit-label"',
        pseudoSize: `${Math.round(hRect.width)}×${Math.round(hRect.height)}`,
        staticHost,
        probe: true,
      }
    }
    return {
      box: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom },
      hitClass,
      pseudoSize: hasPseudo ? pseudoSize : '无',
      staticHost,
      probe: false,
    }
  }
  const w = Number.parseFloat(before.width)
  const h = Number.parseFloat(before.height)
  const [tx, ty] = parseCssTranslate(before.translate)
  const cx = rect.left + rect.width / 2
  const cy = rect.top + rect.height / 2
  if (hitClass === 'hit-area-min-y') {
    return { box: { left: rect.left + tx, top: cy + ty - h / 2, right: rect.right + tx, bottom: cy + ty + h / 2 }, hitClass, pseudoSize, staticHost, probe: true }
  }
  if (hitClass === 'hit-area-min-e') {
    return { box: { left: rect.left + tx, top: cy + ty - h / 2, right: rect.left + tx + w, bottom: cy + ty + h / 2 }, hitClass, pseudoSize, staticHost, probe: true }
  }
  if (hitClass === 'hit-area-min-s') {
    return { box: { left: rect.right + tx - w, top: cy + ty - h / 2, right: rect.right + tx, bottom: cy + ty + h / 2 }, hitClass, pseudoSize, staticHost, probe: true }
  }
  return { box: { left: cx + tx - w / 2, top: cy + ty - h / 2, right: cx + tx + w / 2, bottom: cy + ty + h / 2 }, hitClass, pseudoSize, staticHost, probe: true }
}

function probesOf(box: Box): Array<[number, number]> {
  const inset = 1
  const points: Array<[number, number]> = [
    [box.left + inset, box.top + inset],
    [box.right - inset, box.top + inset],
    [box.left + inset, box.bottom - inset],
    [box.right - inset, box.bottom - inset],
    [(box.left + box.right) / 2, (box.top + box.bottom) / 2],
  ]
  return points.filter((point): point is [number, number] => {
    const [x, y] = point
    return x >= 0 && y >= 0 && x <= window.innerWidth && y <= window.innerHeight
  })
}

/** 期望命中盒四角与中心的探针里，没落在宿主自己身上的那些（宿主没挂 hit-area-* 时不探针，两个都返回空）。
 * 落在页面背景（html/body）上不算被别人抢走：楼层是单独渲染的，热区探出楼层边界时外面就是空白页面，真实页面里那里会有
 * 别的内容，但不会有"另一个可交互目标"。接手 T4 修复轮 1 从主循环里抽出来，文件末尾钉住两处保证的用例也用它。 */
function missedProbes(el: Element, m: Measured): { probes: Array<[number, number]>; misses: Array<[number, number]> } {
  const probes = m.probe ? probesOf(m.box) : []
  const misses = probes.filter(([x, y]) => {
    const hit = document.elementFromPoint(x, y)
    if (hit === document.documentElement || hit === document.body) return false
    return !hit || !(el === hit || el.contains(hit))
  })
  return { probes, misses }
}

interface Offender {
  tag: string
  label: string
  rect: string
  hitClass: string
  pseudoSize: string
  short: string
  misses: number
  blockedBy: string
}

// 接手 T4（复验收 §4 次要-5）：原来只渲染第一个变体（`contract.variants?.[0]`），只在别的变体里出现的目标量不到——
// 当时 OrderActionBar 的「更多」只在 pending-sort/in-transit 变体出现（接手 T11 重做后变体是 pending-payment、delivering、delivering-add-items，「更多」在每个变体里都有），
// 视觉 28×16、热区 28×44 一直没被探针量过。现在每个变体一个 it()。
describe('楼层触控热区：每个可交互目标的真实命中盒都够大且真的可命中（C4 / CONVENTIONS §8，全部变体）', () => {
  it('每个楼层都声明了变体（没有变体这道探针就没有可渲染的 props）', () => {
    expect(blockContracts.filter((c) => (c.variants ?? []).length === 0).map((c) => c.name)).toEqual([])
  })

  for (const contract of blockContracts) {
    for (const variant of contract.variants ?? []) {
      it(`${contract.name}／${variant.name}：可交互目标的命中盒达标、探针真的落在自己身上，例外都有登记`, async () => {
        const block = blocks[contract.name]!
        const parsed = block.props.safeParse(variant.props ?? {})
        expect(parsed.success, `${contract.name} 变体 ${variant.name} 的 props 不过 schema`).toBe(true)
        if (!parsed.success) return

        // demoBlockContext 让每个事件都有绑定（控件因此都渲染成可交互形态），
        // 否则"没有回调就渲染成不可交互元素"的控件会被误判成"热区不够"。
        const screen = await render(block.render(parsed.data, demoBlockContext(`${contract.name}-${variant.name}-touch`)))
        const min = touchMin()
        const exceptions = TOUCH_EXCEPTIONS[contract.name] ?? []
        const offenders: Offender[] = []

        for (const el of screen.container.querySelectorAll(INTERACTIVE_SELECTOR)) {
          if (el.hasAttribute('disabled') || el.getAttribute('aria-hidden') === 'true') continue
          // 先把目标滚进视口再量、再探针：楼层动辄几百像素高，渲染在页面下方时四角会落在视口外，
          // `elementFromPoint` 对视口外的点返回 null，会被误判成"没命中自己"。
          el.scrollIntoView({ block: 'center', inline: 'nearest' })
          const rect = el.getBoundingClientRect()
          if (rect.width === 0 && rect.height === 0) continue
          const label = (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24)
          const m = measure(el)
          const width = m.box.right - m.box.left
          const height = m.box.bottom - m.box.top
          const matching = exceptions.filter((e) => e.match === '*' || label.includes(e.match))
          const allows = (axis: 'width' | 'height') => matching.some((e) => e.axis === axis || e.axis === 'both')
          const short: string[] = []
          if (width < min - 0.5 && !allows('width')) short.push(`宽 ${Math.round(width)}<${min}`)
          if (height < min - 0.5 && !allows('height')) short.push(`高 ${Math.round(height)}<${min}`)

          const { misses } = missedProbes(el, m)
          const allowedMisses = matching.reduce((max, e) => Math.max(max, e.allowMisses ?? 0), 0)
          if (!m.staticHost && short.length === 0 && misses.length <= allowedMisses) continue

          const blocked = misses.length > 0 ? document.elementFromPoint(misses[0]![0], misses[0]![1]) : null
          offenders.push({
            tag: el.tagName.toLowerCase(),
            label,
            rect: `${Math.round(rect.width)}×${Math.round(rect.height)}`,
            hitClass: m.hitClass ?? '无',
            pseudoSize: m.pseudoSize,
            short: m.staticHost ? '宿主不是定位元素（::before 的 100% 解析到了别的祖先）' : short.join('、'),
            misses: misses.length,
            blockedBy: blocked ? `<${blocked.tagName.toLowerCase()}>${(blocked.textContent ?? '').trim().slice(0, 12)}` : '',
          })
        }

        expect(
          offenders,
          `${contract.name}（变体 ${variant.name}）的可交互目标命中盒不达标：` +
            offenders
              .map(
                (o) =>
                  `<${o.tag}>「${o.label}」自身 ${o.rect}，${o.hitClass}（::before ${o.pseudoSize}）` +
                  (o.short ? `，${o.short}` : '') +
                  (o.misses > 0 ? `，${o.misses}/5 个探针没落在自己身上（那里是 ${o.blockedBy}）` : ''),
              )
              .join(' | '),
        ).toEqual([])
      })
    }
  }
})

// 接手 T4 修复轮 1（评审 M-4）起，下面几条把 rules.md 写的保证钉住：这些目标挂着 hit-area-*，5 个探针都在视口内，而且一个都不落在别处。
// 原来钉的理由是例外按楼层生效、会顺带放宽别的目标；CheckoutAddressDelivery（接手 T12）与 OrderActionBar（接手 T11）的例外都已删除，
// 这两个楼层的全部目标本来就由上面的主循环按 0 个落在别处检查，这里继续单独钉住地址行与「更多」。
// 视口取参考机型（layout.screen），与 rules.md 里写的实测一致。
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }

describe('例外放宽不到的目标：5 个探针都落在自己身上（接手 T4 修复轮 1）', () => {
  async function missesOf(block: string, variant: string, name: string): Promise<Array<[number, number]>> {
    await page.viewport(DEVICE.width, DEVICE.height)
    const contract = blockContracts.find((c) => c.name === block)!
    const props = blocks[block]!.props.parse(contract.variants!.find((v) => v.name === variant)!.props)
    const screen = await render(blocks[block]!.render(props, demoBlockContext(`${block}-${variant}-pinned`)))
    const el = screen.getByRole('button', { name }).element()
    el.scrollIntoView({ block: 'center', inline: 'nearest' })
    const m = measure(el)
    expect(m.probe, `前提：「${name}」挂了 hit-area-*，探针才有意义`).toBe(true)
    const { probes, misses } = missedProbes(el, m)
    expect(probes.length, '前提：5 个探针都在视口内').toBe(5)
    return misses
  }

  it('CheckoutAddressDelivery／default：地址行（hit-area-min-y）的探针没有一个落在别处（接手 T12 重做后楼层已没有触控例外）', async () => {
    expect(await missesOf('CheckoutAddressDelivery', 'default', '选择收货地址')).toEqual([])
  })

  // 接手 T11：OrderActionBar 的例外已删除，全部目标本来就由上面的主循环按 0 个落在别处检查；这里继续钉住「更多」（帧里只有 28×16 的文字，§5 第 1 条）
  for (const variant of ['pending-payment', 'delivering']) {
    it(`OrderActionBar／${variant}：「更多」（hit-area-min，44×44）的探针没有一个落在别处`, async () => {
      expect(await missesOf('OrderActionBar', variant, '更多')).toEqual([])
    })
  }

  // 接手整修 A（T15b 第 3 项）：IngredientNutrition 的整楼层例外 '*' 是给配料表里的行内片段（WCAG 2.5.5 Inline）的，
  // 跟在营养特征列表后面的「营养特征说明」按钮（16×16）不是行内文本，不该靠它放行：按 G8 扩到 44×44，单独钉住
  it('IngredientNutrition／default：「营养特征说明」（hit-area-min）命中盒 ≥ 44×44，探针没有一个落在别处', async () => {
    expect(await missesOf('IngredientNutrition', 'default', '营养特征说明')).toEqual([])
    const el = document.querySelector('[aria-label="营养特征说明"]')!
    const m = measure(el)
    expect(m.box.right - m.box.left, '命中盒宽').toBeGreaterThanOrEqual(touchMin() - 0.5)
    expect(m.box.bottom - m.box.top, '命中盒高').toBeGreaterThanOrEqual(touchMin() - 0.5)
  })
})
