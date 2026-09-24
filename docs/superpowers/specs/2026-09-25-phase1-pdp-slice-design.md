# 阶段 1 · 商详纵向切片 · 设计方案

> 日期：2026-09-25 ｜ 版本：v1 ｜ 状态：设计负责人已授权主会话自行决策（2026-09-24「本阶段完成后，授权你自行决策，继续完成剩余阶段的所有任务」）
> 上位方案：`docs/superpowers/specs/2026-09-24-ds-architecture-design.md`（下称「总体方案」）§9 阶段 1
> 本文件中标注「决定」的条目都是主会话在授权范围内做的决定，理由和代价写在条目里，设计负责人可以随时推翻。

## 1. 目标与范围

**目标**：用商品详情页（下称「商详」）把总体方案的整条链路走通一遍：设计变量 → 基础组件 → 业务组件 → 楼层 → 页面配置 → 校验 → 预览 → 单文件 HTML 导出 → 最小文档站 → Figma 回写文件。链路上每一层只做商详用得到的部分。

**页面范围**（决定：只做首屏与浮层，下方楼层放到阶段 4）：

| 部分 | 内容 |
|---|---|
| 滚动内容 | 商品主图区、首屏信息区、促销栏、服务栏 |
| 底部固定栏 | 加购栏 |
| 浮层 | 优惠面板（半屏）：预估价明细、优惠活动、优惠券列表 |
| 状态 | 默认、看优惠（打开优惠面板）、缺货（加购栏置灰） |

理由：纵向切片的目的是验证链路，不是铺量。首屏覆盖了图片、价格、标签、列表行、固定栏、半屏浮层、状态切换这些关键形态；下方 9 个楼层（品控溯源、配料营养、评价区等）结构类似，放到阶段 4 批量迁移。代价：阶段 1 的商详页不完整。

**明确不做**：下方楼层；其他页面；视觉回归的全量基线（阶段 3 铺开，本阶段只搭好设施并覆盖本阶段组件）；与 Figma 截图的自动对比报告（阶段 3）；AI 生成页面（阶段 5）。

## 2. 输入

1. **设计变量取值**：优先用阶段 0 经确认的候选阶梯（`governance/decisions/phase-0.json`）。阶段 0 的真实普查依赖设计负责人提供的 Figma 令牌；在令牌到位、普查与确认完成之前，**决定**：先用旧仓库 `~/App/ddds` 的取值作为「暂定值」——`src/tokens/colors.ts`（Figma Style 页 1:1）、`DESIGN.md`（文字、间距、阴影）、以及商详相关组件代码里的取值。每个暂定的设计变量在源文件里标 `provisional: true`，文档站显示「暂定」标记；阶段 2 用普查结果统一复核并清除这个标记。代价：阶段 2 可能需要调整部分取值，由于组件只引用设计变量，调整不需要改组件代码。
2. **组件与楼层的视觉**：以 Figma 为准，旧仓库 `ddds` 中已经 1:1 实现的组件与楼层作为实现参考（`src/components/*`、`src/blocks/*`、`src/page-engine/*`、`scripts/build-html.ts` 等）。新代码按新约定重写：英文命名、只用设计变量、组件契约。
3. **命名**：`docs/conventions/naming.md` v1（阶段 0 待确认项 `conventions.naming`）。本阶段对它做一处修订，见 §3.2。

## 3. 设计变量层

### 3.1 包与产物

`packages/tokens`（`@ddmc-ds/tokens`）：

| 路径 | 内容 |
|---|---|
| `src/primitive/*.json` | 原始值（DTCG 格式） |
| `src/semantic/*.json` | 语义值 |
| `src/component/*.json` | 组件值 |
| `scripts/build.ts` | 用 Style Dictionary 5 构建 |
| `dist/tokens.css` | `:root` 下的**语义值与组件值** CSS 变量（取值已解析，不引用原始值变量） |
| `dist/primitives.css` | 原始值 CSS 变量，**只供文档站的设计变量页使用** |
| `dist/theme.css` | Tailwind v4 主题与工具类（见 §3.3） |
| `dist/index.ts`（及 `.d.ts`） | `vars`：语义值与组件值的 CSS 变量引用（段内连字符转驼峰）；`values`：全部层级的原始取值（给工具与文档用） |
| `dist/tokens.json` | 设计变量清单：`{ tokens: [{ path, cssVar, tier, type, value, label, description, provisional, figmaPath }] }`；满足阶段 0 检查脚本的约定（`cssVar` 以 `--` 开头，`tier` 为 primitive/semantic/component） |
| `dist/figma/variables.json` | Figma 回写文件（见 §3.4） |

