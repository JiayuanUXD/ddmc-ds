# 订单履约时间轴（OrderTimeline）设计与实现规范

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，2026-10-01；(d) 等由接手 T4 同日按新增的测试更新；只写仓库里能核实的内容）：
- (a) API：符合。事件 `contactRider`（`{ phone }`）、`statusDetailPress`（无载荷）；
- (b) 视觉证据：对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §3.23（第 445 行）1 行；复验收逐行核对（`docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/ra-logs/table-verify.txt`）：没有出处。ddds `src/dev/pages/` 没有订单详情页；D-2 的订单详情帧 25708:175995 里，「信息」帧 25708:175996 的 8 个模块是订单详情/状态栏、通知条、订单操作、小哥面板、预约时间/收货地址、鱼塘、广告位、商品信息（复验收证据 `docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/ra-logs/figma-nodes.txt` 第 428、435、463、574、674、699、713、736 行），没有时间轴；
- (c) 示例：契约变体 2 个（delivering、completed），示例 2 个（`order-timeline.demos.tsx:7`、`:29`），一一对应；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:123`、`:124`（`contactRider` `{ phone: '13912345678' }`、`statusDetailPress`），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`，聚焦后按 Enter）两组逐条执行，断言恰好发出一次、载荷符合契约（接手 T4）；接手 T13 删除本楼层时一并删掉这两条用例与 `COVERED_BLOCKS` 里的名字；
- 转为 stable 的条件：不适用——接手计划「待设计负责人决定」Q8 已按设计负责人授权取 A：接手 T13 按 D-2 重做订单详情后删除本楼层。若改为保留，需要设计来源与逐项对照。

## 1. 结构与排版
- 订单详情页顶部主状态区块，白色圆角卡片，包含订单整体状态大字标题、状态描述。
- 包含可选的骑士联系人卡片与拨打电话快捷按钮。
- 下方展示横向履约节点进度轴（小圆点、步骤名、完成时间点及连线）。

## 2. 状态与交互
- 点击联系骑士触发 `contactRider`，传递 `{ phone }`。
- 点击顶部状态区域触发 `statusDetailPress`。
- 页面里这两个事件打开的是占位浮层（接手 T5，D-6：浮层保留并标注）：订单详情页 `contactRider` 打开 `riderContact`（联系配送员没有设计来源，本原型不实现），`statusDetailPress` 打开 `orderTracking`（履约轨迹需要地图组件，本原型不实现）；面板里只有 SheetTemplate 的 `placeholder` 说明（`content/pages/order-detail/page.json`）。本楼层按 Q8 由接手 T13 删除，届时两个浮层改由重做后的楼层打开或按 P9 不绑定。

## 3. 变量约束
- 背景使用 `vars.color.bg.card` 与 `vars.color.bg.brandSubtle`。
- 节点激活颜色使用 `vars.color.bg.brand` 与 `vars.color.brand.default`。
- 文本使用 `type-header-18 text-primary`、`type-header-14 text-brand`、`type-standard-12 text-secondary`、`type-standard-10 text-tertiary`。
- 尺寸间距统一使用 `vars.space` 与 `vars.size`。
