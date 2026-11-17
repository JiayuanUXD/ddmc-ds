# 步进器（Stepper）使用规则

> Figma node: `10:56427`

## 什么时候用

- 导购链路点击加购入口后调整商品数量，使用 `variant="shopping"`。

独立于购物车的通用数量输入（订单填写、菜谱份数、预约人数等）。

## 什么时候不用

- 购物车内已加购商品数量调整 → 使用 `variant="shopping"`，显式传 `max={999}`

## 变体选择

**`variant`（样式）：**

| 场景 | variant |
|---|---|
| 通用数量选择 | `default`，再通过 size 选大／小 |
| 导购链路加购后 | `shopping` |
| 购物车内数量调整 | `shopping`，显式传 max={999} 保留原上限 |

**`size`（类型，仅 default 生效）：**

| 场景 | size |
|------|------|
| 空间充裕的数量选择（订单、份量） | `large`（减号 gap 数字框 gap 加号，自由浮动，默认） |
| 紧凑列表行内、卡片内嵌 | `small`（三格合一分段边框） |

**四态**（Figma「默认 / 无法减少 / 无法增加 / 无法修改」，裁决 4 的映射）：

| Figma 状态 | 本组件 | 行为 |
|-----------|--------|------|
| 默认 | `default`（不是 prop，是 value 处于 (min,max) 之间时的自然结果） | 加减均可用 |
| 无法减少 | `min-reached`（value ≤ min 时自动进入） | 减号禁用 |
| 无法增加 | `max-reached`（value ≥ max 时自动进入） | 加号禁用 |
| 无法修改 | `disabled` prop | 加减都禁用（只读展示），与是否到达 min/max 无关，两者可以同时成立 |

四态在大/小两型上都各有一个示例（`default`/`min-reached`/`max-reached`/`disabled` 是 `size="large"`，`small-default`/`small-min-reached`/`small-max-reached`/`small-disabled` 是 `size="small"`，见 `stepper.demos.tsx`）。

## 关键 Props

- **`value`/`defaultValue`/`onChange?({ value })`**：受控/非受控数量（裁决 3），所有变体语义一致；对象参数、可选（CONVENTIONS.md §1/§3）。
- **`itemLabel`**：可选的条目上下文（CONVENTIONS.md §5），让减/加号无障碍名称带上下文，如 `itemLabel="有机鸡蛋"` → "减少有机鸡蛋数量"/"增加有机鸡蛋数量"；不传时是"减少"/"增加"。
- **`min`**：默认 `1`。这里补上真正的钳制语义，`min` 默认取 `1`（大多数「数量」场景不允许到 0）。
- **`max`**：默认无上限。fix round 1 之前给过一个 `99` 的兜底默认值，但那是凭空发明的数字（业务场景的库存、人数上限千差万别，`99` 既不保守也不宽松，纯属巧合）；改成不设上限。业务场景需要上限（库存、人数上限等）时必须显式传入 `max`，组件不再替调用方兜底。
- **`step`**：默认 `1`。
- **`disabled`**：对应 Figma「无法修改」，加减都禁用，用于只读展示（示例：`<Stepper disabled value={order.qty} />`）。

## 交互行为

- 点击、聚焦后 Enter/Space 都能触发加减（原生 `Pressable`，见下方「决策：键盘模型」）。
- 整体 `disabled` 时，两个按钮原生 `disabled`（从 Tab 顺序里整体消失，只读展示不需要再保留焦点），浏览器测试验证强制点击也不会触发 `onChange`。
- 只到达 min/max 边界（整体没有 `disabled`）时，改用 `aria-disabled` 而不是原生 `disabled`（CONVENTIONS.md §4）：按钮仍然可聚焦、仍然是 Tab 顺序里的正常一员，点击/Enter/Space 仍会走到 `commit()`，只是钳制后与当前值相同直接返回、不触发 `onChange`——纯粹是视觉+`aria-disabled`表达"这次不生效"，不会像原生 `disabled` 那样在数量恰好到达边界的那一刻把聚焦在这个按钮上的焦点甩到 `document.body`。
- 无长按连加（裁决 5 YAGNI，不主动添加）。