**决定**：组件可用的 CSS 变量与 Tailwind 主题里**不出现原始值**（最终评审建议）。原始值只存在于 `primitives.css`、`values` 与清单中；组件代码若写 `var(--color-green-500)`，检查脚本的 `TL_PRIMITIVE` 会拦截。

### 3.2 分级的一处修订（决定）

总体方案 §4.1 与命名规范把 `space.3` 这类数值阶梯列为原始值。若严格执行「组件只能用语义值」，每一处内边距都要先定义一个语义名，成本过高且名字会失控。**决定**：

- 原始值层新增 `dimension.<n>`（像素阶梯，如 `dimension.3 = 3px`），它是间距、尺寸、圆角的共同来源；
- `space.<n>`、`size.<n>`、`radius.<n>` 作为**语义层的阶梯**，别名引用 `dimension.<n>`；组件可以直接用它们，也可以用 `space.page.gutter`、`radius.card` 这类带用途的语义名；
- 颜色、字号、行高、字重、字族的原始值仍然不可直接使用：组件必须用 `color.text.primary`、`text.body.md` 这类语义值。

命名规范 v1 随之修订（§2.2、§2.3 的示例），修订写入 `docs/conventions/naming.md` 并在阶段 0 的待确认项 `conventions.naming` 说明中注明。代价：与总体方案 §4.1 的示例不一致，已在此处记录。

### 3.3 Tailwind v4 主题（决定）

`dist/theme.css` 由构建脚本生成，结构如下：

```css
@theme {
  --*: initial;                         /* 清空全部默认主题 */
  --spacing-<n>: <n>px;                 /* space 与 size 阶梯的并集；p-*/m-*/gap-*/w-*/h-* 用它 */
  --spacing-<用途>: …;                   /* 带用途的语义间距，如 --spacing-page-gutter → px-page-gutter */
  --radius-<n>: …; --radius-<用途>: …;   /* rounded-8、rounded-card */
  --shadow-<名>: …;                      /* shadow-card */
  --blur-<名>: …;                        /* blur-glass、backdrop-blur-glass */
  --font-<名>: …;                        /* font-base */
}
@utility text-<变体> { color: var(--color-text-<变体>); }     /* 文字颜色：text-primary、text-secondary… */
@utility bg-<变体> { background-color: var(--color-bg-<变体>); }
@utility border-<变体> { border-color: var(--color-border-<变体>); }
@utility icon-<变体> { color: var(--color-icon-<变体>); }
@utility text-brand / bg-brand / border-brand …                /* 品牌、价格、状态、会员、遮罩等用途，按需生成 text-/bg-/border- 三种 */
@utility type-<样式> { font-size; line-height; font-weight; font-family; letter-spacing }  /* 组合文字样式，如 type-body-md */
@utility z-<名> { z-index: var(--z-<名>); }
@utility opacity-<名> { opacity: var(--opacity-<名>); }
```

- 颜色不走 Tailwind 的 `--color-*` 命名空间，避免出现 `text-text-primary`、`bg-bg-page` 这样的重复类名，改用生成的 `@utility`，类名即「属性前缀 + 语义用途」。
- 文字样式用组合工具类 `type-*`，不提供单独的字号类（`--text-*` 命名空间被清空）。
- **Tailwind v4 的「裸值」工具类**（`opacity-37`、`z-12`、`border-3`、`duration-150`、`rotate-45` 等）不依赖主题键也能生成，主题无法拦住它们。**决定**：检查脚本新增规则 `TL_BARE`（§8），拦截这类写死取值的工具类。

### 3.4 Figma 回写文件（决定）

`dist/figma/variables.json` 采用 DTCG 结构，按集合分组（`Primitive`、`Semantic`、`Component`），语义值与组件值保留别名引用；路径用斜杠（`color/text/primary`），附中文名与说明。这种结构能被支持 DTCG 导入的免费插件读取（候选：Tokens Studio 免费版的 DTCG 导入、社区的变量导入插件）。

