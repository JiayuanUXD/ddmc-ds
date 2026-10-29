# 页面通知条（PageNotice）使用规则

> 视觉源：Figma `AJikPirZmrpaP59L6Gqhnn`（DDMC APP UI Kits）提单页帧 `25720:188895` 的「通知条」实例 `25720:188906`（组件 `10139:52293`「左边=icon+文字信息, 右边=关闭, 颜色=白色」）；订单详情帧 `25708:175995` 的「通知条」实例 `25708:176002`（组件 `10079:54927`「左边=关闭+文字信息, 右边=按钮, 颜色=白色」，接手 T13）。取数依据：`docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/inventory.md` §1.1。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T12 新建；只写仓库里能核实的内容）：
- (a) API：符合。参数就是 ui NoticeBar 的数据参数（`type`、`layout`、`text`、`iconName`、`imageSrc`、`actionText`、`closable`、`closeAriaLabel`），外加 `visible`（默认 true）；事件 `closePress`、`actionPress` 都没有载荷（接手 T12，主体提交号见本节末行）；
- (b) 视觉证据：通知条本身的视觉全部来自 ui NoticeBar 新类型 `white`（`packages/ui/test/browser/components.test.tsx` 末尾「NoticeBar type="white"」一组）；楼层的计算样式断言 `packages/blocks/test/browser/checkout-blocks.test.tsx:85` 起 2 条（白底 r=12、高 34、内边距 9、左右各留 9；文字与关闭图标颜色），用例名写节点 id。没有组件值。逐项对照见历史对照表（`docs/superpowers/reports/2026-09-29-phase4-5-evidence/`） §5.3 共 6 行（一致 6、偏差 0），`verify-table.mjs` 0 失败、不能自动核对的行有人工结论（接手 T14，证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/`）；偏差逐行写在表的「结论」列；
- (b′) 接手 T13：订单详情的变体（2026-10-28 起写成 `type: white-neutral` + `layout: close-first`；2026-10-29 变体名由 `white-button` 改为 `white-neutral-close-first`），计算样式断言 `packages/blocks/test/browser/order-detail-blocks.test.tsx:72`、`:82`、`:93` 三条（白底 r=12、高 36、内边距 6/9；关闭在左 #999999、文字 14/16/400 #333333；「去开启」渐变按钮），视觉来自 ui NoticeBar 新类型 `white-button`（组件值 `notice-bar.white-button-text`、`notice-bar.close-icon-muted`）；
- (c) 示例：契约变体 3 个（`default`、`white-neutral-close-first`、`with-action`），示例 3 个同名、props 相同；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:273`、`:274`（`closePress`、`actionPress`），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`）两组逐条执行；真实提单页里关闭后真的收起——`packages/page/test/browser/checkout-page.test.tsx:71`；接手 T13 的 `white-button` 变体——`event-payloads.test.tsx:292`、`:293`（`actionPress`、`closePress`），真实订单详情页关闭后收起——`packages/page/test/browser/order-detail-page.test.tsx:178`；「事件全部未绑定时不渲染可交互控件」守卫、触控热区探针、卡片按钮守卫都遍历全部变体；
- 转为 stable 的条件：设计负责人确认文案处理（见「常见误用」第 1 条）；对照表 §5.3 的「偏差」行由设计负责人认可或修复（全局对照表已在接手 T14 重做）；
- 主体提交：接手 T12 `f1718a6`；接手 T13（订单详情变体，当时叫 `white-button`）`ba8d630`。

## 什么时候用

页面内容列里的一条通知（提醒开启消息、配送延误说明、会员到期等）：左边图标 + 一行文字，右边关闭或一个按钮。放在 `content` 插槽，楼层自己留出左右与上方的页面边距（9）。提单页用 `type: "white"`（白底品牌绿字）；订单详情用 `type: "white-neutral"` + `layout: "close-first"`（关闭在左、右侧「去开启」按钮；2026-10-28 前写作 `type: "white-button"`），按钮没有设计去向时不绑定 `actionPress`。

需要用户确认的操作用弹窗；轻量自动消失的反馈用 toast；页面顶部固定的系统通知直接用 ui `NoticeBar`。

## Props 与期望的 mock 路径

提单页把 `content/mocks/checkout.json` 的 `notice` 逐个字段传入（`type`、`iconName`、`text`），`visible` 绑页面变量 `noticeVisible`。

| Prop | 类型 | 说明 |
|------|------|------|
| `type` | `general` \| `important` \| `green-card` \| `white` \| `white-neutral` | ui NoticeBar 的配色；提单页 `white`，订单详情 `white-neutral` |
| `layout` | `default` \| `close-first`（可选，默认 `default`） | ui NoticeBar 的排版；订单详情 `close-first`（关闭在左、不画左图标、渐变按钮）。只有 `white-neutral` + `close-first` 有设计稿 |
| `text` | `string` | 单行，超长省略 |
| `iconName` | 图标名（可选） | 提单页 `Notice` |
| `actionText` | `string`（可选） | 有值才画按钮 |
| `closable` | `boolean`（可选） | 默认 true |
| `visible` | `boolean` | 默认 true；false 时整条不渲染 |

## 事件

| 事件 | 载荷 | 控件 |
|------|------|------|
| `closePress` | 无 | 右侧关闭图标（名称「关闭通知」） |
| `actionPress` | 无 | 右侧按钮（`actionText` 有值时） |

没有绑定的事件，对应控件渲染成不可交互的 `<span>`。页面绑定建议（P9）：`closePress` → `set` 页面变量（如 `noticeVisible` 设为 false），通知条真的收起；`actionPress` 要有真实去向（`navigate` 或打开浮层）才绑定。

## 常见误用

- 把帧里的防疫时期文案「疫情期间订单激增，平台会全力保障供应，稍有延误敬请谅」（`I25720:188906;4566:38521` 的内容）原样写进 mock → 按 Q9 取 B（设计负责人授权按推荐执行），结构保留、mock 换中性文案；提单页用的是同一文字层的层名「开启消息通知，及时获取订单配送信息」，不是另编的文案
- 关闭只弹 toast「已关闭」 → 违反 P9；绑 `set` 让它真的收起
- 自己再包一层左右边距 → 楼层已经留了 9

## 结构与设计变量

- 外包 div：左右与上方 `space.page.gutter`（9，内容列 Frame 59 `25720:188897` pad 0/9/0/9、gap 9）。通知条宽度随容器。
- 通知条：ui `NoticeBar`，视觉见 `packages/ui/src/notice-bar/rules.md`。`white` 类型：`color.bg.card` 底、`radius.card`、内边距 `space.9`、高 34；图标与文字间距 `space.3`、文字与关闭间距 `space.9`；文字 `type-standard-12` `color.text.brand`；关闭图标 `color.text.tertiary`。

## 示例

```json
{ "type": "white", "iconName": "Notice", "text": "开启消息通知，及时获取订单配送信息", "visible": { "$var": "noticeVisible" } }
```

## 触控热区

关闭图标 16×16 挂 `hit-area-min-e`（纵向对称扩到 44、横向只往右扩），按钮挂 `hit-area-min-y`；都由 ui NoticeBar 负责。触控热区探针遍历全部变体，本楼层没有例外。
