# 订单详情操作栏（OrderActionBar）使用规则

> 草稿（2026-09-30）：依据本目录的契约 `order-action-bar.contract.ts`、实现 `index.tsx`、示例 `order-action-bar.demos.tsx`，以及页面配置 `content/pages/order-detail/page.json`（及其引用的 `content/mocks/order-detail.json`）整理；设计意图参考提交 `f330ac0` 与修复波记录 `docs/superpowers/reports/2026-09-29-phase4-5-fix-wave.md` §4.8，其余出处就地注明。只写这些来源能核实的内容，待设计负责人 / Antigravity 确认。
>
> 视觉源：Figma DDMC APP UI Kits「订单操作」（component `10204:23480`），所在页面为订单详情_配送中（节点 `25708:175995`）。

## 组件状态：draft

当前状态说明与转正缺口（依 P3-R25）：
- 契约 `status` 为 `draft`。提交 `f330ac0` 与修复波记录 §4.8 没有写明定为 draft 的理由，以下只列对照 P3-R25 四条、在仓库里能核实的现状；
- 视觉证据：按 Figma 实测（节点见开头），3 个示例各有一张截图基准；仓库里没有本楼层的逐项对照表（`docs/handoff/2026-09-28-antigravity-handoff.md` §5.4 把这张表作为判定 stable 的依据）；
- 示例：契约的 3 个变体都有同名示例；
- 测试（接手 T4 更新）：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:127`–`:131`（`morePress` 在 in-transit、pending-sort 各一条，载荷 `{ state }`；`buttonPress` 在 in-transit「催单」→ `action: '催单'`、pending-sort「追单」→ `action: '追加商品'`、pending-pay「立即支付」→ `action: 'pay'`），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`，聚焦后按 Enter）两组逐条执行，断言恰好发出一次、载荷符合契约；「事件全部未绑定时不渲染可交互控件」守卫（`packages/blocks/test/blocks.test.tsx`）与触控热区探针（`packages/blocks/test/browser/touch-targets.test.tsx`）都遍历全部变体，另有交接 §5.5 的卡片按钮守卫（`packages/blocks/test/browser/card-buttons.test.tsx`）；截图基准每个示例一张（见「触控热区」）；
- 契约文字与实现有出入：`state` 的中文名写「决定按钮组与标题文案」，实际标题文案全部由 `statusTitle` 传入；`buttonPress` 的说明列了 payPress / cancelPress 等并不存在的事件名；摘要写「已分拣」，变体名是「待分拣」。本文以实现与变体为准；
- 设计变量：用到的 3 个组件值 `order-action-bar.*` 都带 `provisional`，按 P3-R25 这是独立维度，不影响组件状态；
- 转为 stable 的条件：P3-R25 四条同时满足——API 符合 `packages/ui/CONVENTIONS.md`、视觉对照有证据、示例覆盖全部变体与状态、有点击和键盘测试。

## 什么时候用

订单详情页（`order-detail`）中部的一张卡片：上面一行订单状态摘要（可再带一行灰色说明），下面是这个状态下的操作按钮。放在 `content` 插槽；订单详情页里接在履约时间轴 `OrderTimeline` 之后、订单商品 `OrderItem` 之前。

上方的 `OrderTimeline` 展示订单主状态与履约节点，本楼层只负责一行摘要和操作按钮。订单详情页里只有一个实例，订单状态不同时用页面状态的 `patch` 换它的 props（见「变体选择」「示例」）。

## 变体选择

`state` 决定右侧按钮组和按钮行左侧显示什么。契约的 3 个变体与示例同名：

| `state` | 变体 / 示例 | 按钮行左侧 | 右侧按钮（从左到右） |
|------|------|------|------|
| `pending-pay` | 待支付 | `totalAmount` 有值时显示「¥ + 金额」；不显示「更多」 | 取消订单（次要）、立即支付（主要） |
| `pending-sort` | 待分拣 | 「更多」 | 再来一单（主要）、分享（主要）、追单（次要） |
| `in-transit` | 配送中 | 「更多」 | 再来一单（主要）、分享（主要）、催单（次要） |