插件的实际导入与「更新时保留已有变量」的验证需要在 Figma 桌面端操作，**只能由设计负责人完成**。本阶段交付：回写文件、`docs/guides/figma-writeback.md` 操作说明（含验证清单，对应总体方案 §4.6 的四个条件）；治理里新增待确认项 `rules.figmaWriteback`，由设计负责人验证后关闭。代价：阶段 1 的「回写插件验证通过」验收项在设计负责人操作前保持待确认。

## 4. 组件层

### 4.1 本阶段的组件清单

| 层 | 组件（英文名 / 中文名） | 备注 |
|---|---|---|
| ui | `Icon` 图标 | 迁移 ddds 的 199 个图标（12/16/24/32），名称沿用 |
| ui | `Squircle` 超椭圆 | 平滑圆角容器，读取 `radius.*` 与 `radius.smoothing`；迁移 ddds 的实现 |
| ui | `Button` 按钮 | 商详用到的变体 |
| ui | `Tag` 标签、`TitleTag` 标题前标签 | |
| ui | `Cell` 列表行 | 促销栏、服务栏、优惠活动使用 |
| ui | `NavBar` 标题栏 | 沉浸式（叠在主图上）与标准两种 |
| ui | `StatusBar` 状态栏、`HomeIndicator` 横条 | 仅用于页面模拟 |
| ui | `Sheet` 半屏面板 | 封装 antd-mobile `Popup` |
| ui | `Toast` 轻提示 | 封装 antd-mobile `Toast` |
| biz | `Price` 价格、`MindBelt` 心智腰封、`CouponCard` 优惠券卡片、`AddToCartBar` 加购栏 | |

### 4.2 组件契约

`packages/ui/src/contract/` 提供 `defineContract`，biz 与 blocks 复用（它们依赖 ui）。字段按总体方案 §5.2：`name`、`label`、`layer`、`status`、`summary`、`figma`（文件、节点、属性映射）、`props`（zod，参数用 `.meta({ label, description })` 带中文名）、`variants`、`states`、`events`、`base`、`checks`、`deprecated`。每个组件目录固定四样东西：实现、契约、`rules.md`、示例（`*.demos.tsx`）。

- **用到的设计变量**：由清单生成脚本扫描组件源码中的工具类与 `vars.*` 引用自动得出，不手写。
- **观测标记**：组件的最外层元素带 `data-ddmc-component="<Name>"` 与 `data-ddmc-version`，由 `defineContract` 返回的包装函数统一加上。

### 4.3 antd-mobile 封装

- 只有 `packages/ui` 依赖 `antd-mobile`，版本锁定 `5.43.0`。
- 包装层把 antd-mobile 的 CSS 变量（`--adm-color-primary` 等）映射到设计变量，样式覆盖只写在包装层的作用域里；在包装层统一设置中文语言包。
- 挂载容器：浮层挂到页面的「手机框」容器内，而不是 `document.body`，这样预览、导出都能正确裁切。

## 5. 楼层与骨架

`packages/blocks`：

| 类型 | 名称 | 中文名 |
|---|---|---|
| 骨架 | `secondary`、`sheet` | 二级页、半屏面板 |
| 楼层 | `ProductGallery` | 商品主图区 |
| 楼层 | `ProductSummary` | 首屏信息区 |
| 楼层 | `PromoBar` | 促销栏 |
| 楼层 | `ServiceBar` | 服务栏 |
| 楼层 | `BottomActionBar` | 底部加购栏（包装 biz `AddToCartBar`） |
| 楼层 | `PriceEstimate` | 预估价明细 |
| 楼层 | `PromoActivities` | 优惠活动 |
| 楼层 | `CouponList` | 优惠券列表 |

每个楼层都有契约（`layer: 'block'`），声明参数（zod）、事件、可放入的插槽；最外层带 `data-ddmc-block` 与 `data-ddmc-block-id`。

## 6. 页面与交互

`packages/page`（`@ddmc-ds/page`）按总体方案 §6 实现，参照 ddds 的页面引擎：

