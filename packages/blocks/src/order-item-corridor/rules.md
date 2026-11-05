# 提单页商品泳道（OrderItemCorridor）使用规则

> 已确认（2026-10-08）：按 Figma 节点重做后改写；设计负责人 2026-09-30 决定三份 rules.md 恢复为草稿、按 Figma 重做后再确认，接手 T11 评审通过后由主会话依据设计负责人授权确认（Q6，治理项 `rules.orderBlocksRulesDraft`）。
>
> 视觉源：Figma `AJikPirZmrpaP59L6Gqhnn`（DDMC APP UI Kits）「甬道商卡」组件集 `4470:134364` 的「商品图泳道」变体 `4470:134365`，与提单页帧 `25720:188895` 里的实例 `25720:188929`（以实例为准）。取数依据：`docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/inventory.md` §2.2、§6。组件集另一个变体「单商品」`4470:134410` 两帧都没用到，不做。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T11 按 Figma 节点整篇改写；只写仓库里能核实的内容）：
- (a) API：符合。参数 `title`、`titleTag`、`deliveryText`、`items[]`（`id`、`title`、`image`、`temperatureTag`）、`totalText`、`note`；事件 `deliveryPress`（无载荷）、`itemPress`（`{ id }`）、`morePress`（无载荷）。原来的 `titlePress`（帧里标题不是控件）、`deliveryNotice`/`totalCount` 参数与 `morePress { count }` 载荷改掉（接手 T11，提交 `aab4c8c`）；
- (b) 视觉证据：按 Figma 节点逐项还原，计算样式断言 `packages/blocks/test/browser/order-blocks.test.tsx:54` 起（390 与 375 两种容器下左右都留 9）、`:190` 起 4 条（温层标签渐变、「查看更多」阴影模糊 blur(7px)（接手 T12 前置小项，提交 `4226af4`）、「共 N 件」文字、标题不是按钮），用例名写节点 id。组件值 5 个 `order-item-corridor.*`（接手整修 A 加 `image-overlay`），描述写 Figma 节点 id（`packages/tokens/test/provenance.test.ts` 守着）。逐项对照见历史对照表（`docs/superpowers/reports/2026-09-29-phase4-5-evidence/`） §5.13 共 10 行（一致 9、偏差 1：「查看更多」阴影模糊按惯例换算，接手整修 A 把商品图叠色改为自己的组件值后由偏差改为一致），`verify-table.mjs` 0 失败、不能自动核对的行有人工结论（接手 T14，证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/`）；偏差逐行写在表的「结论」列；
- (c) 示例：契约变体 2 个（`default`、`with-tags`），示例 2 个同名、props 相同；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:142`–`:144`（3 个事件各一条），由同文件「真实点击 → 事件与载荷」（`:221`）与「键盘触发」（`:231`）两组逐条执行；「事件全部未绑定时不渲染可交互控件」守卫、触控热区探针、卡片按钮守卫都遍历全部变体；
- 转为 stable 的条件：设计负责人确认本文件（`rules.orderBlocksRulesDraft`）；对照表 §5.13 的「偏差」行由设计负责人认可或修复（全局对照表已在接手 T14 重做）。

## 什么时候用

提单页（`checkout`）的商品清单：上面一行「送达时间」与配送时效，下面一排 54×54 商品图（超出卡片宽度的裁掉，不滚动），右侧盖着「共 N 件」。只读，没有勾选框和数量步进器。放在 `content` 插槽。

订单详情页逐件列商品用 `OrderItem`；购物车用 `CartItemGroup`。

## Props 与期望的 mock 路径

提单页用 `content/mocks/checkout.json` 的 `items`，整份作为 props（`{ "$mock": "checkout.items" }`）。

| Prop | 类型 | mock 路径 | 说明 |
|------|------|------|------|
| `title` | `string` | `checkout.items.title` | 14/16/500，如「送达时间」；纯文字，不可点 |
| `titleTag` | `string`（可选） | — | 标题后的绿色标签，如「即时配送」（帧里隐藏） |
| `deliveryText` | `string` | `checkout.items.deliveryText` | 右上配送时效，如「尽快送达（预计18:30）」，可点（`deliveryPress`） |
| `items[]` | `{ id, title, image, temperatureTag? }[]` | `checkout.items.items` | `title` 只用于无障碍名称「查看<标题>」；`temperatureTag` 如「冰鲜」 |
| `totalText` | `string` | `checkout.items.totalText` | 整段文字，如「共10件」 |
| `note` | `string`（可选） | — | 底部说明标签，如「含不支持开发票商品」（帧里隐藏） |

## 事件

| 事件 | 载荷 | 控件 |
|------|------|------|
| `deliveryPress` | 无 | 右上配送时效 |
| `itemPress` | `{ id }` | 商品图 |
| `morePress` | 无 | 「共 N 件」 |

没有绑定的事件，对应控件渲染成不可交互的 `<span>`。页面绑定建议（P9）：选择配送时段的浮层在帧里没有设计（D-6 的占位浮层可以打开），商品列表页也没有设计；没有真实去向时不绑定，不要只弹 toast。

## 结构与设计变量