- 主要按钮是品牌绿底、反白字；次要按钮是白底、灰色细描边、品牌绿字（见「结构与设计变量」）。
- `state` 只管按钮行；`statusTitle`、`statusNote` 不会随 `state` 自动变化，要和 `state` 一起传对应的文案。
- 按钮的文案、个数、顺序都写死在实现里（按 `state` 查表），契约没有能改按钮的参数。
- 契约只有这三种状态。订单详情页的「已送达完成态」（`states.completed`）没有单独的状态值：它换成 `order-detail.actionBarCompleted`，其中 `state` 仍是 `in-transit`、`statusTitle` 是「已送达」，所以按钮仍是「再来一单 / 分享 / 催单」这一组。
- `pending-sort` 只出现在契约变体和示例里，现有页面配置没有用到。

## Props 与期望的 mock 路径

订单详情页用 `content/mocks/order-detail.json` 里的三份数据，都是整份作为 props（`{ "$mock": "order-detail.<键>" }`）：`actionBar`（默认，`in-transit`）、`actionBarPendingPay`（页面状态 `pending-pay` 用）、`actionBarCompleted`（页面状态 `completed` 用，`state` 仍是 `in-transit`）。下表的 mock 路径以默认的 `actionBar` 为例。

| Prop | 类型 | mock 路径 | 说明 |
|------|------|------|------|
| `state` | `'pending-pay' \| 'pending-sort' \| 'in-transit'`（必填） | `order-detail.actionBar.state` | 见「变体选择」 |
| `statusTitle` | `string`（必填） | `order-detail.actionBar.statusTitle` | 顶部状态摘要，如「尽快送达（预计 16:30 前）」「等待支付（剩余 14:32 自动取消）」 |
| `statusNote` | `string`（可选） | `order-detail.actionBar.statusNote` | 摘要下面一行灰色说明，如「因特殊时期配送量大，暂时取消超时补偿，敬请谅解」；不传不显示 |
| `totalAmount` | `string`（可选） | `order-detail.actionBarPendingPay.totalAmount` | 只在 `pending-pay` 显示，位于按钮行左侧；不带 ¥（楼层自己渲染 ¥），如 `"89.50"` |

## 事件

| 事件 | 载荷 | 说明 |
|------|------|------|
| `morePress` | `{ state }` | 点「更多」（只有 `pending-sort`、`in-transit` 显示）。楼层只发出事件，不自带菜单；订单详情页绑的是 toast「打开更多菜单」 |
| `buttonPress` | `{ state, action }` | 点右侧任一操作按钮；`action` 见下表 |

按钮与 `action` 的对应（实现里按 `state` 查的按钮表）：

| 按钮 | `action` |
|------|------|
| 立即支付 | `pay` |
| 取消订单 | `cancel` |
| 再来一单 | `reorder` |
| 分享 | `share` |
| 追单 | `追加商品` |
| 催单 | `催单` |

- 「追单」按钮发出的 `action` 是 `追加商品`，载荷的取值里没有 `追单`。
- 本楼层只有这两个事件。`buttonPress` 的契约说明里提到的 payPress、cancelPress、reorderPress、sharePress 不是事件名，写进页面配置的 `on` 会被 `pnpm check:pages` 报 `E_EVENT_UNKNOWN`。
- 所有操作按钮共用 `buttonPress`：给它绑定的动作，点哪个按钮都会执行（订单详情页目前绑的是同一条 toast「操作按钮已按下」）。页面动作没有按载荷分支的写法；需要记下点的是哪个按钮时，可以在 `set` 动作的 `value` 里用 `{ "$event": "action" }` 取载荷字段（见 `docs/guides/page-config.mdx`「四种引用」）。
- 没有绑定动作的事件，对应控件渲染成不可交互元素（`ctx.handler` 返回 `undefined`，交给 `OptionalPressable`）：外观照常，但不能点、不能聚焦。

## 结构与设计变量

- 白底圆角卡片（`bg-card rounded-card`），四周内边距 `space.15`，摘要区与按钮行之间 `space.15`；宽度随容器，不固定。
- 摘要：`statusTitle` 用 `type-header-16 text-primary`；`statusNote` 用 `type-standard-14 text-secondary`，两行间隔 `space.6`。
- 按钮行两端对齐：左边是「更多」（`type-standard-14 text-primary`）或金额（「¥」用 `type-standard-12 text-secondary`，数字用 `type-header-20 text-primary`），右边是按钮组，按钮间隔 `space.6`。
- 按钮：高 `size.30`，左右内边距 `space.12`，文字 `type-standard-14`、行高 `order-action-bar.button-text-line-height`（18px），圆角 `order-action-bar.secondary-radius`（100px，主次按钮共用）。主要按钮 `color.bg.brand` 底、`text-inverse` 字；次要按钮 `color.bg.card` 底、`size.0-5` 宽的 `order-action-bar.secondary-border`（#CCCCCC）描边、`text-brand` 字。
- 3 个组件值见 `packages/tokens/src/component/order-action-bar.json`，都带 `provisional`。

