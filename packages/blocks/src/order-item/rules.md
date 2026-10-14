# 订单商品项（OrderItem）使用规则

> 已确认（2026-10-08）：按 Figma 节点重做后改写；设计负责人 2026-09-30 决定三份 rules.md 恢复为草稿、按 Figma 重做后再确认，接手 T11 评审通过后由主会话依据设计负责人授权确认（Q6，治理项 `rules.orderBlocksRulesDraft`）。
>
> 视觉源：Figma `AJikPirZmrpaP59L6Gqhnn`（DDMC APP UI Kits）订单详情_配送中帧 `25708:175995` 的「商品信息」模块 `25708:176021`：商品卡片组件 `10204:25180`（帧实例 `25708:176022`…`25708:176027`）、「还有N种商品」`25708:176028`、费用列表（「列表」组件 `10137:19073`，帧实例 `25708:176031`…`25708:176035`）。取数依据：`docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/inventory.md` §1.2、§2.3、§6。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T11 按 Figma 节点整篇改写；只写仓库里能核实的内容）：
- (a) API：符合。参数 `items[]`（`id`、`title`、`image`、`options`、`unitPrice`、`paidPrice`、`quantityText`、`tags`、`tip`、`hints`、`showRefund`、`showAddToCart`）、`moreText`、`feeRows[]`；事件 `itemPress`、`refundPress`、`addToCartPress`（载荷都是 `{ id }`）、`morePress`（无载荷）。原来的 `spec`/`price`/`originPrice`（帧里没有划线价）与事件 `addToCart` 改掉（接手 T11，提交 `aab4c8c`）；
- (b) 视觉证据：按 Figma 节点逐项还原，计算样式断言 `packages/blocks/test/browser/order-blocks.test.tsx:54` 起（390 与 375 两种容器下左右都留 9）、`:139` 起 4 条（「申请退款」「加购物车」描边按钮、商品图 75×75 r=9 与标题 14/16/400 且没有划线价、「还有 N 种商品」与费用行、附加区先提示条后小贴士——接手 T12 前置小项，提交 `4226af4`），用例名写节点 id。组件值 4 个 `order-item.*`，描述写 Figma 节点 id（`packages/tokens/test/provenance.test.ts` 守着）。逐项对照见历史对照表（`docs/superpowers/reports/2026-09-29-phase4-5-evidence/`） §5.12 共 12 行（一致 11、偏差 1），`verify-table.mjs` 0 失败、不能自动核对的行有人工结论（接手 T14，证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/`）；偏差逐行写在表的「结论」列；
- (c) 示例：契约变体 2 个（`default`、`with-refund`），示例 2 个同名、props 相同；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:136`–`:139`（4 个事件各一条），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`）两组逐条执行；「事件全部未绑定时不渲染可交互控件」守卫、触控热区探针、卡片按钮守卫都遍历全部变体；
- 转为 stable 的条件：设计负责人确认本文件（`rules.orderBlocksRulesDraft`）；对照表 §5.12 的「偏差」行由设计负责人认可或修复（全局对照表已在接手 T14 重做）。

## 什么时候用

订单详情页（`order-detail`）的「商品信息」模块：一张白底圆角卡片里逐件列出商品（只读，没有勾选框和数量步进器），可在商品下面接「还有 N 种商品」展开行和费用行。放在 `content` 插槽。

购物车里要勾选、改数量用 `CartItemGroup`；提单页的横排商品图用 `OrderItemCorridor`。

## Props 与期望的 mock 路径

订单详情页用 `content/mocks/order-detail.json` 的 `items`，整份作为 props（`{ "$mock": "order-detail.items" }`）。

| Prop | 类型 | mock 路径 | 说明 |
|------|------|------|------|
| `items[].id` | `string` | `order-detail.items.items[].id` | 事件载荷里的 `id` |
| `items[].title` | `string` | `…title` | 14/16/400，最多 2 行；也用在商品图按钮的无障碍名称「查看<标题>」 |
| `items[].image` | `string` | `…image`（`{ "$asset": "cart/product-yuanqi.png" }` 这类） | 75×75 |
| `items[].options` | `string[]`（可选） | — | 规格行，如「处理方式: 清洗干净」 |
| `items[].unitPrice` | `string`（可选） | `…unitPrice` | 整行文字，如「单价: ¥8.90/瓶」 |
| `items[].paidPrice` | `string` | `…paidPrice` | 右侧整段文字，如「实付￥8.90/瓶」「赠品」 |
| `items[].quantityText` | `string` | `…quantityText` | 右侧整段文字，如「数量: 1瓶」 |
| `items[].tags` | `{ text, tone }[]`（可选） | — | `tone`：`discount` 折扣、`marketing` 营销（带右箭头）、`neutral` 说明 |
| `items[].tip` | `string`（可选） | — | 「小贴士」一行 |
| `items[].hints` | `{ tag, text }[]`（可选） | — | 灰底提示条，如「称重退差价」 |
| `items[].showRefund` | `boolean`（可选） | — | 「申请退款」：组件母版可见、帧里隐藏，默认不显示 |
| `items[].showAddToCart` | `boolean`（默认 `true`） | `…showAddToCart` | 「加购物车」 |
| `moreText` | `string`（可选） | — | 如「还有1种商品」 |
| `feeRows` | `{ label, value, highlight? }[]`（可选） | — | `highlight` 只给「实付金额」（红色 14/16/500） |

## 事件

| 事件 | 载荷 | 控件 |
|------|------|------|
| `itemPress` | `{ id }` | 商品图（无障碍名称「查看<标题>」） |
| `refundPress` | `{ id }` | 申请退款 |
| `addToCartPress` | `{ id }` | 加购物车 |
| `morePress` | 无 | 还有 N 种商品 |

没有绑定的事件，对应控件渲染成不可交互的 `<span>`。页面绑定建议（P9）：「加购物车」要落到真实的加购动作（页面变量或跳转）才绑定，不要只弹「已加入购物车」——页面变量也要有看得见的读取位置（订单详情页原来 `increment cartCount` + toast，帧里没有显示计数的位置，接手 T16 逐页点击判为「只弹 toast」，改为 `navigate cart`）；「申请退款」「还有 N 种商品」的去向两帧里都没有设计，没有真实去向时不绑定。小贴士与提示条在帧里有箭头但没有去向设计，本楼层不把它们做成控件。

## 结构与设计变量

- 外包 div 负责页面边距：左右与上方 `space.page.gutter`（9）；卡片宽度随容器，不写死。
- 外框：白底、`radius.card`、裁切，下内边距 `order-item.fee-row-padding-y`（7.5，`25708:176021`）。
- 商品卡片（`10204:25180`）：上下 `space.12`、左右 `space.15`、间距 `space.9`、子项靠右；下边线 0.5 `color.border.divider`（分割线；浅色与 `color.border.default` 同为 #E6E6E6，夜间 #515151，设计负责人 2026-10-14）。卡片之间没有间距。
  - 主行间距 `space.9`：商品图 `order-item.image-size`（75）、`radius.9`，叠加 `order-item.image-overlay`（#000000@0.03）；信息区间距 `space.12`：左列（间距 `space.6`）标题 `type-standard-14 text-primary` 两行省略，规格与单价 `type-standard-11 text-tertiary`，标签行间距 `space.3`；右列（间距 `space.6`，右对齐）实付 `type-standard-14 text-primary`、数量 `type-standard-11 text-tertiary`。没有划线价。
  - 标签用 ui `Tag` 尺寸 14：折扣 描边 `color.status.error-border`（#F9C4C5，ΔE2000 1.98）文字 `color.status.error`；营销 `color.bg.brand-subtle` 底、`color.status.success-border` 描边、`color.brand.default` 字，加 Right 2 12（Figma 是 Right 4 12，图标库没有，Right 2 12 同形），营销标签的右内边距比 Figma（0）多 3；说明 `color.bg.page` 底、`color.border.default` 描边（#E1E1E1，ΔE2000 1.10）、`color.text.tertiary` 字。
  - 按钮行间距 `space.6`：「申请退款」「加购物车」与 OrderActionBar 共用描边按钮（`../order-action-bar/order-button.tsx`）。
  - 提示条（`10204:24274`）：`bg-page`、`radius.9`、上下 `space.9` 左右 `space.6`、间距 `space.6`；标签 Tag 14 描边 `color.status.error-border` 文字 `color.status.error`；文案 `type-standard-12 text-secondary`。
  - 小贴士（`10204:24280`，在提示条之后——母版「提示」`10204:24266` 里提示条 y=0/38、小贴士 y=76）：高 `size.28`，左缩进 `space.15`；左块 `order-item.tip-label-bg` 渐变底 + 字图切图（`assets/tip-label.png`，T10 导出的 `I25708-176024-10204-24285.png`，高 `size.12`，左右 `space.10`）；右块 `bg-page`，文案 `type-standard-12 text-primary` + Right 2 12（`icon-secondary`）。
- 「还有 N 种商品」（`25708:176028`）：整行按钮，上下 `space.12` 左右 `space.15`，间距 `space.3`，`type-standard-14 text-secondary` + Down 2 16（Figma 是向下的 Right 4 16，图标库里同形的是 Down 2），下边线 0.5 `color.border.divider`。帧里这一行与费用行的实例宽 357（没拉满 372），按铺满实现。
- 费用行（`10137:19073`）：上下 `order-item.fee-row-padding-y`、左右 `space.15`；费用名 `type-standard-14 text-tertiary`，金额 `type-standard-14 text-primary`，`highlight` 用 `type-header-14 text-price`。

## 常见误用

- 写旧字段 `spec`、`price`、`originPrice` → 不符合契约，`pnpm check:pages` 报 `E_PROPS`；帧里没有划线价
- 在 `on` 里写 `addToCart` → 事件名是 `addToCartPress`
- `paidPrice`、`quantityText`、`unitPrice` 只传数字 → 它们是整段显示文字，前缀（「实付」「数量: 」「单价: 」）要一起传
- 给「加购物车」绑只弹 toast 的动作冒充加购成功（P9）

## 示例

```json
{
  "items": [
    {
      "id": "od1",
      "title": "元气森林气泡水乳酸菌味 1瓶",
      "image": { "$asset": "cart/product-yuanqi.png" },
      "unitPrice": "单价: ¥8.90/瓶",
      "paidPrice": "实付￥8.90/瓶",
      "quantityText": "数量: 1瓶",
      "showAddToCart": true
    }
  ],
  "moreText": "还有1种商品",
  "feeRows": [
    { "label": "商品金额", "value": "¥88.88" },
    { "label": "实付金额", "value": "¥18.30", "highlight": true }
  ]
}
```

## 触控热区

- 商品图 75×75，本身超过 44，不挂热区工具类。
- 「申请退款」「加购物车」高 30，挂 `hit-area-min-y` 纵向扩到 44；上方是主行（间距 9）、下方是卡片内边距 12 或附加区（间距 9），不压到别的控件。
- 「还有 N 种商品」高 40，挂 `hit-area-min-y`，上下各扩 2，上方是商品卡片的内边距 12。
- 触控热区守卫遍历全部变体，本楼层没有登记例外。
