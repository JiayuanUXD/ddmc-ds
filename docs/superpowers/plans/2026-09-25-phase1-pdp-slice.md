# 阶段 1「商详纵向切片」Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 用商详首屏 + 优惠面板 + 缺货状态，打通 设计变量 → 基础组件 → 业务组件 → 楼层 → 页面配置/校验/渲染 → 单文件 HTML 导出 → 最小文档站 → Figma 回写文件 的整条链路。

**Architecture:** pnpm workspace 新增 `packages/{tokens,ui,biz,blocks,page}`、`apps/{export,docs}`、`content/`。设计变量由 Style Dictionary 5 从 DTCG 源文件生成 CSS 变量、Tailwind v4 主题（只含语义值与组件值）、TS 常量与清单；组件用 Tailwind 工具类 + 设计变量；组件与楼层都有 zod 契约；页面是 JSON，由 `@ddmc-ds/page` 校验并渲染；导出与文档站复用同一个渲染器。

**Tech Stack:** React 19.3、Vite 8.3（`@vitejs/plugin-react` 6.1）、Tailwind 4.3（`@tailwindcss/vite`）、antd-mobile 5.43.0、Style Dictionary 5.5、zod 4、Vitest 4.1（node + 浏览器模式 `@vitest/browser-playwright` + `vitest-browser-react` 2.3）、React Router 8、vite-plugin-singlefile 2.3、sharp（图片压缩）。

**Spec:** `docs/superpowers/specs/2026-09-25-phase1-pdp-slice-design.md`（阶段 1 方案，下称「阶段方案」），上位 `docs/superpowers/specs/2026-09-24-ds-architecture-design.md`（下称「总体方案」）。

## Global Constraints

- 仓库 `~/App/ddmc-ds`，分支 main；pnpm 11.7（`pnpm-workspace.yaml` 已含 `allowBuilds: { esbuild: true }`；若新依赖的构建脚本被拦截，把它加进 `allowBuilds`，不要用 `approve-builds` 的交互模式）；Node 24
- **不要用 `timeout` 命令包装任何命令**：`/usr/local/bin/timeout` 是 x86_64 程序，会让子进程在 Rosetta 下运行，rolldown/vitest 找不到 arm64 原生绑定
- TypeScript strict、ESM、NodeNext（node 侧包）；React 包用 `tsconfig.react.json`（`jsx: react-jsx`、`moduleResolution: Bundler`、`lib` 含 `DOM`）；相对导入写 `.js` 后缀（Bundler 模式下 `.ts/.tsx` 源文件同样用 `.js` 后缀导入）
- 依赖版本：`react`/`react-dom` `^19.3.0`、`vite` `^8.3.0`、`@vitejs/plugin-react` `^6.1.1`、`tailwindcss`/`@tailwindcss/vite` `^4.3.3`、`antd-mobile` `5.43.0`（精确锁定）、`style-dictionary` `^5.5.5`、`zod` `^4.6.0`、`vitest` `^4.1.11`、`@vitest/browser-playwright` `^4.1.11`、`vitest-browser-react` `^2.3.0`、`playwright` `^1.63.0`、`react-router` `^8.4.0`、`vite-plugin-singlefile` `^2.3.3`、`typescript` `~5.9.3`、`@types/react`/`@types/react-dom` `^19.0.0`
- 命名（总体方案 D8）：代码标识英文；所有面向人的输出（报错、命令行提示、文档、文档站界面）中文；每个组件/楼层/设计变量都有中文显示名
- 依赖方向单向：`tokens ← ui ← biz ← blocks ← page ← apps`；biz/blocks/page/apps 不直接依赖 antd-mobile；页面 JSON 只引用骨架与楼层
- **零写死数值**：`packages/*/src`、`apps/*/src` 里不写颜色字面量、带单位长度、样式对象里的非 0 数字、Tailwind 任意值与裸值工具类；一律用设计变量（Tailwind 工具类或 `vars.*`）。`pnpm lint:tokens` 是强制关卡。确需的特殊值登记为组件值（放 `packages/tokens/src/component/`）
- 组件与楼层的最外层元素带观测标记：组件 `data-ddmc-component` + `data-ddmc-version`；楼层 `data-ddmc-block` + `data-ddmc-block-id` + `data-ddmc-version`
- 旧仓库 `~/App/ddds` 只读，作为视觉与逻辑参考；新代码按新约定重写（英文命名、设计变量、契约），不要整段复制中文标识符
- 测试：node 环境单元测试；需要真实 DOM 交互或截图的用 Vitest 浏览器模式（本机 Playwright Chromium 缓存已可用，**不要**运行 `playwright install`）
- 提交信息中文、无署名行；只 `git add` 具体路径，不用 `git add -A`
- 不创建 `.env.local`、不写任何令牌

## 共享接口（各任务必须一致使用）

### A. 设计变量清单 `packages/tokens/dist/tokens.json`

```ts
export interface TokenEntry {
  path: string          // 'color.text.primary'
  cssVar: string        // '--color-text-primary'（必须以 -- 开头）
  tier: 'primitive' | 'semantic' | 'component'
  type: string          // DTCG $type：color / dimension / fontWeight / typography / shadow / gradient / number / fontFamily / duration
  value: unknown        // 解析后的取值（typography、shadow 等为对象）
  label: string         // 中文名
  description?: string
  provisional: boolean  // 暂定值（阶段方案 §2）
  figmaPath: string     // 'color/text/primary'
  utilities?: string[]  // 该变量对应的 Tailwind 工具类（theme.css 生成时回填），如 ['text-primary']
}
export interface TokenManifest { version: 1; generatedAt: string; tokens: TokenEntry[] }
```

### B. 契约 `packages/ui/src/contract/`

```ts
import type { ZodObject, ZodRawShape } from 'zod'
export type Layer = 'ui' | 'biz' | 'block'
export interface ContractDef<S extends ZodRawShape> {
  name: string                 // PascalCase 英文名
  label: string                // 中文名
  layer: Layer
  version: string              // semver，如 '1.0.0'
  status: 'draft' | 'stable' | 'deprecated'
  summary: string              // 一句话使用场景（中文）
  figma?: { file: string; node: string; props?: Record<string, { prop: string; values?: Record<string, string> }> }
  props: ZodObject<S>          // 参数；每个参数 .meta({ label: '中文名', description?: '…' })
  variants?: { name: string; label: string; props: Record<string, unknown> }[]
  states?: string[]
  events?: { name: string; label: string }[]
  base?: string                // 例如 'antd-mobile/Popup'
  checks?: PageCheck[]         // 页面级规则（阶段 1 可为空）
  deprecated?: Record<string, string>
}
export interface PageCheck { id: string; level: 'error' | 'warning'; message: string; run: (ctx: unknown) => boolean }
export interface Contract<S extends ZodRawShape> extends ContractDef<S> { jsonSchema: unknown }
export function defineContract<S extends ZodRawShape>(def: ContractDef<S>): Contract<S>
/** 组件最外层元素的观测标记 */
export function componentMarkers(c: Pick<ContractDef<ZodRawShape>, 'name' | 'version'>): { 'data-ddmc-component': string; 'data-ddmc-version': string }
```

每个组件目录（kebab-case）固定：`<Name>.tsx`、`<name>.contract.ts`、`rules.md`、`<name>.demos.tsx`（导出 `demos: { name: string; label: string; render: () => ReactNode }[]`）、`index.ts`；测试放 `packages/<pkg>/test/`。包入口 `src/index.ts` 导出所有组件与 `contracts`（契约数组）、`demos`（`Record<组件名, Demo[]>`）。

### C. 楼层定义 `packages/blocks/src/define.ts`

