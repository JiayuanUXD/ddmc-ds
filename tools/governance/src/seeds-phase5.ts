// 阶段 5 的固定项（接手 T3，2026-09-30）。两类：
//
// 1. 设计负责人 2026-09-30 的决定 D-1…D-7：D-1…D-6 原文在复验收报告 §1.1，D-7 由主会话转达（docs/handoff/STATUS.md 当日
//    进展记录）。seed 之后用 `pnpm governance resolve <id> --phase 5 --status accepted --by 设计负责人 --note …` 入账。
// 2. 接手计划（docs/superpowers/plans/2026-09-30-phase4-5-takeover.md）「待设计负责人决定」一节由 T3 登记的 Q1、Q3、Q4、Q5，
//    说明按 P7 写现状、选项、建议、决定前的做法。设计负责人同日授权主会话「按推荐方案执行，无需拍板」：Q1、Q3、Q4 按推荐项用
//    `--by "Claude Code（设计负责人授权）"` 入账，note 写所取的选项。Q5 的推荐做法（A：把阶段 2 的例外改成 modified）执行前在
//    内存里模拟，会让覆盖率由 99.5% 降到 99.4%（与 D-4 冲突），T3 没有执行、登记为待确认项（本项 summary 写的是当时的现状）；
//    主会话随后依据同一授权裁定取 A′，修复轮 1 用 CLI 入账：exception.insufficient-attribution-evidence（阶段 2）整条例外仍为
//    accepted、只把决定人改标为授权值，note 写明 #FFFFFF@0.5 已由 product-card.out-of-stock-mask 变量化、取值清单 CLI 改不了
//    所以仍含该值（路线图「未闭环」）；rules.p3r9Residual 的 note 指向这条决定。覆盖率仍是 99.5%（1810/1819）。
//    Q2（rules.referenceDeviceCoverage）只在参考机型改为 390 后覆盖率变化时登记——接手 T2 实测不变，不登记。
//    Q6–Q10 由后续任务按 P7 追加（接手 T11 登记 Q6 rules.orderBlocksRulesDraft，待确认，由主会话在 T11 评审通过后按授权入账）。带「Claude Code（设计负责人授权）」的决定由 test/authorized-decisions.test.ts 钉住名单。
//
// 已经决定的项，重新 seed 时 mergeItems 只看 digest。rules.touchTargetExceptions 与 component.profileMemberStatesWithoutSource
// 的内容会被后续任务改动（T4/T11 改触控例外，T9 补全无来源会员态），所以带 detail 与按 detail 算的 digest：改了 detail 再 seed，
// 这一项会回到待确认列表，由改动它的任务重新提请（或按授权重新入账），不会停在决定时的旧内容上；改了却没 seed，
// tools/governance/test/repo-drift.test.ts 会报摘要漂移。触控例外与测试原文逐条一致由 test/seeds-phase5.test.ts 核对。
import { computeItemDigest } from './digest.js'
import type { PendingItem } from './pending.js'

const REACCEPTANCE = 'docs/superpowers/reports/2026-09-30-phase4-5-reacceptance.md'
const T02_README = 'docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t02-device/README.md'

/** packages/blocks/test/browser/touch-targets.test.tsx 的 TOUCH_EXCEPTIONS，逐条照抄（楼层、命中文本、放宽的轴或允许落在
 * 别处的探针数、原因）；note 是接手任务的注（注文自己写明是哪个任务，接手 T9 起不再固定写「接手 T3 注」），origin 写「哪个接手任务新增的」（没有 origin 的是修复波代为登记的），两者都不是测试原文。
 * 接手 T4：OrderActionBar 那条的原因按实情改写（T3 的注因此去掉，内容已写进原因）；探针遍历全部变体后新增 CheckoutAddressDelivery 一条。
 * 接手 T11：OrderActionBar、OrderItemCorridor 按 Figma 节点重做后探针全部落在自身，两条删除（变化写在本项 summary 与 resolve 的 note 里）。
 * 接手 T12：CheckoutAddressDelivery 按 Figma 收货地址模块 25720:188907 重做后探针全部落在自身，接手 T4 新增的那一条删除。 */
