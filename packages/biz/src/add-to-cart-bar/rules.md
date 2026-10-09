# 加购栏（AddToCartBar）使用规则

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；(d) 等由接手 T4 同日按新增的测试更新；只写仓库里能核实的内容）：
- (a) API：符合。回调按 CONVENTIONS §2 命名：主操作「加入购物车」叫 `onPress`，三个次要点击目标叫 `onCartPress`、`onFavoritePress`、`onAssistantPress`（`add-to-cart-bar.contract.ts:26`–`:29`，`AddToCartBar.tsx:18`–`:24`；接手 T4 由 `onAdd`、`onCart`、`onFavorite`、`onAssistant` 改名，BottomActionBar 同步透传，提交 `eb98340`）。回调都可选、都没有载荷（§1、§3），角标用 `badge` + Badge 数据形状（§7）；接了 `onFavoritePress` 时「收藏」按钮带 `aria-pressed`（跟随 `favorited`，整体评审 I-3：原来只换图标颜色，读屏读不出收藏状态；用例 `packages/biz/test/components.test.tsx`「『收藏』用 aria-pressed 报收藏状态」、`packages/page/test/browser/product-detail-coupons.test.tsx`「底栏『收藏』的收藏状态报给读屏」）；
- (b) 视觉证据：没有逐项对照表（`docs/superpowers/reports/` 下没有本组件的「属性｜ddds 文件:行｜设计变量｜解析值｜是否一致」表）；阶段 1 验收记录 `docs/superpowers/reports/2026-09-25-phase1-acceptance.md:186` 列了已知视觉差异（收藏态是新增的图标颜色切换，ddds 没有收藏态）；阶段 3 任务 5 报告 `docs/superpowers/reports/2026-09-28-phase3-evidence/task-5-report.md:150` 记录角标改用 Badge 后 4 张截图逐字节不变；
- (c) 示例：契约变体 4 个（default、empty-cart、out-of-stock、favorited）、状态 2 个（default、out-of-stock），示例 4 个（`add-to-cart-bar.demos.tsx:10`、`:15`、`:20`、`:25`），变体与状态都有同名示例；
- (d) 测试：点击——`packages/biz/test/browser/components.test.tsx:14`（onPress）、`:21`（缺货时不触发）、`:30`（onCartPress）、`:179`（onFavoritePress）、`:186`（onAssistantPress）；键盘——`:171`（Tab + Enter → onPress）、`:38`（Tab + Enter → onCartPress）、`:47`（Tab + Space → onFavoritePress）、`:193`（Tab + Enter → onAssistantPress）（接手 T4 改名，并补上收藏点击、AI 助手点击与键盘、主按钮键盘，放在同文件末尾「AddToCartBar 交互（接手 T4 补）」一组）；
- 转为 stable 的条件：补逐项对照表。

## 什么时候用

商品详情页底部固定操作栏：购物车 / 收藏 / AI 助手入口 + 加入购物车主按钮。

## 什么时候不用

- 购物车页底部结算 → 结算栏（尚未迁移）
- 提单页底部支付 → 支付栏（尚未迁移）
- 商品卡片上的加购 → 用 `购物车按钮`（尚未迁移）

## 变体选择

| 场景 | 用法 |
|------|------|
| 正常可售 | 默认 |
| 缺货 | `outOfStock` |
| 已收藏 | `favorited` |

## 关键 Props

- `badge`：可选，Badge 数据形状（`{ type?, count?, max?, showZero?, text? }`，CONVENTIONS.md §7，与 `CartButton`/`NavBar`/`TabBar` 统一）；不传不显示徽标（原名 `cartCount`，number，必传）
- `outOfStock`：加购按钮变为 `Button` 的 `disabled` 态（置灰、不触发 `onPress`），文案变为"到货提醒"
- `favorited`：收藏图标的选中态（见下方"决策"）
- 主按钮内部使用 `<Button size="xlarge" fullWidth>`，不要再包一层按钮

## 决策：`outOfStock` 复用 `Button` 的 `disabled`，不 fork Button