## 决策：键盘模型——按钮是唯一的可聚焦目标，数字只读

裁决 1 给了两种模式：数字做成可编辑的 `role="spinbutton"`，或者数字只读、按钮是键盘焦点目标。无论大/小类型，数量都只做展示、不支持输入。选第二种模式，所有变体一致：数字不可交互，加减号是 `Pressable`，无障碍名称默认「减少」「增加」（传 `itemLabel` 后变成"减少{itemLabel}数量"/"增加{itemLabel}数量"，CONVENTIONS.md §5），数字展示区 `aria-live="polite"` + `aria-atomic="true"`。

## 决策：value/min/max 是本次新增的语义

设计稿的「步进器」只有一个展示数字和四种状态（默认/无法修改/无法减少/无法增加），四态之间怎么切换由使用方决定。裁决 3 要求补齐受控/非受控 `value`+`onChange`、`min`/`max`/`step` 钳制——这是在设计稿视觉基础上新增的行为语义，不是设计稿已有能力的 1:1 复刻。内部判断逻辑（`disabled || value<=min` 对减号，`disabled || value>=max` 对加号）与四种状态一一对应（「无法修改」或「无法减少」时减号禁用），只是把"处于哪个状态"换成了"从 value/min/max/disabled 直接算出来"。

## 决策：图标近似——大/小两档用同一套 12px 图标

大/小两档的图标 **画布**尺寸不同（大 20×20、小 12×12），但实际路径画出来的可见图形几乎一样大（都约 8px 宽的横杠/十字，大档只是画布留白更多）。`Icon` 组件的枚举是 12/16/24/32，`小` 档的 12×12 与 `Icon` 的 12 完美对应；`大` 档为了让两种尺寸下的图标观感保持"两档图形大小接近"，同样选 12（而不是凑一个视觉上更大的 16），按钮本身的可点击范围仍然是 20×20（`w-20 h-20`，正好在通用尺寸阶梯里，不需要新登记组件值）。

## 决策：减号用新增的 `Minuses`（裸横杠），加号用 `Pluses`（裸十字）

设计稿的减号/加号图标都是裸线条（一根横杠、一个十字），没有外框——大档按钮本身透明无边框，小档的边框属于外层分段格，不属于图标：两档的减号、加号四条路径画出来的都只是线条本身，没有任何外框/圆环（Figma An7YbG0EWIpL2ha3r1Wd0B 10:56427）。图标库里裸十字有现成的 `Pluses`；裸横杠原本没有对应资产，只有 `Minus`（自带圆角方框 + 横杠）和 `circle-Minus`（自带圆环 + 横杠），两个都会在减号上多画一圈设计稿没有的外框。

fix round 1（P3-R10）补齐了这个缺口：新增 `Minuses`（`src/icon/svg/Minuses/{12,16,24,32}.svg`），做法是取同尺寸 `Pluses` 路径里横杠的那一段——例如 12px 的 `Pluses` 路径是 `M6 10V6V2M10 6H2`（竖线 + 横线两段），`Minuses` 只保留横线段 `M10 6H2`；viewBox、`stroke-width`、`stroke-linecap`、颜色属性写法都与同尺寸 `Pluses` 逐字段对齐，四个尺寸都补齐（Icon 图库按族展示全部尺寸，即使 Stepper 本身只用到 12px 这一档）。Stepper 的减号现在改用 `Minuses`，与加号的裸十字粗细、风格完全一致，`large` 类型（本身透明无边框）不再有减号比加号"更重"的残留视觉不对称。

导购与购物车统一款使用原生 14px 的 `Minuses` 与 `Pluses`，按钮外形复用加购按钮轮廓。

## 决策：小类型中间数字格不设固定宽度

