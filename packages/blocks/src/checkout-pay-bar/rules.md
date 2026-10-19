# 提单支付栏（CheckoutPayBar）使用规则

> 视觉源：Figma `AJikPirZmrpaP59L6Gqhnn`（DDMC APP UI Kits）提单页帧 `25720:188895` 的「支付栏」`25720:189033` 里的白底条 Frame 71 `25720:189034`（390×54）；下面的 Home Indicator（`25720:189041`）由二级页骨架负责。取数依据：`docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t10-figma/inventory.md` §1.1。接手 T12 按帧整篇重做。

## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T12 按 Figma 节点整篇改写；只写仓库里能核实的内容）：
- (a) API：符合。参数 `label`、`currency`、`amount`、`discountText`、`payButtonText`；事件 `payPress`，载荷 `{ amount }`。原来的 `totalPrice`/`totalDiscount`/`disabled`、事件 `detailPress` 与变体 `disabled` 删除——帧里没有「明细」入口，也没有禁用态，版本 2.0.0（接手 T12，主体提交号见本节末行）；
- (b) 视觉证据：按 Figma 节点逐项还原，计算样式断言 `packages/blocks/test/browser/checkout-blocks.test.tsx:283` 起 2 条（白底高 54 与内边距、金额与已优惠的文字；「立即支付」112×42、原 r=20、红渐变），用例名写节点 id。没有组件值（全部复用已有变量）。逐项对照见历史对照表（`docs/superpowers/reports/2026-09-29-phase4-5-evidence/`） §4.10 共 7 行（一致 7、偏差 0），`verify-table.mjs` 0 失败、不能自动核对的行有人工结论（接手 T14，证据 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t14-table/`）；偏差逐行写在表的「结论」列；
- (c) 示例：契约变体 1 个（`default`），示例 1 个同名、props 相同；
- (d) 测试：点击与键盘——`packages/blocks/test/browser/event-payloads.test.tsx:119`（`payPress { amount: '88' }`），由同文件「真实点击」（`:221`）与「键盘触发」（`:231`）两组执行；真实提单页里「立即支付」跳转订单详情——`packages/page/test/browser/checkout-page.test.tsx:77`；「事件全部未绑定时不渲染可交互控件」守卫、触控热区探针、卡片按钮守卫都遍历全部变体；
- 转为 stable 的条件：对照表 §4.10 的「偏差」行由设计负责人认可或修复（全局对照表已在接手 T14 重做）；
- 主体提交：接手 T12 `f1718a6`。

## 什么时候用

提单页（`checkout`）底部常驻的支付栏：左边「待支付 ¥88」与「已优惠」红字，右边红色渐变「立即支付」。放在二级页骨架的 `footer` 插槽，一个页面一个实例。

## Props 与期望的 mock 路径

提单页整份用 `content/mocks/checkout.json` 的 `payBar`（`{ "$mock": "checkout.payBar" }`）。

| Prop | 类型 | 说明 |
|------|------|------|
| `label` | `string` | 默认「待支付」 |
| `currency` | `string` | 默认「¥」，12/14/700 价格红 |
| `amount` | `string` | 金额数字，20/20/700 价格红，如「88」 |
| `discountText` | `string`（可选） | 整段文字，如「已优惠￥10.01」 |
| `payButtonText` | `string` | 默认「立即支付」 |

## 事件

| 事件 | 载荷 | 控件 |
|------|------|------|
| `payPress` | `{ amount }` | 「立即支付」 |

没有绑定时按钮渲染成不可交互的 `<span>`。页面绑定建议（P9）：`payPress` → `navigate order-detail`（导出页会提示「将跳转到 order-detail」，如实表示跨页未实现，D4）；不要只弹「正在发起支付」。

## 常见误用

- 写旧参数 `totalPrice`/`totalDiscount`/`disabled`，或在 `on` 里写 `detailPress` → 已删除
- 把金额写成「88.00」再指望自动拆出「¥」→ 币种与数字分开传，数字照帧写
- 拿 ui `Button` 的 primary 代替 → 那是品牌绿渐变、全圆角；帧里是促销红渐变；圆角已按用户 2026-10-19 要求统一为全圆角

## 结构与设计变量

- 白底、上下 `space.6`、左 `space.9`、右 `space.15`、两端对齐，高由按钮撑出 54。
- 左（`25720:189035`）：间距 `space.3`；第一行底对齐：「待支付」`type-standard-14 text-primary` +「¥」`type-price-12 text-price` +「88」`type-price-20 text-price`（`25720:189038` 的分段；容器基础样式 12/16.8/600 只是容器值）；第二行「已优惠」`type-standard-11 text-price`（`25720:189039` 的分段色，基础色 #666666 不显示）。
- 「立即支付」（实例 `25720:189040`，组件 `21814:31690` XLarge Primary）：高 42、左右 24 上下 12（与 ui Button xlarge 同一组工具类 `h-42 px-24 py-12`）、`radius.full`、`gradient.promo-red`（#FF5758→#EF3D3E，水平）、文字 `type-header-16 text-inverse`。实例属性写「颜色=绿色」，填充却是红渐变（inventory §7 第 9 条），以填充为准。

## 示例

```json
{ "amount": "88", "discountText": "已优惠￥10.01" }
```

## 触控热区

「立即支付」112×42，挂 `hit-area-min` 纵向扩到 44；上下是骨架的底栏边界与 Home Indicator，左边是不可点的金额文字。本楼层没有触控例外。

## 全圆角统一（2026-10-19）

用户确认立即支付按钮采用全圆角。高 42px，原 20px 半径替换为 `radius.full`，实际轮廓半径约 21px；尺寸、内边距、促销红渐变及交互保持不变。此为明确批准的视觉调整，原设计来源记录中的 r=20 不作为当前实现值。
