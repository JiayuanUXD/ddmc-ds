# 优惠券卡片（CouponCard）使用规则

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；只写仓库里能核实的内容）：
- (a) API：符合。回调 `onButtonPress`、`onScopePress` 可选、没有载荷（`CouponCard.tsx:34`–`:35`），是 CONVENTIONS §2 列举的写法；枚举 `type`（member/regular）、`button`（use/claim/expand/none）都是英文键；
- (b) 视觉证据：没有逐项对照表（`docs/superpowers/reports/` 下没有本组件的「属性｜设计取值｜设计变量｜解析值｜是否一致」表）；本文件「决策：两处布局细节做了简化」「视觉规范」写了两处简化与已还原的取值；阶段 1 验收记录 `docs/superpowers/reports/2026-09-25-phase1-acceptance.md:185` 把「去掉按钮列负外边距叠压」列为已知视觉差异；
- (c) 示例：契约变体 4 个（regular-use、regular-claim、member-use、member-expanded），示例 4 个（`coupon-card.demos.tsx:9`、`:27`、`:43`、`:62`），一一对应；`button="none"` 没有变体也没有示例；
- (d) 测试：点击——本组件自身没有（`onButtonPress` 只有 `packages/biz/test/components.test.tsx:108` 的静态渲染检查；CouponList 的 `packages/blocks/test/browser/blocks.test.tsx:376`、`:393` 经由本组件点到「去使用」与「使用范围」）；键盘——`packages/biz/test/browser/components.test.tsx:95`（Tab + Enter 触发 `onScopePress`），`onButtonPress` 没有键盘测试；
- 转为 stable 的条件：补逐项对照表；补 `onButtonPress` 在本组件层面的点击与键盘测试。

## 什么时候用

优惠面板、优惠券列表等展示一张可领取/可使用的优惠券时使用。

## 什么时候不用

- 商品卡片上的"满30减2"小标签 → 用 `标签`（尚未迁移）
- 结算页的优惠抵扣行 → 用价格明细行

## 变体选择

| 场景 | type | button |
|------|------|--------|
| 绿卡会员专享券，已领取 | `member`（金色） | `use`；可膨胀时 `expand` |
| 普通券已领取 | `regular`（红色，默认） | `use`（默认） |
| 普通券待领取 | `regular` | `claim` |

## 关键 Props

- `amount`：面额数字，不要自己带 ¥（组件已渲染）
- `remainingHint`：临期提醒（如 "剩 3 天"），红色显示在有效期前
- `expanded`：左上角"已膨胀"印章，仅会员券使用
- `scope`：传入时该行可点击，触发 `onScopePress`；不传则不渲染这一行
- "使用范围"行与右侧按钮都用 `Pressable`（原生 `<button>`），键盘 Tab 能聚焦、Enter/Space 能触发，
  不是手写 `role="button"` 的 div

## 决策：两处布局细节做了简化（fix round 1 复核后维持）

以下两处细节是有意简化，均非任何已知测试覆盖的行为，评审已确认可以接受：

1. **"使用范围"分隔线不延伸到按钮下方**：要让分隔线视觉上延伸到按钮列下面，得用负外边距
   （右 -69px + 右内边距 78px）；`69`/`78` 都不在 `dimension` 阶梯里，且这只影响分隔线右端在按钮下方
   露出的几像素。本组件用信息列（`flex-1`）与按钮列（`shrink-0`）两个普通 flex 兄弟节点，分隔线
   在信息列边界处结束。
2. **"立即领取"按钮不固定 `w-[69px]`**：同样是因为不需要跟第 1 条的负外边距布局对齐，
   改为跟"去使用""立即膨胀"一样按内容撑开宽度。

如果后续设计明确要求这两处必须像素级还原，应先在 `packages/tokens/src/component/coupon-card.json`
补充对应的组件值，而不是在组件里写死数值。

## 视觉规范（含 fix round 1 补齐的三处还原）

- 会员券（金色系）与普通券（红色系）的描边、分隔线、背景渐变、按钮渐变全部来自
  `packages/tokens/src/component/coupon-card.json` 登记的组件值，具体取值与登记理由见该文件
- 渐变已还原设计稿原始的斜向角度与真实色标位置（`member-bg`/`regular-bg` 的 -1.07deg/-0.91deg、
  `member-button-bg` 的 92.53deg、`cta-bg`/`expand-bg` 的 -70.14deg/-70.66deg），
  不再统一按构建默认的 90deg 简化，具体取值见 `packages/tokens/src/component/coupon-card.json`
- 面额区固定宽度 102px（`coupon-card.amount-width`），是卡片核心的分栏结构尺寸
- **卡片/信息区最小高度**：面额区与信息区外层都引用 `coupon-card.panel-min-height`（99px），信息区
  里标题/剩余提示/说明这一段（不含"使用范围"）引用 `coupon-card.content-min-height`（71px），
  两层嵌套结构保证有无"使用范围"/"说明"的卡片在列表里高度一致
- **"已膨胀"印章旋转**：`coupon-card.stamp-rotation` 登记为不带单位的 `number`（-18.5，DTCG 没有
  角度 `$type`），组件里用 `rotate(calc(var(--coupon-card-stamp-rotation) * 1deg))` 换算成角度，
  参照 `sheet.max-height`（`packages/tokens/src/component/sheet.json`）的先例
- **"立即膨胀"按钮的箭头贴图**：`assets/expand-arrow.svg`（来自设计导出的「膨胀箭头」），
  尺寸/偏移登记为 `coupon-card.expand-arrow-{width,height,left}`，按钮固定高度
  `coupon-card.expand-height`（26px，其余两个按钮由内边距撑开）

## 常见误用

- 普通券传 `memberBadge` → 绿卡角标只用于会员券
- `amount` 里带 "¥" → 组件已经渲染 ¥
- 需要"去使用"以外的按钮态时忘记传 `button` → 默认是 `use`

## 可替代组件

无

## 示例

```tsx
import { CouponCard } from '@ddmc-ds/biz'

<CouponCard
  type="member"
  amount="8"
  threshold="满 55 元使用"
  title="正大品牌会员券"
  memberBadge
  expiry="有效期至 2026-08-31 23:59"
  note="已膨胀"
  expanded
  scope="限指定商品可用"
  onButtonPress={useCoupon}
  onScopePress={showScope}
/>
```

## 已登记、尚未使用的设计变量

下面这条组件值登记在 `packages/tokens/src/component/coupon-card.json`，本组件按上面「决策：两处布局细节做了简化」没有还原它对应的布局，实现里没有用到，所以本页「设计变量」一节（只列实现真正用到的）里没有它。保留是因为最新代理普查（`governance/census/2026-09-26-proxy-5/`）里间距 78 只靠它精确命中，删掉设计变量覆盖率就会下降；以后要像素级还原时直接引用。2026-10-09 舍弃文档站「设计变量 · 组件值」页时整理（原来只有那个页面列得出它）。

| 设计变量 | 取值 | 出处 | 为什么保留 |
|---|---|---|---|
| `coupon-card.content-padding-right-with-button` | `78px` | 优惠券卡片带按钮时信息区的右内边距 78px（Figma AJikPirZmrpaP59L6Gqhnn 25708:144224） | 普查间距 78（1 次）只靠它覆盖 |

## 全圆角统一（2026-10-19）

固定尺寸的胶囊/圆形位置统一使用 `radius.full`，保持其尺寸、颜色、布局与非对称圆角不变。具体适用位置见组件实现。
