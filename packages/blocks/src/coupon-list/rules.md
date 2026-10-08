# 优惠券列表区（CouponList）使用规则

参考：ddds `src/blocks/优惠券列表区/index.tsx`（Figma 专享券 25708:144209 / 可用优惠券
25708:144220）。内部渲染 `@ddmc-ds/biz` 的 `CouponCard` 列表。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；接手 T7 加 `claimedIds`、接手 T8 拆出 `use` 后更新；只写仓库里能核实的内容）：
- (a) API：符合。事件 `claim`（载荷 `{ couponId, claimedIds }`，`claimedIds` 是点击之后全部已领取的券 id，接手 T7；只在按钮为「立即领取」「立即膨胀」时发出）、`use`（载荷 `{ couponId }`，按钮为「去使用」时发出，含领取之后变成「去使用」的券，接手 T8，T7 评审 Minor 2）、`scopePress`（载荷 `{ couponId }`）；`coupons[].type`、`coupons[].button` 是英文键；新增可选 prop `claimedIds`，在其中的券按钮显示为「去使用」（`index.tsx:19`–`:35`，接手 T7/T8）；
- (b) 视觉证据：没有逐项对照表（`docs/superpowers/reports/` 下没有本组件的「属性｜ddds 文件:行｜设计变量｜解析值｜是否一致」表）；券的视觉由 CouponCard 负责；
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

## 决策：ddds 的"使用"/"领取"两个事件合并为一个 `claim`（已于接手 T8 按下文拆回）

ddds 按 `按钮` 字段的取值把点击分成 `使用`/`领取` 两个不同事件（载荷 `{ 标题 }`）。阶段 1 的优惠
面板没有真实的领取/核销后端，页面侧目前不需要区分这两种意图；新实现统一成一个 `claim` 事件，载荷
换成更适合跨页面追踪的 `{ couponId }`（而不是容易重复的标题文案）。如果后续阶段需要区分领取与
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