- 外包 div 负责页面边距：左右与上方 `space.9`（9，提单页内容容器 `25720:188897` pad 0/9/0/9、gap 9）；卡片宽度随容器，不写死（母版本身 357 宽，帧实例拉到 372）。
- 卡片：白底、`radius.card`（帧实例 r=12）、下内边距 `space.12`。
- 标题区（`I25720:188929;4470:134366`）：左 `space.9`，两端对齐。左：标题 `type-header-14 text-primary`（帧实例覆盖成 500，母版 400），间距 `space.3` 后接「即时配送」Tag 14（`color.bg.brand-subtle` 底、`color.brand.default` 描边与文字，`19277:26580`）。右：配送时效 `type-header-14 text-brand` + Right 2 16，右内边距 `space.9`；标题区的上内边距 12 放在这个按钮自己身上（视觉不变，见「触控热区」）。
- 商品泳道（`I25720:188929;4470:134374`）：上 `space.12`、左 `space.9`、间距 `space.9`；帧里裁切，实现可横向滑动（接手 T16，见上一条）。商品图 `order-item-corridor.item-size`（54）、`radius.9`、白底；叠加 #F8F8F8 正片叠底，用自己的组件值 `order-item-corridor.image-overlay`（Figma `I25720:188929;4470:134375;2760:5089`，接手整修 A 登记；原来借用 `stepper.box-bg` #F7F7F7，跨组件引用）。温层标签：右上 `space.2`，`order-item-corridor.temperature-tag-gradient`（#3F72F2→#265BE1），文字 `type-standard-9 text-inverse`（Figma 是 FZLanTingYuanS-B-GB 9/10.37，按 PingFang 9/10 还原，行高差 0.37），上下 `order-item-corridor.temperature-tag-padding-y`（1.5px） 左右 `space.2`（Figma 2.5，差 0.5），`radius.9`。帧里只有第 8 张图带温层标签，且在卡片外被裁掉。
- 商品条可横向滑动（接手 T16）：原来泳道 `overflow-hidden`、「共 N 件」绝对定位盖在右端，第 6 件以后被盖住或裁掉，用户永远点不到，Tab 却能聚焦到（逐页点击记录里第 8 件真实点击被「共 N 件」挡住）。现在「共 N 件」是同一行里不收缩的兄弟节点，商品条占剩余宽度、`overflow-x-auto`（隐藏滚动条），滑到底时最后一件停在「共 N 件」左侧；「共 N 件」仍画在商品之上，初始位置的画面不变（截图基准不变）。用例 `packages/blocks/test/browser/order-blocks.test.tsx`「商品条可横向滑动」。Figma 帧是静态画面，没有画滑动；如果设计负责人要的是「不能滑、只能点『共 N 件』看全部」，被盖住的商品应改为不可聚焦（列入 T16 待认可清单）。
- 「共 N 件」（`I25720:188929;10232:95915`）：在泳道右侧，高 `order-item-corridor.item-size`，文字距左 `space.15` 距右 `space.9`（15 + 37 + 16 + 9 = 77，与 Figma 77.11 差 0.11）；左侧灰色模糊阴影（「透明渐变」`4299:128902`：`order-item-corridor.more-shadow` + 模糊 `order-item-corridor.more-shadow-blur`（Figma 图层模糊 14 是半径，CSS `blur()` 取标准差，按 Figma「复制为 CSS」的惯例登记 14 ÷ 2 = 7px；T10 没有这一块的切图，未对照帧截图核实），位置 `assets/layers.ts`）、白底、`type-standard-12 text-tertiary` + Right 2 16。
- 说明行（`I25720:188929;4470:134381`）：上 `space.6` 左 `space.9`，Tag 14：`color.bg.page` 底、`color.border.default` 描边（#E1E1E1，ΔE2000 1.10）、`color.text.tertiary` 字。

## 常见误用

- 写旧参数 `deliveryNotice`、`totalCount` → 不符合契约，`pnpm check:pages` 报 `E_PROPS`；改用 `deliveryText`、`totalText`（整段文字）
- 在 `on` 里写 `titlePress` → 已删除，标题在帧里不是控件
- 以为滑动就能看全部商品 → 泳道可横向滑动只是为了每件商品都点得到（接手 T16）；看全部商品仍走 `morePress`（「共 N 件」）

## 示例

```json
{
  "title": "送达时间",
  "deliveryText": "尽快送达（预计18:30）",
  "totalText": "共10件",
  "items": [
    { "id": "ck1", "title": "元气森林气泡水乳酸菌味 1瓶", "image": { "$asset": "cart/product-yuanqi.png" } },
    { "id": "ck2", "title": "海鲜捞汁（升级版本）500ml", "image": { "$asset": "cart/product-haoxian.jpg" }, "temperatureTag": "冰鲜" }
  ]
}
```

## 触控热区

- 配送时效按钮的文字只有 16 高；按钮把标题区的上内边距 12 包进自己（28 高），再挂 `hit-area-min-y` 纵向扩到 44：热区上沿伸出卡片上沿 8（落在页面边距里），下沿离泳道里的商品图与「共 N 件」还有 4，不重叠。
- 商品图 54×54、「共 N 件」77×54 本身超过 44，不挂热区工具类。
- 触控热区守卫遍历全部变体，本楼层不再登记例外：原来的 `'*'`（允许 2 个探针落在别处）是标题按钮与配送时效按钮的热区压到泳道造成的，接手 T11 删掉标题按钮、按上面的方式放置配送时效热区后删除（治理项 `rules.touchTargetExceptions`，Q3 订单部分）。

## 组件内边距（2026-11-03）

订单商品泳道温层标签的上下内边距使用 `order-item-corridor.temperature-tag-padding-y`（1.5px，引用 `dimension.1-5`），由现有公共间距迁移为组件变量；取值与浅色、深色外观均保持不变。
