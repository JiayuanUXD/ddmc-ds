# 命名规范 v1（待设计负责人确认）

> 依据：总体架构方案 §2 D8、§4.2。确认后如需修改，走治理流程（方案 §8）。

## 1. 总则

- 代码里的标识一律用英文：组件名、参数名、文件名、目录名、设计变量名、页面配置键名、事件名。
- 每个对外可见的标识都必须有中文显示名：组件和参数写在契约里，设计变量写在 `$extensions["com.ddmc"].label`。文档站、Figma、AI 提示里显示中文名。
- 缩写只用业界通用的：`bg`、`sm`、`md`、`lg`、`xl`、`id`；其他一律写全。

## 2. 设计变量

### 2.1 路径格式

`类别.用途[.变体][.状态]`：全小写英文，段之间用点分隔，段内多个单词用连字符。例如 `color.text.primary`、`color.bg.brand.pressed`、`space.inset.card`、`button.height.md`。

### 2.2 类别（第一段）

| 类别 | 含义 | 原始值示例 | 语义值示例 |
|---|---|---|---|
| `color` | 颜色 | `color.green.500` | `color.text.primary` |
| `text` | 文字样式（字号、行高、字重、字族的组合） | — | `text.body.md` |
| `font` | 文字样式的组成部分 | `font.size.14`、`font.weight.medium`、`font.line-height.20`、`font.family.base` | — |
| `dimension` | 间距/尺寸/圆角共用的像素阶梯（阶段 1 修订，见 §2.2.1） | `dimension.3`、`dimension.0-5` | — |
| `space` | 间距 | — | `space.3`（别名 `dimension.3`）、`space.page.gutter` |
| `size` | 尺寸 | — | `size.24`（别名 `dimension.24`）、`size.icon.md`、`size.touch.min` |
| `radius` | 圆角 | — | `radius.8`（别名 `dimension.8`）、`radius.card`、`radius.full`、`radius.smoothing` |
| `shadow` | 阴影 | `shadow.1` | `shadow.card` |
| `opacity` | 透明度 | `opacity.50` | `opacity.disabled` |
| `blur` | 模糊 | `blur.10` | `blur.glass` |
| `z` | 层级 | — | `z.sticky`、`z.overlay`、`z.dialog`、`z.toast` |
| `motion` | 动效 | `motion.duration.200` | `motion.duration.fast` |
| `layout` | 版式 | — | `layout.screen.width`、`layout.safe-area.bottom` |

组件值的第一段是组件名（连字符小写），如 `button.height.md`、`coupon.bg.member`。

#### 2.2.1 分级修订（阶段 1 · 阶段方案 §3.2）

总体方案 §4.1 与本文件 v1 最初把 `space.3` 这类数值阶梯列为原始值。阶段 1 发现：若严格执行「组件只能用语义值」，每一处内边距都要先单独定义一个语义名，成本过高且名字会失控。**修订为**：

- 原始值层新增 `dimension.<n>`（像素阶梯，如 `dimension.3` = 3px），作为间距、尺寸、圆角的共同来源；
- `space.<n>`、`size.<n>`、`radius.<n>` 改为**语义层的阶梯**，别名引用 `dimension.<n>`；组件可以直接用这些数字阶梯，也可以用 `space.page.gutter`、`radius.card` 这类带用途的语义名；
- 颜色、字号、行高、字重、字族的原始值仍然不可直接使用：组件必须用 `color.text.primary`、`text.body.md` 这类语义值，本条不受影响。

代价：与总体方案 §4.1 的示例不一致，已在阶段方案 `docs/superpowers/specs/2026-09-25-phase1-pdp-slice-design.md` §3.2 记录并在阶段 0 待确认项 `conventions.naming` 中注明。

### 2.3 原始值

- 色板：`color.<色相>.<色阶>`，色阶用 50、100 … 900，由浅到深；中性色用 `color.neutral.<色阶>`。
- 带透明度的颜色：`color.<色相>.<色阶>-a<透明度百分比>`，如 `color.neutral.900-a50`。
- 间距/尺寸/圆角的像素阶梯统一定义在 `dimension.<n>`（见 §2.2.1），直接用数值命名，如 `dimension.3`、`dimension.8`；小数把小数点换成连字符，如 `dimension.0-5`（= 0.5px）。`space.<n>`、`size.<n>`、`radius.<n>` 是别名引用 `dimension.<n>` 的语义值，数字部分与被引用的 `dimension.<n>` 保持一致。
- 字重用名称：`thin` 100、`light` 300、`regular` 400、`medium` 500、`semibold` 600、`bold` 700、`heavy` 900。