三格分段里，中间数字格如果照「宽 24 + 上下 2、左右 10 的内边距」来写：按 content-box 理解，宽 24 只是内容区宽度，加上内边距后总宽度远超 24px（否则 2 位数常在 24px 里放不下）。这依赖盒模型细节，不是一个可以直接照抄的数值。本仓库（Tailwind preflight 全局 `box-sizing:border-box`）下如果照搬 `width:24` + `padding:'2px 10px'`，内容区反而会被压缩到 4px，数字会被截断。这里选择不给中间格设固定宽度，只保留 `px-10 py-2` 内边距，宽度随展示的数字位数自然撑开——复刻的是「两位数也能放得下、内边距 10px」这个视觉结果，不是恰好依赖 content-box 撑开的实现细节。

## 无障碍名称

| 按钮 | aria-label（默认，`itemLabel` 未传） | aria-label（`itemLabel="有机鸡蛋"`） |
|------|-----------|-----------|
| 减号 | 「减少」 | 「减少有机鸡蛋数量」 |
| 加号 | 「增加」 | 「增加有机鸡蛋数量」 |

## 决策：触控热区（Track B：CONVENTIONS.md §8）

`large` 的减/加号固定 20×20px，`small` 的固定 24×24px，两档都小于 `size.touch.min`（44px）——
final-review.md I5 点名，本轮补齐：

- **`large`**：减/加号与中间数字框之间是真实的 `gap-3`（3px，一个设计上刻意留出的间距），四周
  对称扩展（`hit-area-min`）即可——即使扩展量（每侧 12px）大于 3px 的间距、轻微探入数字框的可见
  范围，数字框本身不是可交互目标（没有 `onPress`），不构成"相邻可交互目标重叠"；减号与加号各自的
  热区之间隔着数字框（46px 宽），扩展后仍有安全余量，不会碰到彼此。
- **`small`**：三格是"分段边框"视觉——彼此贴边（`marginRight: calc(0.5px * -1)`，零间距，共享
  0.5px 描边，见下方「决策：小类型中间数字格不设固定宽度」），与 `large` 的真实 gap 不同，不能假设
  对称扩展不会让减/加号的热区彼此在数字格上方相遇。改用一对"钉死贴边的一侧、只往外扩"的工具类：
  减号（最左）用 `hit-area-min-s`（钉死右缘，只往左扩，不侵入数字格）；加号（最右）用
  `hit-area-min-e`（钉死左缘，只往右扩）。两者各自反方向扩到 44px，永远不会在中间的数字格上方
  重叠，不需要知道数字格当前的实际渲染宽度是多少（这个宽度本身还会随显示的数字位数变化，见下方
  决策）。

## 决策：small 每格的 0.5px 描边用内侧阴影画（接手整修 A，改了视觉）

`small` 三格的描边（`stepper.cell-border`，`size.0-5`）用 `box-shadow: inset 0 0 0 0.5px` 画，不用 CSS `border`；相邻格仍用 `marginRight: calc(0.5px * -1)` 叠合，两格的阴影落在同一条 0.5px 上。原因同 `button/rules.md`「决策：secondary 的 0.5px 描边用内侧阴影画」：1 倍屏上 0.5px 的 border 被取整成 1px，减号 `hit-area-min-s`、加号 `hit-area-min-e` 的 `::before` 钉在 padding box 边缘，上下探出去的热区在格子外沿缺 1px（`packages/ui/test/browser/outline-hit-area.test.tsx` 按格子外沿量 5 个探针，改前减号落空，改后减号、加号全部命中）。

视觉变化：1 倍屏上每格描边由 1px 变回 0.5px，中间数字格少了左右两条 border 的宽度（数字格宽度随内容撑开，见上一节）；截图基准 `stepper-small-*` 四张随之更新（逐张检查见 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t15b-fixes/baselines.md`）。`large` 没有描边，不受影响。

## 示例

```tsx
import { Stepper } from '@ddmc-ds/ui'

// 订单份量（大，非受控）
<Stepper defaultValue={1} max={20} onChange={({ value }) => setQty(value)} />

// 紧凑列表内嵌（小，受控，按库存钳制上限，带条目上下文）
<Stepper size="small" value={qty} max={product.stock} itemLabel={product.name} onChange={({ value }) => setQty(value)} />