```ts
import type { ReactNode } from 'react'
import type { ZodObject, ZodRawShape } from 'zod'
import type { Contract, ContractDef } from '@ddmc-ds/ui'
export interface BlockContext {
  id: string                                   // 楼层实例 id
  emit: (event: string, payload?: unknown) => void
}
export interface BlockDef<S extends ZodRawShape> extends Omit<ContractDef<S>, 'layer'> {
  slots: string[]                              // 可放入的插槽名，如 ['content']
  render: (props: import('zod').infer<ZodObject<S>>, ctx: BlockContext) => ReactNode
}
export interface Block<S extends ZodRawShape> extends Contract<S> { slots: string[]; render: BlockDef<S>['render'] }
export function defineBlock<S extends ZodRawShape>(def: BlockDef<S>): Block<S>   // layer 固定为 'block'；渲染时外包一层带楼层观测标记的元素

export interface TemplateDef<S extends ZodRawShape> extends Omit<ContractDef<S>, 'layer' | 'events'> {
  slots: string[]                              // 骨架提供的插槽，如 secondary: ['content', 'footer']；sheet: ['content']
  render: (props: import('zod').infer<ZodObject<S>>, slots: Record<string, ReactNode>, ctx: { closeOverlay?: () => void }) => ReactNode
}
export interface Template<S extends ZodRawShape> extends Contract<S> { slots: string[]; render: TemplateDef<S>['render'] }  // layer 记为 'block'
export function defineTemplate<S extends ZodRawShape>(def: TemplateDef<S>): Template<S>   // 最外层带 data-ddmc-template
```

包入口导出 `blocks: Record<type, Block>`、`templates: Record<type, Template>`。

### D. 页面配置 `content/pages/<id>/page.json`（`@ddmc-ds/page` 的 zod 定义为准）

```ts
type Ref = { $mock: string } | { $asset: string } | { $var: string } | { $event: string }
interface BlockEntry { id: string; type: string; props?: Record<string, unknown>; on?: Record<string, Action[]> }
type Action =
  | { action: 'set'; var: string; value: unknown }
  | { action: 'increment'; var: string; by?: number }
  | { action: 'toggle'; var: string }
  | { action: 'openOverlay'; overlay: string }
  | { action: 'closeOverlay' }
  | { action: 'toast'; text: string }
  | { action: 'setState'; state: string }
  | { action: 'navigate'; to: string }
interface PageConfig {
  $schema?: string
  id: string                 // kebab-case
  title: string              // 中文
  dsVersion: string
  template: { type: string; props?: Record<string, unknown> }
  vars?: Record<string, unknown>
  slots: Record<string, BlockEntry[]>
  overlays?: Record<string, { template: { type: string; props?: Record<string, unknown> }; slots: Record<string, BlockEntry[]> }>
  states?: Record<string, { label: string; vars?: Record<string, unknown>; patch?: Record<string, Record<string, unknown>>; overlay?: string }>
}
```

引用解析：`$mock` = `<文件名>.<JSON 路径>`，文件为 `content/mocks/<文件名>.json`；`$asset` = 相对 `content/assets/` 的路径；`$var` = 页面变量名；`$event` = 事件载荷中的字段名（仅在动作里有效）。

---

### Task 1: 基础配置与设计变量包 `@ddmc-ds/tokens`

**Files:**
- Create: `tsconfig.react.json`（根目录）
- Modify: `.gitignore`（加 `!packages/tokens/dist/`：设计变量产物提交进仓库，其他包的测试与构建直接使用）
- Modify: 根 `package.json` scripts 加 `"tokens:build": "pnpm --filter @ddmc-ds/tokens run build"`
- Create: `packages/tokens/{package.json,tsconfig.json,vitest.config.ts,README.md}`
- Create: `packages/tokens/src/primitive/{color,typography,dimension}.json`、`packages/tokens/src/semantic/{color,typography,space,size,radius,shadow,z,opacity,blur,layout}.json`、`packages/tokens/src/component/.gitkeep`
- Create: `packages/tokens/scripts/build.ts`（导出 `build(options: { srcDir: string; outDir: string }): Promise<void>`，命令行入口调用它）
- Create（生成并提交）: `packages/tokens/dist/{tokens.css,primitives.css,theme.css,index.js,index.d.ts,tokens.json}`、`packages/tokens/dist/figma/variables.json`
- Modify: `docs/conventions/naming.md`（按阶段方案 §3.2：原始值层新增 `dimension.<n>`；`space.<n>`/`size.<n>`/`radius.<n>` 为语义阶梯；§2.6 的 Tailwind 行写明阶段方案 §3.3 的规则）
- Test: `packages/tokens/test/build.test.ts`

**Interfaces:**
- Produces: 共享接口 A（`dist/tokens.json`）；`@ddmc-ds/tokens` 的导出：`vars`、`values`（`dist/index.js`）、`@ddmc-ds/tokens/tokens.css`、`@ddmc-ds/tokens/theme.css`、`@ddmc-ds/tokens/primitives.css`、`@ddmc-ds/tokens/tokens.json`
- `package.json` 的 `exports`：`"."` → `{ "types": "./dist/index.d.ts", "default": "./dist/index.js" }`，以及上面四个文件路径

**取值来源（阶段方案 §2，全部标 `provisional: true`，放在 `$extensions["com.ddmc"]`）：**
- 颜色原始值：`~/App/ddds/src/tokens/colors.ts` 的全部分组。命名映射规则：
  - 中性色 `dark.black/black90/black70/black50/black30/black20/black10/black4` → `color.neutral.1000/900/700/500/300/200/100/50`；
  - `light.white` → `color.white.1000`，`light.primary/secondary/tertiary/background/quaternary`（白色透明）→ `color.white.1000-a93/-a65/-a35/-a10/-a02`；
  - 各强调色：`pressed` → `700`，`primary` → `500`，`hover` → `400`，`opacity50` → `300`，`opacity30` → `200`，`opacity20` → `150`，`opacity5` → `50`，半透明的 `opacity9` → `500-a9`；
  - 会员绿 `accentGreen2` 用色相名 `member-green`；
  - `scale3..scale6` 按由深到浅映射为 `300/200/100/50`；
  - 金色系按榜单 `rank-gold`、会员 `member-gold` 分开；
  - 在 `README.md` 里写出完整映射表（旧名 → 新路径 → 值）。
- 渐变：`gradient.*`、`memberGradient.*` 作为语义层 `$type: gradient` 变量（如 `gradient.brand`、`gradient.promo-red`），由构建脚本转成 `linear-gradient(...)`。
- 文字：`~/App/ddds/DESIGN.md` 的 typography 段。
  - 原始值：`font.family.base`、`font.family.price`、`font.size.<n>`、`font.line-height.<n>`、`font.weight.regular/medium/semibold/bold`。
  - 语义层：组合文字样式 `text.<样式>.<字号>`，样式为 `standard`、`header`、`paragraph`、`strike`、`price`，如 `text.header.18` = 18/22 Medium。工具类名为 `type-header-18`；同一样式有两种行高时用 `type-price-12-medium` 这样的后缀。
- 间距、尺寸、圆角：
  - 原始值：`dimension.<n>` 取 DESIGN.md 的 spacing/rounded 取值，再加上 Task 4–9 要迁移的 ddds 商详组件与楼层中出现的像素值。先读这些文件：`~/App/ddds/src/components/{按钮,标签,标题前标签,Cell,标题栏,状态栏,HomeIndicator,Toast,弹窗,价格,心智腰封,优惠券卡片,加购栏}/*.tsx`、`~/App/ddds/src/blocks/{商品主图区,首屏信息区,促销栏,服务栏,底部加购栏,预估价明细,优惠活动,优惠券列表区}/index.tsx`、`~/App/ddds/src/page-engine/templates/{二级页,半屏面板}.tsx`。
  - 语义层：`space.<n>`、`size.<n>`、`radius.<n>` 均别名到 `dimension.<n>`。
  - 带用途的：`space.page.gutter`（商详卡片外边距，ddds 为 9px）、`space.card.padding`、`radius.card`（商详卡片 12px）、`radius.full`（9999px）、`radius.smoothing`（Squircle 平滑度，取 ddds `src/utils/squircle.ts` 的默认值）、`size.icon.12/16/24/32`、`size.touch.min`（44px）。