export const TOUCH_TARGET_EXCEPTIONS: ReadonlyArray<{
  block: string
  match: string
  axis?: 'width' | 'height' | 'both'
  allowMisses?: number
  reason: string
  note?: string
  origin?: string
}> = [
  {block:'SearchHeader',match:'返回',axis:'width',allowMisses:2,reason:'24px图标与相邻搜索页签/输入栏紧邻；38px导航行按已审核稿保留，纵向44px扩展被下方搜索/排序行裁去边角（§8.3/§8.4）',origin:'搜索组件核对'},
  {block:'SearchHeader',match:'搜商品',allowMisses:2,reason:'32px视觉页签置于38px导航行，44px热区下沿与紧接的搜索行冲突（§8.3/§8.4）',origin:'搜索组件核对'},
  {block:'SearchHeader',match:'购物车',allowMisses:2,reason:'24px图标置于38px搜索行，横向44px已扩展，纵向边角被相邻排序/输入行约束（§8.3）',origin:'搜索组件核对'},
  {block:'SearchHeader',match:'切换列表布局',allowMisses:2,reason:'24px图标置于38px搜索行，纵向扩展边角受相邻排序行约束（§8.3）',origin:'搜索组件核对'},
  {block:'SearchHeader',match:'清除搜索词',allowMisses:2,reason:'24px胶囊置于32px输入框，44px热区纵向下沿受紧接的排序行约束（§8.3）',origin:'搜索组件核对'},
  {block:'SearchHeader',match:'搜索关键词',axis:'width',reason:'发现页输入按内容宽展示酸奶及0添加，29px词宽不能横向挤占紧邻标签；纵向输入已扩到44px（Inline/§8.3）',origin:'搜索组件核对'},
  {block:'SearchHeader',match:'综合',allowMisses:4,reason:'原稿排序行36px，前后紧邻38px搜索行和图片快筛；44px热区上下边角会侵入相邻操作，视觉行保持已审核设计（§8.3）',origin:'搜索组件核对'},
  {block:'SearchHeader',match:'销量',allowMisses:4,reason:'原稿排序行36px，前后紧邻38px搜索行和图片快筛；44px热区上下边角会侵入相邻操作，视觉行保持已审核设计（§8.3）',origin:'搜索组件核对'},
  {block:'SearchHeader',match:'价格',allowMisses:4,reason:'原稿排序行36px，前后紧邻38px搜索行和图片快筛；44px热区上下边角会侵入相邻操作，视觉行保持已审核设计（§8.3）',origin:'搜索组件核对'},
  {block:'SearchContent',match:'酸奶',allowMisses:2,reason:'查询联想按稿42px行高连续排布，44px热区上下各1px与相邻查询冲突；横向铺满，保留原稿行高（§8.3）',origin:'搜索组件核对'},
  {block:'CartItemGroup',match:'修改',axis:'width',reason:'compact 数字输入格宽32，两侧紧邻24px加减按钮，横向不能扩大而侵占相邻操作；纵向输入已扩到44px（CONVENTIONS §8.3）',origin:'购物车新组件核对'},
  { block: 'ProductGallery', match: '视频', axis: 'width', reason: '同一行相邻锚点（gap 9px）之间横向扩不到 44px（§8.3）' },
  { block: 'ProductGallery', match: '图片', axis: 'width', reason: '同一行相邻锚点（gap 9px）之间横向扩不到 44px（§8.3）' },
  { block: 'ProductGallery', match: '营养', axis: 'width', reason: '同一行相邻锚点（gap 9px）之间横向扩不到 44px（§8.3）' },
  {
    block: 'ProductSummary',
    match: '*',
    axis: 'height',
    reason: '规格胶囊在 overflow-x-auto 行里，腰封「有机汇」在 overflow-hidden 的 52px 腰封内且被上叠的信息卡盖住下沿，纵向都扩不到 44px（§8.4）。横向已超过 44px',
  },
  {
    block: 'BottomActionBar',
    match: '收藏',
    axis: 'width',
    reason: '三个图标入口相邻（gap 18px）。购物车只往左扩、AI 助手只往右扩，中间的收藏横向两侧都被挡住，视觉 24×24，纵向已扩到 44（§8.3）',
  },
  { block: 'ReviewArea', match: '*', axis: 'height', reason: '标题行下面是标签滚动行、标签行本身又被祖先 overflow-x-auto 纵向裁剪（§8.3/§8.4）' },
  {
    block: 'HomeFeatures',
    match: '天天赢免单',
    axis: 'height',
    reason: '活动入口视觉高 18px，与下面的功能胶囊只隔 space.8，纵向扩展会压到相邻目标（§8.3）。横向 71px 已达标',
  },
  { block: 'ProductWaterfall', match: '加入购物车', allowMisses: 1, reason: '商品卡的 overflow-hidden 会裁掉热区伸到卡片外的那一个角（§8.4），有效命中盒 ≈ 44×44 缺一角' },
  { block: 'SupermarketFeed', match: '加入购物车', allowMisses: 1, reason: '同 ProductWaterfall：商品卡的 overflow-hidden 会裁掉热区伸到卡片外的那一个角（§8.4），有效命中盒 ≈ 44×44 缺一角', origin: '叮咚超市页' },
  {
    block: 'CategoryHeader',
    match: '请输入商品名称',
    axis: 'height',
    reason: '搜索条视觉高 32px，与下面的分类行只隔 5px（ddds 分类页.tsx:261），纵向扩展的下沿会被分类行抢走（§8.3）。横向已超过 44px',
    note: '接手整修 A 按 ddds 分类页.tsx:261 把搜索区上下内边距由 2 改为 5 后改写原因（原文：与下面的分类行紧邻）',
  },
  {
    block: 'CategoryView',
    match: '全部',
    axis: 'both',
    reason: '三级胶囊行祖先 overflow-x-auto 会纵向裁剪，胶囊之间只隔 space.6（ddds 分类页.tsx:420），视觉约 38×22，两向都扩不到 44px（§8.3/§8.4）',
    note: '接手整修 A 按 ddds 分类页.tsx 还原三级标签（高 22、间距 6）后改写原因里的数字（原文：胶囊之间只隔 space.2，视觉约 38×24）',
  },
  { block: 'CategoryView', match: '崇明好菜', axis: 'height', reason: '同上，胶囊视觉高 22px（ddds 分类页.tsx:431），横向已超过 44px', note: '接手整修 A 改写数字（原文：胶囊视觉高 24px）' },
  { block: 'CategoryView', match: '绿叶蔬菜', axis: 'height', reason: '同上' },
  { block: 'CategoryView', match: '根茎菌菇', axis: 'height', reason: '同上' },
  { block: 'CategoryView', match: '综合', axis: 'width', reason: '排序文字间距 space.16，横向扩到 44px 会互相重叠。纵向已用 hit-area-min-y 扩到 44（§8.3）' },
  { block: 'CategoryView', match: '销量', axis: 'width', reason: '同上' },
  { block: 'CategoryView', match: '价格', axis: 'width', reason: '同上' },
  { block: 'HomeHeader', match: '收货地址', allowMisses: 1, reason: '定位栏与下方搜索栏只隔 space.9，热区下沿有 1 个探针落在搜索按钮上（§8.3）' },
  { block: 'HomeHeader', match: '消息', allowMisses: 3, reason: '消息图标贴在顶栏右上角，44px 热区有探针落在视口外（§8.4）' },
  {
    block: 'ProfileHeader',
    match: '设置',
    allowMisses: 2,
    reason: '设置与通知两个 22px 图标只隔 space.15（ddds 我的.tsx:228），中心距 37px，两个 44px 热区横向必然重叠，设置热区右侧 2 个探针落在通知按钮上（§8.3）',
    note: '接手 T9 按 ddds 重做「我的」页后按新布局改写原因（原因原文：设置图标贴着头像行的上沿，热区上沿落在同层容器上，有效命中盒 ≈ 44×36）；同时删除 ProfileOrderBelt「全部订单」一条——重做后没有这个目标',
  },
  {
    block: 'IngredientNutrition',
    match: '*',
    axis: 'both',
    reason: 'WCAG 2.5.5「Inline」例外：目标是配料表/营养成分表里的一段连续文本中的行内片段（含行内的放大镜图标），尺寸受行高约束。列表末尾的「营养特征说明」按钮不靠本条：已挂 hit-area-min 扩到 44×44，文件末尾单独钉住 5 个探针',
    note: '接手整修 A（G8）：「营养特征说明」按钮 16×16 原来靠这条整楼层例外放行、理由不贴切（接手 T4 复审 Minor-2 停放项），改为挂 hit-area-min 扩到 44×44 并单独钉住，本条原因补一句写明它不再靠本条',
  },
]

