# 购物车按钮（CartButton）使用规则

## 什么时候用

商品卡片右下角的加购入口，首次加购场景专用。

## 什么时候不用

- 已在购物车中调整数量 → 用加减号组件（尚未迁移）
- 页面/弹窗的主次操作按钮 → 用 `Button`

## 变体选择

**`size`（尺寸）：** 抽象尺寸名，不是 px 字面量（与 `Button` 的 `size` 命名约定一致，见下方"决策"）。

| 卡片类型 | size | 对应直径 |
|---------|------|---------|
| 大尺寸商品卡片（首页推荐、搜索结果） | `large`（默认） | 26px |
| 中尺寸商品卡片（分类列表） | `medium` | 22px |
| 小尺寸商品卡片（紧凑列表、横向滚动） | `small` | 18px |

**`state`（按钮状态，与 `disabled` 正交，CONVENTIONS.md §6）：**

| 商品状态 | state / disabled |
|---------|-------|
| 正常可购买 | `state="default"`（绿色实心，默认） |
| 缺货但可预购/到货提醒 | `state="out-of-stock"`（白底灰描边） |
| 不可购买且无操作（下架、超出配送范围） | `disabled`（灰色，禁用，与 `state` 无关） |

不可选中原来是 `state` 枚举的第三个成员，本轮改成独立的 `disabled` 布尔值（跟 `Switch`/`Stepper`/
`Input` 等组件的既有约定统一）：视觉/无障碍名称/是否触发 `onPress` 与旧版 `state="disabled"` 完全
一致，只是不再占用 `state` 的取值空间。

## 关键 Props

- `badge`：Badge 数据形状（`{ type?, count?, max?, showZero?, text? }`，CONVENTIONS.md §7，与
  `NavBar`/`AddToCartBar`/`TabBar` 统一）；不传不显示；加购后即时更新由调用方负责，组件不内置购物车状态
- `disabled`：不可选中，灰色填充，不触发 `onPress`，原生 `disabled`；默认 `false`
- `aria-label`：图标按钮没有可读文字，默认按 `state` 给出中文名（`default` = "加入购物车"，`out-of-stock` = "到货提醒"，与是否 `disabled` 无关），可覆盖

## 交互行为

- **加购动画**：点击加购的抛物线"飞入购物车"动画由页面层实现，本组件不含
- **`out-of-stock`**：点击用于订阅"到货提醒"，不是直接加购——`onPress` 照常触发，具体动作（弹出订阅弹窗等）由调用方根据 `state` 自行判断，不是禁用态（`disabled` 才会拦截点击）
- **多规格商品**：点击不应直接加购，而是弹出规格选择（半屏，由调用方实现）——这不是本组件的职责，调用方把对应的弹出逻辑接到 `onPress`
- **加购成功后**：购物车数量 > 0 时页面应切换为加减号组件（尚未迁移），不是继续展示 `CartButton`

## 决策：`size` 用抽象尺寸名，不是 ddds 的 px 字面量

ddds 的 Figma variant「尺寸」直接用 `26px`/`22px`/`18px` 作为取值。这类字符串整体就是一个 CSS 长度字面量，会被 `pnpm lint:tokens` 的 `TL_LENGTH` 规则拦下（"禁止写死尺寸或数值"，扫描不区分这是真正的样式值还是一个刚好长得像长度的枚举标签）。按 `Button` 的 `size`（`xlarge`/`large`/`medium`/`small`，同样是把 ddds 的 Figma 变体名改写成抽象英文标识符，不是照抄字面量）的既有约定，这里改用 `large`/`medium`/`small`——变体本身（三个物理尺寸）完全跟随 ddds，只是标识符改写为不触发写死数值检查、也更符合代码习惯的形式。

## 决策：medium/small 两档的图标尺寸近似