- 阴影：DESIGN.md 的 `level-1..4` → `shadow.level-1..4`（`$type: shadow`）。
- 层级：`z.base`=0、`z.sticky`=10、`z.overlay`=100、`z.sheet`=200、`z.toast`=300。
- 透明度：`opacity.disabled`=0.4、`opacity.mask`=0.6（若 ddds 弹窗/半屏遮罩使用了其他值，以 ddds 为准）。
- 模糊：`blur.glass`=9.7px（ddds 商品主图区的锚点胶囊）。
- 版式：`layout.screen.width`=375px、`layout.safe-area.top`=44px、`layout.safe-area.bottom`=34px。
- 语义颜色：按 DESIGN.md「颜色使用原则」与 ddds 组件的实际用法建立，至少包括：
  - `color.text.primary/secondary/tertiary/disabled/inverse/brand/price`；
  - `color.bg.page/card/brand/brand-subtle/mask`；
  - `color.border.default/subtle/brand`；
  - `color.icon.primary/secondary/tertiary/inverse/brand`；
  - `color.brand.default/pressed/subtle`；
  - `color.price.default/member`；
  - `color.status.success/warning/error/info`；
  - `color.member.*`；
  - `color.overlay.mask`。
  - 价格用红还是绿，以 ddds `价格` 组件为准。
  - 每个语义色都要有中文名。
- 每个变量都要有中文名（`$extensions["com.ddmc"].label`）。缺少时构建失败，报错为中文并写明路径。

**构建（`scripts/build.ts`，Style Dictionary 5，`usesDtcg: true`）：**
- 层级由源文件所在目录决定（`/primitive/`、`/semantic/`、`/component/`）。
- `tokens.css`：`:root { … }`，只含 semantic 与 component，取值已解析（`outputReferences: false`），不出现任何原始值变量名。
- `primitives.css`：只含 primitive。
- `theme.css`：严格按阶段方案 §3.3 生成：
  - `@theme { --*: initial; … }` 含 spacing（space 与 size 阶梯的并集，外加带用途的间距）、radius、shadow、blur、font；
  - 颜色用 `@utility`：`text-<v>`、`bg-<v>`、`border-<v>`、`icon-<v>`，品牌、价格、状态、会员、遮罩生成 text-/bg-/border- 三种；
  - `@utility type-<样式>` 组合文字样式；`@utility z-<名>`；`@utility opacity-<名>`；
  - 所有值都引用 `tokens.css` 中的 CSS 变量（`var(--…)`），`theme.css` 里不出现原始值。
- `index.js` 与 `index.d.ts`：
  - `vars` 是嵌套对象，段内连字符转驼峰，叶子为 `var(--…)`，只含 semantic 与 component；
  - `values` 是全部层级的解析值，嵌套结构同上，另有顶层 `primitive`/`semantic`/`component` 三个分组；
  - `.d.ts` 给出精确的字面量类型结构。
- `tokens.json`：共享接口 A；`utilities` 回填该变量生成的工具类名。
- `figma/variables.json`：`{ collections: { Primitive: {…}, Semantic: {…}, Component: {…} } }`，每个集合内是以斜杠路径为键的扁平条目 `{ $type, $value, $description, label }`；语义与组件条目的 `$value` 保留别名写法 `{color.green.500}`。

- [ ] **Step 1: 写失败的测试 `packages/tokens/test/build.test.ts`**，至少覆盖：
  - 构建成功，产物齐全；
  - `tokens.css` 含 `--color-text-primary`、`--space-9`，且不含 `--color-green-500`、`--dimension-9`；
  - `theme.css` 以 `@theme` 开头且含 `--*: initial;`，含 `@utility text-primary`、`@utility bg-page`、`@utility type-header-18`、`--spacing-9`、`--radius-card`，且不含任何 primitive 的变量名；
  - `tokens.json` 通过测试内的 zod 校验（接口 A）：每项有 `label`，`cssVar` 匹配 `/^--[\w-]+$/`，`tier` 与源目录一致，`color.text.primary` 的 `utilities` 包含 `text-primary`；
  - `figma/variables.json` 有三个集合，`Semantic` 里 `color/text/primary` 的 `$value` 是别名；
  - 缺中文名的源文件（放在测试临时目录的夹具）构建报错，信息含「缺少中文名」与路径；
  - **产物新鲜度**：`build({ srcDir, outDir: 临时目录 })` 的结果与仓库中提交的 `dist/` 逐文件一致（忽略 `generatedAt`）。
- [ ] **Step 2: 运行测试确认失败**：`cd packages/tokens && pnpm exec vitest run`
- [ ] **Step 3: 写源文件与构建脚本**，运行 `pnpm tokens:build` 生成 `dist/`
- [ ] **Step 4: 测试与类型检查全部通过**：`pnpm exec vitest run && pnpm typecheck`
- [ ] **Step 5: 提交**：`git add tsconfig.react.json .gitignore package.json packages/tokens docs/conventions/naming.md pnpm-lock.yaml`，提交信息 `feat(tokens): 设计变量包——DTCG 源文件（暂定值取自旧仓库）、Style Dictionary 构建出 CSS 变量、Tailwind 主题、TS 常量、清单与 Figma 回写文件`

---

### Task 2: 写死数值检查扩展（`TL_BARE`、按规则与路径豁免）

**Files:**
- Modify: `tools/token-lint/src/{checks.ts,scan-ts.ts,scan-css.ts,config.ts,lint.ts}`、`tools/token-lint/exemptions.json`
- Test: `tools/token-lint/test/*.test.ts`（新增用例）

**Requirements:**
1. **新规则 `TL_BARE`**：Tailwind 裸值工具类，中文说明「禁止使用写死取值的 Tailwind 工具类，请改用设计变量对应的类名」。在所有检查 Tailwind 任意值的地方同时检查。
   - 去掉变体前缀（`hover:` 等）与首尾 `!`、开头 `-` 之后，匹配：
     - `/^(opacity|z|ring|outline|stroke|duration|delay|rotate|scale|scale-[xy]|skew-[xy]|leading|tracking|border|border-[trblxy])-\d+(\.\d+)?$/`
   - 例外：`border-0`、`outline-0`、`ring-0`（无边框）。
   - 已由主题生成的命名工具类（如 `z-overlay`、`opacity-disabled`）不受影响，因为它们不是纯数字。
2. **按规则与路径豁免**：`exemptions.json` 新增 `ruleExemptions: { rule: RuleId; paths: string[]; reason: string }[]`（`paths` 为相对仓库根目录的 glob）。`lint` 对命中的文件跳过对应规则。初始配置：
   - `{ "rule": "TL_PRIMITIVE", "paths": ["apps/docs/src/pages/tokens/**"], "reason": "文档站的设计变量页需要展示原始值" }`
3. **检查范围**不变（`packages/*/src`、`apps/*/src`、`content/pages/*/drafts`），新增 exclude：`packages/tokens/**` 已有；另加 `**/*.stories.tsx`（预留）。
4. **测试**：
   - `TL_BARE` 的正例：`opacity-37`、`z-12`、`hover:border-3`、`-rotate-45`、`leading-7`、`duration-150`；
   - `TL_BARE` 的反例：`border`、`border-0`、`z-overlay`、`opacity-disabled`、`rounded-8`、`p-9`；
   - 按路径豁免只跳过指定规则，同一文件的其他规则照常报告。