### 2.4 语义值的用途词（第二段）

颜色的用途词：

| 用途 | 含义 |
|---|---|
| `text` | 文字 |
| `icon` | 图标 |
| `bg` | 背景（页面、卡片、控件） |
| `border` | 描边、分隔线 |
| `brand` | 品牌色（主操作、选中） |
| `price` | 价格 |
| `status` | 状态色，下一段为 `success` / `warning` / `error` / `info` |
| `overlay` | 遮罩 |
| `member` | 会员相关 |

常用变体词：`primary`、`secondary`、`tertiary`、`disabled`、`inverse`（深色底上的反白）、`page`、`card`、`control`。

### 2.5 状态（最后一段）

`default`、`pressed`、`disabled`、`selected`；没有状态区分时省略。移动端不使用 `hover`。

### 2.6 各平台的名字转换

| 平台 | 规则 | 示例 |
|---|---|---|
| 代码路径 | 原样 | `color.text.primary` |
| CSS 变量 | 点换成连字符，前面加 `--` | `--color-text-primary` |
| TS 常量 | 段内连字符转驼峰 | `vars.color.text.primary`、`vars.layout.safeArea.bottom` |
| Figma 变量 | 点换成斜杠；集合按级别分为 Primitive / Semantic / Component | `color/text/primary` |
| Tailwind 类名 | 规则见阶段方案 §3.3（已确定）：`space`/`size` 阶梯与带用途间距并入 `--spacing-*`（供 `p-`/`m-`/`gap-`/`w-`/`h-` 等原生前缀使用）；`radius`/`shadow`/`blur` 各自进 `--radius-*`/`--shadow-*`/`--blur-*`，由 Tailwind 自动生成 `rounded-*`/`shadow-*`/`blur-*`；颜色不进 Tailwind 的 `--color-*` 命名空间，改由构建脚本生成 `@utility text-<v>`/`bg-<v>`/`border-<v>`/`icon-<v>`（品牌/价格/状态/会员/遮罩三种都生成，且值为 `default` 时省略，如 `color.brand.default` → `bg-brand` 而非 `bg-brand-default`）；组合文字样式生成 `@utility type-<样式>-<字号>`；`z`/`opacity` 各自生成 `@utility z-<名>`/`opacity-<名>` | `space.9` → `p-9`；`radius.card` → `rounded-card`；`color.text.primary` → `text-primary`；`text.header.18` → `type-header-18` |

## 3. 代码

| 对象 | 规则 | 示例 |
|---|---|---|
| 组件名 | PascalCase | `Button`、`ProductCard`、`AddToCartBar` |
| 组件目录 | 连字符小写 | `packages/ui/src/button/`、`packages/biz/src/product-card/` |
| 组件文件 | 实现用 PascalCase；契约、示例用连字符小写加后缀 | `Button.tsx`、`button.contract.ts`、`button.demos.tsx`、`rules.md` |
| 参数 | camelCase；布尔参数用形容词或 `show`/`has` 开头 | `size`、`disabled`、`selected`、`showBadge` |
| 参数取值（枚举） | camelCase 英文 | `size: 'sm' \| 'md' \| 'lg'` |
| 事件 | 契约里用动词（camelCase）；组件参数为 `on` + 事件名 | 事件 `press`、`change`；参数 `onPress`、`onChange` |
| 骨架类型 | 小写单词 | `primary`、`secondary`、`sheet`、`dialog` |
| 楼层类型 | PascalCase | `ProductGallery`、`PromoBar` |
| 页面 id | 连字符小写 | `product-detail`、`home` |
| 页面变量、状态名、楼层实例 id | camelCase | `cartCount`、`outOfStock`、`gallery` |
| 模拟数据引用 | 点分路径 | `product.radish.gallery` |
| 包名 | `@ddmc-ds/<连字符小写>` | `@ddmc-ds/ui` |

## 4. 中文显示名

- 组件中文名与 Figma 组件名一致，去掉 Figma 里的层级前缀（如 `Atom/`）。
- 参数中文名与 Figma 组件属性名一致；Figma 里没有的参数，按「名词」或「是否 + 形容词」命名，如「尺寸」「是否禁用」。
- 设计变量中文名按「用途 · 变体 · 状态」，如「文字 · 主要」「背景 · 品牌 · 按下」。

## 5. 需要设计负责人重点确认的项

- 色板色阶体系（50–900）
- 语义值用途词表（§2.4）
- 字重名称表（§2.3）