## 常见误用

- 给 `state` 写三种之外的值（如 `completed`）→ 不符合契约，`pnpm check:pages` 报 `E_PROPS`，页面上这个楼层不渲染；已送达的现有写法见「变体选择」
- 只换 `state`、不换 `statusTitle`/`statusNote` → 摘要还是原来的文案
- `totalAmount` 带「¥」→ 会显示两个 ¥；在 `pending-pay` 以外的状态传了也不显示
- 在 `on` 里写 `payPress`、`cancelPress` 这类名字 → 不是本楼层的事件，按钮统一走 `buttonPress`
- 放进 `footer` 插槽 → 契约 `slots` 只有 `content`，页面引擎报 `E_BLOCK_SLOT`

## 示例

文档站的 3 个示例与契约变体同名：`pending-pay`（待支付，带金额）、`pending-sort`（待分拣，带补充说明）、`in-transit`（配送中，带补充说明），每个都有截图基准。

订单详情页切到待支付的写法（`content/pages/order-detail/page.json` 的 `states`，与它引用的 `content/mocks/order-detail.json` 里的数据）：

```json
{
  "states": {
    "pending-pay": {
      "label": "待支付态",
      "patch": {
        "orderActionBar": { "$mock": "order-detail.actionBarPendingPay" }
      }
    }
  }
}
```

```json
{
  "actionBarPendingPay": {
    "state": "pending-pay",
    "statusTitle": "等待支付（剩余 14:32 自动取消）",
    "totalAmount": "89.50"
  }
}
```

```tsx
import { blocks, demoBlockContext } from '@ddmc-ds/blocks'

blocks.OrderActionBar.render(
  { state: 'in-transit', statusTitle: '尽快送达（预计 16:30 前）', statusNote: '因特殊时期配送量大，暂时取消超时补偿，敬请谅解' },
  demoBlockContext('order-action-bar-1'),
)
```

## 触控热区

操作按钮挂 `hit-area-min-y`：纵向扩到 44px，横向保持自身宽度。按钮视觉高 30px，宽度都在 44px 以上（实测最窄的「分享」约 52px）。

「更多」挂 `hit-area-min`（接手 T4 由 `hit-area-min-y` 改过来）：视觉约 28×16，四周对称扩到 44×44——它在按钮行最左边，左侧是卡片内边距、上方是摘要与按钮行之间 `space.15` 的空白，扩出去不会压到别的目标，探针 5 个都落在自己身上——由测试钉住：`packages/blocks/test/browser/touch-targets.test.tsx:359`（pending-sort、in-transit 各一条，参考机型视口；下面的楼层例外 `'*'` 允许每个目标最多 2 个探针落在别处，这两条断言「更多」一个都不落在别处；接手 T4 修复轮 1，评审 M-4）。改之前它只在 `pending-sort`、`in-transit` 出现、热区 28×44 宽度不足，而触控探针当时只渲染第一个变体 `pending-pay`，一直没量到；接手 T4 让探针遍历全部变体后才暴露。

触控热区守卫（`packages/blocks/test/browser/touch-targets.test.tsx`，遍历全部 3 个变体）给本楼层登记了例外 `TOUCH_EXCEPTIONS.OrderActionBar`：所有目标每 5 个探针里允许最多 2 个没落在自己身上。原因（接手 T4 按实情改写）：操作按钮高 30（Figma 订单操作实例 `25708:176003` 的 Button/_Button Large 80×30），`hit-area-min-y` 扩到 44 后顶/底探针落在状态标题行或相邻按钮上；本楼层没有 ddds 对应物，原来写的「Figma 与 ddds 一致」不实。按设计负责人授权暂保留，由接手 T11 按 Figma 重做后重新评估（治理项 `rules.touchTargetExceptions`）。