5. **阶段 0 最终评审的遗留问题**（主会话裁定 R15，并入本任务，每条都要有测试）：
   - (a) `tools/token-lint/src/scan-ts.ts`：「声明返回 `CSSProperties` 的函数」目前把整个函数体都当作样式上下文，改为**只有被 `return` 的表达式**（含箭头函数的表达式体）才算样式上下文。测试：函数里的局部对象 `const meta = { retries: 1, weight: 3 }` 不报，被返回的 `{ padding: 12 }` 照报。
   - (b) `tools/figma/src/run.ts` 的 `pickCensusDir`：判断普查目录是否被引用时，要检查**所有阶段**的决策记录（`governance/decisions/phase-*.json`），不能只看当前 `--phase`。测试：阶段 0 的决策引用了 `governance/census/<日期>/`，同一日期以 `--phase 1` 运行时写到带后缀的新目录，原目录的 `report.html` 不变。
   - (c) `tools/figma/src/report-md.ts` 的「候选组件」表：「页面」列改为显示出现的屏名（`screens`），与 HTML 卡片一致。
   - 这三处的提交独立于 `TL_BARE`，提交信息为 `fix: 阶段 0 遗留问题——返回样式的函数只检查返回值、普查目录引用检查覆盖所有阶段、Markdown 报告显示屏名`。

- [ ] 写失败测试 → 实现 → `cd tools/token-lint && pnpm test && pnpm typecheck` → 提交 `feat(token-lint): 新增 Tailwind 裸值工具类检查；豁免清单支持按规则与路径配置`

---

### Task 3: 基础组件包骨架：契约、观测标记、图标、超椭圆

**Files:**
- Create: `packages/ui/{package.json,tsconfig.json,vitest.config.ts}`、`packages/ui/src/styles.css`
- Create: `packages/ui/src/contract/{index.ts,define-contract.ts,markers.ts}`
- Create: `packages/ui/src/icon/{Icon.tsx,icon.contract.ts,names.ts,rules.md,icon.demos.tsx,index.ts}`、`packages/ui/src/icon/svg/<IconName>/<size>.svg`（从 `~/App/ddds/src/icons-new/` 复制全部 199 个图标目录）、`packages/ui/scripts/gen-icon-names.ts`
- Create: `packages/ui/src/squircle/{Squircle.tsx,squircle-path.ts,squircle.contract.ts,rules.md,squircle.demos.tsx,index.ts}`（参考 `~/App/ddds/src/utils/squircle.ts`）
- Create: `packages/ui/src/index.ts`
- Test: `packages/ui/test/{contract.test.ts,icon.test.tsx,squircle.test.ts}`

**Interfaces:**
- Consumes: `@ddmc-ds/tokens`（`vars`、`values`、`theme.css`、`tokens.css`）
- Produces: 共享接口 B；`Icon`（参数 `name: IconName`、`size: 12 | 16 | 24 | 32`，默认 24；`color` 只接受设计变量工具类，通过 `className` 传入，例如 `icon-primary`；SVG 内的颜色替换为 `currentColor`）；`IconName` 联合类型；`Squircle`（参数 `radius`：`values.semantic.radius` 中的阶梯名或用途名；`smoothing`，默认取 `radius.smoothing`；`className`；`children`）；`squirclePath(width, height, radius, smoothing): string`

**Requirements:**
1. **`package.json`**：
   - 名称 `@ddmc-ds/ui`，`type: module`，`exports` 为 `"."` → `./src/index.ts`，`"./styles.css"` → `./src/styles.css`；
   - dependencies：`react`、`react-dom`、`antd-mobile`（5.43.0）、`zod`、`@ddmc-ds/tokens`（`workspace:*`）；
   - devDependencies：vite、vitest、`@vitest/browser-playwright`、`vitest-browser-react`、`@vitejs/plugin-react`、`tailwindcss`、`@tailwindcss/vite`、typescript、`@types/react`、`@types/react-dom`、`@types/node`；
   - scripts：`test`（`vitest run`）、`typecheck`（`tsc -p tsconfig.json`）、`gen:icons`。
2. **`styles.css`**：`@import "tailwindcss"; @import "@ddmc-ds/tokens/theme.css"; @import "@ddmc-ds/tokens/tokens.css";`，并用 `@source` 指向 `packages/{ui,biz,blocks}/src`，供各应用引入。
3. **`vitest.config.ts`**：
   - 用 `test.projects` 分两个项目：`unit`（node 环境，`test/**/*.test.{ts,tsx}`，排除 `test/browser/**`）与 `browser`（Playwright Chromium 无头，`test/browser/**/*.test.tsx`，插件 react + tailwindcss，`setupFiles` 引入 `src/styles.css`）；
   - 截图断言的基准目录提交进仓库。
4. **`defineContract`**：
   - 校验 `name` 为 PascalCase、`version` 为 semver，以及 `props` 的每个字段都有 `.meta({ label })`；缺失时抛中文错误，写明组件名与参数名；
   - 用 `z.toJSONSchema` 生成 `jsonSchema`；
   - `componentMarkers` 按接口 B 返回。
5. **图标**：
   - 用 `import.meta.glob('./svg/**/*.svg', { query: '?raw', import: 'default', eager: true })`；
   - `gen-icon-names.ts` 扫描 `svg/` 生成 `names.ts`，包含 `IconName` 联合与 `ICON_NAMES`；
   - 未知图标渲染同尺寸的占位元素，开发模式下 `console.warn`；
   - 最外层带 `componentMarkers`；
   - 行为参照 `~/App/ddds/src/components/Icon/Icon.tsx`。
6. **超椭圆**：
   - 迁移路径算法，用 SVG `clipPath` 或 CSS `clip-path: path()` 实现，二选一，在 `rules.md` 写明理由；
   - 尺寸靠 `ResizeObserver` 测量（服务端渲染时退化为无裁切，并加 `data-squircle-pending` 标记）；
   - 圆角与平滑度的数值读 `values`，禁止写死。
7. **测试**：
   - `contract.test.ts`：合法契约生成 JSON Schema；缺中文名、非 PascalCase、非 semver 各自报中文错误；`componentMarkers` 输出。
   - `icon.test.tsx`：用 `renderToStaticMarkup` 渲染 `Right 2`/12，含 `<svg`、`currentColor` 与观测标记；未知图标渲染占位。
   - `squircle.test.ts`：路径函数的确定性输出（快照），以及 smoothing=0 时退化为普通圆角路径。

- [ ] 写失败测试 → 实现（先运行 `pnpm --filter @ddmc-ds/ui gen:icons`）→ `cd packages/ui && pnpm test && pnpm typecheck` → `pnpm lint:tokens`（`packages/ui` 零问题）→ 提交 `feat(ui): 基础组件包骨架——组件契约与观测标记、图标（199 个）、超椭圆容器`

---

### Task 4: 基础组件第一批：按钮、标签、标题前标签、列表行、标题栏、状态栏、横条

**Files:** 每个组件一个目录，放在 `packages/ui/src/` 下：
- `button/`：`Button`，参考 ddds `按钮`
- `tag/`：`Tag`，参考 ddds `标签`
- `title-tag/`：`TitleTag`，参考 ddds `标题前标签`
- `cell/`：`Cell`，参考 ddds `Cell`
- `nav-bar/`：`NavBar`，参考 ddds `标题栏`
- `status-bar/`：`StatusBar`，参考 ddds `状态栏`
- `home-indicator/`：`HomeIndicator`，参考 ddds `HomeIndicator`

每个目录含实现、契约、`rules.md`、示例、`index.ts`。

- Modify: `packages/ui/src/index.ts`（导出这些组件，并把契约与示例加入 `contracts`、`demos`）
- Test: `packages/ui/test/components.test.tsx`（node），`packages/ui/test/browser/components.test.tsx`（浏览器：交互 + 示例截图基准）

**Requirements（每个组件都要满足）：**
1. **视觉与行为**：以 ddds 同名组件为参考，只迁移商详与后续常用的变体；每个组件的变体清单写在契约 `variants` 里。
   - 参数改为英文：按钮的「类型/尺寸」→ `variant`/`size`，取值英文。
   - 中文名写在参数的 `.meta({ label })` 里，并与 Figma 组件属性名一致；Figma 属性名以 ddds 各组件 `rules.md`/`types.ts` 中记录的为准。