const AXIS_ZH = { width: '宽可以不足 44px', height: '高可以不足 44px', both: '宽、高都可以不足 44px' } as const

function touchExceptionLine(e: (typeof TOUCH_TARGET_EXCEPTIONS)[number]): string {
  const target = e.match === '*' ? '全部目标' : `「${e.match}」`
  const allowance = [e.axis ? AXIS_ZH[e.axis] : '', e.allowMisses ? `允许 ${e.allowMisses} 个探针落在别的元素上` : ''].filter(Boolean).join('，')
  return `${e.block} ${target}（${allowance}）：${e.reason}${e.note ? `〔注：${e.note}〕` : ''}${e.origin ? `〔${e.origin} 新增〕` : ''}`
}

/** 两个订单楼层：它们的例外由接手 T11 按 Figma 重做后重新评估（Q3） */
const ORDER_BLOCKS = new Set(['OrderActionBar', 'OrderItemCorridor'])
const touchLines = TOUCH_TARGET_EXCEPTIONS.map(touchExceptionLine)
const touchBlockCount = new Set(TOUCH_TARGET_EXCEPTIONS.map((e) => e.block)).size
const touchDetail = touchLines.join('\n')
/** 修复波代为登记的（没有 origin）与接手任务新增的 */
const fixWaveTouch = TOUCH_TARGET_EXCEPTIONS.filter((e) => !e.origin)
const fixWaveTouchBlocks = new Set(fixWaveTouch.map((e) => e.block))
const addedTouch = TOUCH_TARGET_EXCEPTIONS.filter((e) => e.origin)
const nonOrderFixWaveBlockCount = [...fixWaveTouchBlocks].filter((b) => !ORDER_BLOCKS.has(b)).length

/** 「我的」页没有设计来源的会员态与黑金卡取值（接手 T9 补全其它无来源状态） */
const profileNoSourceDetail = [
  '已按 Q4 A 删除（设计负责人授权按推荐执行，接手 T9）：ddds src/dev/pages/我的.tsx 只有过期会员态（文件第 2 行注释），以下状态、变体与变量在 ddds 全仓库没有来源（grep -rn 黑金 ~/App/ddds/src 为空），一并删除：',
  '变体 black-gold「黑金会员」（profile-header.contract.ts 原第 75 行起，示例 profile-header.demos.tsx 原第 46 行起，实现按 isBlackGold 切换）',
  '变体 regular「普通用户开卡引导」（原契约 :62 起、示例原 :27 起）与页面状态 regular「非会员态」（content/pages/profile/page.json 原 states.regular，mock profile.headerRegular）',
  '「有效绿卡」写法：原 default 变体「绿卡会员 · 尊享8大特权 / 2026-12-31 到期 / 立即续费」与页面 mock profile.header 同样的内容，连同参数 memberType（regular | green-card | black-gold）、memberTitle、memberExpire',
  '设计变量 profile-header.black-gold-bg（#262320 → #181614 渐变）、profile-header.black-gold-text（{color.member-gold.200}）、profile-header.black-gold-tag-bg（#1E1C1A）：阶段 4–5 新增、provisional，删除前 grep 全仓库只有 ProfileHeader 自己用到',
  '删除后 ProfileHeader 只剩 ddds 的过期会员态（契约 default 一个变体，没有状态开关），按 ddds 我的.tsx:179-370 还原；「我的」页的命名状态改为 ddds 能推出的「订单入口无角标」（我的.tsx:416 的角标条件）'].join('\n')

/** Q7（提单页部分，接手 T12 登记；订单详情部分由接手 T13 补全）：帧里推不出来、已从 page.json 删除的状态与不绑定的控件，逐条列出 */
/** Q9（接手 T13 登记）：帧里的防疫时期文案，逐处列出与处理 */
const epidemicDetail = [
  '小哥面板（组件 10204:53878）的「安心配送」头部 I25708:176004;10204:53704（「骑手每日进行防疫检测」）与检测标签行 I25708:176004;10204:53736（体温正常/核酸阴性/疫苗已接种/抗原阴性）在帧实例里本来就是 visible=false：按 P8 不还原；OrderRiderPanel 保留为可选参数 safetyNote、checkTags（不传不渲染），示例与 mock 都不传',
  '订单操作的说明 I25708:176003;10204:23446「因特殊时期配送量大，暂时取消超时补偿，敬请谅解」在帧里可见：OrderActionBar 保留可选参数 statusNote，订单详情页 mock 不传（「超时补偿」入口保留）；OrderActionBar 自己的示例沿用 T11 的帧原文（不是页面 mock）',
  '提单页通知条 I25720:188906;4566:38521「疫情期间订单激增…」在帧里可见：接手 T12 已用同一文字层的层名「开启消息通知，及时获取订单配送信息」替代；订单详情的通知条 I25708:176002;4566:38493 本来就是这句中性文案，照帧',
].join('\n')

