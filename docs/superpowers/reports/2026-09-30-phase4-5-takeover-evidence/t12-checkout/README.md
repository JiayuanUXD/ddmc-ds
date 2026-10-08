# T12 证据：提单页按 Figma 帧 25720:188895 补齐

取数依据：`../t10-figma/inventory.md` §1.1 与 `../t10-figma/trees/25720-188895.txt`（文件 `AJikPirZmrpaP59L6Gqhnn`「DDMC APP UI Kits」）。本任务没有调用 Figma API，切图全部取自 `../t10-figma/images/`。

## 模块 → 实现

| 帧里的模块（节点） | 实现 |
|---|---|
| 背景 `25720:188896`（组件 `21814:32819`「常规」） | SecondaryTemplate `headerBackdrop`；组件值 `secondary-template.header-backdrop-height`、`secondary-template.header-backdrop` |
| 头部 `25720:188898`：StatusBar `25720:188899`、标题行 `25720:188900` | SecondaryTemplate `header: immersive` + `titleSize: large`（ui NavBar 新档位，`nav-bar.title-large` 18/22/600）；头部照帧放进内容流 |
| 通知条 `25720:188906`（组件 `10139:52293` 白色） | 新楼层 PageNotice + ui NoticeBar 新类型 `white` |
| 收货地址模块 `25720:188907` | CheckoutAddressDelivery 2.0.0（重做） |
| 甬道商卡 `25720:188929` | OrderItemCorridor（T11） |
| 绿卡会员 `25720:188930` | 新楼层 CheckoutMemberCard |
| 价格明细模块 `25720:188948` | 新楼层 CheckoutPriceDetail（提单页不再用 PriceEstimate） |
| 支付栏 `25720:189034` | CheckoutPayBar 2.0.0（重做） |
| Home Indicator `25720:189041` | 二级页骨架原有的 HomeIndicator |

## 帧里的占位文字（不进 mock，对应的可选说明行不传）

- `25720:188986`「请改为线上真实文案」：价格明细「包装费」行的说明（可见）→ `rows[].note` 不传；包装费行因此 34 高（帧 51）。
- `I25720:188987;929:14792`、`25720:189032`：同样的占位文字，在帧里本来就 `visible=false`，不还原。
- `25720:189017`「包装费」：小计行左侧 `op=0` 的占位层，不还原。
- 通知条文字层 `I25720:188906;4566:38521` 的内容是防疫时期文案「疫情期间订单激增…」（Q9 取 B：结构保留、mock 换中性文案）：mock 用同一文字层的层名「开启消息通知，及时获取订单配送信息」，不另编文案。

## 暂不做 / 与帧的差异（每条写原因）

