# 订单奖励入口（OrderRewardEntry）使用规则

> 视觉源：Figma `AJikPirZmrpaP59L6Gqhnn`（DDMC APP UI Kits）订单详情帧 `25708:175995` 的「鱼塘」`25708:176008`。取数依据：`docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/inventory.md` §1.2。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T13 新建；只写仓库里能核实的内容）：
- (a) API：符合。参数 `title`、`text`（必填）、`highlight`、`icon`；事件 `press` 没有载荷；
- (b) 视觉证据：计算样式断言 `packages/blocks/test/browser/order-detail-blocks.test.tsx:189`、`:204` 两条（白底 r=12、高 45、内边距、图标 27 与间距 6；文字与红色数量），用例名写节点 id。组件值 `order-reward-entry.icon-size`。全局对照表由接手 T14 重做；逐项对照见对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §5.9 共 7 行（一致 7、偏差 0），`verify-table.mjs` 0 失败、不能自动核对的行有人工结论（接手 T14，证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/`）；偏差逐行写在表的「结论」列；
- (c) 示例：契约变体 1 个（`default`），示例 1 个同名、props 相同；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:290`，由同文件「真实点击」（`:221`）与「键盘触发」（`:231`）两组执行；真实订单详情页不绑定、不是控件——`packages/page/test/browser/order-detail-page.test.tsx:146`；无处理器守卫、触控热区探针、卡片按钮守卫都遍历全部变体；
- 转为 stable 的条件：去向有设计（Q7）；对照表 §5.9 的「偏差」行由设计负责人认可或修复（全局对照表已在接手 T14 重做）；
- 主体提交：接手 T13 `ba8d630`。

## 什么时候用

订单详情里一行「图标 + 标题 …… 红色数量 + 说明 >」的奖励入口（如叮咚鱼塘饲料）。整卡是一个入口。放在 `content` 插槽，楼层自己留出左右与上方的页面边距（9）。

## Props 与期望的 mock 路径

订单详情页传 `content/mocks/order-detail.json` 的 `reward`。

| Prop | 类型 | 说明 |
|------|------|------|
| `title` | `string` | 左侧标题 |
| `highlight` | `string`（可选） | 右侧开头的红色部分（`text-price`） |
| `text` | `string` | 右侧其余文字 |
| `icon` | `string`（可选） | 不传用帧里的鱼塘图标（`25708:176010` 切图） |

## 事件

| 事件 | 载荷 | 控件 |
|------|------|------|
| `press` | 无 | 整卡 |

没有绑定时整卡渲染成不可交互的 `<span>`。订单详情页的鱼塘没有设计去向（Q7），不绑定。

## 常见误用

- 绑一个只弹 toast 的动作「打开鱼塘」→ 违反 P9；没有去向就不绑定

## 结构与设计变量

- 外包 div：左右与上方 `space.page.gutter`；整卡 `color.bg.card`、`radius.card` 裁切、内边距 `space.9`/`space.15`、两端对齐、间距 `space.15`；以 `<button>` 渲染时写左对齐与铺满（交接 §5.5）。
- 左组（`25708:176009`）间距 `space.6`：图标 `order-reward-entry.icon-size`（27）+ 标题 `type-standard-14`。
- 右组（`25708:176017`）间距 `space.3`：`type-standard-14` 文字（`highlight` 用 `text-price`，`25708:176018` 的分段色 #FF3133）+ Icon「Right 2」16（`25708:176019` 是组件 `12431:52144`「Left 2」旋转 180°）。

## 触控热区

整卡 372×45，本来就超过 44×44，不挂 `hit-area-*`。触控热区探针遍历全部变体，本楼层没有例外。