// 只读展示
<Stepper size="small" value={order.qty} disabled />
```

## 常见误用

- 在购物车内使用通用样式 → 使用 `variant="shopping"` 并按业务上限传入 `max`
- 大型步进器嵌进紧凑列表行 → 用 `small` 类型；购物车使用 `variant="shopping"`
- 不同页面混用大/小类型导致风格不统一
- 需要上限（库存、人数等）却没有显式传 `max`——组件默认无上限，不会替调用方兜底

## 可替代组件

| 场景 | 替代组件 |
|------|---------|
| 购物车内数量调整 | `Stepper variant="shopping"` |
| 首次加购 | `CartButton` |

## 导购链路变体（用户截图，2026-11-04）

`variant="shopping"` 用于点击加购 icon 后的商品数量调整。按用户截图复用已有的 69×22px 数量控件尺寸，减号为绿色圆角描边，中间数字 14px，加号为绿色实心白图标；达到 max 后加号灰色禁用。主题颜色复用导购加购入口与数量控件的现有变量。

此变体为固定尺寸，size 仅影响 default 变体。数量、边界、回调和键盘行为复用 Stepper。导购入口与步进器的切换由业务层控制：传 min={0}，onChange 收到 0 后恢复 CartButton；再次加购后数量设为 1。购物车内禁止减至 0 的场景继续传 min={1}。

页面示例分别展示正常与达到购买上限两态，以及减到 0 / 再加购的完整联动。

导购变体的加减按钮共用 CartButton 中号的原始 22px 连续曲线 SVG 轮廓：加号为实心，减号通过同轮廓内缩 1px 得到描边；不再使用普通 radius.8 圆角。按钮触控区域保持独立，遮罩只用于背景层。

## 导购与购物车统一（2026-11-04）

用户确认删除购物车独立样式，统一为 `variant="shopping"`。导购加购后、购物车内数量调整均使用与中尺寸加购按钮一致的圆角轮廓和原生 14px 加减图标。购物车仍显式传 `min={1}`、`max={999}`，边界行为保持不变；导购是否在数量为 0 时恢复加购入口由业务层决定。

```tsx
import { Stepper } from '@ddmc-ds/ui'

<Stepper variant="shopping" value={quantity} min={1} max={999} onChange={({ value }) => setQuantity(value)} />
```

最小宽度使用 `stepper.shopping-min-width`（69px）；按钮尺寸复用 `cart-button.size-medium`（22px），禁用填充复用 `cart-button.disabled-fill`。原 stepper.cart-* 均已替换并删除，浅深色取值保持不变。数量较长时允许扩展宽度；减号/加号分别使用 hit-area-min-s / hit-area-min-e，触控热区不重叠。

## 购物车三段式复用

购物车白底三段式直接复用variant="default"、size="small"，不新增按页面命名的cart变体。默认shopping绿色控件保持原用途；当前购物车卡片显式选择small。小型款字重字号、数字格自适应宽和描边沿用原有组件规范，与本次稿件有细微差异，不为单页重复建款或改变已有基础变量。

## 2026-11-12更新

新版数字选择器8437:46432采用compact紧凑款：按钮24、数字格32、字体12/14，相邻0.5描边叠合形成79宽。继续复用Stepper单一数量逻辑，不新建购物车专属控件；原large/small/shopping不改变。compact有数量回调时点击数字进入浏览器原生编辑和选择态，回车/失焦提交整数并钳制到业务min/max，空值/非数字/取消恢复原数；未传回调时为数字展示。系统原生选择手柄不同于Figma静态示意，不用图片模拟交互。
配送分为delivery（跨仓/预售）与deliveryPromise（仅今日/明日送达）两行，承诺在跨仓之后；时段与份数仍由业务传入，禁止按勾选自动编造时段。旧next-day输入兼容，页面新增调用放在第二标签位。

紧凑输入格的纵向热区扩至44px；横向32px受相邻加减按钮约束，作为 CONVENTIONS §8.3 的具体待确认例外登记到 rules.touchTargetExceptions，由负责人审核。compact 三格不使用负半像素重叠，避免原生输入框截获相邻加减按钮边缘。
