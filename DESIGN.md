# DESIGN.md · 叮咚买菜移动端设计语言

本文件面向 AI 编程助手与前端开发者，定义叮咚买菜移动端设计系统的**视觉语言、语义设计变量、暗黑模式规则与交互底线**。

> 分工说明：`AGENTS.md` / `CLAUDE.md` 说明**怎么改代码、跑命令和走协作流程**；`DESIGN.md` 定义**界面应该长什么样、必须用哪些设计变量**。

## 接入方式

- **在本设计系统仓库内开发**：直接引用 `@ddmc-ds/tokens` 产出的 CSS 变量与语义工具类，受 `pnpm lint:tokens` 强制检查，禁止写死颜色和尺寸字面量。
- **在外部 React 项目中使用**：安装内部源 `@ddmc-ds/sdk`（`https://npm.ddxq.mobi/`），引入 `@ddmc-ds/sdk/styles.css` 并使用 `DeviceShell`、`PageView` 与既有楼层，不自行手写样式覆盖设计系统组件。

## 设计方向与参考画布

- **生鲜即时零售的高效导购**：画面清爽通透，卡片承载商品与促销信息，品牌绿用于主操作与新鲜感表达，价格红用于价格与大促焦点。
- **参考视口**：`390 × 844`（`layout.screen.width` / `layout.screen.height`），顶部安全区 `44px`（`layout.safe-area.top`），底部安全区 `34px`（`layout.safe-area.bottom`）。
- **代码是唯一标准**：设计与代码存在差异时，以代码仓库里的语义变量和组件契约为准。

## 颜色系统（浅色 / 深色）

组件和页面**只能使用语义颜色变量**（或带夜间取值的组件变量），禁止直接使用原始色阶或十六进制字面量。以下列出最核心的语义色：

| 变量路径 | CSS 变量 | 浅色值 | 深色值 | 用途 |
|---|---|---|---|---|
| `color.text.primary` | `--color-text-primary` | `#1A1A1A` | `#F9F9F9` | 主要标题、商品名称、正文 |
| `color.text.secondary` | `--color-text-secondary` | `#4D4D4D` | `#999999` | 次要说明、规格文案 |
| `color.text.tertiary` | `--color-text-tertiary` | `#808080` | `#999999` | 辅助信息、弱提示、占位文字 |
| `color.text.disabled` | `--color-text-disabled` | `#B3B3B3` | `#5C5C5C` | 禁用文字 |
| `color.text.inverse` | `--color-text-inverse` | `#FFFFFF` | `#FFFFFF` | 彩色按钮与标签上的反白文字 |
| `color.text.brand` | `--color-text-brand` | `#00B740` | `#00B740` | 品牌绿文字、选中态文字 |
| `color.text.price` | `--color-text-price` | `#FF3133` | `#FF3133` | 商品售价、促销金额 |
| `color.bg.page` | `--color-bg-page` | `#F5F5F5` | `#0C0C0C` | 页面底层背景 |
| `color.bg.card` | `--color-bg-card` | `#FFFFFF` | `#1F1F1F` | 卡片、浮层、内容容器底色 |
| `color.bg.brand` | `--color-bg-brand` | `#00B740` | `#00B740` | 品牌主填充底色 |
| `color.bg.brand-subtle` | `--color-bg-brand-subtle` | `#F2FBF5` | `#16301F` | 品牌绿浅底标签与提示区 |
| `color.bg.mask` | `--color-bg-mask` | `rgba(0,0,0,0.6)` | `rgba(0,0,0,0.6)` | 弹窗与半屏面板遮罩（浅深统一 60% 黑） |
| `color.border.default` | `--color-border-default` | `#E6E6E6` | `#2D2D2D` | 卡片、标签、胶囊、下拉框等外框描边 |
| `color.border.divider` | `--color-border-divider` | `#E6E6E6` | `#515151` | 列表、模块与弹窗内的分割线 |
| `color.border.subtle` | `--color-border-subtle` | `#F5F5F5` | `#515151` | 浅色模式下更轻的细分割线 |
| `color.border.button` | `--color-border-button` | `#CCCCCC` | `#515151` | 灰色描边按钮外框（区别于分割线） |
| `color.border.brand` | `--color-border-brand` | `#00B740` | `#00B740` | 品牌绿描边 |
| `color.member.text` | `--color-member-text` | `#006600` | `#5EBC79` | 绿卡会员文字（夜间提亮保证 ≥ 4.5:1 对比度） |
| `color.price.member` | `--color-price-member` | `#218F47` | `#5EBC79` | 会员价文字 |
| `color.status.success` | `--color-status-success` | `#00B740` | `#00B740` | 成功状态 |
| `color.status.warning` | `--color-status-warning` | `#FFB51C` | `#FFB51C` | 警告与提醒 |
| `color.status.error` | `--color-status-error` | `#FF3133` | `#FF3133` | 错误、警告与强促销 |
| `color.status.info` | `--color-status-info` | `#009BFF` | `#009BFF` | 信息提示 |

