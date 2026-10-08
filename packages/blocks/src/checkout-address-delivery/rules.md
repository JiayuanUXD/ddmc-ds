# 提单收货地址（CheckoutAddressDelivery）使用规则

> 视觉源：Figma `AJikPirZmrpaP59L6Gqhnn`（DDMC APP UI Kits）提单页帧 `25720:188895` 的「收货地址模块」`25720:188907`（372×182）。取数依据：`docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/inventory.md` §1.1。接手 T12 按帧整篇重做（原来的「地址 + 配送时段」两行卡片没有设计来源）。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T12 按 Figma 节点整篇改写；只写仓库里能核实的内容）：
- (a) API：符合。参数 `deliveryTabText`、`pickupTabText`、`address`、`contact`、`distanceTip { tag, text, highlight }`、`remarkLabel`、`remark`；事件 `addressPress`、`pickupTabPress` 都没有载荷。原来的 `name`/`phone`/`tag`/`deliveryTime`/`deliveryType`、事件 `deliveryTimePress`（配送时段在甬道商卡里，帧里本楼层没有）与变体 `empty-address`（没有设计来源，Q7 取 C）删除，版本 2.0.0（接手 T12，主体提交号见本节末行）；
- (b) 视觉证据：按 Figma 节点逐项还原，计算样式断言 `packages/blocks/test/browser/checkout-blocks.test.tsx:106` 起 5 条（整块 182 高与左右 9、页签、地址与联系人、地址距离提示、收货备注），用例名写节点 id。组件值 6 个 `checkout-address-delivery.*`，描述写 Figma 节点 id 与原值（`packages/tokens/test/provenance.test.ts` 守着）。全局对照表由接手 T14 重做；逐项对照见对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` §4.9 共 15 行（一致 14、偏差 1），`verify-table.mjs` 0 失败、不能自动核对的行有人工结论（接手 T14，证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/`）；偏差逐行写在表的「结论」列；
- (c) 示例：契约变体 1 个（`default`），示例 1 个同名、props 相同；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:115`、`:116`（`addressPress`、`pickupTabPress`，无载荷），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`）两组逐条执行；真实提单页里点地址打开占位浮层、「站点自提」不可交互——`packages/page/test/browser/checkout-page.test.tsx:47`、`:91`；触控热区探针（全部变体，本楼层不再有例外，地址行另由 `packages/blocks/test/browser/touch-targets.test.tsx:337` 钉住）、卡片按钮守卫都遍历全部变体；
- 转为 stable 的条件：设计负责人确认「常见误用」里列的两处取舍；对照表 §4.9 的「偏差」行由设计负责人认可或修复（全局对照表已在接手 T14 重做）；
- 主体提交：接手 T12 `f1718a6`。

## 什么时候用

提单页（`checkout`）顶部的收货地址卡片：「送货上门 / 站点自提」页签、收货地址与联系人、地址距离提示、收货备注。放在 `content` 插槽，一个页面一个实例；楼层自己留出左右与上方的页面边距（9）。配送时段不在这里，在下面的 `OrderItemCorridor`（`deliveryPress`）。

## Props 与期望的 mock 路径

提单页整份用 `content/mocks/checkout.json` 的 `address`（`{ "$mock": "checkout.address" }`）。

| Prop | 类型 | 说明 |
|------|------|------|
| `deliveryTabText` / `pickupTabText` | `string` | 默认「送货上门」「站点自提」 |
| `address` | `string` | 一行，16/18/500，超长省略 |
| `contact` | `string` | 整段文字，如「叮小咚  16660654099」 |
| `distanceTip` | `{ tag, text, highlight? }`（可选） | 「温馨提示」+ 文案，`highlight` 那一段标红 |
| `remarkLabel` / `remark` | `string` | 备注行，`remark` 右对齐一行 |

## 事件

| 事件 | 载荷 | 控件 |
|------|------|------|
| `addressPress` | 无 | 地址与联系人两行（名称「选择收货地址」） |
| `pickupTabPress` | 无 | 「站点自提」页签 |

没有绑定的事件，对应控件渲染成不可交互的 `<span>`。页面绑定建议（P9）：`addressPress` → 打开 D-6 的占位浮层 `addressSelector`；`pickupTabPress` 在帧里没有站点自提的内容设计（Q7 取 C），不绑定。收货备注行的箭头没有去向设计，本楼层不把它做成控件。