ddds 原始实现按钮直径与图标尺寸的搭配是 26↔16、22↔14、18↔11（`sizeMap.iconPx`）。`Icon` 组件的尺寸是固定的 12/16/24/32 四档枚举，14px、11px 都不在其中。`large`（26px）档直接用 `Icon size={16}`，与 ddds 精确一致；`medium`（22px）、`small`（18px）两档统一近似为 `Icon size={12}`（现有枚举里离 14/11 最近的一档），不引入内联 SVG 或 CSS 缩放去凑一个非枚举尺寸。这是一个已知的残留视觉偏差（图标相对按钮的占比与 ddds 略有不同），比破坏"图标必须用 `<Icon>`"这条全局规则更可接受。

这个近似在两档上不是同一个方向："都用 12px 顶替"让 `medium` 的图标偏小、`small` 的图标偏大，幅度也不同：

| 尺寸档 | 按钮直径 | ddds 图标 px | 现用图标 px | 图标/按钮比例（ddds → 现用） | 视觉效果 |
|-------|---------|-------------|------------|---------------------------|---------|
| medium | 22px | 14 | 12 | 0.636 → 0.545 | 图标显得小约 14% |
| small | 18px | 11 | 12 | 0.611 → 0.667 | 图标显得大约 9% |

## 决策：缺货加购的描边用两层同心 Squircle 模拟

ddds 用一张带 0.5px 描边的内缩 SVG 路径（`SQUIRCLE_*_INSET`）画出"白底 + 灰描边"的效果。新仓库的 `Squircle` 组件只接受 `radius`/`smoothing`/`className`/`children`，不暴露 `border`/`stroke`。`CartButton` 改用"外层描边色实心 Squircle + 内缩 0.5px 的内层白色实心 Squircle"两层同心图形叠出同样的圆环视觉，两层都用 `radius="full"`（退化为正圆，见 `squircle/rules.md`），不需要改动 `Squircle` 本身的 API。

## 无障碍名称

图标按钮没有可读文字，`aria-label` 默认按 `state` 给出：

| state | 默认 aria-label |
|-------|-----------------|
| `default` | "加入购物车"（`disabled` 时同样是这个文案） |
| `out-of-stock` | "到货提醒"（与 `AddToCartBar` 的 `outOfStock` 态按钮文案一致，见 `add-to-cart-bar/rules.md`） |

需要不同上下文文案时（如收藏夹场景），通过 `aria-label` 覆盖。

## 决策：触控热区（Track B：CONVENTIONS.md §8）

三档尺寸（26/22/18px）都小于 `size.touch.min`（44px）——final-review.md I5 点名"CartButton 是
商品卡片上的主操作按钮，却没有触控热区"，本轮补齐。`Pressable` 上叠加 `hit-area-min` 工具类（居中
透明 `::before`，`max(100%, var(--size-touch-min))`），四周对称扩展到 44×44，不需要按 `size` 分支
写不同的扩展量——每一档各自的扩展量（large 每侧 9px、medium 11px、small 13px）都由 `max()` 按按钮
实际渲染尺寸自动算出。购物车数量角标（`badge`）是 `Pressable` 内部的子节点，热区扩展不影响角标的
视觉位置。

```tsx
import { CartButton } from '@ddmc-ds/ui'

// 正常商品（size 默认 large=26px）
<CartButton badge={{ count: cartCount }} onPress={handleAdd} />

// 缺货
<CartButton state="out-of-stock" onPress={handleNotify} />

// 不可购买
<CartButton disabled />

// 小尺寸商品卡片（紧凑列表）
<CartButton size="small" badge={{ count: cartCount }} onPress={handleAdd} />
```

## 常见误用

- 已加购后继续展示 `CartButton` 而不切换为加减号组件（加购后应切换状态）
- 把 `CartButton` 用在页面底部做主操作（应用 `Button`）
- 尺寸与卡片尺寸不匹配（大卡片用 `small`，视觉比例失调）
- `state="out-of-stock"` 时当成禁用态处理、不接 `onPress`：这个状态仍然可点击，只是语义变成"订阅到货提醒"

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 购物车内已加购数量调整 | 加减号组件（尚未迁移） |
| 页面/弹窗主操作 | `Button` |