### 暗黑模式核心规则

- **组件不判断主题**：只引用 CSS 变量，通过外层 `data-theme="dark"` 或系统配色自动切换。
- **彩色填充与品牌色夜间不变**：品牌绿、价格红、状态色与主按钮渐变在夜间保持原值，由整屏 16% 黑色蒙层（`color.overlay.night-dim`）统一压暗。
- **分割线与外框区分**：分割线用 `color.border.divider`（夜间 `#515151`），外框描边用 `color.border.default`（夜间 `#2D2D2D`），灰色描边按钮用 `color.border.button`（夜间 `#515151`）。
- **遮罩统一 60% 黑色**：所有弹窗、半屏面板遮罩在浅色与深色下均为 `color.bg.mask`（`opacity.mask = 0.6`）。

## 字体与排版

- **基础字体（`font.family.base`）**：`PingFang SC, -apple-system, BlinkMacSystemFont, Helvetica Neue, sans-serif`
- **价格字体（`font.family.price`）**：`DdmcSans, 'PingFang SC', sans-serif`（用于全部价格与金额数字）

| 类别 | 常用档位 | 字重 | 用途 |
|---|---|---|---|
| `text.header.*` | `12` / `14` / `16` / `18` / `20` / `24` | `500` | 页面标题、楼层标题、强调短标题 |
| `text.standard.*` | `10` / `11` / `12` / `14` / `16` | `400` | 单行标签、辅助文字、常规控件文案 |
| `text.paragraph.*` | `12` / `14` / `14-loose` / `16` | `400` | 多行商品描述、协议、说明段落 |
| `text.price.*` | `12` / `14` / `16` / `20` / `24` / `28` | `700`（`12-medium` 为 `500`） | 商品售价、优惠金额、结算合计 |
| `text.strike.*` | `10` / `12` | `400` | 划线原价 |

## 间距、圆角与阴影

- **新布局间距优先档位**（公共阶梯 `space.*`）：
  - 紧凑元素间隔优先选 `space.3`、`space.6`、`space.9`、`space.12`（`3 / 6 / 9 / 12px`）；
  - 容器内边距与区域留白优先选 `space.16`、`space.24`、`space.32`（`16 / 24 / 32px`）。
- **新组件圆角优先档位**（公共阶梯 `radius.*`）：
  - 小圆角（小标签、微控件）：`radius.3`（`3px`）；
  - 中圆角（按钮、输入框、小块）：`radius.6`（`6px`）；
  - 卡片圆角：`radius.card`（`12px`）；
  - 胶囊与圆形：`radius.full`（`9999px`，仅用于固定尺寸且四角一致的胶囊/圆形）。
- **阴影层级**：`shadow.level-1`（轻量浮起）至 `shadow.level-4`（重度弹层），默认卡片主要靠 `color.bg.card` 与 `color.bg.page` 的明度差区分，不滥用阴影。

## 组件与交互约定

- **分层复用**：设计变量 → 基础组件（`ui`）→ 业务组件（`biz`）→ 楼层与骨架（`blocks`）→ 页面（`page`）。新页面优先从现有楼层组合，不凭空手写组件。
- **图标统一**：仓库内使用 `<Icon>`，不手写内联 `<svg>`。
- **无回调不可交互**：未传交互回调的控件渲染为不可交互元素，不造假按钮。
- **可访问性与触控热区**：保留键盘焦点环，触控目标不小于最小热区且相邻目标不重叠，多选使用 checkbox 语义。
- **真实交互闭环**：页面事件必须绑定真实动作（跳转、打开半屏面板、改状态变量等），不许只弹一个 Toast 冒充操作成功。

## 应该做 / 不要做

### 应该做（Do）

- 始终优先选用 `color.*`、`text.*`、`space.*`、`radius.*` 语义变量和组件变量。
- 价格统一使用价格组件与 `text.price.*` 排版体系。
- 同时验证浅色和深色主题下的对比度、分割线和遮罩表现。
- 拼装页面时先查楼层契约与使用规则，按场景选用已验证的楼层。

### 不要做（Don't）

- 不要在组件或页面里写死十六进制颜色、裸 `px` 数值或 Tailwind 任意值。
- 不要在组件代码里写 `if (theme === 'dark')` 分支判断主题。
- 不要把外框描边（`color.border.default`）、分割线（`color.border.divider`）和灰色按钮描边（`color.border.button`）混用。
- 不要用单个 Toast 提示替代真实的加购、领券、结算或弹层交互。

## 唯一标准来源

- 语义设计变量源文件：`packages/tokens/src/semantic/`（构建产物在 `packages/tokens/dist/`）
- 暗黑模式规范：`docs/guides/dark-mode.md`
- 跨组件 API 约定：`packages/ui/CONVENTIONS.md`
- 项目规则与门禁：`AGENTS.md`