2. **样式**只用设计变量：Tailwind 工具类，或 `style={{ … vars.xxx }}`。遇到 ddds 里写死、且在现有设计变量里没有对应的取值：先在 `packages/tokens/src/component/<组件名>.json` 新增组件值并重新构建 tokens（同一提交里提交 tokens 的 `dist/`），再在组件中引用。禁止在组件里写字面量。
3. **`rules.md`**（中文）：什么时候用、什么时候不用、变体怎么选。从 ddds 对应 `rules.md` 改写，去掉旧仓库特有的实现说明。
4. **`NavBar`** 支持 `appearance: 'immersive' | 'standard'`：沉浸式叠在主图上，按滚动渐变可以放到阶段 4；**`StatusBar`/`HomeIndicator`** 用于页面模拟。
5. **`Button`** 用原生 `<button>` 实现（组件内部允许），对外参数 `onPress`；禁用态不触发。
6. **测试**：
   - node：每个组件渲染默认变体，带观测标记；`Button` 禁用时带 `disabled` 属性。
   - 浏览器：`Button` 点击触发 `onPress`、禁用不触发；每个组件的第一个示例截一张基准图（`toMatchScreenshot`，375 宽视口）。

- [ ] 写失败测试 → 实现 → `cd packages/ui && pnpm test && pnpm typecheck` → `pnpm lint:tokens` 零问题 → 提交（可按组件分多次）`feat(ui): 基础组件第一批——按钮、标签、标题前标签、列表行、标题栏、状态栏、横条`

---

### Task 5: antd-mobile 封装：半屏面板、轻提示与设备容器

**Files:**
- Create: `packages/ui/src/device/{DeviceProvider.tsx,index.ts}`
  - `DeviceProvider` 提供「手机框」容器元素，并包一层 antd-mobile `ConfigProvider`（中文语言包）；
  - `useDeviceContainer()` 返回该容器（没有 Provider 时返回 `document.body`）。
- Create: `packages/ui/src/sheet/{Sheet.tsx,sheet.css,sheet.contract.ts,rules.md,sheet.demos.tsx,index.ts}`，参考 ddds `src/page-engine/templates/半屏面板.tsx` 与 `src/components/弹窗/`。
- Create: `packages/ui/src/toast/{toast.ts,Toast.tsx,toast.contract.ts,rules.md,toast.demos.tsx,index.ts}`，参考 ddds `src/components/Toast/`。
- Modify: `packages/ui/src/index.ts`
- Test: `packages/ui/test/browser/overlays.test.tsx`

**Interfaces:**
- Produces:
  - `DeviceProvider`，参数 `{ children }`，内部渲染一个 `data-ddmc-device` 容器并把它设为浮层挂载点；
  - `useDeviceContainer(): HTMLElement`；
  - `Sheet`，参数 `{ visible: boolean; title?: string; height?: 'auto' | 'max85'; onClose: () => void; children }`；
  - `showToast(text: string, options?: { duration?: number }): void`，以及声明式的 `Toast` 组件（供示例与文档）。

**Requirements:**
1. 只有 `packages/ui` 引入 `antd-mobile`；`Sheet` 基于 `Popup`，契约 `base: 'antd-mobile/Popup'`；`Toast` 契约 `base: 'antd-mobile/Toast'`。
2. **挂载**：`getContainer` 取 `useDeviceContainer()`；`showToast` 也挂到当前设备容器，由 `DeviceProvider` 记录当前容器。
3. **样式**：
   - `sheet.css` 用类名作用域（`.ddmc-sheet`）把 antd-mobile 的 CSS 变量映射到设计变量（如 `--adm-color-primary: var(--color-brand-default)`、`--adm-color-background: var(--color-bg-card)`）；
   - 标题栏、圆角、遮罩颜色按 ddds 半屏面板的视觉；
   - 只用 `var(--…)` 与设计变量工具类，满足 `pnpm lint:tokens`。
4. **行为**：点遮罩、点关闭图标都触发 `onClose`；`height: 'max85'` 时最大高度为容器高度的 85%，这个值登记为组件值 `sheet.max-height`。
5. **测试（浏览器）**：
   - `Sheet` 在 `DeviceProvider` 内打开时，面板元素是设备容器的后代；点遮罩触发 `onClose`，点关闭图标触发 `onClose`；
   - `showToast('已加入购物车')` 后，设备容器内出现该文字，经过 `duration` 后消失；
   - 为 `Sheet` 打开态截一张基准图。

- [ ] 写失败测试 → 实现 → `cd packages/ui && pnpm test && pnpm typecheck` → `pnpm lint:tokens` 零问题 → 提交 `feat(ui): 封装 antd-mobile 半屏面板与轻提示，浮层挂载到设备容器，主题变量映射到设计变量`

---

### Task 6: 业务组件包 `@ddmc-ds/biz`：价格、心智腰封、优惠券卡片、加购栏

**Files:**
- Create: `packages/biz/{package.json,tsconfig.json,vitest.config.ts}`、`packages/biz/src/index.ts`
- Create: 以下四个组件目录，放在 `packages/biz/src/` 下，每个含实现、契约、`rules.md`、示例、`index.ts`；ddds 组件里的 `assets/` 按需复制进来：
  - `price/`：`Price`，参考 ddds `价格`
  - `mind-belt/`：`MindBelt`，参考 ddds `心智腰封`
  - `coupon-card/`：`CouponCard`，参考 ddds `优惠券卡片`
  - `add-to-cart-bar/`：`AddToCartBar`，参考 ddds `加购栏`
- Test: `packages/biz/test/components.test.tsx`，`packages/biz/test/browser/components.test.tsx`

**Interfaces:**
- Consumes: `@ddmc-ds/ui`（`defineContract`、`componentMarkers`、`Icon`、`Button`、`Tag`、`Squircle` 等），`@ddmc-ds/tokens`
- Produces: `Price`、`MindBelt`、`CouponCard`、`AddToCartBar`；包入口导出 `contracts`、`demos`
  - `AddToCartBar` 的参数至少包括：`cartCount: number`、`outOfStock?: boolean`、`favorited?: boolean`；事件 `onAdd`、`onCart`、`onFavorite`、`onAssistant`，对应契约 `events`：`add`、`cart`、`favorite`、`assistant`

**Requirements:**
1. `package.json` 依赖 `@ddmc-ds/ui`、`@ddmc-ds/tokens`（`workspace:*`）、`react`、`zod`，**不依赖** `antd-mobile`；vitest 配置与 ui 包相同，分 unit 与 browser 两个项目，浏览器项目的 setup 引入 `@ddmc-ds/ui/styles.css`。
2. 视觉与行为以 ddds 同名组件为参考。价格的整数与小数分开排版，由组件内部处理，使用 `font.family.price` 与 `text.price.*` 文字样式；缺货时加购按钮置灰且不触发 `onAdd`。
3. 只用设计变量；缺少的取值登记为组件值（`packages/tokens/src/component/<组件>.json`），重新构建 tokens 并提交 `dist/`。
4. **测试**：
   - node：每个组件带观测标记，`Price` 拆分整数与小数的结果正确（如 `3.5` → `3` 与 `.50`，以 ddds 的规则为准）；
   - 浏览器：`AddToCartBar` 点击「加入购物车」触发 `onAdd`，缺货时不触发，点击购物车图标触发 `onCart`；每个组件的第一个示例截一张基准图。

- [ ] 写失败测试 → 实现 → `cd packages/biz && pnpm test && pnpm typecheck` → `pnpm lint:tokens` 零问题 → 提交 `feat(biz): 业务组件包——价格、心智腰封、优惠券卡片、加购栏`

---

