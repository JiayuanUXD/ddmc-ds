# 广告位（AdSlot）使用规则

> 视觉源：Figma `AJikPirZmrpaP59L6Gqhnn`（DDMC APP UI Kits）订单详情帧 `25708:175995` 的「广告位」实例 `25708:176020`（组件 `10079:53892`）。取数依据：`docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/inventory.md` §1.2、§3。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T13 新建；只写仓库里能核实的内容）：
- (a) API：符合。参数 `image`（可选）、`alt`（默认「广告」）；事件 `press` 没有载荷；
- (b) 视觉证据：计算样式断言 `packages/blocks/test/browser/order-detail-blocks.test.tsx:215`（白底 r=12 裁切、高 75、页面边距、默认图加载成功），用例名写节点 id。组件值 `ad-slot.height`。全局对照表由接手 T14 重做；逐项对照见对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §5.10 共 5 行（一致 4、偏差 1），`verify-table.mjs` 0 失败、不能自动核对的行有人工结论（接手 T14，证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/`）；偏差逐行写在表的「结论」列；
- (c) 示例：契约变体 1 个（`default`），示例 1 个同名、props 相同；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:291`，由同文件「真实点击」（`:221`）与「键盘触发」（`:231`）两组执行；真实订单详情页不绑定、不是控件——`packages/page/test/browser/order-detail-page.test.tsx:146`；无处理器守卫、触控热区探针、卡片按钮守卫都遍历全部变体；
- 转为 stable 的条件：有真实广告素材与去向设计；对照表 §5.10 的「偏差」行由设计负责人认可或修复（全局对照表已在接手 T14 重做）；
- 主体提交：接手 T13 `ba8d630`。

## 什么时候用

内容列里一张整宽广告图（白底圆角卡片），整卡可点。放在 `content` 插槽，楼层自己留出左右与上方的页面边距（9）。帧里的广告位是占位：图片层 `I25708:176020;1:19787` 是 `visible=false`，只剩浅灰「叮咚买菜」字标。

## Props 与期望的 mock 路径

订单详情页不传参数，用默认占位图（`25708:176020` 整块的 T10 导出，逐字节搬到 `assets/placeholder.png`）。

| Prop | 类型 | 说明 |
|------|------|------|
| `image` | `string`（可选） | 广告图；卡片高 75，图片 cover 铺满 |
| `alt` | `string` | 替代文字，也是整卡的无障碍名称，默认「广告」 |

## 事件

| 事件 | 载荷 | 控件 |
|------|------|------|
| `press` | 无 | 整卡 |

没有绑定时整卡渲染成不可交互的 `<span>`。订单详情页的广告位没有设计去向（Q7），不绑定。

## 常见误用

- 把占位图当真实广告素材 → 它只是帧里的占位字标
- 绑一个只弹 toast 的动作 → 违反 P9；没有去向就不绑定

## 结构与设计变量

- 外包 div：左右与上方 `space.page.gutter`；整卡 `color.bg.card`、`radius.card` 裁切、高 `ad-slot.height`（75，帧实例 372×75；组件母版 357×90，以实例为准）；以 `<button>` 渲染时写左对齐与铺满（交接 §5.5）。
- 图片 `object-fit: cover` 铺满卡片；高度写成变量，图片加载前卡片也有确定的高度。

## 触控热区

整卡 372×75，本来就超过 44×44，不挂 `hit-area-*`。触控热区探针遍历全部变体，本楼层没有例外。