- **配置格式**：`content/pages/<id>/page.json`，字段 `$schema`、`id`、`title`、`dsVersion`、`template`、`vars`、`slots`、`overlays`、`states`；楼层条目 `id`、`type`、`props`、`on`。
- **引用**：`{ "$mock": "product.radish.gallery" }` 指向 `content/mocks/product.json` 中的 `radish.gallery`（点分路径：第一段是文件名，其余是 JSON 路径）；`{ "$asset": "product/radish-main.jpg" }` 指向 `content/assets/`；`{ "$var": "cartCount" }`；`{ "$event": "count" }`。
- **动作**：`set`、`increment`、`toggle`、`openOverlay`、`closeOverlay`、`toast`、`setState`、`navigate`（只提示「将跳转到 xx」）。
- **状态**：`label` + `vars` + `patch`（按楼层 id 覆盖 props）+ `overlay`。
- **校验器**：结构（zod 生成的 JSON Schema）、引用存在性、变量类型、契约 `checks`；输出编号（`E_` 拦截、`W_` 警告）、JSON 位置、中文说明、修改建议。命令 `pnpm check:pages`。
- **渲染器**：React 组件 `PageView`，按骨架与插槽渲染楼层，管理变量、状态、浮层；预览与导出共用。
- **清单**：`pnpm manifest` 生成 `dist-manifest/{tokens,components,blocks,pages}.json`（总体方案 §3.3），供文档站、校验器、未来的 AI 生成读取。

## 7. 预览、导出与文档站

### 7.1 HTML 导出

`apps/export`：`pnpm export [页面 id]` 为每个页面产出单文件 HTML（Vite 8 + `vite-plugin-singlefile`，已验证可用）：

- 内置查看器：状态切换、375/390 屏宽切换、楼层轮廓开关、链接 `#state=<名>` 直达状态；
- 按页打包：只包含本页用到的楼层、组件、图标与数据；
- 体积上限 2 MB，超出则导出失败并列出占用。

### 7.2 最小文档站

`apps/docs`（Vite + React Router），布局参考 HeroUI 官网：顶部导航、左侧分组目录、正文。本阶段的页面：

- 设计变量（色板、文字样式、间距、圆角、阴影；显示「暂定」标记）；
- 组件页（契约驱动：一句话场景、示例预览、参数表、使用规则、用到的设计变量）；
- 页面预览（iframe 中渲染商详，状态切换）。

右侧本页目录、搜索、深浅色、覆盖率栏目放到阶段 2–5 逐步补齐。

## 8. 检查与质量

- **写死数值检查**（阶段 0 的 `token-lint`）扩展：
  - 新增 `TL_BARE`：拦截 Tailwind 裸值工具类 `opacity-<数字>`、`z-<数字>`、`border(-t/-r/-b/-l/-x/-y)-<数字>`、`ring-<数字>`、`outline-<数字>`、`stroke-<数字>`、`duration-<数字>`、`delay-<数字>`、`rotate-<数字>`、`scale-<数字>`、`skew-<数字>`、`leading-<数字>`、`tracking-<数字>`。例外：`border` 与 `border-0`。
  - 豁免清单支持按规则、按路径配置（最终评审建议）：文档站的设计变量页可以引用原始值（只豁免 `TL_PRIMITIVE`）。
  - 检查范围覆盖 `packages/*/src`、`apps/*/src`、`content/pages/*/drafts`。
- **测试**：
  - 单元测试：Vitest，node 环境；
  - 交互测试：Vitest 浏览器模式 + Playwright（本机已有 Chromium 缓存，无需下载）；
  - 视觉回归：本阶段组件的示例截图基准，用 Vitest 浏览器模式的截图断言。
- **验收**（总体方案 §9 阶段 1）：
  1. 商详页在文档站可交互预览，`pnpm export product-detail` 产出可离线打开的单文件 HTML，状态切换正常；
  2. `pnpm lint:tokens` 对全部 `packages/`、`apps/` 源码零问题（零写死数值）；
  3. `pnpm check:pages`、`pnpm test`、`pnpm typecheck` 全部通过；
  4. 回写文件与操作说明就绪；插件验证作为待确认项交给设计负责人（§3.4）。

## 9. 风险

| 风险 | 应对 |
|---|---|
| 暂定设计变量与普查结果不一致 | 组件只引用设计变量，阶段 2 调整取值不需要改组件；「暂定」标记在文档站可见 |
| antd-mobile 的内部结构限制半屏面板的还原 | 按总体方案 §5.3 的退出条件改为自研，对外接口不变 |
| 单文件 HTML 体积 | 按页打包、图片压缩、图标子集（迁移 ddds 的做法） |
| 设计负责人不在场，暂定决定过多 | 每个决定都写明理由与代价，汇总在阶段总结里，便于集中推翻 |