### Task 7: 页面引擎 `@ddmc-ds/page`：配置格式、引用、动作、状态、校验、渲染

**Files:**
- Create: `packages/page/{package.json,tsconfig.json,vitest.config.ts}`
- Create: `packages/page/src/{schema.ts,refs.ts,actions.ts,state.ts,validate.ts,registry.ts,PageView.tsx,index.ts}`
- Create: `packages/page/scripts/gen-schema.ts`，生成并提交 `packages/page/schema/page.schema.json`（由 zod 的 `z.toJSONSchema` 生成）
- Test: `packages/page/test/{schema.test.ts,refs.test.ts,validate.test.ts,state.test.ts}`，`packages/page/test/browser/page-view.test.tsx`

**Interfaces:**
- Consumes: 共享接口 C 与 D。本任务在测试里定义夹具楼层与骨架；真实楼层在 Task 8 提供。`@ddmc-ds/ui` 的 `showToast`、`DeviceProvider`。
- Produces:
  - `pageConfigSchema`（zod）与 `type PageConfig`；
  - `interface Registry { blocks: Record<string, Block<any>>; templates: Record<string, Template<any>> }`；
  - `interface ContentSource { mocks: Record<string, unknown>; assetUrl: (path: string) => string | undefined }`，其中 `mocks` 的键是文件名、值是该文件的 JSON；
  - `resolveRefs(value, ctx: { content: ContentSource; vars: Record<string, unknown>; event?: Record<string, unknown> }): unknown`；
  - `applyState(config, stateName): { vars; patch; overlay? }`；
  - `validatePage(config: unknown, registry: Registry, content: ContentSource): Issue[]`，其中 `Issue = { code: string; level: 'error' | 'warning'; path: string; message: string; hint?: string }`，`path` 为 JSON Pointer；
  - `PageView`，参数 `{ config: PageConfig; registry: Registry; content: ContentSource; state?: string; onIssue?: (issue: Issue) => void }`。

**Requirements:**
1. **配置格式**按共享接口 D；`id` 为 kebab-case；`schema/page.schema.json` 由脚本生成并提交，页面 JSON 的 `$schema` 指向它，编辑器据此补全。
2. **引用解析**：
   - `$mock` 形如 `file.a.b`：第一段是文件名，其余是逐级键；数组下标写成 `file.list.0`；
   - `$asset` 通过 `content.assetUrl`；
   - `$var` 取页面变量，数据变化时重新解析；
   - `$event` 只在动作里有效。
3. **动作**：共享接口 D 的 8 种。`toast` 调用 `showToast`；`navigate` 调用 `showToast('将跳转到 <to>')`；动作按顺序执行。
4. **状态**：切换状态时，把变量重置为「初始值 + 该状态的 `vars`」，对楼层 props 应用 `patch`（按楼层 id 浅合并），并打开 `overlay` 指定的浮层。
5. **校验器**（参考 `~/App/ddds/src/page-engine/validate.ts` 的做法），错误编号至少包括：

   | 编号 | 含义 |
   |---|---|
   | `E_SCHEMA` | 结构错误 |
   | `E_DUP_ID` | 楼层 id 重复 |
   | `E_TEMPLATE_UNKNOWN` | 未知骨架 |
   | `E_SLOT_UNKNOWN` | 骨架没有这个插槽 |
   | `E_BLOCK_UNKNOWN` | 未知楼层 |
   | `E_BLOCK_SLOT` | 楼层不能放进这个插槽 |
   | `E_PROPS` | 解析引用后，props 不符合楼层契约，逐条列出 zod 问题 |
   | `E_MOCK_MISSING` | 模拟数据不存在 |
   | `E_ASSET_MISSING` | 资源不存在 |
   | `E_VAR_UNKNOWN` | 引用了未声明的页面变量 |
   | `E_EVENT_UNKNOWN` | 绑定了楼层契约没有声明的事件 |
   | `E_ACTION_TARGET` | 动作指向不存在的浮层、状态或变量 |
   | `E_STATE_PATCH` | 状态的 patch 指向不存在的楼层 id |
   | `W_EVENT_REF` | `$event` 出现在动作之外 |

   `message` 与 `hint` 用中文。校验时 zod 的报错也是中文，沿用阶段 0 的做法：`src/zod-zh.ts` 调用 `z.config(z.locales.zhCN())`，全包从这里导入 `z`。
6. **`PageView`**：
   - 用 `DeviceProvider` 包裹，按骨架插槽渲染楼层，楼层用 `defineBlock` 生成的外壳，自带观测标记；
   - 管理变量、当前状态、打开的浮层；浮层用它自己的骨架渲染（如 `sheet`），骨架的 `closeOverlay` 关闭浮层；
   - 楼层 `emit` 触发它在 `on` 中绑定的动作。
7. **测试**：
   - node：每个错误编号至少一个用例；引用解析，包括嵌套、数组下标、缺失时报错；状态应用。
   - 浏览器：用夹具楼层（一个显示 `$var` 计数并在点击时 emit `add` 的楼层，外加一个 sheet 骨架夹具），验证点击后计数加 1、`openOverlay` 打开浮层、`setState` 应用 patch、`toast` 在设备容器内出现文字。

- [ ] 写失败测试 → 实现 → `cd packages/page && pnpm test && pnpm typecheck` → `pnpm lint:tokens` 零问题 → 提交 `feat(page): 页面引擎——配置格式与 JSON Schema、引用解析、动作、状态、中文校验器、渲染器`

---

### Task 8: 楼层包 `@ddmc-ds/blocks`（上）：楼层定义、二级页与半屏骨架、首屏楼层与加购栏

**Files:**
- Create: `packages/blocks/{package.json,tsconfig.json,vitest.config.ts}`、`packages/blocks/src/{define.ts,index.ts}`
- Create: 骨架目录 `packages/blocks/src/templates/secondary/` 与 `.../templates/sheet/`
  - 参考 ddds `src/page-engine/templates/二级页.tsx`、`半屏面板.tsx`；
  - 每个目录含 `index.tsx`（`defineTemplate`）、`rules.md`、示例。
- Create: 楼层目录，放在 `packages/blocks/src/` 下：
  - `product-gallery/`：参考 ddds `商品主图区`
  - `product-summary/`：参考 ddds `首屏信息区`，需要其 `assets/`
  - `promo-bar/`：参考 ddds `促销栏`
  - `service-bar/`：参考 ddds `服务栏`
  - `bottom-action-bar/`：参考 ddds `底部加购栏`
  - 每个目录含 `index.tsx`（`defineBlock`）、`rules.md`、示例。
- Test: `packages/blocks/test/blocks.test.tsx`，`packages/blocks/test/browser/blocks.test.tsx`

**Interfaces:**
- Consumes: 共享接口 B、C；`@ddmc-ds/ui`、`@ddmc-ds/biz`
- Produces: `defineBlock`、`defineTemplate`、`blocks`、`templates`、`contracts`、`demos`
  - `secondary` 骨架：插槽 `content`、`footer`，参数 `header: 'immersive' | 'standard'`，默认 `immersive`；
  - `sheet` 骨架：插槽 `content`，参数 `title`、`height`。

**Requirements:**
1. `defineBlock` 与 `defineTemplate` 按接口 C：
   - 内部调用 `defineContract`，楼层的 `layer` 固定为 `block`；
   - 楼层渲染时外包一层带 `data-ddmc-block`、`data-ddmc-block-id`、`data-ddmc-version` 的元素；
   - 骨架最外层带 `data-ddmc-template`。
2. `secondary` 骨架：
   - 包含状态栏与标题栏（沉浸式时叠在内容上）、可滚动的内容区、底部固定栏插槽、横条；
   - 页面底色用 `bg-page`；尺寸取 `layout.*` 设计变量。
