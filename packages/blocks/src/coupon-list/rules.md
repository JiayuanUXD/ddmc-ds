# 优惠券列表区（CouponList）使用规则

参考：Figma AJikPirZmrpaP59L6Gqhnn 25708:144209（专享券；可用优惠券
25708:144220）。内部渲染 `@ddmc-ds/biz` 的 `CouponCard` 列表。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；接手 T7 加 `claimedIds`、接手 T8 拆出 `use` 后更新；只写仓库里能核实的内容）：
- (a) API：符合。事件 `claim`（载荷 `{ couponId, claimedIds }`，`claimedIds` 是点击之后全部已领取的券 id，接手 T7；只在按钮为「立即领取」「立即膨胀」时发出）、`use`（载荷 `{ couponId }`，按钮为「去使用」时发出，含领取之后变成「去使用」的券，接手 T8，T7 评审 Minor 2）、`scopePress`（载荷 `{ couponId }`）；`coupons[].type`、`coupons[].button` 是英文键；新增可选 prop `claimedIds`，在其中的券按钮显示为「去使用」（`index.tsx:19`–`:35`，接手 T7/T8）；
- (b) 视觉证据：没有逐项对照表（`docs/superpowers/reports/` 下没有本组件的「属性｜设计取值｜设计变量｜解析值｜是否一致」表）；券的视觉由 CouponCard 负责；
- (c) 示例：契约变体 2 个（member、available），示例 2 个（`coupon-list.demos.tsx:7`、`:31`），一一对应；
- (d) 测试：点击——`packages/blocks/test/browser/blocks.test.tsx:376`（「去使用」发 use 载荷，接手 T8）、`:393`（scopePress 载荷）；点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:250`、`:251`（member 变体 `claim` `{ couponId: 'member-8', claimedIds: ['member-8'] }`、`scopePress` `{ couponId: 'member-8' }`）、`:261`、`:263`（available 变体「去使用」→ `use` `{ couponId: 'available-6' }`；member 变体已领 member-8 后「去使用」→ `use` `{ couponId: 'member-8' }`，接手 T8），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`，聚焦后按 Enter）两组执行（接手 T7 加入 `COVERED_BLOCKS`）；真实页面——`packages/page/test/browser/product-detail-coupons.test.tsx:7`（商详优惠浮层点「立即膨胀」后这一张变「去使用」，接手 T7）、`:22`、`:30`（点「去使用」→ 提示「将跳转到 category」，含领取后变成「去使用」的那一张，接手 T8）；
- 转为 stable 的条件：随 CouponCard 补逐项对照表。

## 什么时候用

优惠面板（`sheet` 浮层）里展示一组优惠券（会员专享券、可用优惠券等），`content` 插槽内使用。商详页
的优惠面板通常放两个实例：会员专享券在前，可用优惠券在后。

## Props 与期望的 mock 路径

优惠面板里有两个实例，分别对应 `content/mocks/coupon.json` 的 `memberCoupons`（会员专享）与
`availableCoupons`（可用优惠券）。

| Prop | 类型 | mock 路径（以 memberCoupons 为例） | 说明 |
|------|------|------|------|
| `title` | `string`（必填） | `coupon.memberCoupons.title` | 如"会员专享品牌券" |
| `coupons` | `CouponItem[]`（必填） | `coupon.memberCoupons.coupons` | 优惠券列表 |
| `claimedIds` | `string[]`（可选） | 不来自 mock：绑定页面变量（商详是 `claimedCouponIds`） | 已领取的券 id；在其中的券按钮显示为「去使用」（接手 T7） |

`CouponItem` 字段与 `@ddmc-ds/biz` `CouponCard` 的契约同名同形（`type`/`amount`/`threshold`/
`title`/`memberBadge`/`remainingHint`/`expiry`/`note`/`scope`/`button`/`expanded`，详见
`packages/biz/src/coupon-card/rules.md`），多一个：

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | `string` | 事件载荷 `{ couponId }` 用它标识具体是哪一张券；页面内建议保持唯一 |

## 事件

| 事件 | 载荷 | 说明 |
|------|------|------|
| `claim` | `{ couponId: string; claimedIds: string[] }` | 点击按钮为"立即领取"/"立即膨胀"的券，`couponId` 为该券的 `id`；`claimedIds` 是点击之后全部已领取的券 id（接手 T7）。商详页绑定 `set claimedCouponIds = $event.claimedIds`，领完按钮变「去使用」，不再只弹「领取成功」toast（P9） |
| `use` | `{ couponId: string }` | 点击按钮为"去使用"的券（没写 `button`、`button: 'use'`，或已在 `claimedIds` 里），`couponId` 为该券的 `id`（接手 T8，T7 评审 Minor 2：原来「去使用」也发 `claim`、写回同一个值，点了没反应）。商详页绑定 `navigate category`（去逛商品；没有「适用商品」页面，分类页是现有页面 id，P9） |
| `scopePress` | `{ couponId: string }` | 点击某张券的"使用范围"行，`couponId` 为该券的 `id`（fix round 1 #2：之前没有事件时，`CouponCard` 会把这一行渲染成一个按下去没反应的可聚焦按钮；现在要么真的接了这个事件，要么——`scope` 字段本来就没传的券——`CouponCard` 根本不渲染这一行，两种情况都不会出现"看起来能点、其实是空操作"的控件） |

## 决策："使用"/"领取"两种点击合并为一个 `claim`（已于接手 T8 按下文拆回）

阶段 1 的优惠面板没有真实的领取/核销后端，页面侧目前不需要区分"使用"/"领取"两种意图；统一成一个
`claim` 事件，载荷用更适合跨页面追踪的 `{ couponId }`（而不是容易重复的标题文案）。如果后续阶段需要区分领取与
使用两种流程，应在这里拆回两个事件，而不是让页面配置自己解析 `couponId` 反推按钮类型。

