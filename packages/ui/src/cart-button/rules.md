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

**`state`（按钮状态）：**

| 商品状态 | state |
|---------|-------|
| 正常可购买 | `default`（绿色实心，默认） |
| 缺货但可预购/到货提醒 | `out-of-stock`（白底灰描边） |
| 不可购买且无操作（下架、超出配送范围） | `disabled`（灰色，禁用） |

## 关键 Props

- `badge`：该商品在购物车中的数量；`0` 或不传都不显示，大于 99 显示 `"99+"`；加购后即时 +1 由调用方负责，组件不内置购物车状态
- `night`：黑夜模式，深色场景下叠加半透明白色层（组件值 `cart-button.night-overlay`）提升图标可见度；默认 `false`，见下方"与 ddds 的差异"
- `aria-label`：图标按钮没有可读文字，默认按 `state` 给出中文名（`default`/`disabled` = "加入购物车"，`out-of-stock` = "到货提醒"），可覆盖

## 交互行为

- **加购动画**：点击加购的抛物线"飞入购物车"动画由页面层实现，本组件不含
- **`out-of-stock`**：点击用于订阅"到货提醒"，不是直接加购——`onPress` 照常触发，具体动作（弹出订阅弹窗等）由调用方根据 `state` 自行判断，不是禁用态（`disabled` 才会拦截点击）
- **多规格商品**：点击不应直接加购，而是弹出规格选择（半屏，由调用方实现）——这不是本组件的职责，调用方把对应的弹出逻辑接到 `onPress`
- **加购成功后**：购物车数量 > 0 时页面应切换为加减号组件（尚未迁移），不是继续展示 `CartButton`

## 决策：`size` 用抽象尺寸名，不是 ddds 的 px 字面量

ddds 的 Figma variant「尺寸」直接用 `26px`/`22px`/`18px` 作为取值。这类字符串整体就是一个 CSS 长度字面量，会被 `pnpm lint:tokens` 的 `TL_LENGTH` 规则拦下（"禁止写死尺寸或数值"，扫描不区分这是真正的样式值还是一个刚好长得像长度的枚举标签）。按 `Button` 的 `size`（`xlarge`/`large`/`medium`/`small`，同样是把 ddds 的 Figma 变体名改写成抽象英文标识符，不是照抄字面量）的既有约定，这里改用 `large`/`medium`/`small`——变体本身（三个物理尺寸）完全跟随 ddds，只是标识符改写为不触发写死数值检查、也更符合代码习惯的形式。

## 决策：medium/small 两档的图标尺寸近似

ddds 原始实现按钮直径与图标尺寸的搭配是 26↔16、22↔14、18↔11（`sizeMap.iconPx`）。`Icon` 组件的尺寸是固定的 12/16/24/32 四档枚举，14px、11px 都不在其中。`large`（26px）档直接用 `Icon size={16}`，与 ddds 精确一致；`medium`（22px）、`small`（18px）两档统一近似为 `Icon size={12}`（现有枚举里离 14/11 最近的一档），不引入内联 SVG 或 CSS 缩放去凑一个非枚举尺寸。这是一个已知的残留视觉偏差（图标相对按钮的占比与 ddds 略有不同），比破坏"图标必须用 `<Icon>`"这条全局规则更可接受。

## 决策：缺货加购的描边用两层同心 Squircle 模拟

ddds 用一张带 0.5px 描边的内缩 SVG 路径（`SQUIRCLE_*_INSET`）画出"白底 + 灰描边"的效果。新仓库的 `Squircle` 组件只接受 `radius`/`smoothing`/`className`/`children`，不暴露 `border`/`stroke`。`CartButton` 改用"外层描边色实心 Squircle + 内缩 0.5px 的内层白色实心 Squircle"两层同心图形叠出同样的圆环视觉，两层都用 `radius="full"`（退化为正圆，见 `squircle/rules.md`），不需要改动 `Squircle` 本身的 API。

## 决策：黑夜模式的图层组合是保守推断，非 Figma 核实结果

`cart-button.night-overlay`（`rgba(255,255,255,0.5)`）是阶段 2 普查时按 Figma 设计上下文（节点 `22765:49778`，`property2="黑夜"` 变体）登记的组件值，但 ddds 的 `购物车按钮.tsx` 源码本身没有实现这个变体——落地 `CartButton` 时 Figma 设计上下文在当前环境不可达（`Server Figma unavailable`），因此按这个取值自身的说明（"用于在深色场景下调整图标可见度"）取最保守的加性实现：`night` 为 `true` 时，在图标下方（`Squircle` 裁切范围内）叠加一层与按钮同形状的半透明白色，不改变各 `state` 本身的填充色。这是一处未经 Figma 核实的推断，见 task-5-report.md 的"关注点"。

## 无障碍名称

图标按钮没有可读文字，`aria-label` 默认按 `state` 给出：

| state | 默认 aria-label |
|-------|-----------------|
| `default` | "加入购物车" |
| `out-of-stock` | "到货提醒"（与 `AddToCartBar` 的 `outOfStock` 态按钮文案一致，见 `add-to-cart-bar/rules.md`） |
| `disabled` | "加入购物车" |

需要不同上下文文案时（如收藏夹场景），通过 `aria-label` 覆盖。

## 示例

```tsx
import { CartButton } from '@ddmc-ds/ui'

// 正常商品（size 默认 large=26px）
<CartButton badge={cartCount} onPress={handleAdd} />

// 缺货
<CartButton state="out-of-stock" onPress={handleNotify} />

// 不可购买
<CartButton state="disabled" />

// 深色场景（如叠在商品视频封面上）
<CartButton night onPress={handleAdd} />

// 小尺寸商品卡片（紧凑列表）
<CartButton size="small" badge={cartCount} onPress={handleAdd} />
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