3. `sheet` 骨架用 `@ddmc-ds/ui` 的 `Sheet`，关闭时调用 `ctx.closeOverlay`。
4. **楼层的参数**：从 ddds 对应楼层的 zod props 改写为英文键，每个参数带中文名。模拟数据的形状以 Task 9 的 `content/mocks/*.json` 为准，两者一起设计：本任务先在示例里内联同样形状的数据。**事件**：
   - `ProductGallery`：`anchorPress`、`careGuidePress`
   - `PromoBar`：`press`
   - `ServiceBar`：`press`
   - `BottomActionBar`：`add`、`cart`、`favorite`、`assistant`，透传 `AddToCartBar`
5. **视觉**以 ddds 楼层与 Figma 为准，只用设计变量；缺少的取值登记为组件值（`packages/tokens/src/component/<楼层>.json`，用楼层名的连字符小写作第一段）。
6. **测试**：
   - node：每个楼层用示例数据渲染，带楼层观测标记；契约的 JSON Schema 可生成；
   - 浏览器：每个楼层与骨架截一张基准图（375 宽）；`BottomActionBar` 点击触发 `add`。

- [ ] 写失败测试 → 实现 → `cd packages/blocks && pnpm test && pnpm typecheck` → `pnpm lint:tokens` 零问题 → 提交 `feat(blocks): 楼层包——楼层与骨架定义、二级页与半屏骨架、商品主图区、首屏信息区、促销栏、服务栏、底部加购栏`

---

### Task 9: 楼层包（下）+ 商详页面配置 + 校验与清单命令

**Files:**
- Create: 楼层目录，放在 `packages/blocks/src/` 下：
  - `price-estimate/`：参考 ddds `预估价明细`
  - `promo-activities/`：参考 ddds `优惠活动`
  - `coupon-list/`：参考 ddds `优惠券列表区`
- Modify: `packages/blocks/src/index.ts`
- Create: `content/pages/product-detail/page.json`
- Create: `content/mocks/{product,promo,service,coupon}.json`
  - 从 ddds `mocks/{商品,促销,服务,优惠,优惠券}.json` 中取商详首屏与优惠面板用到的数据，改为英文键；
  - 文案保持中文。
- Create: `content/assets/product/`（从 ddds `mocks/assets/商品详情/` 复制主图等本阶段用到的图片，文件名改为英文，如 `radish-main.jpg`）
- Create: `packages/page/src/content-node.ts`（`loadContent(root: string): ContentSource`：读 `content/mocks/*.json`，`assetUrl` 检查文件是否存在并返回相对路径）
- Create: `packages/page/scripts/check-pages.ts`、`packages/page/scripts/manifest.ts`
- Modify: `packages/page/package.json`（依赖加 `@ddmc-ds/blocks`，scripts 加 `check-pages`、`manifest`），根 `package.json`（`"check:pages": "pnpm --filter @ddmc-ds/page exec tsx scripts/check-pages.ts"`、`"manifest": "pnpm --filter @ddmc-ds/page exec tsx scripts/manifest.ts"`），`.gitignore`（加 `dist-manifest/`）
- Test: `packages/blocks/test/blocks.test.tsx`（新增楼层），`packages/page/test/{content.test.ts,check-pages.test.ts,manifest.test.ts}`

**Interfaces:**
- Produces:
  - `pnpm check:pages`：校验 `content/pages/*/page.json`，有 `E_` 问题时退出码 1，并逐条打印 `页面 id  编号  位置  说明（建议）`；
  - `pnpm manifest`：生成 `dist-manifest/{tokens,components,blocks,pages}.json`：
    - `components.json`：ui 与 biz 全部契约（名称、中文名、层级、版本、状态、一句话场景、参数 JSON Schema、变体、事件、Figma 映射、**用到的设计变量**）；
    - `blocks.json`：楼层与骨架（同上，外加 `slots`）；
    - `pages.json`：每页用到的骨架、楼层、组件、状态列表、`dsVersion`；
    - `tokens.json`：复制自 tokens 包。
  - 「用到的设计变量」的算法：扫描组件目录源码里的类名 token，与 `tokens.json` 的 `utilities` 匹配；再扫描 `vars.` 访问路径，与 `path` 匹配。

**Requirements:**
1. 三个新楼层要求同 Task 8：契约、中文名、观测标记、只用设计变量、示例、截图基准。`CouponList` 渲染 `CouponCard` 列表，事件 `claim`，载荷 `{ couponId }`。
2. **`page.json`**（阶段方案 §1）：
   - `template`：`{ "type": "secondary", "props": { "header": "immersive" } }`；`vars`：`{ "cartCount": 2 }`；
   - `slots.content`：`gallery`（ProductGallery）、`summary`（ProductSummary）、`promo`（PromoBar，`on.press` → `openOverlay: coupons`）、`service`（ServiceBar）；
   - `slots.footer`：`cta`（BottomActionBar，`props.cartCount` 为 `{ "$var": "cartCount" }`，`on.add` → `increment cartCount` 后接 `toast "已加入购物车"`）；
   - `overlays.coupons`：`sheet` 骨架，`{ "title": "优惠", "height": "max85" }`，内容依次为预估价明细（购买 1 份、购买 3 份）、优惠活动、会员专享券、可用优惠券；
   - `states`：`viewCoupons`（`label`「看优惠」，`overlay: coupons`）、`outOfStock`（`label`「缺货」，`patch: { cta: { outOfStock: true } }`）；
   - `$schema` 指向 `../../../packages/page/schema/page.schema.json`。
3. `check-pages` 使用 `@ddmc-ds/blocks` 的真实注册表与 `loadContent`；`product-detail` 必须零 `E_` 问题。
4. **测试**：
   - `check-pages` 对 `product-detail` 通过；对临时目录中的坏页面夹具报出 `E_BLOCK_UNKNOWN` 与 `E_MOCK_MISSING`；
   - `manifest` 输出里 `Button` 的「用到的设计变量」非空；`pages.json` 列出 `product-detail` 用到的全部楼层。

- [ ] 写失败测试 → 实现 → `pnpm check:pages && pnpm manifest` → 各包 `pnpm test && pnpm typecheck` → `pnpm lint:tokens` 零问题 → 提交 `feat: 商详页面配置与模拟数据；优惠面板楼层；页面校验与清单命令`

---

### Task 10: 单文件 HTML 导出 `apps/export`

**Files:**
- Create: `apps/export/{package.json,tsconfig.json,vite.config.ts,index.html}`
- Create: `apps/export/src/viewer/{main.tsx,Viewer.tsx,viewer.css}`
  - 查看器：顶部工具条（状态下拉、375/390 屏宽、楼层轮廓开关），下面是手机框里的 `PageView`；
  - 支持 `#state=<名>`。
- Create: `apps/export/scripts/{export.ts,page-plugin.ts,images.ts}`，参考 ddds `scripts/build-html.ts`、`scripts/vite-plugins/ddmc-page.ts`、`scripts/image-compress.ts`：
  - `page-plugin.ts`：虚拟模块 `virtual:ddmc-page`，只导出本页配置、本页用到的模拟数据、资源（压缩后的 data URL），以及只含本页楼层与骨架的注册表；
  - `export.ts`：逐页构建，写 `dist-html/<id>.html` 与 `dist-html/index.html` 索引，打印体积；单页超过 2 MB 时报错退出，并列出各部分的占用。
- Modify: 根 `package.json`（`"export": "pnpm --filter @ddmc-ds/export exec tsx scripts/export.ts"`），`.gitignore`（加 `dist-html/`）
- Test: `apps/export/test/export.test.ts`，node 环境，用 `playwright` 的 `chromium` 打开导出的本地文件

