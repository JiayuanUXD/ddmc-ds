# 小哥面板（OrderRiderPanel）使用规则

> 视觉源：Figma `AJikPirZmrpaP59L6Gqhnn`（DDMC APP UI Kits）订单详情帧 `25708:175995` 的「小哥面板」实例 `25708:176004`（组件 `10204:53878`）。取数依据：`docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/inventory.md` §1.2、§2.4。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T13 新建；只写仓库里能核实的内容）：
- (a) API：符合。参数 `riderName`（必填）、`avatar`、`unreadCount`、`safetyNote`、`checkTags`（后两个是 Q9 取 B 保留的防疫结构，可选）；事件 `chatPress`、`callPress` 都没有载荷；
- (b) 视觉证据：计算样式断言 `packages/blocks/test/browser/order-detail-blocks.test.tsx:109`、`:121`、`:132`、`:148` 四条（外框与内容、头像与名字、联系入口与角标、传入防疫结构时的颜色），用例名写节点 id。组件值 `order-rider-panel.*` 8 个，描述写 Figma 节点 id 与原值（`packages/tokens/test/provenance.test.ts` 的 `CHECKED_GROUPS` 守着）。逐项对照见历史对照表（`docs/superpowers/reports/2026-09-29-phase4-5-evidence/`） §5.7 共 14 行（一致 13、偏差 1），`verify-table.mjs` 0 失败、不能自动核对的行有人工结论（接手 T14，证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/`）；偏差逐行写在表的「结论」列；
- (c) 示例：契约变体 1 个（`default`），示例 1 个同名、props 相同；防疫结构按 Q9 取 B 不进示例；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:288`、`:289`，由同文件「真实点击」（`:221`）与「键盘触发」（`:231`）两组执行；真实订单详情页两个入口打开联系配送员占位浮层、待支付态不显示——`packages/page/test/browser/order-detail-page.test.tsx:129`、`:107`；无处理器守卫、触控热区探针、卡片按钮守卫都遍历全部变体；
- 转为 stable 的条件：联系入口的去向有设计（Q7）；「Check 5」勾图标有切图或进图标库（见下）；对照表 §5.7 的「偏差」行由设计负责人认可或修复（全局对照表已在接手 T14 重做）；
- 主体提交：接手 T13 `ba8d630`。

## 什么时候用

订单配送中、已经有骑手时，展示骑手头像与名字，右边「在线联系」（可带未读数）与「拨打电话」两个入口。放在 `content` 插槽（订单详情帧里在订单操作卡片下面），楼层自己留出左右与上方的页面边距（9）。没有骑手的状态（如待支付）不要显示：页面用 `visible` 绑页面变量隐藏整块。

## Props 与期望的 mock 路径

订单详情页传 `content/mocks/order-detail.json` 的 `rider`（`riderName`、`unreadCount`），`visible` 绑页面变量 `riderVisible`（待支付状态设为 false）。

| Prop | 类型 | 说明 |
|------|------|------|
| `riderName` | `string` | 14/16/400 |
| `avatar` | `string`（可选） | 不传用帧里的骑手默认头像（组件 `2922:18848` 切图） |
| `unreadCount` | `number`（可选） | 「在线联系」角标；不传或 0 不显示 |
| `safetyNote` | `string`（可选） | 组件母版顶部「安心配送」头部的说明；帧里隐藏，不传不显示 |
| `checkTags` | `string[]`（可选） | 组件母版底部的检测标签行；帧里隐藏，不传不显示 |

## 事件

| 事件 | 载荷 | 控件 |
|------|------|------|
| `chatPress` | 无 | 「在线联系」 |
| `callPress` | 无 | 「拨打电话」 |

没有绑定的入口渲染成不可交互的 `<span>`。订单详情页两个都绑 `openOverlay riderContact`（联系配送员占位浮层，D-6）。

## 常见误用

- 把帧里隐藏的防疫文案（「骑手每日进行防疫检测」、体温正常/核酸阴性等）写进 mock → 按 Q9 取 B（治理项 `rules.epidemicContent`），结构保留、mock 不传；帧实例里这两块本来就是 `visible=false`
- 待支付等没有骑手的状态仍显示面板 → 用页面变量隐藏
- 联系入口只弹 toast → 违反 P9

## 结构与设计变量

- 外包 div：左右与上方 `space.9`。外框 `radius.card` 裁切，纵向排列。
- 白色内容（`I25708:176004;10204:53722`）：`color.bg.card`、`radius.6`、内边距 `space.9`/`space.15`、间距 `space.12`；有防疫头部时上移 `space.6` 叠在头部上（帧里 gap −6）。
- 主行（`10204:53723`）两端对齐：头像 `order-rider-panel.avatar-size`（40）+ 间距 `space.9` + 名字 `type-standard-14`；右侧两列各 `size.44` 宽、间距 `space.18`：图标 24（「其他icon」`2922:18933`/`2922:18949`，图标库没有这两个，用 T10 导出的切图）+ 间距 `space.3` + `type-standard-11` 文字。
- 角标：ui `Badge`（count、large、bordered），叠在「在线联系」图标右上。帧里是 15×15 `#FF4D4D` 外描边 1（`10204:53731`），ui Badge 是 16×16 `color.status.error`（#FF3133）——按计划用 ui Badge，尺寸与色值有这点差异。
- 防疫头部（可选，`10204:53704`）：底 `order-rider-panel.safety-bg`、内边距 9/12/15/12、间距 6；「安心配送」切图高 `order-rider-panel.safety-badge-height`（22）+ 0.5×10 竖线 `order-rider-panel.safety-divider`；说明 `order-rider-panel.safety-text-font` `order-rider-panel.safety-text`。
- 检测标签（可选，`10204:53736`）：间距 9；标签底 `order-rider-panel.safety-bg`、`radius.3`、内边距 1.5/3、间距 1；12 的图标框里画 9×9 圆点 `order-rider-panel.check-dot`，文字 `type-paragraph-12` `order-rider-panel.check-text`。「Check 5」（`2922:18974`）里的白色勾线（`I10204:53738;449:14371`）图标库没有、T10 没有导出切图，按 P8 没有凭印象补，只画了圆点。

## 触控热区

两个联系入口 44×41，挂 `hit-area-min-y`（纵向扩到 44，横向本来就是 44）；两列间距 18，热区不重叠。触控热区探针遍历全部变体，本楼层没有例外。

## 组件内边距（2026-11-03）

骑手面板检测标签的上下内边距使用 `order-rider-panel.check-tag-padding-y`（1.5px，引用 `dimension.1-5`），由现有公共间距迁移为组件变量；取值与浅色、深色外观均保持不变。