ddds 的 `加购栏` 本身没有真正的禁用逻辑，`rules.md` 里的"缺货"只是一个建议用法（调用方自己传 `按钮文案="到货提醒"`）。本次接口要求 `outOfStock` 是会真正禁用按钮的 prop（缺货时置灰、不触发 `onPress`，原名 `onAdd`）。`Button` 现有的 `disabled` 态（置灰 + 不触发 `onPress`）已经能表达这个需求，本组件直接把 `outOfStock` 转发为 `<Button disabled={outOfStock}>`，不需要新建或改造 `Button`。

## 决策：`favorited` 的视觉——切换图标颜色，不是切换图标

`Icon` 目前只有一个 "Star" 图标（没有描边/填充两种状态的星形变体），ddds 原始的 `加购栏` 也没有 `favorited` 这个 prop。本组件把 `favorited=true` 表现为图标颜色从 `icon-primary` 切换为 `text-price`（价格红），未收藏为默认的深色描边星形。如果后续设计确认需要一个真正的"实心星"图标，应该给 `Icon` 补充对应的图标资源，而不是在本组件里内联一个自定义 SVG。

## 决策：购物车数量徽标用 `Badge`，不描边（阶段 3 任务 5）

ddds 加购栏本来就是直接调用徽标组件（`<徽标 类型="数字" 尺寸="小" count={购物车badge} />`，没有传"描边"），本组件的购物车角标现在改为 `<Badge type={badge.type ?? 'count'} size="small" count={badge.count} ... />`（不传 `bordered`，默认 `false`）——与 ddds 完全一致地复用同一个组件，不再是本组件自己内联实现的 `CartBadge`。这与 `packages/ui/src/nav-bar` 的购物车角标（`bordered` 传 `true`，额外加了 1px 白色描边）不同，是两处场景各自的选择，不是疏漏。

## 视觉规范

- 三个图标入口间距 18px，图标尺寸均为 24px；三个图标入口都用 `Pressable`（原生 `<button>`），
  键盘 Tab 能依次聚焦、Enter/Space 能触发，不是手写 `role="button"` 的 span
- 顶部 0.5px 分隔线，颜色 `color.border.subtle`
- 购物车数量徽标由 `Badge` 渲染，文字样式是 `badge.label-text-small`（10px/12px medium）；早先登记的 `add-to-cart-bar.badge-text` 改用 `Badge` 后弃用，2026-10-09 已删除
- AI 提示条文字用 `add-to-cart-bar.ai-badge-text`（9px/10px medium，同样语义层没有对应变体）
- AI 提示条圆角是非对称的：右上/左上/右下三个角用 `add-to-cart-bar.ai-badge-radius`（7px），左下角
  沿用已有的 `radius.2`——朝 AI 图标一侧做出"对话气泡"尖角，与 ddds 一致

## 常见误用

- 放在页面内容中间 → 只用于二级页骨架的"底部固定栏"
- 与底部导航同时出现 → 二级页没有底部导航
- 自己再包一层判断"缺货就不渲染按钮点击" → `outOfStock` 已经通过 `Button` 的 `disabled` 处理，`onPress` 不会被触发

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 只需要一个主操作 | `Button`（尚未有 biz 层壳） |
| 商品卡片右下角加购 | `购物车按钮`（尚未迁移） |

## 示例

```tsx
import { AddToCartBar } from '@ddmc-ds/biz'

<AddToCartBar badge={{ count: 2 }} onPress={addToCart} onCartPress={openCart} onFavoritePress={toggleFavorite} onAssistantPress={openAssistant} />

// 缺货
<AddToCartBar outOfStock onPress={addToCart} />
```

## 触控热区

三个 24px 图标入口相邻（间距 `gap-18`），对称扩到 44px 会互相重叠（CONVENTIONS §8.3）。

- 购物车：`hit-area-min-s`，只往左扩，命中盒 44×44。
- AI 助手：`hit-area-min-e`，只往右扩，命中盒 44×44。
- 收藏：夹在中间，横向扩出会压到两侧图标。只用 `hit-area-min-y`，视觉 24×24，纵向命中高 44。探针见 `packages/blocks/test/browser/touch-targets.test.tsx`。