**Requirements:**
1. `vite.config.ts`：react、tailwindcss、`viteSingleFile`。查看器的 CSS 入口引入 `@ddmc-ds/ui/styles.css`，并用 `@source` 覆盖 blocks、biz、ui 的源码目录。
2. 查看器样式只用设计变量（`apps/*/src` 同样受 `pnpm lint:tokens` 约束）。
3. 图片用 `sharp` 按最长边上限压缩，默认 750px，JPEG 质量 80。`sharp` 的构建脚本如被 pnpm 拦截，加入 `allowBuilds`。
4. **测试**：
   - 运行导出 `product-detail`，产物是单个文件且小于 2 MB；
   - 用 Playwright 打开 `file://…/product-detail.html`，页面上能找到 `[data-ddmc-block="ProductGallery"]`；
   - 点「加入购物车」后出现「已加入购物车」；
   - 打开 `#state=outOfStock`，加购按钮为禁用态；打开 `#state=viewCoupons`，面板可见。

- [ ] 写失败测试 → 实现 → `pnpm export product-detail` → `cd apps/export && pnpm test && pnpm typecheck` → `pnpm lint:tokens` 零问题 → 提交 `feat(export): 单文件 HTML 导出——按页打包、查看器（状态、屏宽、楼层轮廓）、图片压缩与体积上限`

---

### Task 11: 最小文档站 `apps/docs`

**Files:**
- Create: `apps/docs/{package.json,tsconfig.json,vite.config.ts,index.html}`
- Create: `apps/docs/src/{main.tsx,App.tsx,docs.css}`
- Create: `apps/docs/src/layout/{Shell.tsx,Sidebar.tsx,TopNav.tsx}`：布局参考 HeroUI 官网，顶部导航、左侧分组目录、正文。
- Create: `apps/docs/src/pages/tokens/{TokensPage.tsx,ColorPalette.tsx,TypeScale.tsx,SpacingScale.tsx,RadiusShadow.tsx}`：
  - 读 `@ddmc-ds/tokens/tokens.json`，暂定值显示「暂定」标记；
  - 原始色板引入 `@ddmc-ds/tokens/primitives.css`（`TL_PRIMITIVE` 在此目录豁免）。
- Create: `apps/docs/src/pages/components/{ComponentPage.tsx,PropsTable.tsx}`：
  - 契约驱动：一句话场景、变体、参数表（JSON Schema 加中文名）、`rules.md` 渲染（用 `marked`）、用到的设计变量（读 `dist-manifest/components.json`，缺失时提示先运行 `pnpm manifest`）；
  - 示例在 iframe 里预览。
- Create: `apps/docs/src/pages/pages/PagePreview.tsx`：页面预览，iframe 里渲染商详，外面是状态切换。
- Create: `apps/docs/src/preview/{PreviewComponent.tsx,PreviewPage.tsx}`：iframe 路由 `/preview/component/:name/:demo`、`/preview/page/:id`，在 `DeviceProvider` 里按 375 宽渲染。页面内容用 `import.meta.glob` 读 `content/pages`、`content/mocks`、`content/assets`。
- Modify: 根 `package.json`（`"docs:dev": "pnpm --filter @ddmc-ds/docs dev"`、`"docs:build": "pnpm --filter @ddmc-ds/docs build"`），`tools/token-lint/exemptions.json`（确认 `apps/docs/src/pages/tokens/**` 的 `TL_PRIMITIVE` 豁免已存在）
- Test: `apps/docs/test/browser/docs.test.tsx`（Vitest 浏览器模式，用内存路由渲染）

**Requirements:**
1. 界面全中文；外壳样式只用设计变量。
2. 路由：
   - `/`：概览
   - `/tokens/:category`：`color`、`typography`、`spacing`、`radius`、`shadow`
   - `/components/:name`
   - `/pages/:id`
   - `/preview/...`：两条 iframe 路由
3. 组件与楼层清单来自 `@ddmc-ds/ui`、`@ddmc-ds/biz`、`@ddmc-ds/blocks` 导出的 `contracts`/`demos`，左侧目录按层分组：基础组件、业务组件、楼层与骨架。
4. **测试**：
   - 设计变量颜色页渲染出 `color.text.primary` 的中文名与「暂定」标记；
   - `Button` 组件页渲染出参数表的中文参数名；
   - 页面预览的状态切换改变 iframe 的地址；
   - `pnpm docs:build` 成功。

- [ ] 写失败测试 → 实现 → `pnpm manifest && pnpm docs:build` → `cd apps/docs && pnpm test && pnpm typecheck` → `pnpm lint:tokens` 零问题 → 提交 `feat(docs): 最小文档站——设计变量、组件与楼层（契约驱动、示例预览）、页面预览`

---

### Task 12: Figma 回写说明、阶段 1 待确认项与验收

**Files:**
- Create: `docs/guides/figma-writeback.md`（中文操作说明），内容包括：
  - 回写文件位置 `packages/tokens/dist/figma/variables.json` 与结构说明；
  - 推荐插件，以及两种导入方式：Tokens Studio 的 DTCG 导入、社区变量导入插件；
  - 首次导入步骤，以及更新时保留已有变量的验证方法；
  - 对照总体方案 §4.6 的四项验证清单（免费、按路径创建更新、更新时保留已有变量、支持别名），每项留勾选框。
- Modify: `tools/governance/src/seeds.ts`，新增 `SEEDS[1]`：
  - `rules.figmaWriteback`（kind `rule`，`ref` 指向上面的说明）；
  - `tokens.provisional`（kind `scale`）：`summary` 写明暂定变量数量，`detail` 列出全部暂定变量路径，阶段 2 用普查结果复核后关闭；
  - `conventions.namingRevision`（kind `convention`）：命名规范的 dimension 修订，`ref` 指向 `docs/conventions/naming.md`。
- Modify: `tools/governance/test/pending.test.ts`（`SEEDS[1]` 的断言）
- Modify: `README.md`：常用命令加上 `tokens:build`、`check:pages`、`manifest`、`export`、`docs:dev`、`docs:build`；更新当前阶段说明。
- Create: `docs/superpowers/reports/2026-09-25-phase1-acceptance.md`：验收记录，贴出下面每条命令的输出摘要。

**Requirements:**
1. `tokens.provisional` 的 `detail` 由 `packages/tokens/dist/tokens.json` 中 `provisional: true` 的条目生成：在种子数据里写一个读取函数，或在 Task 12 里用脚本生成静态列表。**决定**：写一个 `tools/governance/src/seeds-phase1.ts`，运行时读取清单，找不到清单时抛中文错误。
2. 运行 `pnpm governance seed --phase 1`，提交生成的 `governance/pending/phase-1.json`。
3. **验收**（阶段方案 §8），逐条运行并把结果写进验收记录：
   - `pnpm lint:tokens`：零问题，扫描范围覆盖 `packages/*/src`、`apps/*/src`；
   - `pnpm check:pages`：零 `E_`；
   - `pnpm test && pnpm typecheck`：全部通过；
   - `pnpm export product-detail`：打印体积，小于 2 MB；
   - `pnpm docs:build`：成功；
   - `pnpm governance check --phase 1`：列出 `rules.figmaWriteback` 等待确认项，退出码 1 属于预期，写明这是待设计负责人操作的项。

- [ ] 实现 → 运行验收命令 → 提交 `docs: Figma 回写操作说明；阶段 1 待确认项；验收记录`

---

## 规格对照

| 阶段方案要求 | 任务 |
|---|---|
| §3 设计变量层：分级修订、产物、Tailwind 主题、回写文件 | Task 1、Task 12（说明） |
| §4 组件清单、契约、antd-mobile 封装、观测标记 | Task 3–6 |
| §5 楼层与骨架 | Task 8、Task 9 |
| §6 页面配置、引用、动作、状态、校验器、渲染器、清单 | Task 7、Task 9 |
| §7.1 单文件导出 | Task 10 |
| §7.2 最小文档站 | Task 11 |
| §8 检查扩展（`TL_BARE`、按规则豁免）与测试 | Task 2、各任务测试 |
| §8 验收 | Task 12 |
| §3.4 回写插件验证（设计负责人操作） | Task 12 的待确认项 `rules.figmaWriteback` |