接手 T8（T7 评审 Minor 2）：商详领券后按钮变「去使用」，再点仍发 `claim`、写回同一个值，界面没有变化，属于「控件点了没反应」。
按上一段的约定拆回两个事件：「去使用」发 `use`（`{ couponId }`），「立即领取」「立即膨胀」仍发 `claim`。

## 修订：补上 `scopePress` 事件（fix round 1 #2）

第一版认为任务书只要求 `claim` 一个事件，`scope` 行暂不接线——复核认定这违反 P1-R11（不允许出现
"看起来能点、其实是空操作"的可聚焦控件）：`CouponCard` 的 `scope` 行只要 `scope` 有值就会渲染
（内部逻辑是 `{scope && (...)}`），如果不接 `onScopePress`，`CouponCard` 会把它渲染成一个真正的
`<button>`，鼠标点、键盘 Tab 都能到达，但点下去/按 Enter 什么都不会发生。现在总是把 `onScopePress`
接到新增的 `scopePress` 事件上；`scope` 字段本身没传的券，`CouponCard` 根本不渲染这一行，同样不会
出现空操作控件。

## 常见误用

- 把 `CouponList` 放进 `footer` 插槽 → 只放 `content`
- 忘记给每张券一个唯一 `id` → `claim`/`use` 事件的 `couponId` 会重复，页面侧无法区分点的是哪一张

## 示例

```tsx
import { blocks, demoBlockContext } from '@ddmc-ds/blocks'

blocks.CouponList.render(
  { title: '可用优惠券', coupons: [{ id: 'c1', amount: '6', threshold: '满 109 元使用', title: '优惠券名称', expiry: '有效期至 2026-08-31 23:59' }] },
  demoBlockContext('coupon-list-1'),
)
```

## 2026-12 优惠券组件整理

列表项自动继承 CouponCard 新增的券型、场景和状态字段。增加 select 选券与 scopeChange 范围展开事件，受控状态仍由页面写回；未绑定时不生成假操作。重复领取载荷按 id 去重。范围详情须绑定 scopeChange；不传回调时保持不可交互展示。

## 优惠券页面组合

沿用 `cart` 页的 `couponSheet` 和 `checkout` 页的 `couponSelector`，通过页面状态预览，不另复制购物车或提单页面。`selectedIds` 由页面控制，`select` 返回更新后的 id、优惠额、应付额与摘要；同一 `selectionGroup` 内普通券最多一张、叠加券最多一张；选择另一张同类券会替换，不影响另一名额和其他分组。`saving` 是调用方提供的本次实际优惠金额，楼层不根据券面推算资格。提单仅累计商品券金额，配送、包装仅展示选择张数；其他场景沿用原金额逻辑。金额按分累计，应付额最低为零。`grouped` 只控制分组标题，不替代互斥规则。`expandedScopeIds` 控制逐张展开；`scopeChange` 返回券 ID、展开状态与更新后的展开 ID，页面写回后其他券的状态保留。

保持 draft。正式截图基准须在 Apple 芯片 Mac 上生成并逐张检查；本机浏览器检查不替代正式验收。

## 新提单场景

scene="checkout" 显示16号分区标题及真实张数，grouped 按商品、配送、包装归并，不因满减/折扣/赠品拆成重复商品分组。每组可选数按普通券与叠加券名额统计；推荐组合 recommendedIds 由业务传入，集合一致时显示“已选中最大优惠”。选中张数、分类和金额来自同一批数据，金额以分累计。范围事件由页面维护 expandedScopeIds，支持可用券和不可用券详情。Figma usBvCSYldbv2uJ3lINQbgm 5927:33095。

待膨胀券同时提供「立即膨胀」与「去使用」：前者沿用 `claim`，后者独立发 `use`，不修改 claimedIds。调用方写回膨胀结果后转为单个去使用按钮并显示已膨胀标记。

`scene="details"` 用于凑单券详情抽屉，只展示券数据中完整的scopeDetails规则正文，保留换行，不再重复券卡或显示加购/选券操作。出处：Figma usBvCSYldbv2uJ3lINQbgm 5214:41831、5214:41835。

## 最大优惠说明及叠加互斥（2026-12-11）

Figma usBvCSYldbv2uJ3lINQbgm 5721:119135：已选最大优惠时隐藏按钮；非最大优惠显示已选信息与「使用最大优惠」；未选显示「请选择优惠券」及同一按钮。仅勾选商品券时追加「共抵扣」金额，仅配送或包装时不显示金额。按钮复用Button inline-small、gradient.promo-red。recommendedSelect一次上报完整推荐组合、抵扣、应付与摘要，页面写入临时选择；点确定后同步到提单。最大优惠由业务提供，不按券面金额猜测资格。

提单未提供selectionGroup时按商品、配送、包装分组。每组普通券、带stackable角标的券分别互斥：A普通、B/C叠加仅可A+B或A+C，不能B+C或A+B+C。其他券用途分组可组合使用。

## 首次选择与确认回显（用户2026-12-11修订）

提单初始值使用最大优惠组合。抽屉勾选绑定draftCouponIds等临时变量；打开时从本单已确认结果复制，点确定才写回selectedIds、selectionSummary、couponDiscount、payable并关闭。直接关闭丢弃未确认的修改，再打开仍回显上次确认结果。确认全不选后也保持空选择，不重新默认最大优惠；在优惠说明与选券之间切换保留当次临时勾选。

配送券、包装券仅保留张数，不累计进商品券抵扣金额。未选商品券时抵扣字段为空，摘要不输出金额；已确认金额及待支付在确定后按商品券抵扣更新。