## 常见误用

- 写旧参数 `name`/`phone`/`tag`/`deliveryTime`，或在 `on` 里写 `deliveryTimePress` → 已删除；配送时段绑在 `OrderItemCorridor` 的 `deliveryPress` 上
- 为「未选地址」造一份空地址 mock → 帧里没有这个状态（Q7 取 C，治理项 `rules.orderPagesStatesSource`），`address`、`contact` 是必填
- 地址距离提示用了组件变体「50m<M<100m」（`5702:192106`），文案却是「300m以上」——帧里本来如此（inventory §7 第 2 条），照帧写，不自己改文案

## 结构与设计变量

- 外包 div：左右与上方 `space.page.gutter`（9）。卡片白底、`radius.card`、纵向间距 `space.12`。
- 页签（`25720:188908`）：高 `size.36`，`bg-page`，上两角 `radius.card`，裁切；左「送货上门」白底 + `checkout-address-delivery.tab-shadow`（0 0 28 #000@0.06，`25720:188909`），文字 `type-header-16 text-primary`；中间异形连接切图（`assets/tab-connector.png`，`25720:188911`）宽 `checkout-address-delivery.tab-connector-width`（50）；右「站点自提」`type-standard-14 text-tertiary`。两侧等宽。帧里页签条是裁切的，所以分两层：裁切的视觉层画选中块、阴影与切图，不裁切的控件层放「站点自提」按钮，它的 44 热区不会被裁掉。左块阴影只在视觉层里，伸到右页签上的部分与帧一致；连接切图自带阴影。
- 下半（`25720:188917`）：左右 `space.9`、间距 `space.12`。
  - 地址（`25720:188922`，组件 `21814:31524`）：间距 `space.6`；地址 `type-header-16 text-primary` + 右箭头（「Right-居右」`19516:58222`，图标库没有这个 7×16 的窄箭头，用 T10 切图 `assets/arrow-right.png`，宽 `checkout-address-delivery.arrow-width`、高 `size.16`）；联系人 `type-standard-14 text-tertiary`。
  - 地址距离提示（`25720:188923`）：`bg-status-error-subtle`（Figma #FFF7F9，ΔE2000 1.22，G5 复用）、`radius.9`、上下 `space.9` 左 `space.6`、间距 `space.6`；「温馨提示」`type-standard-11 text-status-error`，底 `checkout-address-delivery.tip-tag-bg`（#FFE9EA）、`radius.3`、上下 `space.2` 左右 `space.3`；文案 `type-standard-12`，颜色 `checkout-address-delivery.tip-text`（#333333），`highlight` 用 `text-status-error`。
  - 收货备注（`25720:188924`）：上边线 0.5 `checkout-address-delivery.remark-border`（#EBEBEB，内侧描边用 inset box-shadow 画）、上下 `space.12`、间距 `space.6`；标题 `type-header-14 text-primary`；内容 `type-standard-14 text-primary` 右对齐 + 右箭头。
- 帧里隐藏的「距离较远」行（`25720:188918`）不还原。
- 页面头部的标题栏比帧矮 2（NavBar 42、帧 `25720:188900` 44，Q10 取 A，治理项 `rules.navBarHeightConflict`），本楼层在页面里的位置因此比帧高 2。

## 示例

```json
{
  "address": "上海市浦东新区鑫智慧企业园2号楼11",
  "contact": "叮小咚  16660654099",
  "distanceTip": { "tag": "温馨提示", "text": "所选地址距离您300m以上，请仔细核对", "highlight": "300m" },
  "remark": "联系不上我时放家门口；到了不要敲门"
}
```

## 对齐与触控热区

- 地址两行在有 `addressPress` 时渲染成 `<button>`，显式写 `w-full text-left`（交接 §5.5，`packages/blocks/test/browser/card-buttons.test.tsx` 守着）；挂 `hit-area-min-y`（40 高扩到 44）。
- 「站点自提」页签 36 高，挂 `hit-area-min-y`，上下各伸出 4：上面是页面边距，下面离地址行还有 12，不重叠。
- 原来登记的触控例外（未填地址时地址行与配送时段行热区重叠，接手 T4 新增）随重做删除，治理项 `rules.touchTargetExceptions` 已按授权重新入账。