/** Q8（接手 T13 登记）：已按 A 删除的 OrderTimeline 涉及的文件与引用 */
const orderTimelineDetail = [
  '已按 Q8 A 删除（设计负责人授权按推荐执行，接手 T13）：packages/blocks/src/order-timeline/ 下的契约 order-timeline.contract.ts、实现 index.tsx、示例 order-timeline.demos.tsx、rules.md',
  '注册：packages/blocks/src/contracts.ts、packages/blocks/src/index.ts（楼层、示例、导出）；截图基准 order-timeline-delivering / order-timeline-completed（packages/blocks/test/browser/__screenshots__/blocks.test.tsx/）',
  '测试：event-payloads.test.tsx 的 COVERED_BLOCKS 与两条用例（contactRider、statusDetailPress）、blocks.test.tsx 的 BLOCK_NAMES、node-safe-contracts.test.ts 的名单、apps/export/test/export.test.ts 的订单详情核心楼层（改查 OrderRiderPanel）；README.md 楼层清单',
  '页面：content/pages/order-detail/page.json 的 orderTimeline 楼层与 mock order-detail.timeline；OrderTimeline 没有组件值（packages/tokens/src/component 里没有 order-timeline 组），没有触控例外',
].join('\n')

const orderPagesStatesDetail = [
  '提单页（content/pages/checkout，帧 AJikPirZmrpaP59L6Gqhnn 25720:188895，只有一个默认态）：',
  '删除页面状态 no-address「未选收货地址」（原 states.no-address，mock checkout.addressEmpty）与 CheckoutAddressDelivery 的 empty-address 变体：帧里只有已选地址的收货地址模块 25720:188907，「地址」组件 21814:31524 没有未选地址的变体',
  '「站点自提」页签（25720:188915/188916）：帧里只有未选中的页签，没有站点自提的内容设计——页签照帧渲染，pickupTabPress 不绑定（渲染成不可交互）',
  '收货备注行（25720:188924）、价格明细各行（25720:188951 配送费、25720:188974 包装费、25720:188999 优惠券）右侧的箭头、绿卡会员与价格明细的问号（25720:188947、25720:188958）：帧里没有去向设计，不做成控件',
  '绿卡会员取消勾选、余额关闭之后的金额：帧里没有对应的数字（小计、待支付、已优惠在帧里本来就互相对不上：小计 ¥17、待支付 ¥88、已优惠 ¥4 / ¥10.01），勾选与开关只改页面变量 greenCardChecked、useBalance，金额保持帧里的原文，不推算',
  '帧里隐藏的「距离较远」行（25720:188918）、「免基础配送费」金色标签（25720:188961）、「本月还可免基础配送费5次」（25720:188970）按 P8 不还原；占位文字「请改为线上真实文案」（25720:188986）不进 mock',
  // 接手 T13：订单详情部分
  '订单详情（content/pages/order-detail，帧 AJikPirZmrpaP59L6Gqhnn 25708:175995「订单详情_配送中」只有一份；「订单操作」10204:23480 是单个组件、不是组件集，有出处的只有待支付（组件母版默认）与配送中（帧实例 25708:176003）两份）：',
  '保留命名状态 pendingPayment「待支付」（原 pending-pay 改名）：操作栏换成组件母版默认（标题「逾期未支付订单将自动取消」、提示条、「分享」「修改订单信息」「去支付02:03」）；状态行文案改为「待支付」（由母版的「去支付」按钮推出，帧里没有待支付的状态行）；小哥面板 25708:176004 用页面变量 riderVisible 隐藏（待支付时还没有骑手配送，与面板明显矛盾）',
  '删除的状态：「已送达」（原 mock actionBarDelivered，原 OrderTimeline 的 completed 变体；接手 T11 已从 OrderActionBar 契约删除）、「待分拣」、「已取消」——10204:23480 没有对应的变体，也没有帧；页面因此不会再出现「已送达」配「催单」',
  '默认态的「催单」只在配送中出现（帧实例第三个按钮 I25708:176003;10204:23454）；时间轴已随 OrderTimeline 删除（Q8），mock 的预计送达（状态标题「预计16:30前」）与预约时间（16:00-16:30）改成自洽的值；商品金额、费用与实付按整数分重算',
  '不绑定的控件（帧里没有去向设计，渲染成不可交互）：「更多」（10204:23448，没有菜单）、「分享」「催单」「修改订单信息」、「超时补偿」（10204:23442）、通知条「去开启」（I25708:176002;4566:38494）、鱼塘（25708:176008）、广告位（25708:176020）、「还有1种商品」（25708:176028）、标题栏客服（25708:176044）',
  '有真实动作的绑定：「详细信息」→ 打开 orderTracking 占位浮层；「在线联系」「拨打电话」→ 打开 riderContact 占位浮层（D-6）；「再来一单」→ navigate cart；「加购物车」→ navigate cart（接手 T16 改：原来 increment 页面变量 cartCount + toast「已加入购物车」，帧里没有显示购物车计数的位置，导出页点了看不到任何变化，逐页点击判为「只弹 toast」；改成与「再来一单」一样的跳转提示，删除没有读者的 cartCount，待设计负责人认可，见最终验收记录 §8）；商品图 → navigate product-detail；返回 → navigate profile；通知条关闭 → set noticeVisible；待支付态「去支付」→ navigate「收银台」（帧里没有收银台设计，导出页如实显示「将跳转到 收银台」；页面引擎的 setState 回不到没有名字的默认态，所以没有按计划写成 setState 到配送中）',
  '帧里可见、本任务没有还原：标题栏右侧红包 25708:176045（切图带投影、导出边界 42×46 超出 30×30 的框，也没有去向；ui NavBar 本任务只加客服图标）；Top Navigation 25708:176036 无填充 + 背景模糊 20，页面用 SecondaryTemplate standard（白底标题栏）；帧里没有 Home Indicator，骨架照常画出',
].join('\n')