| 项 | 帧 | 实现 | 原因 |
|---|---|---|---|
| 标题行高 | 44（`25720:188900`） | NavBar 42 | Q10 取 A（授权按推荐），治理项 `rules.navBarHeightConflict`；下面的楼层整体比帧高 2 |
| 余额开关 | 43×26 r=13（`I25720:189012;930:13468`） | ui Switch medium 48×24 | ui Switch 没有这一档；本任务的 ui 改动范围只到 NoticeBar、NavBar（计划 Files）。行高仍按 44 |
| 配送费行高 | 41（划线价 SF UI Text 14/16.71） | 40 | 按 G5 把 16.71 归并到 `text.standard.14`（行高差 0.71） |
| 提单页背景「大促」变体 | 组件集 `21814:32818` 有 | 不做 | 远程库组件、按 key 查不到（inventory §2.5），按 P8 不凭印象补 |
| 页签左块阴影 | 伸到右页签上 | 只在裁切的视觉层里 | 「站点自提」按钮放在不裁切的控件层，热区才不会被页签条的 clip 裁掉；阴影伸到右页签的部分仍在视觉层里画出 |
| 小计行上分隔线 | 内阴影 + 两条白色内阴影遮两端（右端带 4 模糊） | 左右各缩进 9 的 0.5 inset box-shadow | 等价画法，右端没有 4 的模糊过渡 |
| 绿卡会员底色渐变 | #FFFFFF 18% → #EFFFF1，把手 (-0.5,0.48)→(0.45,1.58) | 103.31°，#F9FFFA 0% → #EFFFF1 50.21% | 按把手在 372×76 的框里换算（近似），变量描述写明 |
| 没有绑定余额开关时 | — | 原生 disabled（半透明） | P1-R11 不渲染点了没反应的控件；ui Switch 没有「视觉不变但不可交互」的形态 |
| 勾选 / 余额切换后的金额 | 帧里没有数字（帧里小计 ¥17、待支付 ¥88 本身也对不上） | 只切页面变量，金额保持帧里原文 | 不推算，写进治理项 `rules.orderPagesStatesSource` 的 detail |
| 「未选收货地址」状态、「站点自提」页签内容 | 帧里没有 | 删除状态；页签渲染但不绑定 | Q7 取 C（授权按推荐），治理项 `rules.orderPagesStatesSource` |
| 行右侧箭头、问号 | 有图形，没有去向设计 | 不做成控件 | P9；同 T11 对 OrderItem 小贴士的处理 |
| 「Right-居右」7×16 箭头 | 组件 `19516:58222` | T10 切图 `25720:188928` | 图标库没有这个窄箭头（inventory §3） |

## 图文对应（content/assets）

| 图 | 出处 | mock 里的标题 |
|---|---|---|
| `content/assets/checkout/product-yuanqi-qipaoshui.png` | Figma `AJikPirZmrpaP59L6Gqhnn` `I25720:188929;4470:134375;2760:5088`（T10 `images/I25720-188929-4470-134375-2760-5088.png`，162×162；帧里泳道 8 张图 md5 相同，inventory §3） | 「元气森林气泡水」×8（`content/mocks/checkout.json` 的 `items.items`，`PROVENANCE.json` 的 subject 相同） |

楼层自带的切图（不进 content/assets）：`checkout-address-delivery/assets/tab-connector.png`（`25720:188911`）、`checkout-address-delivery/assets/arrow-right.png`（`25720:188928`，价格明细也用）、`checkout-member-card/assets/green-card-logo.png`（`25720:188933`）。

## TDD 记录补记（修复轮 1，评审 Important 1）

RED（`tdd/red-*.log`）之后、GREEN 之前，对本任务新写的测试做过这些改动：
- 改了 4 处，都没有放宽：分隔线断言由 border 改为 inset box-shadow；价格明细整块高 325→307、配送费行高 41→40；状态栏颜色改量时间文字；「-¥50」按行定位。
- **删除了 1 处**：`checkout-blocks.test.tsx` 小计用例的「¥」14/16/700（`25720:189028`）断言。这是放宽，主体报告漏写；实现一直满足这条断言，修复轮 1 已恢复。
- **新增了 1 条用例**：`checkout-page.test.tsx`「点地址 → 打开选择收货地址占位浮层」不在 RED 日志里（RED 10 条、GREEN 11 条）。
修复轮 1 另加 1 条断言：绿卡会员「顶」行间距 24（`25720:188938`）。日志在 `fix1/`。

## 文件

- `tdd/red-t11-minors.log`、`tdd/green-t11-minors.log`：前置的 T11 评审 Minor 1–3（提交 `4226af4`）。
- `tdd/red-*.log`：主体实现前的失败测试（blocks 浏览器/单元、真实提单页、page 单元、ui 浏览器/单元、出处、治理）。
- `tdd/green-*.log`：同样的命令在实现后的结果。
- `baselines.md`：截图基准逐张原因。
- `gates/`：干净检出上的 P1 门禁原始输出、`commit.txt`、`summary.md`（主体提交之后补）。
- `fix1/`：修复轮 1 的聚焦测试日志、基准重录日志，以及修复提交上的 P1 门禁（`fix1/gates/`）。