export const PHASE_5: PendingItem[] = [
  // ── 设计负责人 2026-09-30 的决定 D-1…D-7 ──────────────────────────────────────────
  {
    id: 'rules.llmProvider',
    phase: 5,
    kind: 'rule',
    title: 'AI 生成接入的大模型与密钥方式（D-1）',
    summary:
      '设计负责人 2026-09-30 决定（复验收报告 §1.1 D-1，原文）：大模型接入 DeepSeek。对下一步的影响：密钥只从环境变量或 .env.local 读取' +
      '（如 DEEPSEEK_API_KEY），不提交、不打印；模型名做成配置项，不写死默认值；不再因为环境里有其它厂商的密钥就自动启用（§4 次要-4）。' +
      '接入后按评审 C1 完成标准做 3 条非关键词描述的真实生成，把命令输出入档。',
    ref: REACCEPTANCE,
  },
  {
    id: 'rules.orderPagesDesignSource',
    phase: 5,
    kind: 'rule',
    title: '提单、订单详情页的设计来源（D-2）',
    summary:
      '设计负责人 2026-09-30 决定（复验收报告 §1.1 D-2，原文）：采用修复波选用的两个 Figma 帧作为设计来源：提单页 25720:188895、' +
      '订单详情_配送中 25708:175995。对下一步的影响：两页按帧补齐结构（§4 重要-4）；' +
      '做不到的模块在 rules.md 和记录里写明「暂不做」与原因。三个订单楼层按节点还原（§4 重要-2、重要-3）。',
    ref: REACCEPTANCE,
  },
  {
    id: 'rules.delegatedAuthority',
    phase: 5,
    kind: 'rule',
    title: '交接 §1.3 代为决策授权（D-3）',
    summary:
      '设计负责人 2026-09-30 决定（复验收报告 §1.1 D-3，原文）：交接 §1.3 的代为决策授权不延续。对下一步的影响：修复波里代为做出的决定' +
      '（导出预算上调、14 个楼层的触控例外、8 个占位浮层、自行宣布 D-2 解除、大模型默认值）逐条提请设计负责人；今后需要决定的事项只登记' +
      '待确认项，不代为决定。',
    ref: REACCEPTANCE,
  },
  {
    id: 'rules.coverageAcceptance',
    phase: 5,
    kind: 'rule',
    title: '覆盖率 99.5%（D-4）',
    summary:
      '设计负责人 2026-09-30 决定（复验收报告 §1.1 D-4，原文）：接受覆盖率 99.5%。对下一步的影响：只需按 §4 重要-7 改正记录 §5.8 写错的原因；' +
      '不合并 wonderful-dijkstra 分支上的两条例外。真实原因（接手 T1 已据此更正修复波记录 §5.8）：阶段 3 也用 proxy-5 普查（99.7%，1813/1819），' +
      '两次分母都是 1819；98239ec（标题栏角标改用 Badge）、98a28c1（促销栏两个艺术字变量加弃用指向）之后 51b8613 重算，' +
      'PingFang SC|600|9|10|0、PingFang SC|900|11|11|-0.5、PingFang SC|900|12|12|0.3 三次取值失去精确匹配，1813→1810（P3-R8、P3-R13 两处视觉归一化）。',
    ref: REACCEPTANCE,
  },
  {
    id: 'rules.exportBudget',
    phase: 5,
    kind: 'rule',
    title: '单文件导出预算 2.2 MB（D-5）',
    summary:
      '设计负责人 2026-09-30 决定（复验收报告 §1.1 D-5，原文）：接受单文件导出预算 2.2 MB。对下一步的影响：不必把首页压回 2 MB；' +
      '把总体方案 §6.5、README 与测试标题（export.test.ts:55,232,305 的「小于 2 MB」）统一为 2.2 MB，并在记录里注明是设计负责人 2026-09-30 的决定。',
    ref: REACCEPTANCE,
  },
  {
    id: 'rules.pickerWrappersDeferred',
    phase: 5,
    kind: 'rule',
    title: '选择器封装推迟、8 个占位浮层保留并标注（D-6）',
    summary:
      '设计负责人 2026-09-30 决定（复验收报告 §1.1 D-6，原文）：时间、地址等选择器封装推迟；8 个占位浮层保留并标注。对下一步的影响：' +
      '在 page.json、对应 rules.md 与记录里标明「占位，待选择器封装」；浮层说明不要再借用业务楼层（Faq）拼装（§4 次要-1），改用中性的占位说明；' +
      '治理项 rules.antdWrappers 写明「推迟 + 理由 + 代价」。',
    ref: REACCEPTANCE,
  },
  {
    id: 'rules.referenceDevice',
    phase: 5,
    kind: 'rule',
    title: '参考机型 390×844（D-7）',
    summary:
      '设计负责人 2026-09-30 决定（主会话转达，见 docs/handoff/STATUS.md 当日进展记录）：参考机型由 375×812 改为 390×844，' +
      '与 Figma DDMC APP UI Kits 帧一致。接手 T2 落地：layout.screen 改为 390×844（依据 Figma 帧 25720:188895「提单页」与 25708:175995' +
      '「订单详情_配送中」均为 390×844），测试视口一律取 layout.screen；覆盖率前后相同（99.5%，1810/1819），不需要登记 Q2。',
    ref: T02_README,
  },

  // ── 接手计划「待设计负责人决定」由 T3 登记的项（P7） ──────────────────────────────
  {
    id: 'rules.statusBarModel',
    phase: 5,
    kind: 'rule',
    title: '状态栏机型与顶部安全区（Q1）',
    summary:
      '现状：D-2 的两个 Figma 帧状态栏不一致——提单页 25720:188895 里的 StatusBar 实例 25720:188899 是灵动岛（组件 19359:27982），390×59；' +
      '订单详情_配送中 25708:175995 里的 Status Bar / iPhone X 实例 25708:176037 是刘海（组件 539:50734），390×44（接手 T2 证据 t02-device/README.md ' +
      '§1、§2，节点数据来自复验收证据 ra-logs/figma-nodes.txt）。仓库现状：status-bar.height = 59（ddds 状态栏 mockup 组件的高度），' +
      'layout.safe-area.top = 44（ddds DESIGN.md:131）。选项：A 灵动岛 59（保持现状）；B 刘海 44；C StatusBar 两种都做成变体。' +
      '建议：A（改动最小，与 ddds 和较新的组件 19359:27982 一致）。决定前的做法：status-bar.height 59、layout.safe-area.top 44 都不变。',
    ref: T02_README,
  },
  {
    id: 'rules.touchTargetExceptions',
    phase: 5,
    kind: 'rule',
    title: `${touchBlockCount} 个楼层的触控热区例外（修复波代为登记${addedTouch.length > 0 ? `，接手任务增补 ${addedTouch.length} 条` : ''}）`,
    summary:
      `现状：阶段 4–5 修复波在 packages/blocks/test/browser/touch-targets.test.tsx 的 TOUCH_EXCEPTIONS 里代为登记的触控热区例外，现仍保留 ${fixWaveTouchBlocks.size} 个楼层、` +
      `${fixWaveTouch.length} 条（D-3 要求逐条提请）；接手 T4 把其中 OrderActionBar 那条的原因按实情改写（原写「Figma 与 ddds 一致」不实）；` +
      '接手 T9 按 ddds 我的.tsx 重做「我的」页后删除 ProfileOrderBelt「全部订单」一条（重做后没有这个目标），ProfileHeader「设置」一条按新布局改写原因；' +
      '接手 T11 按 Figma 节点重做三个订单楼层后删除 OrderActionBar「全部目标」（允许 2 个探针落在别处）与 OrderItemCorridor「全部目标」（允许 2 个探针落在别处）两条——' +
      '重做后两个楼层全部变体的全部目标 5 个探针都落在自身：OrderActionBar 原来的落空是描边按钮用 CSS border（Chromium 1 倍屏把 0.5px 取整成 1px），' +
      'hit-area-min-y 的 ::before 只盖 padding box、左右各缺 1px，不是「顶/底探针落在状态标题行或相邻按钮上」，改成 inset box-shadow 画 0.5px 内侧描边（与 Figma 的 INSIDE 描边一致）后探针全部命中；' +
      'OrderItemCorridor 的标题「送达时间」在帧里不是控件（删掉 titlePress），配送时效按钮把标题区的上内边距 12 放进自己，热区落在卡片上沿与泳道之间；' +
      '接手 T12 按 Figma 收货地址模块 25720:188907 重做 CheckoutAddressDelivery 后删除接手 T4 新增的「选择收货地址」（允许 2 个探针落在别处）一条——' +
      '原来的重叠出在没有设计来源的「未填地址」变体（按 Q7 取 C 删除）与已移到甬道商卡的配送时段行；重做后「站点自提」页签（36 高）挂在不裁切的控件层上、' +
      '地址行 40 高挂 hit-area-min-y，两者相隔 12，全部探针落在自身；' +
      '接手整修 A 按 ddds 分类页.tsx 还原 CategoryHeader、CategoryView 后改写三条原因里的数字（搜索区与分类行相隔 5、三级标签高 22 间距 6），' +
      'IngredientNutrition「营养特征说明」按钮（16×16，原来靠整楼层 Inline 例外放行）挂 hit-area-min 扩到 44×44 并单独钉住探针，例外条目本身保留（行内片段仍需要）、原因补写不再覆盖它；条数不变' +
      (addedTouch.length > 0
        ? `；接手任务新增 ${addedTouch.length} 条（${addedTouch.map((e) => `${e.origin}：${e.block}「${e.match}」`).join('、')}；接手 T4 让触控探针遍历全部变体后才量到）`
        : '') +
      `。现有 ${touchBlockCount} 个楼层、${TOUCH_TARGET_EXCEPTIONS.length} 条，逐条照抄如下（楼层、命中目标、放宽什么：测试里的原因）：` +
      `${touchLines.join('；')}。` +
      '选项：A 全部接受；B 逐条接受/推翻（推翻的要改间距或热区方向，会改视觉）；C 全部推翻。' +
      `建议：修复波登记的 ${nonOrderFixWaveBlockCount} 个非订单楼层取 A（都是 CONVENTIONS §8.3/§8.4 允许的「相邻目标 / 裁切祖先」情形；其中 IngredientNutrition 那条按 WCAG 2.5.5 的 Inline 例外登记）；` +
      'OrderActionBar、OrderItemCorridor 由接手 T11 按 Figma 重做后重新评估，能不要例外就不要（接手 T11 已重做，两条例外删除，见上）；' +
      'CheckoutAddressDelivery（接手 T4 新增）由接手 T12 按 Figma 帧重做提单页后重新评估：例外已删除，见上。' +
      '决定前的做法：例外留在 touch-targets.test.tsx；任何新增或删除都先改本项（detail 与测试原文逐条一致，由 test/seeds-phase5.test.ts 核对）并重跑 seed。',
    ref: 'packages/blocks/test/browser/touch-targets.test.tsx',
    detail: touchDetail,
    digest: computeItemDigest({ detail: touchDetail }),
  },
  {
    id: 'component.profileMemberStatesWithoutSource',
    phase: 5,
    kind: 'component',
    title: '「我的」页没有设计来源的会员态与黑金卡取值（Q4）',
    summary:
      '现状：已按 Q4 取 A 删除（设计负责人授权按推荐执行，接手 T9）——ProfileHeader 的 black-gold（黑金）与 regular（非会员）变体、「有效绿卡」写法与 memberType 开关、' +
      '页面状态 regular（非会员态）、3 个组件值 profile-header.black-gold-bg、profile-header.black-gold-text、profile-header.black-gold-tag-bg；' +
      '这些在 ddds 全仓库查不到（grep -rn 黑金 ~/App/ddds/src 为空），变量描述原写「来自 ddds 「我的」黑金卡视觉规范」（复验收 C2、§4 严重-2）；ddds 我的.tsx 只有过期会员态（文件第 2 行注释）。' +
      '逐项见 detail。选项：A 删除无来源的变体、状态与变量；B 保留为 draft、取值标「无出处」；C 设计负责人给参考后按参考还原。建议：C；没有参考就 A。' +
      '决定前的做法（已决定 A，作废）：保留；变量描述与 rules.md 写「无出处（待设计负责人确认，治理项 component.profileMemberStatesWithoutSource）」。',
    ref: 'packages/tokens/src/component/profile-header.json',
    detail: profileNoSourceDetail,
    digest: computeItemDigest({ detail: profileNoSourceDetail }),
  },
  {
    id: 'rules.p3r9Residual',
    phase: 5,
    kind: 'rule',
    title: 'P3-R9 残留：阶段 2 例外里的 #FFFFFF@0.5（Q5）',
    summary:
      '现状：governance/decisions/phase-2.json 的 exception.insufficient-attribution-evidence（最新决定：主会话（代为决定），accepted）' +
      '仍列着 color #FFFFFF@0.5；设计系统已有同值的 product-card.out-of-stock-mask（rgba(255,255,255,0.5)），P3-R9 查明节点 22765:49778 ' +
      '是商品卡「缺货公告」遮罩。CLI 能追认/修改这条决定，但改不了它的取值清单。覆盖率只把最新决定为 accepted 的例外当作生效' +
      '（tools/figma/src/coverage.ts 的 acceptedExceptionKeysFrom）；这个取值的普查样本只有数字节点 id，componentMap 归不到 product-card，' +
      '目前靠这条例外算作已覆盖。设计负责人 2026-09-30 授权按推荐执行 A；接手 T3 执行前在内存里模拟（不写任何文件；脚本 ' +
      'docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/scripts/t03-q5-coverage-sim.mts，输出 ' +
      'docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t03-governance/q5-coverage-sim.log）：改成 modified 后这条例外整条失效，#FFFFFF@0.5 ' +
      '与 #999999（「关联一级分类」楼层，与 P3-R9 无关）都变成未覆盖，总体覆盖率由 99.5%（1810/1819）降到 99.4%（1808/1819），与 D-4' +
      '（接受 99.5%）冲突；而且之后 CLI 改不回来（该 id 既不在待确认列表里，最新决定也不再是代为决定）。所以没有执行，重新提请。' +
      '选项：A 照原授权执行 pnpm governance resolve exception.insufficient-attribution-evidence --phase 2 --status modified，接受 99.4% 并同步' +
      '更新 D-4 相关记录；A′ 用 --status accepted 追认这条例外，在 note 写明 #FFFFFF@0.5 已由 product-card.out-of-stock-mask 变量化' +
      '（覆盖率不变，取值清单里仍有这个值）；B 给治理 CLI 加编辑取值清单的命令（另起任务）——单纯去掉这个值它会变成未覆盖，' +
      '除非同时让 componentMap 把这条样本（frameName 是数字 id 22765:49778）归到 product-card；C 保持现状。' +
      '建议：A′（只记录事实，不改覆盖率）；要让例外清单本身闭环选 B。决定前的做法：不执行上面任何一条 resolve；路线图写「未闭环」；不手改 JSON。',
    ref: 'governance/decisions/phase-2.json',
  },

  // ── 接手 T11 登记（P7） ──────────────────────────────────────────────────────────
  {
    id: 'rules.orderBlocksRulesDraft',
    phase: 5,
    kind: 'rule',
    title: '三份订单楼层 rules.md 按 Figma 重做后是否确认（Q6）',
    summary:
      '现状：设计负责人 2026-09-30 决定（复验收报告 §1.1）三份订单楼层 rules.md 恢复为草稿、按 Figma 重做后再确认。接手 T11 按 Figma AJikPirZmrpaP59L6Gqhnn 的节点' +
      '（取数依据 docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/inventory.md）重做了 OrderActionBar（订单操作 10204:23480，帧实例 25708:176003）、' +
      'OrderItem（商品信息 25708:176021，商品卡片 10204:25180）、OrderItemCorridor（甬道商卡 4470:134365，帧实例 25720:188929），三份 rules.md 按新实现整篇改写，' +
      '开头标「草稿，待设计负责人确认」。要确认的取舍：① 按钮样式以帧里的实例为准（灰描边黑字），不用库母版的实心绿 / 绿描边（库文件 An7YbG0EWIpL2ha3r1Wd0B 3036:23570、3036:23594）；' +
      '② OrderActionBar 的 state 只保留有出处的待支付（组件母版默认）与配送中（帧实例），待分拣、已送达等其余状态没有设计来源，按 Q7 取 C 删除；' +
      '③ 帧里不是控件的「送达时间」标题不再可点（删除 titlePress），按钮拆成按钮级事件、枚举改英文键；④ 图标库没有 Right 4，用同形的 Right 2（向右）与 Down 2（向下）代替；' +
      '⑤ 温层标签字体 FZLanTingYuanS-B-GB 9/10.37 按 PingFang 9/10（type-standard-9）还原。选项：确认；提出修改（逐条指出要改的地方）。' +
      '建议：确认（T11 评审通过后）。决定前的做法：三份 rules.md 开头标「草稿，待设计负责人确认」；确认后由主会话按授权入账并把标注改为「已确认」。',
    ref: 'packages/blocks/src/order-action-bar/rules.md',
  },
  // 接手 T12：Q7（提单页部分）与 Q10 按 P7 登记；设计负责人已授权按推荐执行（2026-09-30），按 T12 补充裁定 1 直接以授权入账
  {
    id: 'rules.orderPagesStatesSource',
    phase: 5,
    kind: 'rule',
    title: '提单页、订单详情页帧以外的状态与交互去向（Q7）',
    summary:
      '现状：两帧（提单页 AJikPirZmrpaP59L6Gqhnn 25720:188895、订单详情_配送中 25708:175995）都只有一个默认态，以下状态与去向没有设计：提单页「未选地址」（原页面状态 no-address）、' +
      '「站点自提」页签内容；订单详情「待支付」「已送达」等状态（若「订单操作」10204:23480 没有对应变体）、「更多」菜单、「催单/分享/客服」等点击后的去向。' +
      '接手 T12 已处理提单页部分、接手 T13 已处理订单详情部分（逐条见 detail）。' +
      '选项：A 设计负责人指定同文件的其它帧；B 保留执行方按逻辑推导的最小状态（标「无设计来源」）；C 删除这些状态、控件不接线。建议：A；没有帧就 C。' +
      '决定前的做法：只保留能从 Figma 节点（帧本身、组件变体与组件属性）推出来的状态；推不出来的状态从 page.json 删除并在本项逐条列出；没有去向的控件按 P9 不绑定。' +
      '已决定：设计负责人授权按推荐执行（2026-09-30），没有指定其它帧，取 C。',
    ref: 'content/pages/order-detail/page.json',
    detail: orderPagesStatesDetail,
    digest: computeItemDigest({ detail: orderPagesStatesDetail }),
  },
  {
    id: 'rules.navBarHeightConflict',
    phase: 5,
    kind: 'rule',
    title: '标题栏高度：订单详情帧 42 与提单页帧 44 不一致（Q10）',
    summary:
      '现状：订单详情帧的 TitleBar（AJikPirZmrpaP59L6Gqhnn 25708:176038）高 42，与 ddds 标题栏（src/components/标题栏/标题栏.tsx:4「高度 42px」）、组件值 nav-bar.height 一致；' +
      '提单页帧的标题行（25720:188900）高 44（返回区 pad 10/0/10/9 + 24 图标）。接手 T12 提单页沿用 NavBar（42），头部总高 59 + 42 = 101，比帧（103）少 2，下面的楼层整体上移 2。' +
      '选项：A 保持 42；B 提单页单独 44（给 NavBar 加高度档位或页面自己画标题行）；C 统一改为 44（只为一种高度）。建议：A（与订单详情帧一致，改动最小）。' +
      '决定前的做法：保持 42，提单页 rules.md（SecondaryTemplate、CheckoutAddressDelivery）与对照表写明 2px 偏差。' +
      '已决定：2026-09-30 设计负责人授权按推荐执行，取 A（保持 42）。' +
      '2026-10-28 复评后改取 C（提单页帧 25720:188900 的 44 才是本次对齐的基准，旧实现本身不是设计来源）：组件值 nav-bar.height 由 42 改为 44，NavBar 内部布局不变' +
      '（py-9 + size.24 = 42，多出的 2px 由 min-height 均分到上下）；提单页头部 59 + 44 = 103 与帧一致，订单详情页（帧标题栏 42）比自己的帧高 2px，偏差方向与 A 相反；' +
      'Menu 的顶部偏移由 86 自动变 88（calc 引用同一个组件值，代码不动）。结论：2026-10-28 取 C（44）。',
    ref: 'packages/blocks/src/templates/secondary/rules.md',
  },
  // 接手 T13：Q8、Q9 按 P7 登记；设计负责人已授权按推荐执行（2026-09-30），按 T13 补充裁定 1 直接以授权入账
  {
    id: 'component.orderTimelineOrphan',
    phase: 5,
    kind: 'component',
    title: 'OrderTimeline（阶段 5 自创的时间轴楼层）按 D-2 重做订单详情后没有页面使用，是否保留（Q8）',
    summary:
      '现状：OrderTimeline 是阶段 5 自创的楼层，没有设计来源（ddds 与 Figma 订单详情帧 AJikPirZmrpaP59L6Gqhnn 25708:175995 都没有时间轴）；接手 T13 按帧重做订单详情页后，没有任何页面使用它。' +
      '选项：A 删除楼层；B 保留为 draft 楼层，rules.md 写「无设计来源，当前没有页面使用」。建议：A（没有设计来源、没有使用者）。' +
      '决定前的做法：保留，rules.md 写「无设计来源（阶段 5 自创），当前没有页面使用」。' +
      '已决定：设计负责人授权按推荐执行（2026-09-30），取 A——已按 Q8 A 删除（删除范围见 detail）。',
    ref: 'packages/blocks/src/contracts.ts',
    detail: orderTimelineDetail,
    digest: computeItemDigest({ detail: orderTimelineDetail }),
  },
  {
    id: 'rules.epidemicContent',
    phase: 5,
    kind: 'rule',
    title: '小哥面板与通知条里的防疫时期文案（Q9）',
    summary:
      '现状：两帧里有防疫时期的文案与结构：小哥面板的「骑手每日进行防疫检测」头部与「体温正常/核酸阴性/疫苗已接种/抗原阴性」检测标签（帧实例里 visible=false）、' +
      '订单操作的「因特殊时期配送量大，暂时取消超时补偿，敬请谅解」、提单页通知条的「疫情期间订单激增…」（逐处见 detail）。' +
      '选项：A 按帧 1:1；B 楼层保留这些结构（可选参数），页面 mock 换成当下的中性文案或不传；C 连结构一起删。建议：B。' +
      '决定前的做法：按帧 1:1（D-2「按帧补齐」），示例与 mock 用帧里原文。' +
      '已决定：设计负责人授权按推荐执行（2026-09-30），取 B；帧里本来隐藏的两块按 P8 不还原。',
    ref: 'packages/blocks/src/order-rider-panel/rules.md',
    detail: epidemicDetail,
    digest: computeItemDigest({ detail: epidemicDetail }),
  },
]
