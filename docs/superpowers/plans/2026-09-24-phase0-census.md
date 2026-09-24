# 阶段 0「普查与规范」Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 新建 `~/App/ddmc-ds` 仓库，做出 Figma 普查工具链（抓取 → 取值提取 → 候选阶梯 → 取舍模拟 → 候选组件 → 报告）、治理清单工具和写死数值检查脚本，跑完一次真实普查，并让设计负责人确认候选阶梯、候选组件、取舍规则、豁免清单和命名规范。

**Architecture:** pnpm workspace，阶段 0 只有 `tools/` 下三个包：`@ddmc-ds/figma-tools`（普查）、`@ddmc-ds/governance`（待确认项与决策记录）、`@ddmc-ds/token-lint`（写死数值检查）。普查工具把 Figma REST 接口返回的节点树缓存在本地，之后的分析全部离线、纯函数、可测试；输出写到 `governance/census/<日期>/`，待确认项写到 `governance/pending/phase-0.json`。

**Tech Stack:** Node 24、pnpm 11.7、TypeScript 5.9（ESM、NodeNext）、tsx、Vitest 4.1、zod 4、tinyglobby、TypeScript 编译器 API（仅检查脚本用）。

**Spec:** `docs/superpowers/specs/2026-09-24-ds-architecture-design.md`（Task 1 从旧仓库 `~/App/ddds/docs/superpowers/specs/2026-09-24-设计系统重建总体架构-design.md` 迁入；本计划覆盖其 §9 阶段 0）

## Global Constraints

- 仓库：`~/App/ddmc-ds`，pnpm workspace；Node ≥ 24（本机 v24.14.0）；`packageManager` 为 `pnpm@11.7.0`
- pnpm 11 会因依赖的构建脚本未获批准而安装失败：`pnpm-workspace.yaml` 必须包含 `allowBuilds: { esbuild: true }`（已在本机验证）
- 语言：TypeScript strict，ESM（每个包 `"type": "module"`），`module`/`moduleResolution` 为 `NodeNext`，相对导入一律写 `.js` 后缀，类型导入用 `import type`
- 依赖版本：`typescript ~5.9.3`（检查脚本需要经典编译器 API，TS 7 不再提供）、`tsx ^4.23.15`、`vitest ^4.1.11`、`vite ^8.3.0`、`zod ^4.6.0`、`tinyglobby ^0.2.17`、`@types/node ^24.0.0`
- 命名（方案 D8）：代码标识一律英文；面向人的输出（报告、错误信息、命令行提示、文档）一律中文
- 阶段 0 不建 `packages/`、`apps/`、`content/`（阶段 1 才开始）
- FIGMA_TOKEN 只从环境变量或仓库根目录的 `.env.local` 读取，绝不打印、不写入日志、不提交；`.env.local` 在 `.gitignore` 中
- 令牌只发往 `https://api.figma.com`；下载截图（Figma 返回的存储地址）不附带令牌
- Figma 文件接口属于 Tier 1 限额（Dev/Full 席位：Starter 10 次/分、Professional 15 次/分；View/Collab 席位每月约 20 次）：默认两次请求间隔 6500ms；429 且 `X-Figma-Rate-Limit-Type: low` 时立即停止并提示换用 Dev/Full 席位令牌；`Retry-After` 超过 600 秒时停止
- 普查输入（方案 §4.4）：组件库文件 `An7YbG0EWIpL2ha3r1Wd0B`；UI-Kits 文件 `AJikPirZmrpaP59L6Gqhnn`，含「App全链路页面」节点 `25699:12512`
- 取舍规则（方案 §4.4）：颜色 CIEDE2000 < 2 自动归并；间距、尺寸、圆角、行高相差 ≤ 1px 自动归并；字号、字重不自动归并；渐变、阴影不自动归并。方案未覆盖的平滑度、透明度、模糊按「不自动归并」处理，交设计负责人确认
- 候选组件（方案 §5.4）：不属于组件实例的节点，结构指纹一致且出现 ≥ 3 次的归为一组
- 待确认项放 `governance/pending/`，决策记录放 `governance/decisions/`，阶段结束前必须清空待确认项（方案 §8.2）
- 检查脚本（方案 §3.5）拦截：Tailwind 任意值、tokens 包以外的颜色字面量和带单位的长度字面量、组件代码直接引用原始值；不设局部常量例外
- 测试不访问网络：所有接口调用通过注入的 `fetch` 模拟
- 提交信息用中文，不加任何署名行

## 前置条件（需要设计负责人本人完成）

- Task 13 之前：在 `~/App/ddmc-ds/.env.local` 写入一行 `FIGMA_TOKEN=<个人访问令牌>`。令牌必须来自 **Dev 或 Full 席位**的账号（Figma → Settings → Security → Personal access tokens，勾选 File content 只读）。不要把令牌贴进对话。

## 文件结构

```
ddmc-ds/
├─ .gitignore  .nvmrc  .env.example  package.json  pnpm-workspace.yaml  tsconfig.base.json  README.md
├─ docs/
│  ├─ superpowers/specs/2026-09-24-ds-architecture-design.md   总体架构方案（迁入）
│  ├─ superpowers/plans/2026-09-24-phase0-census.md            本计划（迁入）
│  └─ conventions/naming.md                                    命名规范 v1
├─ governance/
│  ├─ census/<日期>/     普查输出：report.html / report.md / *.json / img/
│  ├─ pending/phase-0.json
│  └─ decisions/phase-0.json
└─ tools/
   ├─ figma/                               @ddmc-ds/figma-tools
   │  ├─ census.config.json                普查来源与参数
   │  ├─ snap-rules.json                   取舍规则
   │  ├─ .cache/                           接口响应缓存（git 忽略）
   │  ├─ src/
   │  │  ├─ types.ts                       全部共享类型
   │  │  ├─ color.ts                       颜色换算与 CIEDE2000
   │  │  ├─ walk.ts                        节点遍历与上下文
   │  │  ├─ extract/{index,paint,effects,text,layout}.ts   取值提取
   │  │  ├─ rules.ts                       取舍规则的格式与读取
   │  │  ├─ cluster.ts                     汇总与候选阶梯
   │  │  ├─ snap.ts                        取舍模拟
   │  │  ├─ fingerprint.ts                 结构指纹、候选组件、库组件使用率
   │  │  ├─ paths.ts  config.ts            路径常量、普查配置、令牌读取
   │  │  ├─ client.ts                      Figma 接口客户端（节流、重试、缓存）
   │  │  ├─ fetch-sources.ts               按来源抓取页面节点树
   │  │  ├─ labels.ts  analyze.ts          中文标签、分析总入口
   │  │  ├─ report-md.ts  report-html.ts   报告
   │  │  ├─ images.ts  pending-items.ts    截图下载、待确认项生成
   │  │  ├─ run.ts  cli.ts                 普查流程与命令行
   │  └─ test/
   ├─ governance/                          @ddmc-ds/governance
   │  └─ src/{pending,seeds,index,cli}.ts
   └─ token-lint/                          @ddmc-ds/token-lint
      ├─ exemptions.json                   豁免清单与检查范围
      └─ src/{config,checks,scan-ts,scan-css,lint,cli}.ts
```

---

### Task 1: 新仓库脚手架、文档迁入与命名规范

**Files:**
- Create: `~/App/ddmc-ds/.gitignore`、`.nvmrc`、`.env.example`、`package.json`、`pnpm-workspace.yaml`、`tsconfig.base.json`、`README.md`
- Create: `governance/census/.gitkeep`、`governance/pending/.gitkeep`、`governance/decisions/.gitkeep`
- Create（复制）: `docs/superpowers/specs/2026-09-24-ds-architecture-design.md`、`docs/superpowers/plans/2026-09-24-phase0-census.md`
- Create: `docs/conventions/naming.md`

**Interfaces:**
- Produces: 根脚本 `pnpm test`、`pnpm typecheck`、`pnpm census …`、`pnpm governance …`、`pnpm lint:tokens …`（后三个在 Task 8–12 建好对应包后才可用）；`tsconfig.base.json` 供所有包 `extends`

- [ ] **Step 1: 建目录并初始化 git**

```bash
mkdir -p ~/App/ddmc-ds && cd ~/App/ddmc-ds && git init -b main
mkdir -p docs/superpowers/specs docs/superpowers/plans docs/conventions governance/census governance/pending governance/decisions tools
touch governance/census/.gitkeep governance/pending/.gitkeep governance/decisions/.gitkeep
```

- [ ] **Step 2: 写根配置文件**

`.gitignore`：

```
node_modules/
dist/
coverage/
.env
.env.*
!.env.example
tools/figma/.cache/
.DS_Store
.superpowers/
```

`.nvmrc`：

```
24
```

`.env.example`：

```
# Figma 个人访问令牌：需 Dev 或 Full 席位账号生成（File content 只读即可）。
# 复制本文件为 .env.local 后填写；.env.local 已被 git 忽略，不要提交、不要贴到任何地方。
FIGMA_TOKEN=
```

`package.json`：

```json
{
  "name": "ddmc-ds",
  "private": true,
  "type": "module",
  "packageManager": "pnpm@11.7.0",
  "engines": { "node": ">=24" },
  "scripts": {
    "test": "pnpm -r run test",
    "typecheck": "pnpm -r run typecheck",
    "census": "pnpm --filter @ddmc-ds/figma-tools exec tsx src/cli.ts",
    "governance": "pnpm --filter @ddmc-ds/governance exec tsx src/cli.ts",
    "lint:tokens": "pnpm --filter @ddmc-ds/token-lint exec tsx src/cli.ts"
  }
}
```

`pnpm-workspace.yaml`：

```yaml
packages:
  - "packages/*"
  - "apps/*"
  - "tools/*"
allowBuilds:
  esbuild: true
```

`tsconfig.base.json`：

```json
{
  "compilerOptions": {
    "target": "ES2023",
    "lib": ["ES2023"],
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "verbatimModuleSyntax": true,
    "noEmit": true,
    "types": ["node"]
  }
}
```

`README.md`：

````markdown
# ddmc-ds · 叮咚设计系统

以代码为唯一标准的叮咚移动端设计系统：设计变量 → 组件（基础 + 业务）→ 页面与交互，并回写 Figma。

- 总体架构方案：`docs/superpowers/specs/2026-09-24-ds-architecture-design.md`
- 命名规范：`docs/conventions/naming.md`
- 当前阶段：阶段 0「普查与规范」（计划：`docs/superpowers/plans/2026-09-24-phase0-census.md`）

## 常用命令

```bash
pnpm install
pnpm test
pnpm typecheck
pnpm census pages          # 列出 Figma 来源文件的页面
pnpm census run            # 执行普查，输出到 governance/census/<日期>/
pnpm governance check      # 查看阶段 0 还有哪些待确认项
pnpm lint:tokens           # 检查写死的颜色、长度、Tailwind 任意值
```

普查需要 Figma 令牌：复制 `.env.example` 为 `.env.local` 并填写（需 Dev 或 Full 席位）。
````

- [ ] **Step 3: 迁入方案与本计划**

```bash
cp "$HOME/App/ddds/docs/superpowers/specs/2026-09-24-设计系统重建总体架构-design.md" docs/superpowers/specs/2026-09-24-ds-architecture-design.md
cp "$HOME/App/ddds/docs/superpowers/plans/2026-09-24-phase0-census.md" docs/superpowers/plans/2026-09-24-phase0-census.md
```

旧仓库 `ddds` 已冻结，不修改它；此后方案与计划只在新仓库维护。

- [ ] **Step 4: 写命名规范 `docs/conventions/naming.md`**

```markdown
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
| `space` | 间距 | `space.3` | `space.page.gutter` |
| `size` | 尺寸 | `size.24` | `size.icon.md`、`size.touch.min` |
| `radius` | 圆角 | `radius.8` | `radius.card` |
| `shadow` | 阴影 | `shadow.1` | `shadow.card` |
| `opacity` | 透明度 | `opacity.50` | `opacity.disabled` |
| `blur` | 模糊 | `blur.10` | `blur.glass` |
| `z` | 层级 | — | `z.sticky`、`z.overlay`、`z.dialog`、`z.toast` |
| `motion` | 动效 | `motion.duration.200` | `motion.duration.fast` |
| `layout` | 版式 | — | `layout.screen.width`、`layout.safe-area.bottom` |

组件值的第一段是组件名（连字符小写），如 `button.height.md`、`coupon.bg.member`。

### 2.3 原始值

- 色板：`color.<色相>.<色阶>`，色阶用 50、100 … 900，由浅到深；中性色用 `color.neutral.<色阶>`。
- 带透明度的颜色：`color.<色相>.<色阶>-a<透明度百分比>`，如 `color.neutral.900-a50`。
- 数值阶梯直接用数值命名：`space.3`、`radius.8`、`size.24`；小数把小数点换成连字符：`space.0-5`。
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
| Tailwind 类名 | 受 Tailwind v4 主题命名空间约束，在阶段 1 的设计变量构建方案中确定 | — |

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
```

- [ ] **Step 5: 安装并验证**

Run: `cd ~/App/ddmc-ds && pnpm install`
Expected: 成功结束（此时 workspace 里还没有包，只生成 `pnpm-lock.yaml`，也可能提示没有需要安装的依赖）。

Run: `git status --short`
Expected: 列出上面所有新文件；没有 `.env.local`、`node_modules/`。

- [ ] **Step 6: 提交**

```bash
git add -A
git commit -m "chore: 初始化 ddmc-ds 仓库——pnpm workspace、TS 基础配置、治理目录；迁入总体架构方案与阶段 0 计划；命名规范 v1（待确认）"
```

---

### Task 2: 普查工具包骨架、共享类型与颜色工具

**Files:**
- Create: `tools/figma/package.json`、`tools/figma/tsconfig.json`、`tools/figma/vitest.config.ts`
- Create: `tools/figma/src/types.ts`（全部共享类型，后续任务只引用、不改名）
- Create: `tools/figma/src/color.ts`
- Test: `tools/figma/test/color.test.ts`

**Interfaces:**
- Produces（`src/types.ts`）：本任务 Step 2 中列出的全部类型与常量 `SCALE_GROUPS`
- Produces（`src/color.ts`）：
  - `round2(v: number): number`
  - `toHex(c: FigmaColor): string`（`#RRGGBB` 大写）
  - `colorValue(c: FigmaColor, paintOpacity?: number): ColorValue`
  - `colorKey(v: ColorValue): string`（不透明为 `#RRGGBB`，否则 `#RRGGBB@alpha`）
  - `hexToRgb(hex: string): [number, number, number]`
  - `rgbToLab(rgb: [number, number, number]): [number, number, number]`
  - `hexToLab(hex: string): [number, number, number]`（带缓存）
  - `deltaE2000(lab1, lab2): number`
  - `deltaEHex(hex1: string, hex2: string): number`

- [ ] **Step 1: 包配置**

`tools/figma/package.json`：

```json
{
  "name": "@ddmc-ds/figma-tools",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "vitest run",
    "typecheck": "tsc -p tsconfig.json"
  },
  "dependencies": {
    "zod": "^4.6.0"
  },
  "devDependencies": {
    "@types/node": "^24.0.0",
    "tsx": "^4.23.15",
    "typescript": "~5.9.3",
    "vite": "^8.3.0",
    "vitest": "^4.1.11"
  }
}
```

`tools/figma/tsconfig.json`：

```json
{
  "extends": "../../tsconfig.base.json",
  "include": ["src", "test", "vitest.config.ts"]
}
```

`tools/figma/vitest.config.ts`：

```ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: { environment: 'node', include: ['test/**/*.test.ts'] },
})
```

Run: `cd ~/App/ddmc-ds && pnpm install`
Expected: 安装成功，esbuild 的 postinstall 正常执行（`allowBuilds` 已放行）。

- [ ] **Step 2: 共享类型 `tools/figma/src/types.ts`**

```ts
// ─── Figma REST 接口节点的子集（只声明普查用到的字段，其余字段原样留在缓存里）───

export interface FigmaColor { r: number; g: number; b: number; a: number }
export interface VariableAlias { type: 'VARIABLE_ALIAS'; id: string }

export interface FigmaPaint {
  /** SOLID / GRADIENT_LINEAR / GRADIENT_RADIAL / GRADIENT_ANGULAR / GRADIENT_DIAMOND / IMAGE / VIDEO / EMOJI */
  type: string
  visible?: boolean
  opacity?: number
  color?: FigmaColor
  gradientStops?: { position: number; color: FigmaColor }[]
  boundVariables?: { color?: VariableAlias }
}

export interface FigmaEffect {
  /** DROP_SHADOW / INNER_SHADOW / LAYER_BLUR / BACKGROUND_BLUR */
  type: string
  visible?: boolean
  radius?: number
  spread?: number
  offset?: { x: number; y: number }
  color?: FigmaColor
  boundVariables?: Record<string, unknown>
}

export interface FigmaTypeStyle {
  fontFamily?: string
  fontWeight?: number
  fontSize?: number
  letterSpacing?: number
  lineHeightPx?: number
  lineHeightPercentFontSize?: number
  /** PIXELS / FONT_SIZE_% / INTRINSIC_% */
  lineHeightUnit?: string
  fills?: FigmaPaint[]
}

export interface FigmaNode {
  id: string
  name: string
  type: string
  visible?: boolean
  children?: FigmaNode[]
  fills?: FigmaPaint[]
  strokes?: FigmaPaint[]
  strokeWeight?: number
  effects?: FigmaEffect[]
  opacity?: number
  cornerRadius?: number
  rectangleCornerRadii?: number[]
  cornerSmoothing?: number
  absoluteBoundingBox?: { x: number; y: number; width: number; height: number } | null
  /** NONE / HORIZONTAL / VERTICAL / GRID */
  layoutMode?: string
  layoutWrap?: string
  primaryAxisAlignItems?: string
  paddingLeft?: number
  paddingRight?: number
  paddingTop?: number
  paddingBottom?: number
  itemSpacing?: number
  counterAxisSpacing?: number
  style?: FigmaTypeStyle
  styleOverrideTable?: Record<string, FigmaTypeStyle>
  componentId?: string
  /** 样式引用：键为 fill / stroke / text / effect（个别文件为复数形式） */
  styles?: Record<string, string>
  boundVariables?: Record<string, unknown>
}

export interface ComponentMeta { key: string; name: string; componentSetId?: string; remote?: boolean }
export interface ComponentSetMeta { key: string; name: string; remote?: boolean }

// ─── 普查数据 ───

export type SourceRole = 'library' | 'pages'

/** 一个 Figma 页面抓取后的节点树 */
export interface SourceTree {
  fileKey: string
  fileName: string
  role: SourceRole
  pageId: string
  pageName: string
  /** 页面下的顶层节点 */
  roots: FigmaNode[]
  /** 节点 id → 组件信息（来自接口返回的 components） */
  components: Record<string, ComponentMeta>
  componentSets: Record<string, ComponentSetMeta>
}

export interface WalkContext {
  tree: SourceTree
  /** 所在的屏：页面下第一层不是 SECTION 的节点 */
  frame: FigmaNode | null
  /** 本节点或祖先是组件实例 */
  inInstance: boolean
  /** 祖先链（含本节点）中组件实例的层数 */
  instanceDepth: number
  /** 本节点或祖先是组件定义（COMPONENT / COMPONENT_SET） */
  inComponent: boolean
  /** 相对页面的深度，顶层节点为 0 */
  depth: number
}

export type Category =
  | 'color' | 'gradient' | 'typography' | 'spacing' | 'radius' | 'smoothing' | 'size' | 'shadow' | 'blur' | 'opacity'

/** 候选阶梯的分组：尺寸按属性拆成宽、高、描边宽度三组，其余与类别相同 */
export type ScaleGroup = Exclude<Category, 'size'> | 'size.width' | 'size.height' | 'size.strokeWeight'

export const SCALE_GROUPS: ScaleGroup[] = [
  'color', 'gradient', 'typography', 'spacing', 'radius', 'smoothing',
  'size.width', 'size.height', 'size.strokeWeight', 'shadow', 'blur', 'opacity',
]

export type BoundKind = 'variable' | 'style' | null

export interface SourceRef {
  fileKey: string
  pageName: string
  frameId: string | null
  frameName: string | null
  nodeId: string
  nodeName: string
}

export interface ColorValue { hex: string; alpha: number }
export interface GradientValue { type: string; stops: { position: number; color: ColorValue }[] }
export interface TypographyValue {
  fontFamily: string
  fontWeight: number
  fontSize: number
  lineHeight: number | 'auto'
  letterSpacing: number
}
export interface ShadowValue {
  type: 'DROP_SHADOW' | 'INNER_SHADOW'
  x: number
  y: number
  blur: number
  spread: number
  color: ColorValue
}
export type OccurrenceValue = ColorValue | GradientValue | TypographyValue | ShadowValue | number

/** 一次取值出现 */
export interface Occurrence {
  category: Category
  /** 细分属性：fill / stroke / text / paddingLeft / itemSpacing / cornerRadius / width / effect / layerBlur … */
  prop: string
  /** 归一化后的取值键：同键即同值 */
  key: string
  value: OccurrenceValue
  bound: BoundKind
  inInstance: boolean
  source: SourceRef
}

/** 按「分组 + 取值键」汇总后的统计 */
export interface ValueStat {
  group: ScaleGroup
  key: string
  value: OccurrenceValue
  count: number
  inInstance: number
  boundVariable: number
  boundStyle: number
  props: Record<string, number>
  samples: SourceRef[]
}

export interface Distribution<T> {
  steps: { value: T; count: number }[]
  lowFrequency: { value: T; count: number }[]
}

export interface ColorCluster {
  id: string
  representative: ColorValue
  members: { key: string; count: number; deltaE: number }[]
  count: number
  boundRatio: number
}

export interface NumericScale extends Distribution<number> {
  group: ScaleGroup
  /** 以 2 / 3 / 4 为基数时，正数取值中是其倍数的占比（按出现次数） */
  baseUnits: { base: number; share: number }[]
  total: number
}

export interface TypographyCandidates {
  styles: { id: string; value: TypographyValue; count: number }[]
  lowFrequencyStyles: { value: TypographyValue; count: number }[]
  fontSizes: Distribution<number>
  fontWeights: Distribution<number>
  lineHeights: Distribution<number | 'auto'>
  fontFamilies: Distribution<string>
}

export interface ExactCandidates<T> {
  items: { id: string; key: string; value: T; count: number }[]
  lowFrequency: { key: string; value: T; count: number }[]
}

export interface Candidates {
  colors: { clusters: ColorCluster[]; lowFrequency: ColorCluster[] }
  typography: TypographyCandidates
  numeric: NumericScale[]
  gradients: ExactCandidates<GradientValue>
  shadows: ExactCandidates<ShadowValue>
}

export type SnapOutcome = 'exact' | 'auto' | 'pending'

export interface SnapDecision {
  group: ScaleGroup
  key: string
  count: number
  outcome: SnapOutcome
  /** 完全一致或自动归并时为目标候选；待确认时为最近的候选（没有可比候选时为 null） */
  target: string | null
  /** 与目标的差距：色差或数值差；完全一致为 0；没有可比候选时为 null */
  distance: number | null
}

export interface GroupCoverage {
  group: ScaleGroup
  total: number
  exact: number
  auto: number
  pending: number
  coverage: number
}

export interface SnapResult { decisions: SnapDecision[]; coverage: GroupCoverage[]; overall: number }

export interface StructureSample extends SourceRef { width: number; height: number }

export interface StructureGroup {
  /** component.<hash> */
  id: string
  hash: string
  signature: string
  count: number
  nodeCount: number
  /** 出现在多少个不同的屏 */
  frames: number
  pages: string[]
  names: { name: string; count: number }[]
  samples: StructureSample[]
  /** 与某个库组件结构一致时为该组件名（疑似拆散的实例） */
  detachedFrom: string | null
}

export interface LibraryUsage { key: string; name: string; instances: number; inLibrary: boolean }

export interface StructureReport {
  candidates: StructureGroup[]
  detached: StructureGroup[]
  libraryUsage: LibraryUsage[]
}

export interface SourceStats {
  fileKey: string
  fileName: string
  role: SourceRole
  pageName: string
  frames: number
  nodes: number
}

export interface CensusStats {
  sources: SourceStats[]
  totalNodes: number
  /** 有 2 个及以上可见子节点、且不在实例内的 FRAME / COMPONENT */
  containers: number
  autoLayoutContainers: number
}

export interface FrameUnbound {
  fileKey: string
  pageName: string
  frameId: string
  frameName: string
  total: number
  unbound: number
}

export interface AnalysisCore {
  stats: CensusStats
  occurrenceCount: number
  boundCount: number
  values: ValueStat[]
  candidates: Candidates
  snap: SnapResult
  structures: StructureReport
  unboundFrames: FrameUnbound[]
}

export interface SourceSummary {
  label: string
  fileKey: string
  fileName: string
  role: SourceRole
  version: string
  pages: string[]
}

export interface AnalysisResult extends AnalysisCore {
  generatedAt: string
  sources: SourceSummary[]
  /** 节点 id → 截图相对路径（img/xxx.png） */
  images: Record<string, string>
}
```

- [ ] **Step 3: 写失败的测试 `tools/figma/test/color.test.ts`**

```ts
import { describe, expect, it } from 'vitest'
import { colorKey, colorValue, deltaE2000, deltaEHex, hexToRgb, rgbToLab, round2, toHex } from '../src/color.js'

describe('toHex / colorValue / colorKey', () => {
  it('把 0–1 浮点颜色转成大写 #RRGGBB', () => {
    expect(toHex({ r: 0, g: 0.7176, b: 0.251, a: 1 })).toBe('#00B740')
  })
  it('透明度 = 颜色自身 a × 填充 opacity，保留两位小数', () => {
    expect(colorValue({ r: 0, g: 0, b: 0, a: 0.5 }, 0.7)).toEqual({ hex: '#000000', alpha: 0.35 })
  })
  it('不透明颜色的键只有 hex，半透明的带 @alpha', () => {
    expect(colorKey({ hex: '#1A1A1A', alpha: 1 })).toBe('#1A1A1A')
    expect(colorKey({ hex: '#000000', alpha: 0.35 })).toBe('#000000@0.35')
  })
  it('round2 保留两位小数', () => {
    expect(round2(9.499)).toBe(9.5)
    expect(round2(12)).toBe(12)
  })
})

describe('hexToRgb / rgbToLab', () => {
  it('解析 #RRGGBB，格式不对时报错', () => {
    expect(hexToRgb('#00B740')).toEqual([0, 183, 64])
    expect(() => hexToRgb('red')).toThrow('不是 #RRGGBB')
  })
  it('白色为 L=100、a=b=0', () => {
    const [L, a, b] = rgbToLab([255, 255, 255])
    expect(L).toBeCloseTo(100, 2)
    expect(a).toBeCloseTo(0, 2)
    expect(b).toBeCloseTo(0, 2)
  })
  it('纯红约为 (53.24, 80.09, 67.20)', () => {
    const [L, a, b] = rgbToLab([255, 0, 0])
    expect(L).toBeCloseTo(53.24, 1)
    expect(a).toBeCloseTo(80.09, 1)
    expect(b).toBeCloseTo(67.2, 1)
  })
})

describe('deltaE2000（Sharma 2005 测试数据）', () => {
  const cases: [[number, number, number], [number, number, number], number][] = [
    [[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425],
    [[50, 0, 0], [50, -1, 2], 2.3669],
    [[50, 2.49, -0.001], [50, -2.49, 0.0009], 7.1792],
    [[50, 2.49, -0.001], [50, -2.49, 0.0011], 7.2195],
    [[50, 2.5, 0], [73, 25, -18], 27.1492],
    [[60.2574, -34.0099, 36.2677], [60.4626, -34.1751, 39.4387], 1.2644],
    [[2.0776, 0.0795, -1.135], [0.9033, -0.0636, -0.5514], 0.9082],
  ]
  it.each(cases)('%j 与 %j 的色差为 %d', (lab1, lab2, expected) => {
    expect(deltaE2000(lab1, lab2)).toBeCloseTo(expected, 3)
  })
  it('deltaEHex：相同颜色为 0，黑白约为 100', () => {
    expect(deltaEHex('#00B740', '#00B740')).toBe(0)
    expect(deltaEHex('#000000', '#FFFFFF')).toBeCloseTo(100, 1)
  })
})
```

- [ ] **Step 4: 运行测试，确认失败**

Run: `cd ~/App/ddmc-ds/tools/figma && pnpm test`
Expected: FAIL，提示找不到 `../src/color.js`。

- [ ] **Step 5: 实现 `tools/figma/src/color.ts`**

```ts
import type { ColorValue, FigmaColor } from './types.js'

export function round2(v: number): number {
  return Math.round(v * 100) / 100
}

function channelToHex(c: number): string {
  const v = Math.max(0, Math.min(255, Math.round(c * 255)))
  return v.toString(16).padStart(2, '0').toUpperCase()
}

/** Figma 颜色（0–1 浮点）转 #RRGGBB（大写），忽略透明度 */
export function toHex(c: FigmaColor): string {
  return `#${channelToHex(c.r)}${channelToHex(c.g)}${channelToHex(c.b)}`
}

/** 归一化颜色值：alpha = 颜色自身 a × 填充 opacity，保留两位小数 */
export function colorValue(c: FigmaColor, paintOpacity = 1): ColorValue {
  return { hex: toHex(c), alpha: round2((c.a ?? 1) * paintOpacity) }
}

/** 颜色值的键：不透明时为 #RRGGBB，否则为 #RRGGBB@alpha */
export function colorKey(v: ColorValue): string {
  return v.alpha === 1 ? v.hex : `${v.hex}@${v.alpha}`
}

export function hexToRgb(hex: string): [number, number, number] {
  const m = /^#([0-9A-Fa-f]{6})$/.exec(hex)
  if (!m) throw new Error(`不是 #RRGGBB 格式的颜色：${hex}`)
  const n = parseInt(m[1], 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** sRGB（0–255）→ CIELAB（D65 白点） */
export function rgbToLab([r, g, b]: [number, number, number]): [number, number, number] {
  const lin = (c: number): number => {
    const s = c / 255
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  }
  const R = lin(r)
  const G = lin(g)
  const B = lin(b)
  const x = (0.4124564 * R + 0.3575761 * G + 0.1804375 * B) / 0.95047
  const y = 0.2126729 * R + 0.7151522 * G + 0.072175 * B
  const z = (0.0193339 * R + 0.119192 * G + 0.9503041 * B) / 1.08883
  const f = (t: number): number => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116)
  const fx = f(x)
  const fy = f(y)
  const fz = f(z)
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)]
}

const labCache = new Map<string, [number, number, number]>()

export function hexToLab(hex: string): [number, number, number] {
  let lab = labCache.get(hex)
  if (!lab) {
    lab = rgbToLab(hexToRgb(hex))
    labCache.set(hex, lab)
  }
  return lab
}

/** CIEDE2000 色差（按 Sharma, Wu, Dalal 2005 的实现说明） */
export function deltaE2000(lab1: [number, number, number], lab2: [number, number, number]): number {
  const [L1, a1, b1] = lab1
  const [L2, a2, b2] = lab2
  const rad = Math.PI / 180
  const pow7 = (v: number): number => Math.pow(v, 7)
  const C1 = Math.hypot(a1, b1)
  const C2 = Math.hypot(a2, b2)
  const Cbar = (C1 + C2) / 2
  const G = 0.5 * (1 - Math.sqrt(pow7(Cbar) / (pow7(Cbar) + pow7(25))))
  const a1p = (1 + G) * a1
  const a2p = (1 + G) * a2
  const C1p = Math.hypot(a1p, b1)
  const C2p = Math.hypot(a2p, b2)
  const hue = (b: number, ap: number): number => {
    if (b === 0 && ap === 0) return 0
    const h = Math.atan2(b, ap) / rad
    return h >= 0 ? h : h + 360
  }
  const h1p = hue(b1, a1p)
  const h2p = hue(b2, a2p)
  const dLp = L2 - L1
  const dCp = C2p - C1p
  let dhp: number
  if (C1p * C2p === 0) dhp = 0
  else if (Math.abs(h2p - h1p) <= 180) dhp = h2p - h1p
  else if (h2p - h1p > 180) dhp = h2p - h1p - 360
  else dhp = h2p - h1p + 360
  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin((dhp / 2) * rad)
  const Lbarp = (L1 + L2) / 2
  const Cbarp = (C1p + C2p) / 2
  let hbarp: number
  if (C1p * C2p === 0) hbarp = h1p + h2p
  else if (Math.abs(h1p - h2p) <= 180) hbarp = (h1p + h2p) / 2
  else if (h1p + h2p < 360) hbarp = (h1p + h2p + 360) / 2
  else hbarp = (h1p + h2p - 360) / 2
  const T =
    1 -
    0.17 * Math.cos((hbarp - 30) * rad) +
    0.24 * Math.cos(2 * hbarp * rad) +
    0.32 * Math.cos((3 * hbarp + 6) * rad) -
    0.2 * Math.cos((4 * hbarp - 63) * rad)
  const dTheta = 30 * Math.exp(-Math.pow((hbarp - 275) / 25, 2))
  const Rc = 2 * Math.sqrt(pow7(Cbarp) / (pow7(Cbarp) + pow7(25)))
  const Sl = 1 + (0.015 * Math.pow(Lbarp - 50, 2)) / Math.sqrt(20 + Math.pow(Lbarp - 50, 2))
  const Sc = 1 + 0.045 * Cbarp
  const Sh = 1 + 0.015 * Cbarp * T
  const Rt = -Math.sin(2 * dTheta * rad) * Rc
  return Math.sqrt(
    Math.pow(dLp / Sl, 2) + Math.pow(dCp / Sc, 2) + Math.pow(dHp / Sh, 2) + Rt * (dCp / Sc) * (dHp / Sh),
  )
}

export function deltaEHex(hex1: string, hex2: string): number {
  return deltaE2000(hexToLab(hex1), hexToLab(hex2))
}
```

- [ ] **Step 6: 运行测试与类型检查**

Run: `cd ~/App/ddmc-ds/tools/figma && pnpm test && pnpm typecheck`
Expected: 所有测试 PASS；`tsc` 无输出。

- [ ] **Step 7: 提交**

```bash
cd ~/App/ddmc-ds
git add tools/figma pnpm-lock.yaml
git commit -m "feat(figma-tools): 普查工具包骨架、共享类型、颜色换算与 CIEDE2000 色差"
```

---

### Task 3: 节点遍历与取值提取（上）：颜色、渐变、阴影、模糊、透明度

**Files:**
- Create: `tools/figma/src/walk.ts`
- Create: `tools/figma/src/extract/paint.ts`、`tools/figma/src/extract/effects.ts`、`tools/figma/src/extract/index.ts`
- Create: `tools/figma/test/helpers.ts`（测试用的节点与取值构造函数，后续任务的测试复用）
- Test: `tools/figma/test/walk.test.ts`、`tools/figma/test/paint.test.ts`、`tools/figma/test/effects.test.ts`

**Interfaces:**
- Consumes: Task 2 的 `types.ts`、`color.ts`
- Produces:
  - `walk(tree: SourceTree, visit: (node: FigmaNode, ctx: WalkContext) => void): void`（跳过 `visible === false` 的节点及其子树）
  - `sourceRef(node: FigmaNode, ctx: WalkContext): SourceRef`
  - `extractPaints` / `extractEffects`：签名均为 `(node: FigmaNode, ctx: WalkContext, out: Occurrence[]) => void`
  - `gradientKey(v: GradientValue): string`、`shadowKey(v: ShadowValue): string`
  - `type Extractor`、`EXTRACTORS: Extractor[]`、`extractOccurrences(trees: SourceTree[], extractors?: Extractor[]): Occurrence[]`
  - 测试工具 `test/helpers.ts`：`n(type, id, extra?)`、`tree(roots, extra?)`、`solid(r, g, b, extra?)`、`REF`、`occ(partial, times?)`

- [ ] **Step 1: 测试工具 `tools/figma/test/helpers.ts`**

```ts
import type { FigmaNode, FigmaPaint, Occurrence, SourceRef, SourceTree } from '../src/types.js'

export function n(type: string, id: string, extra: Partial<FigmaNode> = {}): FigmaNode {
  return { id, name: `${type.toLowerCase()}-${id}`, type, ...extra }
}

export function tree(roots: FigmaNode[], extra: Partial<SourceTree> = {}): SourceTree {
  return {
    fileKey: 'FILE',
    fileName: '测试文件',
    role: 'pages',
    pageId: '0:1',
    pageName: '页面甲',
    roots,
    components: {},
    componentSets: {},
    ...extra,
  }
}

export function solid(r: number, g: number, b: number, extra: Partial<FigmaPaint> = {}): FigmaPaint {
  return { type: 'SOLID', color: { r, g, b, a: 1 }, ...extra }
}

export const REF: SourceRef = {
  fileKey: 'FILE',
  pageName: '页面甲',
  frameId: '1:1',
  frameName: '屏一',
  nodeId: '1:2',
  nodeName: '节点',
}

/** 构造 times 次相同的取值出现 */
export function occ(
  partial: Pick<Occurrence, 'category' | 'prop' | 'key' | 'value'> & Partial<Occurrence>,
  times = 1,
): Occurrence[] {
  return Array.from({ length: times }, () => ({ bound: null, inInstance: false, source: REF, ...partial }))
}
```

- [ ] **Step 2: 写失败的测试**

`tools/figma/test/walk.test.ts`：

```ts
import { describe, expect, it } from 'vitest'
import { sourceRef, walk } from '../src/walk.js'
import { n, tree } from './helpers.js'

describe('walk', () => {
  it('SECTION 下的第一层节点才是「屏」；隐藏节点及其子树被跳过', () => {
    const t = tree([
      n('SECTION', '1:0', {
        children: [
          n('FRAME', '1:1', {
            name: '屏一',
            children: [n('TEXT', '1:2'), n('FRAME', '1:3', { visible: false, children: [n('TEXT', '1:4')] })],
          }),
        ],
      }),
      n('FRAME', '2:1', { name: '屏二' }),
    ])
    const seen: [string, string | null, number][] = []
    walk(t, (node, ctx) => seen.push([node.id, ctx.frame?.id ?? null, ctx.depth]))
    expect(seen).toEqual([
      ['1:0', null, 0],
      ['1:1', '1:1', 1],
      ['1:2', '1:1', 2],
      ['2:1', '2:1', 0],
    ])
  })

  it('标记实例与组件定义内部，并记录实例嵌套层数', () => {
    const t = tree([
      n('FRAME', '1:1', {
        children: [
          n('INSTANCE', '1:2', { children: [n('INSTANCE', '1:3', { children: [n('TEXT', '1:4')] })] }),
          n('COMPONENT', '1:5', { children: [n('TEXT', '1:6')] }),
        ],
      }),
    ])
    const flags: Record<string, [boolean, number, boolean]> = {}
    walk(t, (node, ctx) => {
      flags[node.id] = [ctx.inInstance, ctx.instanceDepth, ctx.inComponent]
    })
    expect(flags).toEqual({
      '1:1': [false, 0, false],
      '1:2': [true, 1, false],
      '1:3': [true, 2, false],
      '1:4': [true, 2, false],
      '1:5': [false, 0, true],
      '1:6': [false, 0, true],
    })
  })

  it('sourceRef 带上文件、页面、屏和节点', () => {
    const t = tree([n('FRAME', '1:1', { name: '屏一', children: [n('TEXT', '1:2', { name: '标题' })] })])
    const refs: ReturnType<typeof sourceRef>[] = []
    walk(t, (node, ctx) => refs.push(sourceRef(node, ctx)))
    expect(refs[1]).toEqual({ fileKey: 'FILE', pageName: '页面甲', frameId: '1:1', frameName: '屏一', nodeId: '1:2', nodeName: '标题' })
  })
})
```

`tools/figma/test/paint.test.ts`：

```ts
import { describe, expect, it } from 'vitest'
import { extractOccurrences } from '../src/extract/index.js'
import { extractPaints } from '../src/extract/paint.js'
import type { FigmaNode } from '../src/types.js'
import { n, solid, tree } from './helpers.js'

const run = (node: FigmaNode) =>
  extractOccurrences([tree([n('FRAME', '9:9', { name: '屏', children: [node] })])], [extractPaints])
const brief = (node: FigmaNode) => run(node).map((o) => [o.category, o.prop, o.key, o.bound])

describe('extractPaints', () => {
  it('纯色填充：带样式引用记为 style，绑定变量记为 variable', () => {
    expect(brief(n('RECTANGLE', '1:1', { fills: [solid(0, 0.7176, 0.251)], styles: { fill: 'S:1' } }))).toEqual([
      ['color', 'fill', '#00B740', 'style'],
    ])
    const bound = solid(0, 0, 0, { boundVariables: { color: { type: 'VARIABLE_ALIAS', id: 'V:1' } } })
    expect(brief(n('RECTANGLE', '1:2', { fills: [bound] }))).toEqual([['color', 'fill', '#000000', 'variable']])
  })

  it('跳过隐藏的、图片的、完全透明的填充', () => {
    const fills = [solid(1, 0, 0, { visible: false }), { type: 'IMAGE' }, solid(0, 0, 0, { opacity: 0 })]
    expect(run(n('RECTANGLE', '1:1', { fills }))).toEqual([])
  })

  it('填充透明度计入 alpha', () => {
    expect(brief(n('RECTANGLE', '1:1', { fills: [solid(0, 0, 0, { opacity: 0.5 })] }))).toEqual([
      ['color', 'fill', '#000000@0.5', null],
    ])
  })

  it('文字颜色记为 text，局部样式覆盖里的颜色也统计', () => {
    const text = n('TEXT', '1:1', {
      fills: [solid(0.102, 0.102, 0.102)],
      styleOverrideTable: { '1': { fills: [solid(1, 0, 0)] } },
    })
    expect(brief(text)).toEqual([
      ['color', 'text', '#1A1A1A', null],
      ['color', 'text', '#FF0000', null],
    ])
  })

  it('描边宽度为 0 时不统计描边', () => {
    expect(run(n('RECTANGLE', '1:1', { strokes: [solid(0, 0, 0)], strokeWeight: 0 }))).toEqual([])
    expect(brief(n('RECTANGLE', '1:2', { strokes: [solid(0, 0, 0)], strokeWeight: 1 }))).toEqual([
      ['color', 'stroke', '#000000', null],
    ])
  })

  it('渐变按类型和色标归一化', () => {
    const node = n('RECTANGLE', '1:1', {
      fills: [
        {
          type: 'GRADIENT_LINEAR',
          gradientStops: [
            { position: 0, color: { r: 1, g: 1, b: 1, a: 1 } },
            { position: 1, color: { r: 1, g: 1, b: 1, a: 0 } },
          ],
        },
      ],
    })
    expect(brief(node)).toEqual([['gradient', 'fill', 'GRADIENT_LINEAR|#FFFFFF:0,#FFFFFF@0:1', null]])
  })

  it('记录来源：屏、节点与是否在实例内', () => {
    const [o] = run(n('INSTANCE', '1:1', { name: '按钮', fills: [solid(0, 0, 0)] }))
    expect(o.inInstance).toBe(true)
    expect(o.source).toEqual({ fileKey: 'FILE', pageName: '页面甲', frameId: '9:9', frameName: '屏', nodeId: '1:1', nodeName: '按钮' })
  })
})
```

`tools/figma/test/effects.test.ts`：

```ts
import { describe, expect, it } from 'vitest'
import { extractEffects } from '../src/extract/effects.js'
import { extractOccurrences } from '../src/extract/index.js'
import type { FigmaNode } from '../src/types.js'
import { n, tree } from './helpers.js'

const run = (node: FigmaNode) => extractOccurrences([tree([n('FRAME', '9:9', { children: [node] })])], [extractEffects])

describe('extractEffects', () => {
  it('投影归一化为「类型|x,y,模糊,扩展|颜色」，效果样式记为 style', () => {
    const node = n('RECTANGLE', '1:1', {
      styles: { effect: 'S:2' },
      effects: [{ type: 'DROP_SHADOW', offset: { x: 0, y: 2 }, radius: 8, spread: 0, color: { r: 0, g: 0, b: 0, a: 0.1 } }],
    })
    expect(run(node).map((o) => [o.category, o.key, o.bound])).toEqual([['shadow', 'DROP_SHADOW|0,2,8,0|#000000@0.1', 'style']])
  })

  it('背景模糊与图层模糊分别记录；隐藏的效果跳过', () => {
    const node = n('FRAME', '1:1', {
      effects: [{ type: 'BACKGROUND_BLUR', radius: 9.7 }, { type: 'LAYER_BLUR', radius: 4, visible: false }],
    })
    expect(run(node).map((o) => [o.category, o.prop, o.key])).toEqual([['blur', 'backgroundBlur', '9.7']])
  })

  it('图层透明度小于 1 时记录，等于 1 时不记录', () => {
    expect(run(n('FRAME', '1:1', { opacity: 0.5 })).map((o) => [o.category, o.key])).toEqual([['opacity', '0.5']])
    expect(run(n('FRAME', '1:2', { opacity: 1 }))).toEqual([])
  })
})
```

- [ ] **Step 3: 运行测试，确认失败**

Run: `cd ~/App/ddmc-ds/tools/figma && pnpm test`
Expected: FAIL，找不到 `../src/walk.js`、`../src/extract/index.js` 等模块。

- [ ] **Step 4: 实现 `tools/figma/src/walk.ts`**

```ts
import type { FigmaNode, SourceRef, SourceTree, WalkContext } from './types.js'

/** 深度优先遍历一个页面的节点树；隐藏节点（visible === false）及其子树不访问 */
export function walk(tree: SourceTree, visit: (node: FigmaNode, ctx: WalkContext) => void): void {
  const step = (node: FigmaNode, parent: WalkContext | null, depth: number): void => {
    if (node.visible === false) return
    const isInstance = node.type === 'INSTANCE'
    const ctx: WalkContext = {
      tree,
      frame: parent?.frame ?? (node.type === 'SECTION' ? null : node),
      inInstance: (parent?.inInstance ?? false) || isInstance,
      instanceDepth: (parent?.instanceDepth ?? 0) + (isInstance ? 1 : 0),
      inComponent: (parent?.inComponent ?? false) || node.type === 'COMPONENT' || node.type === 'COMPONENT_SET',
      depth,
    }
    visit(node, ctx)
    for (const child of node.children ?? []) step(child, ctx, depth + 1)
  }
  for (const root of tree.roots) step(root, null, 0)
}

export function sourceRef(node: FigmaNode, ctx: WalkContext): SourceRef {
  return {
    fileKey: ctx.tree.fileKey,
    pageName: ctx.tree.pageName,
    frameId: ctx.frame?.id ?? null,
    frameName: ctx.frame?.name ?? null,
    nodeId: node.id,
    nodeName: node.name,
  }
}
```

- [ ] **Step 5: 实现 `tools/figma/src/extract/paint.ts`**

```ts
import { colorKey, colorValue, round2 } from '../color.js'
import { sourceRef } from '../walk.js'
import type { BoundKind, FigmaNode, FigmaPaint, GradientValue, Occurrence, WalkContext } from '../types.js'

const GRADIENTS = new Set(['GRADIENT_LINEAR', 'GRADIENT_RADIAL', 'GRADIENT_ANGULAR', 'GRADIENT_DIAMOND'])

export function gradientKey(v: GradientValue): string {
  return `${v.type}|${v.stops.map((s) => `${colorKey(s.color)}:${s.position}`).join(',')}`
}

function styleRef(node: FigmaNode, kind: 'fill' | 'stroke'): string | undefined {
  const s = node.styles
  if (!s) return undefined
  return kind === 'fill' ? (s.fill ?? s.fills) : (s.stroke ?? s.strokes)
}

function pushPaints(
  paints: FigmaPaint[] | undefined,
  node: FigmaNode,
  ctx: WalkContext,
  prop: string,
  bound: (p: FigmaPaint) => BoundKind,
  out: Occurrence[],
): void {
  for (const paint of paints ?? []) {
    if (paint.visible === false) continue
    const opacity = paint.opacity ?? 1
    if (paint.type === 'SOLID' && paint.color) {
      const value = colorValue(paint.color, opacity)
      if (value.alpha === 0) continue
      out.push({ category: 'color', prop, key: colorKey(value), value, bound: bound(paint), inInstance: ctx.inInstance, source: sourceRef(node, ctx) })
    } else if (GRADIENTS.has(paint.type) && paint.gradientStops) {
      const value: GradientValue = {
        type: paint.type,
        stops: paint.gradientStops.map((s) => ({ position: round2(s.position), color: colorValue(s.color, opacity) })),
      }
      out.push({ category: 'gradient', prop, key: gradientKey(value), value, bound: bound(paint), inInstance: ctx.inInstance, source: sourceRef(node, ctx) })
    }
  }
}

/** 填充、描边、文字颜色与渐变 */
export function extractPaints(node: FigmaNode, ctx: WalkContext, out: Occurrence[]): void {
  const byNode =
    (kind: 'fill' | 'stroke') =>
    (p: FigmaPaint): BoundKind =>
      p.boundVariables?.color ? 'variable' : styleRef(node, kind) ? 'style' : null
  if (node.type === 'TEXT') {
    pushPaints(node.fills, node, ctx, 'text', byNode('fill'), out)
    for (const override of Object.values(node.styleOverrideTable ?? {})) {
      pushPaints(override.fills, node, ctx, 'text', (p) => (p.boundVariables?.color ? 'variable' : null), out)
    }
    return
  }
  pushPaints(node.fills, node, ctx, 'fill', byNode('fill'), out)
  if ((node.strokeWeight ?? 1) > 0) pushPaints(node.strokes, node, ctx, 'stroke', byNode('stroke'), out)
}
```

- [ ] **Step 6: 实现 `tools/figma/src/extract/effects.ts`**

```ts
import { colorKey, colorValue, round2 } from '../color.js'
import { sourceRef } from '../walk.js'
import type { BoundKind, FigmaNode, Occurrence, ShadowValue, WalkContext } from '../types.js'

export function shadowKey(v: ShadowValue): string {
  return `${v.type}|${v.x},${v.y},${v.blur},${v.spread}|${colorKey(v.color)}`
}

/** 阴影、模糊与图层透明度 */
export function extractEffects(node: FigmaNode, ctx: WalkContext, out: Occurrence[]): void {
  const effectStyle = node.styles?.effect ?? node.styles?.effects
  for (const effect of node.effects ?? []) {
    if (effect.visible === false) continue
    const bound: BoundKind =
      effect.boundVariables && Object.keys(effect.boundVariables).length > 0 ? 'variable' : effectStyle ? 'style' : null
    if ((effect.type === 'DROP_SHADOW' || effect.type === 'INNER_SHADOW') && effect.color) {
      const value: ShadowValue = {
        type: effect.type,
        x: round2(effect.offset?.x ?? 0),
        y: round2(effect.offset?.y ?? 0),
        blur: round2(effect.radius ?? 0),
        spread: round2(effect.spread ?? 0),
        color: colorValue(effect.color),
      }
      out.push({ category: 'shadow', prop: 'effect', key: shadowKey(value), value, bound, inInstance: ctx.inInstance, source: sourceRef(node, ctx) })
    } else if (effect.type === 'LAYER_BLUR' || effect.type === 'BACKGROUND_BLUR') {
      const value = round2(effect.radius ?? 0)
      const prop = effect.type === 'LAYER_BLUR' ? 'layerBlur' : 'backgroundBlur'
      out.push({ category: 'blur', prop, key: String(value), value, bound, inInstance: ctx.inInstance, source: sourceRef(node, ctx) })
    }
  }
  if (node.opacity !== undefined && node.opacity < 1) {
    const value = round2(node.opacity)
    const bound: BoundKind = node.boundVariables && 'opacity' in node.boundVariables ? 'variable' : null
    out.push({ category: 'opacity', prop: 'layer', key: String(value), value, bound, inInstance: ctx.inInstance, source: sourceRef(node, ctx) })
  }
}
```

- [ ] **Step 7: 实现 `tools/figma/src/extract/index.ts`**

```ts
import { walk } from '../walk.js'
import { extractEffects } from './effects.js'
import { extractPaints } from './paint.js'
import type { FigmaNode, Occurrence, SourceTree, WalkContext } from '../types.js'

export type Extractor = (node: FigmaNode, ctx: WalkContext, out: Occurrence[]) => void

export const EXTRACTORS: Extractor[] = [extractPaints, extractEffects]

export function extractOccurrences(trees: SourceTree[], extractors: Extractor[] = EXTRACTORS): Occurrence[] {
  const out: Occurrence[] = []
  for (const tree of trees) {
    walk(tree, (node, ctx) => {
      for (const extract of extractors) extract(node, ctx, out)
    })
  }
  return out
}
```

- [ ] **Step 8: 运行测试与类型检查**

Run: `cd ~/App/ddmc-ds/tools/figma && pnpm test && pnpm typecheck`
Expected: 全部 PASS；`tsc` 无输出。

- [ ] **Step 9: 提交**

```bash
cd ~/App/ddmc-ds
git add tools/figma
git commit -m "feat(figma-tools): 节点遍历与取值提取——颜色、渐变、阴影、模糊、图层透明度"
```

---

### Task 4: 取值提取（下）：文字样式、间距、圆角、尺寸，以及结构统计

**Files:**
- Create: `tools/figma/src/extract/text.ts`、`tools/figma/src/extract/layout.ts`
- Modify: `tools/figma/src/extract/index.ts`（`EXTRACTORS` 加入两个新提取器；新增 `collectStats`）
- Test: `tools/figma/test/text.test.ts`、`tools/figma/test/layout.test.ts`、`tools/figma/test/stats.test.ts`

**Interfaces:**
- Consumes: Task 3 的 `walk`、`sourceRef`、`Extractor`
- Produces:
  - `toTypography(style: FigmaTypeStyle): TypographyValue | null`、`typographyKey(v: TypographyValue): string`（`字族|字重|字号|行高|字间距`）
  - `extractText`、`extractLayout`（`Extractor` 签名）
  - `isAutoLayout(node: FigmaNode): boolean`
  - `collectStats(trees: SourceTree[]): CensusStats`
  - `EXTRACTORS` 变为 `[extractPaints, extractEffects, extractText, extractLayout]`

- [ ] **Step 1: 写失败的测试**

`tools/figma/test/text.test.ts`：

```ts
import { describe, expect, it } from 'vitest'
import { extractOccurrences } from '../src/extract/index.js'
import { extractText, toTypography } from '../src/extract/text.js'
import type { FigmaNode } from '../src/types.js'
import { n, tree } from './helpers.js'

const run = (node: FigmaNode) => extractOccurrences([tree([n('FRAME', '9:9', { children: [node] })])], [extractText])
const base = { fontFamily: 'PingFang SC', fontWeight: 500, fontSize: 14, lineHeightPx: 20, lineHeightUnit: 'PIXELS' }

describe('toTypography', () => {
  it('像素行高原样保留', () => {
    expect(toTypography(base)).toEqual({ fontFamily: 'PingFang SC', fontWeight: 500, fontSize: 14, lineHeight: 20, letterSpacing: 0 })
  })
  it('百分比行高换算成像素', () => {
    expect(toTypography({ fontSize: 12, lineHeightUnit: 'FONT_SIZE_%', lineHeightPercentFontSize: 150, lineHeightPx: 17.3 })?.lineHeight).toBe(18)
  })
  it('自动行高记为 auto；缺字号时返回 null', () => {
    expect(toTypography({ fontSize: 12, lineHeightUnit: 'INTRINSIC_%', lineHeightPx: 16.8 })?.lineHeight).toBe('auto')
    expect(toTypography({ fontWeight: 400 })).toBeNull()
  })
})

describe('extractText', () => {
  it('组合成文字样式键；文字样式引用记为 style，绑定变量记为 variable', () => {
    expect(run(n('TEXT', '1:1', { style: base, styles: { text: 'S:3' } })).map((o) => [o.key, o.bound])).toEqual([
      ['PingFang SC|500|14|20|0', 'style'],
    ])
    const bound = n('TEXT', '1:2', { style: base, boundVariables: { fontSize: [{ type: 'VARIABLE_ALIAS', id: 'V:2' }] } })
    expect(run(bound).map((o) => o.bound)).toEqual(['variable'])
  })
  it('局部样式覆盖改变了文字属性时多记一次；只改颜色的覆盖不记', () => {
    const node = n('TEXT', '1:1', { style: base, styleOverrideTable: { '1': { fontSize: 18 }, '2': { fills: [] } } })
    expect(run(node).map((o) => o.key)).toEqual(['PingFang SC|500|14|20|0', 'PingFang SC|500|18|20|0'])
  })
  it('不是文字节点时不记录', () => {
    expect(run(n('FRAME', '1:1', { style: base }))).toEqual([])
  })
})
```

`tools/figma/test/layout.test.ts`：

```ts
import { describe, expect, it } from 'vitest'
import { extractOccurrences } from '../src/extract/index.js'
import { extractLayout } from '../src/extract/layout.js'
import type { FigmaNode } from '../src/types.js'
import { n, solid, tree } from './helpers.js'

const run = (node: FigmaNode) => extractOccurrences([tree([n('FRAME', '9:9', { children: [node] })])], [extractLayout])
const brief = (node: FigmaNode) => run(node).map((o) => `${o.category}.${o.prop}=${o.key}${o.bound ? `(${o.bound})` : ''}`)

describe('extractLayout', () => {
  it('自动布局：统计非零内边距与间距，绑定变量的记为 variable', () => {
    const node = n('FRAME', '1:1', {
      layoutMode: 'HORIZONTAL',
      paddingLeft: 12,
      paddingRight: 12,
      paddingTop: 0,
      itemSpacing: 6,
      boundVariables: { itemSpacing: { type: 'VARIABLE_ALIAS', id: 'V:3' } },
    })
    expect(brief(node)).toEqual(['spacing.paddingLeft=12', 'spacing.paddingRight=12', 'spacing.itemSpacing=6(variable)'])
  })

  it('两端对齐时不统计间距；非自动布局不统计；换行时统计行间距', () => {
    expect(brief(n('FRAME', '1:1', { layoutMode: 'HORIZONTAL', itemSpacing: 8, primaryAxisAlignItems: 'SPACE_BETWEEN' }))).toEqual([])
    expect(brief(n('FRAME', '1:2', { layoutMode: 'NONE', paddingLeft: 12, itemSpacing: 8 }))).toEqual([])
    expect(brief(n('FRAME', '1:3', { layoutMode: 'HORIZONTAL', layoutWrap: 'WRAP', counterAxisSpacing: 9 }))).toEqual([
      'spacing.counterAxisSpacing=9',
    ])
  })

  it('圆角：统一圆角记一次，四角不同按不同取值各记一次；有圆角时才记平滑度', () => {
    expect(brief(n('RECTANGLE', '1:1', { cornerRadius: 8, cornerSmoothing: 0.6 }))).toEqual([
      'radius.cornerRadius=8',
      'smoothing.cornerSmoothing=0.6',
    ])
    expect(brief(n('RECTANGLE', '1:2', { rectangleCornerRadii: [12, 12, 0, 0] }))).toEqual(['radius.cornerRadius=12'])
    expect(brief(n('RECTANGLE', '1:3', { rectangleCornerRadii: [4, 8, 8, 4] }))).toEqual(['radius.cornerRadius=4', 'radius.cornerRadius=8'])
    expect(brief(n('RECTANGLE', '1:4', { cornerSmoothing: 0.6 }))).toEqual([])
  })

  it('组件实例与组件定义记录宽高；普通 FRAME 不记', () => {
    const box = { x: 0, y: 0, width: 24, height: 24 }
    expect(brief(n('INSTANCE', '1:1', { absoluteBoundingBox: box }))).toEqual(['size.width=24', 'size.height=24'])
    expect(brief(n('FRAME', '1:2', { absoluteBoundingBox: box }))).toEqual([])
  })

  it('可见描边的宽度记为 size.strokeWeight', () => {
    expect(brief(n('RECTANGLE', '1:1', { strokes: [solid(0, 0, 0)], strokeWeight: 0.5 }))).toEqual(['size.strokeWeight=0.5'])
    expect(brief(n('RECTANGLE', '1:2', { strokes: [solid(0, 0, 0, { visible: false })], strokeWeight: 1 }))).toEqual([])
  })
})
```

`tools/figma/test/stats.test.ts`：

```ts
import { describe, expect, it } from 'vitest'
import { collectStats, extractOccurrences } from '../src/extract/index.js'
import { n, solid, tree } from './helpers.js'

describe('collectStats', () => {
  it('按页面统计节点与屏；只统计实例外、含 2 个以上可见子节点的容器', () => {
    const t = tree([
      n('FRAME', '1:1', {
        layoutMode: 'VERTICAL',
        children: [
          n('FRAME', '1:2', { children: [n('TEXT', '1:3'), n('TEXT', '1:4')] }),
          n('INSTANCE', '1:5', {
            children: [n('FRAME', '1:6', { layoutMode: 'HORIZONTAL', children: [n('TEXT', '1:7'), n('TEXT', '1:8')] })],
          }),
        ],
      }),
      n('FRAME', '2:1'),
    ])
    expect(collectStats([t])).toEqual({
      sources: [{ fileKey: 'FILE', fileName: '测试文件', role: 'pages', pageName: '页面甲', frames: 2, nodes: 9 }],
      totalNodes: 9,
      containers: 2,
      autoLayoutContainers: 1,
    })
  })
})

describe('extractOccurrences 默认提取器', () => {
  it('同时提取颜色、文字样式与间距', () => {
    const t = tree([
      n('FRAME', '1:1', {
        layoutMode: 'VERTICAL',
        itemSpacing: 6,
        fills: [solid(1, 1, 1)],
        children: [n('TEXT', '1:2', { style: { fontSize: 14, lineHeightPx: 20, lineHeightUnit: 'PIXELS' } })],
      }),
    ])
    expect(new Set(extractOccurrences([t]).map((o) => o.category))).toEqual(new Set(['color', 'spacing', 'typography']))
  })
})
```

- [ ] **Step 2: 运行测试，确认失败**

Run: `cd ~/App/ddmc-ds/tools/figma && pnpm test`
Expected: FAIL，找不到 `../src/extract/text.js`、`../src/extract/layout.js`，`collectStats` 未导出。

- [ ] **Step 3: 实现 `tools/figma/src/extract/text.ts`**

```ts
import { round2 } from '../color.js'
import { sourceRef } from '../walk.js'
import type { BoundKind, FigmaNode, FigmaTypeStyle, Occurrence, TypographyValue, WalkContext } from '../types.js'

const TYPO_VARIABLES = ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing']

export function typographyKey(v: TypographyValue): string {
  return `${v.fontFamily}|${v.fontWeight}|${v.fontSize}|${v.lineHeight}|${v.letterSpacing}`
}

/** Figma 文字样式 → 归一化文字样式；行高统一换算为像素，自动行高记为 auto */
export function toTypography(style: FigmaTypeStyle): TypographyValue | null {
  if (style.fontSize === undefined) return null
  const fontSize = round2(style.fontSize)
  let lineHeight: number | 'auto'
  if (style.lineHeightUnit === 'INTRINSIC_%') lineHeight = 'auto'
  else if (style.lineHeightUnit === 'FONT_SIZE_%' && style.lineHeightPercentFontSize !== undefined)
    lineHeight = round2((fontSize * style.lineHeightPercentFontSize) / 100)
  else if (style.lineHeightPx !== undefined) lineHeight = round2(style.lineHeightPx)
  else lineHeight = 'auto'
  return {
    fontFamily: style.fontFamily ?? 'unknown',
    fontWeight: style.fontWeight ?? 400,
    fontSize,
    lineHeight,
    letterSpacing: round2(style.letterSpacing ?? 0),
  }
}

export function extractText(node: FigmaNode, ctx: WalkContext, out: Occurrence[]): void {
  if (node.type !== 'TEXT' || !node.style) return
  const base = toTypography(node.style)
  if (!base) return
  const vars = node.boundVariables ?? {}
  const bound: BoundKind = node.styles?.text ? 'style' : TYPO_VARIABLES.some((k) => k in vars) ? 'variable' : null
  const push = (value: TypographyValue, b: BoundKind): void => {
    out.push({ category: 'typography', prop: 'text', key: typographyKey(value), value, bound: b, inInstance: ctx.inInstance, source: sourceRef(node, ctx) })
  }
  push(base, bound)
  const baseKey = typographyKey(base)
  for (const override of Object.values(node.styleOverrideTable ?? {})) {
    const merged = toTypography({ ...node.style, ...override })
    if (merged && typographyKey(merged) !== baseKey) push(merged, null)
  }
}
```

- [ ] **Step 4: 实现 `tools/figma/src/extract/layout.ts`**

```ts
import { round2 } from '../color.js'
import { sourceRef } from '../walk.js'
import type { BoundKind, Category, FigmaNode, Occurrence, WalkContext } from '../types.js'

const AUTO_LAYOUT = new Set(['HORIZONTAL', 'VERTICAL', 'GRID'])
const PADDINGS = ['paddingLeft', 'paddingRight', 'paddingTop', 'paddingBottom'] as const
const RADIUS_VARIABLES = ['cornerRadius', 'topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius']

export function isAutoLayout(node: FigmaNode): boolean {
  return AUTO_LAYOUT.has(node.layoutMode ?? 'NONE')
}

function hasVariable(node: FigmaNode, ...keys: string[]): boolean {
  const vars = node.boundVariables
  return !!vars && keys.some((k) => k in vars)
}

function sizeVariable(node: FigmaNode, axis: 'width' | 'height'): boolean {
  const vars = node.boundVariables
  if (!vars) return false
  if (axis in vars) return true
  const size = vars.size
  return typeof size === 'object' && size !== null && (axis === 'width' ? 'x' : 'y') in size
}

/** 自动布局间距、圆角与平滑度、组件宽高、描边宽度 */
export function extractLayout(node: FigmaNode, ctx: WalkContext, out: Occurrence[]): void {
  const push = (category: Category, prop: string, raw: number, bound: BoundKind): void => {
    const value = round2(raw)
    out.push({ category, prop, key: String(value), value, bound, inInstance: ctx.inInstance, source: sourceRef(node, ctx) })
  }
  const bound = (yes: boolean): BoundKind => (yes ? 'variable' : null)

  // 间距：只统计自动布局（非自动布局的间距无法可靠推断）
  if (isAutoLayout(node)) {
    for (const p of PADDINGS) {
      const v = node[p]
      if (v) push('spacing', p, v, bound(hasVariable(node, p)))
    }
    if (node.itemSpacing && node.primaryAxisAlignItems !== 'SPACE_BETWEEN')
      push('spacing', 'itemSpacing', node.itemSpacing, bound(hasVariable(node, 'itemSpacing')))
    if (node.counterAxisSpacing && node.layoutWrap === 'WRAP')
      push('spacing', 'counterAxisSpacing', node.counterAxisSpacing, bound(hasVariable(node, 'counterAxisSpacing')))
  }

  // 圆角：四角相同记一次，不同则每个不同取值各记一次
  const radiusBound = bound(hasVariable(node, ...RADIUS_VARIABLES))
  let hasRadius = false
  const radii = node.rectangleCornerRadii
  if (radii && radii.some((r) => r > 0)) {
    hasRadius = true
    for (const r of new Set(radii.filter((x) => x > 0).map(round2))) push('radius', 'cornerRadius', r, radiusBound)
  } else if (node.cornerRadius && node.cornerRadius > 0) {
    hasRadius = true
    push('radius', 'cornerRadius', node.cornerRadius, radiusBound)
  }
  if (hasRadius && node.cornerSmoothing && node.cornerSmoothing > 0) push('smoothing', 'cornerSmoothing', node.cornerSmoothing, null)

  // 尺寸：组件实例与组件定义的宽高（控件高度、图标尺寸）
  if ((node.type === 'INSTANCE' || node.type === 'COMPONENT') && node.absoluteBoundingBox) {
    push('size', 'width', node.absoluteBoundingBox.width, bound(sizeVariable(node, 'width')))
    push('size', 'height', node.absoluteBoundingBox.height, bound(sizeVariable(node, 'height')))
  }

  // 描边宽度：只统计有可见描边的节点
  if (node.strokes?.some((p) => p.visible !== false) && node.strokeWeight && node.strokeWeight > 0)
    push('size', 'strokeWeight', node.strokeWeight, bound(hasVariable(node, 'strokeWeight')))
}
```

- [ ] **Step 5: 修改 `tools/figma/src/extract/index.ts`（整文件替换为）**

```ts
import { walk } from '../walk.js'
import { extractEffects } from './effects.js'
import { extractLayout, isAutoLayout } from './layout.js'
import { extractPaints } from './paint.js'
import { extractText } from './text.js'
import type { CensusStats, FigmaNode, Occurrence, SourceStats, SourceTree, WalkContext } from '../types.js'

export type Extractor = (node: FigmaNode, ctx: WalkContext, out: Occurrence[]) => void

export const EXTRACTORS: Extractor[] = [extractPaints, extractEffects, extractText, extractLayout]

export function extractOccurrences(trees: SourceTree[], extractors: Extractor[] = EXTRACTORS): Occurrence[] {
  const out: Occurrence[] = []
  for (const tree of trees) {
    walk(tree, (node, ctx) => {
      for (const extract of extractors) extract(node, ctx, out)
    })
  }
  return out
}

const CONTAINER_TYPES = new Set(['FRAME', 'COMPONENT'])

/** 各页面的节点数、屏数，以及实例外容器的自动布局使用情况 */
export function collectStats(trees: SourceTree[]): CensusStats {
  const sources: SourceStats[] = []
  let containers = 0
  let autoLayoutContainers = 0
  for (const tree of trees) {
    let nodes = 0
    const frames = new Set<string>()
    walk(tree, (node, ctx) => {
      nodes++
      if (ctx.frame) frames.add(ctx.frame.id)
      const visibleChildren = (node.children ?? []).filter((c) => c.visible !== false).length
      if (!ctx.inInstance && CONTAINER_TYPES.has(node.type) && visibleChildren >= 2) {
        containers++
        if (isAutoLayout(node)) autoLayoutContainers++
      }
    })
    sources.push({ fileKey: tree.fileKey, fileName: tree.fileName, role: tree.role, pageName: tree.pageName, frames: frames.size, nodes })
  }
  return { sources, totalNodes: sources.reduce((sum, s) => sum + s.nodes, 0), containers, autoLayoutContainers }
}
```

- [ ] **Step 6: 运行测试与类型检查**

Run: `cd ~/App/ddmc-ds/tools/figma && pnpm test && pnpm typecheck`
Expected: 全部 PASS（含 Task 3 的测试）；`tsc` 无输出。

- [ ] **Step 7: 提交**

```bash
cd ~/App/ddmc-ds
git add tools/figma
git commit -m "feat(figma-tools): 取值提取——文字样式、自动布局间距、圆角与平滑度、组件宽高、描边宽度；结构统计"
```

---

### Task 5: 取舍规则与候选阶梯

**Files:**
- Create: `tools/figma/snap-rules.json`
- Create: `tools/figma/src/rules.ts`、`tools/figma/src/cluster.ts`
- Test: `tools/figma/test/cluster.test.ts`

**Interfaces:**
- Consumes: Task 2 的 `types.ts`、`color.ts`
- Produces:
  - `snapRulesSchema`、`type SnapRules`、`type NumericRule`（`{ mode: 'abs'; max: number } | { mode: 'exact' }`）
  - `parseSnapRules(data: unknown, source?: string): SnapRules`、`loadSnapRules(path: string): SnapRules`
  - `NUMERIC_GROUPS: ScaleGroup[]`（`spacing, radius, smoothing, size.width, size.height, size.strokeWeight, blur, opacity`）
  - `pad(i: number): string`、`alphaWithin(a: number, b: number, tolerance: number): boolean`
  - `scaleGroup(o: Pick<Occurrence, 'category' | 'prop'>): ScaleGroup`
  - `aggregate(occurrences: Occurrence[], sampleLimit?: number): ValueStat[]`（按出现次数降序）
  - `buildCandidates(stats: ValueStat[], rules: SnapRules): Candidates`

- [ ] **Step 1: 取舍规则文件 `tools/figma/snap-rules.json`**

数值来自方案 §4.4；平滑度、透明度、模糊方案未规定，先按「不自动归并」，交设计负责人确认（待确认项 `rules.snap`）。

```json
{
  "candidateMinCount": 3,
  "rules": {
    "color": { "mode": "deltaE", "max": 2, "alphaTolerance": 0.01 },
    "spacing": { "mode": "abs", "max": 1 },
    "size": { "mode": "abs", "max": 1 },
    "radius": { "mode": "abs", "max": 1 },
    "lineHeight": { "mode": "abs", "max": 1 },
    "fontSize": { "mode": "exact" },
    "fontWeight": { "mode": "exact" },
    "gradient": { "mode": "exact" },
    "shadow": { "mode": "exact" },
    "smoothing": { "mode": "exact" },
    "opacity": { "mode": "exact" },
    "blur": { "mode": "exact" }
  }
}
```

规则语义：`deltaE` 为「色差 < max 且透明度相差 ≤ alphaTolerance」；`abs` 为「数值差 ≤ max」；`exact` 为「只接受完全一致」。字号、字重在格式里被固定为 `exact`，改不了——这是方案的硬性要求。

- [ ] **Step 2: 写失败的测试 `tools/figma/test/cluster.test.ts`**

```ts
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { colorKey } from '../src/color.js'
import { aggregate, buildCandidates, NUMERIC_GROUPS, scaleGroup } from '../src/cluster.js'
import { loadSnapRules, parseSnapRules } from '../src/rules.js'
import { occ } from './helpers.js'

const rules = parseSnapRules(JSON.parse(readFileSync(new URL('../snap-rules.json', import.meta.url), 'utf8')))

describe('取舍规则', () => {
  it('仓库里的规则文件符合方案 §4.4', () => {
    expect(rules.candidateMinCount).toBe(3)
    expect(rules.rules.color).toEqual({ mode: 'deltaE', max: 2, alphaTolerance: 0.01 })
    expect(rules.rules.spacing).toEqual({ mode: 'abs', max: 1 })
    expect(rules.rules.lineHeight).toEqual({ mode: 'abs', max: 1 })
    expect(rules.rules.fontSize).toEqual({ mode: 'exact' })
    expect(rules.rules.shadow).toEqual({ mode: 'exact' })
  })
  it('格式错误时报出文件路径', () => {
    const dir = mkdtempSync(join(tmpdir(), 'snap-rules-'))
    const file = join(dir, 'bad.json')
    const bad = JSON.parse(JSON.stringify(rules))
    bad.rules.fontSize = { mode: 'abs', max: 1 }
    writeFileSync(file, JSON.stringify(bad))
    expect(() => loadSnapRules(file)).toThrow('取舍规则文件格式错误')
  })
})

describe('aggregate', () => {
  it('按「分组 + 取值键」汇总，尺寸按属性分组，按次数降序，示例数量受限', () => {
    expect(scaleGroup({ category: 'size', prop: 'height' })).toBe('size.height')
    expect(scaleGroup({ category: 'color', prop: 'fill' })).toBe('color')
    const stats = aggregate(
      [
        ...occ({ category: 'size', prop: 'height', key: '44', value: 44 }, 3),
        ...occ({ category: 'color', prop: 'fill', key: '#000000', value: { hex: '#000000', alpha: 1 }, bound: 'variable', inInstance: true }),
        ...occ({ category: 'color', prop: 'text', key: '#000000', value: { hex: '#000000', alpha: 1 }, bound: 'style' }),
      ],
      2,
    )
    expect(stats.map((s) => [s.group, s.key, s.count])).toEqual([
      ['size.height', '44', 3],
      ['color', '#000000', 2],
    ])
    expect(stats[1]).toMatchObject({ inInstance: 1, boundVariable: 1, boundStyle: 1, props: { fill: 1, text: 1 } })
    expect(stats[0].samples).toHaveLength(2)
  })
})

describe('buildCandidates', () => {
  it('颜色：色差 < 2 且透明度一致的归为一组，出现次数不足的列为低频', () => {
    const { colors } = buildCandidates(
      aggregate([
        ...occ({ category: 'color', prop: 'fill', key: '#1A1A1A', value: { hex: '#1A1A1A', alpha: 1 } }, 10),
        ...occ({ category: 'color', prop: 'text', key: '#1B1B1B', value: { hex: '#1B1B1B', alpha: 1 }, bound: 'style' }, 2),
        ...occ({ category: 'color', prop: 'fill', key: '#1A1A1A@0.5', value: { hex: '#1A1A1A', alpha: 0.5 } }, 4),
        ...occ({ category: 'color', prop: 'fill', key: '#FF0000', value: { hex: '#FF0000', alpha: 1 } }, 1),
      ]),
      rules,
    )
    expect(colors.clusters.map((c) => [c.id, colorKey(c.representative), c.count, c.members.map((m) => m.key), c.boundRatio])).toEqual([
      ['color-01', '#1A1A1A', 12, ['#1A1A1A', '#1B1B1B'], 0.17],
      ['color-02', '#1A1A1A@0.5', 4, ['#1A1A1A@0.5'], 0],
    ])
    expect(colors.lowFrequency.map((c) => colorKey(c.representative))).toEqual(['#FF0000'])
  })

  it('数值：出现 ≥ 3 次的正数为候选档，其余（含负数）为低频，并给出基数分析', () => {
    const { numeric } = buildCandidates(
      aggregate([
        ...occ({ category: 'spacing', prop: 'itemSpacing', key: '3', value: 3 }, 5),
        ...occ({ category: 'spacing', prop: 'paddingLeft', key: '6', value: 6 }, 8),
        ...occ({ category: 'spacing', prop: 'itemSpacing', key: '9', value: 9 }, 4),
        ...occ({ category: 'spacing', prop: 'itemSpacing', key: '13', value: 13 }, 1),
        ...occ({ category: 'spacing', prop: 'itemSpacing', key: '-2', value: -2 }, 1),
        ...occ({ category: 'opacity', prop: 'layer', key: '0.5', value: 0.5 }, 3),
      ]),
      rules,
    )
    expect(numeric.map((s) => s.group)).toEqual(NUMERIC_GROUPS)
    const spacing = numeric.find((s) => s.group === 'spacing')!
    expect(spacing.steps).toEqual([{ value: 3, count: 5 }, { value: 6, count: 8 }, { value: 9, count: 4 }])
    expect(spacing.lowFrequency).toEqual([{ value: 13, count: 1 }, { value: -2, count: 1 }])
    expect(spacing.baseUnits).toEqual([{ base: 2, share: 0.44 }, { base: 3, share: 0.94 }, { base: 4, share: 0 }])
    expect(spacing.total).toBe(19)
    const opacity = numeric.find((s) => s.group === 'opacity')!
    expect(opacity.steps).toEqual([{ value: 0.5, count: 3 }])
    expect(opacity.baseUnits).toEqual([])
  })

  it('文字样式：组合候选按字号、字重降序编号，并给出字号、字重、行高、字族的分布', () => {
    const T = (w: number, size: number, lh: number, times: number) =>
      occ({ category: 'typography', prop: 'text', key: `PingFang SC|${w}|${size}|${lh}|0`, value: { fontFamily: 'PingFang SC', fontWeight: w, fontSize: size, lineHeight: lh, letterSpacing: 0 } }, times)
    const { typography } = buildCandidates(aggregate([...T(400, 14, 20, 3), ...T(500, 14, 20, 4), ...T(400, 12, 18, 1)]), rules)
    expect(typography.styles.map((s) => [s.id, s.value.fontWeight, s.value.fontSize, s.count])).toEqual([
      ['text-01', 500, 14, 4],
      ['text-02', 400, 14, 3],
    ])
    expect(typography.lowFrequencyStyles).toHaveLength(1)
    expect(typography.fontSizes).toEqual({ steps: [{ value: 14, count: 7 }], lowFrequency: [{ value: 12, count: 1 }] })
    expect(typography.fontWeights.steps).toEqual([{ value: 400, count: 4 }, { value: 500, count: 4 }])
    expect(typography.lineHeights).toEqual({ steps: [{ value: 20, count: 7 }], lowFrequency: [{ value: 18, count: 1 }] })
    expect(typography.fontFamilies.steps).toEqual([{ value: 'PingFang SC', count: 8 }])
  })

  it('阴影、渐变：只按完全一致分组', () => {
    const sh = (key: string, times: number) =>
      occ({ category: 'shadow', prop: 'effect', key, value: { type: 'DROP_SHADOW', x: 0, y: 2, blur: 8, spread: 0, color: { hex: '#000000', alpha: 0.1 } } }, times)
    const { shadows, gradients } = buildCandidates(aggregate([...sh('A', 3), ...sh('B', 1)]), rules)
    expect(shadows.items.map((i) => [i.id, i.key, i.count])).toEqual([['shadow-01', 'A', 3]])
    expect(shadows.lowFrequency.map((i) => i.key)).toEqual(['B'])
    expect(gradients).toEqual({ items: [], lowFrequency: [] })
  })
})
```

- [ ] **Step 3: 运行测试，确认失败**

Run: `cd ~/App/ddmc-ds/tools/figma && pnpm exec vitest run cluster`
Expected: FAIL，找不到 `../src/cluster.js`、`../src/rules.js`。

- [ ] **Step 4: 实现 `tools/figma/src/rules.ts`**

```ts
import { readFileSync } from 'node:fs'
import { z } from 'zod'

const exact = z.object({ mode: z.literal('exact') })
const numericRule = z.discriminatedUnion('mode', [z.object({ mode: z.literal('abs'), max: z.number().nonnegative() }), exact])

export const snapRulesSchema = z.object({
  /** 出现次数达到该值的取值才进入候选阶梯 */
  candidateMinCount: z.number().int().min(1),
  rules: z.object({
    color: z.object({ mode: z.literal('deltaE'), max: z.number().positive(), alphaTolerance: z.number().min(0) }),
    spacing: numericRule,
    size: numericRule,
    radius: numericRule,
    lineHeight: numericRule,
    /** 方案 §4.4：字号、字重不自动归并 */
    fontSize: exact,
    fontWeight: exact,
    /** 方案 §4.4：渐变、阴影不自动归并 */
    gradient: exact,
    shadow: exact,
    smoothing: numericRule,
    opacity: numericRule,
    blur: numericRule,
  }),
})

export type SnapRules = z.infer<typeof snapRulesSchema>
export type NumericRule = z.infer<typeof numericRule>

export function parseSnapRules(data: unknown, source = '取舍规则'): SnapRules {
  const parsed = snapRulesSchema.safeParse(data)
  if (!parsed.success) throw new Error(`取舍规则文件格式错误：${source}\n${z.prettifyError(parsed.error)}`)
  return parsed.data
}

export function loadSnapRules(path: string): SnapRules {
  return parseSnapRules(JSON.parse(readFileSync(path, 'utf8')), path)
}
```

- [ ] **Step 5: 实现 `tools/figma/src/cluster.ts`**

```ts
import { deltaEHex, round2 } from './color.js'
import type { SnapRules } from './rules.js'
import type {
  Candidates, ColorCluster, ColorValue, Distribution, ExactCandidates, NumericScale, Occurrence, ScaleGroup,
  TypographyCandidates, TypographyValue, ValueStat,
} from './types.js'

export const NUMERIC_GROUPS: ScaleGroup[] = ['spacing', 'radius', 'smoothing', 'size.width', 'size.height', 'size.strokeWeight', 'blur', 'opacity']
const PX_GROUPS = new Set<ScaleGroup>(['spacing', 'radius', 'size.width', 'size.height'])
const BASES = [2, 3, 4]

export const pad = (i: number): string => String(i).padStart(2, '0')

/** 透明度比较留出浮点误差 */
export function alphaWithin(a: number, b: number, tolerance: number): boolean {
  return Math.abs(a - b) <= tolerance + 1e-9
}

export function scaleGroup(o: Pick<Occurrence, 'category' | 'prop'>): ScaleGroup {
  return o.category === 'size' ? (`size.${o.prop}` as ScaleGroup) : o.category
}

export function aggregate(occurrences: Occurrence[], sampleLimit = 5): ValueStat[] {
  const map = new Map<string, ValueStat>()
  for (const o of occurrences) {
    const group = scaleGroup(o)
    const id = `${group}|${o.key}`
    let s = map.get(id)
    if (!s) {
      s = { group, key: o.key, value: o.value, count: 0, inInstance: 0, boundVariable: 0, boundStyle: 0, props: {}, samples: [] }
      map.set(id, s)
    }
    s.count++
    if (o.inInstance) s.inInstance++
    if (o.bound === 'variable') s.boundVariable++
    if (o.bound === 'style') s.boundStyle++
    s.props[o.prop] = (s.props[o.prop] ?? 0) + 1
    if (s.samples.length < sampleLimit) s.samples.push(o.source)
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.key.localeCompare(b.key))
}

function distribution<T>(entries: { value: T; count: number }[], min: number, compare: (a: T, b: T) => number): Distribution<T> {
  return {
    steps: entries.filter((e) => e.count >= min).sort((a, b) => compare(a.value, b.value)),
    lowFrequency: entries.filter((e) => e.count < min).sort((a, b) => b.count - a.count || compare(a.value, b.value)),
  }
}

function tally<T>(pairs: [T, number][]): { value: T; count: number }[] {
  const m = new Map<T, number>()
  for (const [v, c] of pairs) m.set(v, (m.get(v) ?? 0) + c)
  return [...m.entries()].map(([value, count]) => ({ value, count }))
}

const byNumber = (a: number, b: number): number => a - b

function compareLineHeight(a: number | 'auto', b: number | 'auto'): number {
  if (a === b) return 0
  if (a === 'auto') return -1
  if (b === 'auto') return 1
  return a - b
}

function isMultiple(v: number, base: number): boolean {
  const q = v / base
  return Math.abs(q - Math.round(q)) < 1e-6
}

function buildColors(stats: ValueStat[], rules: SnapRules): Candidates['colors'] {
  const { max, alphaTolerance } = rules.rules.color
  type Draft = { representative: ColorValue; members: ColorCluster['members']; count: number; bound: number }
  const drafts: Draft[] = []
  // stats 已按次数降序：每个取值并入第一个「色差 < max 且透明度一致」的组，否则自成一组
  for (const s of stats) {
    if (s.group !== 'color') continue
    const v = s.value as ColorValue
    const bound = s.boundVariable + s.boundStyle
    const target = drafts.find(
      (d) => alphaWithin(d.representative.alpha, v.alpha, alphaTolerance) && deltaEHex(d.representative.hex, v.hex) < max,
    )
    if (target) {
      target.members.push({ key: s.key, count: s.count, deltaE: round2(deltaEHex(target.representative.hex, v.hex)) })
      target.count += s.count
      target.bound += bound
    } else {
      drafts.push({ representative: v, members: [{ key: s.key, count: s.count, deltaE: 0 }], count: s.count, bound })
    }
  }
  drafts.sort((a, b) => b.count - a.count)
  const toCluster = (d: Draft, id: string): ColorCluster => ({
    id,
    representative: d.representative,
    members: d.members,
    count: d.count,
    boundRatio: round2(d.bound / d.count),
  })
  const min = rules.candidateMinCount
  return {
    clusters: drafts.filter((d) => d.count >= min).map((d, i) => toCluster(d, `color-${pad(i + 1)}`)),
    lowFrequency: drafts.filter((d) => d.count < min).map((d, i) => toCluster(d, `color-lf-${pad(i + 1)}`)),
  }
}

function buildNumeric(stats: ValueStat[], rules: SnapRules): NumericScale[] {
  return NUMERIC_GROUPS.map((group) => {
    const entries = stats.filter((s) => s.group === group).map((s) => ({ value: s.value as number, count: s.count }))
    const positive = entries.filter((e) => e.value > 0)
    const nonPositive = entries.filter((e) => e.value <= 0)
    const positiveTotal = positive.reduce((sum, e) => sum + e.count, 0)
    const dist = distribution(positive, rules.candidateMinCount, byNumber)
    const baseUnits =
      PX_GROUPS.has(group) && positiveTotal > 0
        ? BASES.map((base) => ({
            base,
            share: round2(positive.filter((e) => isMultiple(e.value, base)).reduce((sum, e) => sum + e.count, 0) / positiveTotal),
          }))
        : []
    return {
      group,
      steps: dist.steps,
      lowFrequency: [...dist.lowFrequency, ...nonPositive],
      baseUnits,
      total: entries.reduce((sum, e) => sum + e.count, 0),
    }
  })
}

function buildTypography(stats: ValueStat[], rules: SnapRules): TypographyCandidates {
  const min = rules.candidateMinCount
  const typo = stats.filter((s) => s.group === 'typography')
  const lh = (v: TypographyValue): number => (v.lineHeight === 'auto' ? 0 : v.lineHeight)
  const compareStyle = (a: TypographyValue, b: TypographyValue): number =>
    b.fontSize - a.fontSize || b.fontWeight - a.fontWeight || lh(a) - lh(b)
  const pick = <T>(f: (v: TypographyValue) => T): { value: T; count: number }[] =>
    tally(typo.map((s) => [f(s.value as TypographyValue), s.count] as [T, number]))
  return {
    styles: typo
      .filter((s) => s.count >= min)
      .map((s) => ({ value: s.value as TypographyValue, count: s.count }))
      .sort((a, b) => compareStyle(a.value, b.value))
      .map((e, i) => ({ id: `text-${pad(i + 1)}`, ...e })),
    lowFrequencyStyles: typo.filter((s) => s.count < min).map((s) => ({ value: s.value as TypographyValue, count: s.count })),
    fontSizes: distribution(pick((v) => v.fontSize), min, byNumber),
    fontWeights: distribution(pick((v) => v.fontWeight), min, byNumber),
    lineHeights: distribution(pick((v) => v.lineHeight), min, compareLineHeight),
    fontFamilies: distribution(pick((v) => v.fontFamily), min, (a, b) => a.localeCompare(b)),
  }
}

function buildExact<T>(stats: ValueStat[], group: 'gradient' | 'shadow', min: number): ExactCandidates<T> {
  const entries = stats.filter((s) => s.group === group)
  return {
    items: entries.filter((s) => s.count >= min).map((s, i) => ({ id: `${group}-${pad(i + 1)}`, key: s.key, value: s.value as T, count: s.count })),
    lowFrequency: entries.filter((s) => s.count < min).map((s) => ({ key: s.key, value: s.value as T, count: s.count })),
  }
}

export function buildCandidates(stats: ValueStat[], rules: SnapRules): Candidates {
  return {
    colors: buildColors(stats, rules),
    typography: buildTypography(stats, rules),
    numeric: buildNumeric(stats, rules),
    gradients: buildExact(stats, 'gradient', rules.candidateMinCount),
    shadows: buildExact(stats, 'shadow', rules.candidateMinCount),
  }
}
```

- [ ] **Step 6: 运行测试与类型检查**

Run: `cd ~/App/ddmc-ds/tools/figma && pnpm test && pnpm typecheck`
Expected: 全部 PASS；`tsc` 无输出。

- [ ] **Step 7: 提交**

```bash
cd ~/App/ddmc-ds
git add tools/figma
git commit -m "feat(figma-tools): 取舍规则文件与格式校验；取值汇总与候选阶梯（色板聚类、数值阶梯与基数分析、文字样式、阴影与渐变）"
```

---

### Task 6: 取舍模拟

**Files:**
- Create: `tools/figma/src/snap.ts`
- Test: `tools/figma/test/snap.test.ts`

**Interfaces:**
- Consumes: `aggregate`、`buildCandidates`、`alphaWithin`（Task 5）；`typographyKey`（Task 4）；`colorKey`、`deltaEHex`、`round2`（Task 2）；`SCALE_GROUPS`（types）
- Produces:
  - `ratio(part: number, total: number): number`（保留 4 位小数；`total` 为 0 时返回 1）
  - `simulateSnap(stats: ValueStat[], candidates: Candidates, rules: SnapRules): SnapResult`
    - 每个取值一条 `SnapDecision`：与候选完全一致为 `exact`；满足规则为 `auto`；否则 `pending`
    - `coverage` 按 `SCALE_GROUPS` 顺序、只含有数据的分组；`overall` 按出现次数加权

- [ ] **Step 1: 写失败的测试 `tools/figma/test/snap.test.ts`**

```ts
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { aggregate, buildCandidates } from '../src/cluster.js'
import { parseSnapRules } from '../src/rules.js'
import { ratio, simulateSnap } from '../src/snap.js'
import type { Occurrence, TypographyValue } from '../src/types.js'
import { occ } from './helpers.js'

const rules = parseSnapRules(JSON.parse(readFileSync(new URL('../snap-rules.json', import.meta.url), 'utf8')))

const C = (hex: string, alpha: number, times: number) =>
  occ({ category: 'color', prop: 'fill', key: alpha === 1 ? hex : `${hex}@${alpha}`, value: { hex, alpha } }, times)
const S = (v: number, times: number) => occ({ category: 'spacing', prop: 'itemSpacing', key: String(v), value: v }, times)
const T = (w: number, size: number, lh: number, times: number) => {
  const value: TypographyValue = { fontFamily: 'F', fontWeight: w, fontSize: size, lineHeight: lh, letterSpacing: 0 }
  return occ({ category: 'typography', prop: 'text', key: `F|${w}|${size}|${lh}|0`, value }, times)
}
const G = (key: string, times: number) =>
  occ({ category: 'gradient', prop: 'fill', key, value: { type: 'GRADIENT_LINEAR', stops: [] } }, times)

function simulate(occurrences: Occurrence[]) {
  const stats = aggregate(occurrences)
  const result = simulateSnap(stats, buildCandidates(stats, rules), rules)
  const by = (key: string) => result.decisions.find((d) => d.key === key)!
  return { result, by }
}

describe('simulateSnap', () => {
  it('颜色：与代表色一致为 exact；色差 < 2 自动归并；否则待确认；透明度对不上时没有可比候选', () => {
    const { by } = simulate([
      ...C('#1A1A1A', 1, 10),
      ...C('#1B1B1B', 1, 1),
      ...C('#1A1A1A', 0.5, 4),
      ...C('#FF0000', 1, 1),
      ...C('#1A1A1A', 0.3, 1),
    ])
    expect(by('#1A1A1A')).toMatchObject({ outcome: 'exact', target: '#1A1A1A', distance: 0 })
    expect(by('#1B1B1B')).toMatchObject({ outcome: 'auto', target: '#1A1A1A' })
    expect(by('#1B1B1B').distance).toBeLessThan(2)
    expect(by('#1A1A1A@0.5')).toMatchObject({ outcome: 'exact' })
    expect(by('#FF0000')).toMatchObject({ outcome: 'pending', target: '#1A1A1A' })
    expect(by('#1A1A1A@0.3')).toMatchObject({ outcome: 'pending', target: null, distance: null })
  })

  it('间距：离候选档 ≤ 1px 自动归并，更远的待确认，并给出分组覆盖率', () => {
    const { by, result } = simulate([...S(12, 5), ...S(13, 1), ...S(16, 1)])
    expect(by('12')).toMatchObject({ outcome: 'exact' })
    expect(by('13')).toMatchObject({ outcome: 'auto', target: '12', distance: 1 })
    expect(by('16')).toMatchObject({ outcome: 'pending', target: '12', distance: 4 })
    expect(result.coverage.find((c) => c.group === 'spacing')).toEqual({
      group: 'spacing', total: 7, exact: 5, auto: 1, pending: 1, coverage: 0.8571,
    })
  })

  it('文字样式：只有行高相差 ≤ 1px 才自动归并；字重不同一律待确认', () => {
    const { by } = simulate([...T(400, 14, 20, 3), ...T(400, 14, 21, 1), ...T(400, 14, 22.5, 1), ...T(500, 14, 20, 1)])
    expect(by('F|400|14|20|0')).toMatchObject({ outcome: 'exact' })
    expect(by('F|400|14|21|0')).toMatchObject({ outcome: 'auto', target: 'F|400|14|20|0', distance: 1 })
    expect(by('F|400|14|22.5|0')).toMatchObject({ outcome: 'pending', target: 'F|400|14|20|0', distance: 2.5 })
    expect(by('F|500|14|20|0')).toMatchObject({ outcome: 'pending', target: null })
  })

  it('渐变：只接受与候选完全一致', () => {
    const { by } = simulate([...G('X', 3), ...G('Y', 1)])
    expect(by('X').outcome).toBe('exact')
    expect(by('Y')).toMatchObject({ outcome: 'pending', target: null })
  })

  it('总体覆盖率按出现次数加权；没有数据时为 1', () => {
    const { result } = simulate([...S(12, 3), ...S(20, 1)])
    expect(result.overall).toBe(0.75)
    expect(ratio(0, 0)).toBe(1)
  })
})
```

- [ ] **Step 2: 运行测试，确认失败**

Run: `cd ~/App/ddmc-ds/tools/figma && pnpm exec vitest run snap`
Expected: FAIL，找不到 `../src/snap.js`。

- [ ] **Step 3: 实现 `tools/figma/src/snap.ts`**

```ts
import { alphaWithin } from './cluster.js'
import { colorKey, deltaEHex, round2 } from './color.js'
import { typographyKey } from './extract/text.js'
import type { NumericRule, SnapRules } from './rules.js'
import { SCALE_GROUPS } from './types.js'
import type {
  Candidates, ColorValue, GroupCoverage, NumericScale, ScaleGroup, SnapDecision, SnapResult, TypographyValue, ValueStat,
} from './types.js'

type Verdict = Pick<SnapDecision, 'outcome' | 'target' | 'distance'>

const EXACT = (key: string): Verdict => ({ outcome: 'exact', target: key, distance: 0 })
const NONE: Verdict = { outcome: 'pending', target: null, distance: null }
const EPS = 1e-9

export function ratio(part: number, total: number): number {
  return total === 0 ? 1 : Math.round((part / total) * 10000) / 10000
}

function numericRuleFor(group: ScaleGroup, rules: SnapRules): NumericRule {
  switch (group) {
    case 'spacing':
      return rules.rules.spacing
    case 'radius':
      return rules.rules.radius
    case 'smoothing':
      return rules.rules.smoothing
    case 'blur':
      return rules.rules.blur
    case 'opacity':
      return rules.rules.opacity
    default:
      return rules.rules.size // size.width / size.height / size.strokeWeight
  }
}

function snapColor(s: ValueStat, reps: ColorValue[], repKeys: Set<string>, rules: SnapRules): Verdict {
  if (repKeys.has(s.key)) return EXACT(s.key)
  const v = s.value as ColorValue
  let best: { key: string; de: number } | null = null
  for (const r of reps) {
    if (!alphaWithin(r.alpha, v.alpha, rules.rules.color.alphaTolerance)) continue
    const de = deltaEHex(r.hex, v.hex)
    if (!best || de < best.de) best = { key: colorKey(r), de }
  }
  if (!best) return NONE
  return { outcome: best.de < rules.rules.color.max ? 'auto' : 'pending', target: best.key, distance: round2(best.de) }
}

function snapTypography(s: ValueStat, styles: TypographyValue[], styleKeys: Set<string>, rules: SnapRules): Verdict {
  if (styleKeys.has(s.key)) return EXACT(s.key)
  const v = s.value as TypographyValue
  let best: { key: string; diff: number } | null = null
  for (const c of styles) {
    // 方案 §4.4：字号、字重不自动归并——只在字族、字重、字号、字间距都相同时比较行高
    if (c.fontFamily !== v.fontFamily || c.fontWeight !== v.fontWeight || c.fontSize !== v.fontSize || c.letterSpacing !== v.letterSpacing) continue
    if (c.lineHeight === 'auto' || v.lineHeight === 'auto') continue
    const diff = Math.abs(c.lineHeight - v.lineHeight)
    if (!best || diff < best.diff) best = { key: typographyKey(c), diff }
  }
  if (!best) return NONE
  const rule = rules.rules.lineHeight
  const ok = rule.mode === 'abs' && best.diff <= rule.max + EPS
  return { outcome: ok ? 'auto' : 'pending', target: best.key, distance: round2(best.diff) }
}

function snapNumeric(s: ValueStat, scale: NumericScale | undefined, rule: NumericRule): Verdict {
  const v = s.value as number
  const steps = scale?.steps.map((x) => x.value) ?? []
  if (steps.includes(v)) return EXACT(s.key)
  if (steps.length === 0) return NONE
  let best = steps[0]
  for (const step of steps) if (Math.abs(step - v) < Math.abs(best - v)) best = step
  const diff = round2(Math.abs(best - v))
  const ok = rule.mode === 'abs' && diff <= rule.max + EPS
  return { outcome: ok ? 'auto' : 'pending', target: String(best), distance: diff }
}

export function simulateSnap(stats: ValueStat[], candidates: Candidates, rules: SnapRules): SnapResult {
  const reps = candidates.colors.clusters.map((c) => c.representative)
  const repKeys = new Set(reps.map(colorKey))
  const styles = candidates.typography.styles.map((s) => s.value)
  const styleKeys = new Set(styles.map(typographyKey))
  const gradientKeys = new Set(candidates.gradients.items.map((i) => i.key))
  const shadowKeys = new Set(candidates.shadows.items.map((i) => i.key))

  const decisions: SnapDecision[] = stats.map((s) => {
    let verdict: Verdict
    switch (s.group) {
      case 'color':
        verdict = snapColor(s, reps, repKeys, rules)
        break
      case 'typography':
        verdict = snapTypography(s, styles, styleKeys, rules)
        break
      case 'gradient':
        verdict = gradientKeys.has(s.key) ? EXACT(s.key) : NONE
        break
      case 'shadow':
        verdict = shadowKeys.has(s.key) ? EXACT(s.key) : NONE
        break
      default:
        verdict = snapNumeric(s, candidates.numeric.find((scale) => scale.group === s.group), numericRuleFor(s.group, rules))
    }
    return { group: s.group, key: s.key, count: s.count, ...verdict }
  })

  const coverage: GroupCoverage[] = []
  for (const group of SCALE_GROUPS) {
    const list = decisions.filter((d) => d.group === group)
    if (list.length === 0) continue
    const sum = (outcome: SnapDecision['outcome']): number =>
      list.filter((d) => d.outcome === outcome).reduce((total, d) => total + d.count, 0)
    const exact = sum('exact')
    const auto = sum('auto')
    const pending = sum('pending')
    const total = exact + auto + pending
    coverage.push({ group, total, exact, auto, pending, coverage: ratio(exact + auto, total) })
  }
  const total = coverage.reduce((sum, c) => sum + c.total, 0)
  const covered = coverage.reduce((sum, c) => sum + c.exact + c.auto, 0)
  return { decisions, coverage, overall: ratio(covered, total) }
}
```

- [ ] **Step 4: 运行测试与类型检查**

Run: `cd ~/App/ddmc-ds/tools/figma && pnpm test && pnpm typecheck`
Expected: 全部 PASS；`tsc` 无输出。

- [ ] **Step 5: 提交**

```bash
cd ~/App/ddmc-ds
git add tools/figma
git commit -m "feat(figma-tools): 取舍模拟——按规则判定完全一致、自动归并、待确认，并统计各分组与总体候选覆盖率"
```

---

### Task 7: 结构指纹、候选组件与库组件使用率

**Files:**
- Create: `tools/figma/src/fingerprint.ts`
- Test: `tools/figma/test/fingerprint.test.ts`

**Interfaces:**
- Consumes: `walk`（Task 3）、`round2`（Task 2）
- Produces:
  - `interface Signature { sig: string; nodes: number }`
  - `instanceIdentity(node: FigmaNode, tree: SourceTree): string`（组件集 key → 组件 key → componentId）
  - `makeSigner(tree: SourceTree): (node: FigmaNode) => Signature | null`
  - `hashSig(sig: string): string`（sha1 前 12 位）
  - `analyzeStructures(trees: SourceTree[], opts: { minOccurrences: number; minNodes: number }): StructureReport`
    - `candidates`：页面（`role: 'pages'`）里不属于实例、不属于组件定义、也不是整屏的 FRAME / GROUP，签名一致且出现 ≥ `minOccurrences` 次；去掉总是一对一出现在另一个候选内部的结构
    - `detached`：与库（`role: 'library'`）中某个 COMPONENT 签名一致的页面结构（不论次数）
    - `libraryUsage`：库组件（按组件集聚合）在页面中的最外层实例数，库里有但页面没用的记 0

签名规则：容器 = `F` + 布局方向首字母（N/H/V/G）+ 子节点签名序列；文字 = `T(字号/字重)`；组件实例 = `I(组件身份)`，不展开；图形 = 有可见图片填充时 `IMG`，否则 `S`；隐藏节点不参与。文案、尺寸、颜色都不参与签名。

- [ ] **Step 1: 写失败的测试 `tools/figma/test/fingerprint.test.ts`**

```ts
import { describe, expect, it } from 'vitest'
import { analyzeStructures, hashSig, makeSigner } from '../src/fingerprint.js'
import type { FigmaNode } from '../src/types.js'
import { n, tree } from './helpers.js'

const text = (id: string, fontSize: number, fontWeight: number) => n('TEXT', id, { style: { fontSize, fontWeight } })

const card = (id: string, name: string): FigmaNode =>
  n('FRAME', `${id}:0`, {
    name,
    layoutMode: 'VERTICAL',
    absoluteBoundingBox: { x: 0, y: 0, width: 165, height: 240 },
    children: [
      n('RECTANGLE', `${id}:1`, { fills: [{ type: 'IMAGE' }] }),
      text(`${id}:2`, 14, 500),
      n('FRAME', `${id}:3`, { name: '价格行', layoutMode: 'HORIZONTAL', children: [text(`${id}:4`, 16, 600), text(`${id}:5`, 12, 400)] }),
    ],
  })

const library = tree(
  [
    n('COMPONENT_SET', '10:1', {
      name: 'Tag',
      children: [
        n('COMPONENT', '10:2', {
          name: 'Size=Small',
          layoutMode: 'HORIZONTAL',
          children: [text('10:3', 12, 400), n('RECTANGLE', '10:4'), text('10:5', 12, 400)],
        }),
      ],
    }),
  ],
  {
    role: 'library',
    fileKey: 'LIB',
    pageName: '组件',
    components: { '10:2': { key: 'K-TAG-S', name: 'Size=Small', componentSetId: '10:1' } },
    componentSets: { '10:1': { key: 'KS-TAG', name: 'Tag' } },
  },
)

const pages = tree(
  [
    n('FRAME', '1:1', {
      name: '屏一',
      children: [
        card('2', '商品卡'),
        card('3', '商品卡'),
        card('4', '卡片'),
        n('FRAME', '5:0', { name: '标签', layoutMode: 'HORIZONTAL', children: [text('5:1', 12, 400), n('RECTANGLE', '5:2'), text('5:3', 12, 400)] }),
        n('INSTANCE', '6:0', { componentId: '50:1', children: [n('INSTANCE', '6:1', { componentId: '50:2' })] }),
        n('INSTANCE', '7:0', { componentId: '50:1' }),
        n('FRAME', '8:0', { visible: false, children: [card('9', '隐藏卡')] }),
      ],
    }),
  ],
  {
    components: {
      '50:1': { key: 'K-TAG-S', name: 'Size=Small', componentSetId: '50:9' },
      '50:2': { key: 'K-ICON', name: 'Icon' },
    },
    componentSets: { '50:9': { key: 'KS-TAG', name: 'Tag' } },
  },
)

describe('makeSigner', () => {
  it('忽略文案与尺寸，区分布局方向、文字字号字重、图片、组件身份', () => {
    const sign = makeSigner(pages)
    expect(sign(card('2', 'x'))?.sig).toBe('FV[IMG,T(14/500),FH[T(16/600),T(12/400)]]')
    expect(sign(card('2', 'x'))?.nodes).toBe(6)
    expect(sign(n('INSTANCE', '1:9', { componentId: '50:1' }))?.sig).toBe('I(KS-TAG)')
    expect(sign(n('TEXT', '1:8', { visible: false }))).toBeNull()
    expect(hashSig('abc')).toMatch(/^[0-9a-f]{12}$/)
  })
})

describe('analyzeStructures', () => {
  const report = analyzeStructures([library, pages], { minOccurrences: 3, minNodes: 3 })

  it('出现 ≥ 3 次的结构成为候选；总是作为卡片一部分出现的「价格行」被去掉', () => {
    expect(report.candidates).toHaveLength(1)
    const [g] = report.candidates
    expect(g).toMatchObject({
      count: 3,
      nodeCount: 6,
      frames: 1,
      pages: ['页面甲'],
      detachedFrom: null,
      names: [{ name: '商品卡', count: 2 }, { name: '卡片', count: 1 }],
    })
    expect(g.id).toBe(`component.${g.hash}`)
    expect(g.samples[0]).toMatchObject({ nodeId: '2:0', frameName: '屏一', width: 165, height: 240 })
  })

  it('与库组件结构一致的页面结构标为疑似拆散的实例', () => {
    expect(report.detached.map((d) => [d.detachedFrom, d.count, d.samples[0].nodeId])).toEqual([['Tag / Size=Small', 1, '5:0']])
  })

  it('库组件使用率按组件集聚合，只统计最外层实例；隐藏节点不计', () => {
    expect(report.libraryUsage).toEqual([{ key: 'KS-TAG', name: 'Tag', instances: 2, inLibrary: true }])
  })
})
```

- [ ] **Step 2: 运行测试，确认失败**

Run: `cd ~/App/ddmc-ds/tools/figma && pnpm exec vitest run fingerprint`
Expected: FAIL，找不到 `../src/fingerprint.js`。

- [ ] **Step 3: 实现 `tools/figma/src/fingerprint.ts`**

```ts
import { createHash } from 'node:crypto'
import { round2 } from './color.js'
import { walk } from './walk.js'
import type { FigmaNode, LibraryUsage, SourceRef, SourceTree, StructureGroup, StructureReport } from './types.js'

const SHAPES = new Set(['RECTANGLE', 'ELLIPSE', 'VECTOR', 'BOOLEAN_OPERATION', 'STAR', 'LINE', 'REGULAR_POLYGON'])
const CANDIDATE_TYPES = new Set(['FRAME', 'GROUP'])

export interface Signature {
  sig: string
  nodes: number
}

/** 实例指向的组件身份：优先用组件集的 key，同一组件集的不同变体视为同一个组件 */
export function instanceIdentity(node: FigmaNode, tree: SourceTree): string {
  const meta = node.componentId ? tree.components[node.componentId] : undefined
  const set = meta?.componentSetId ? tree.componentSets[meta.componentSetId] : undefined
  return set?.key ?? meta?.key ?? node.componentId ?? '?'
}

/** 结构签名：容器看布局方向与子节点序列，文字看字号字重，实例看组件身份，图形区分是否图片；文案、尺寸、颜色不参与 */
export function makeSigner(tree: SourceTree): (node: FigmaNode) => Signature | null {
  const memo = new Map<FigmaNode, Signature | null>()
  const sign = (node: FigmaNode): Signature | null => {
    const hit = memo.get(node)
    if (hit !== undefined) return hit
    let result: Signature | null
    if (node.visible === false) result = null
    else if (node.type === 'INSTANCE') result = { sig: `I(${instanceIdentity(node, tree)})`, nodes: 1 }
    else if (node.type === 'TEXT') result = { sig: `T(${Math.round(node.style?.fontSize ?? 0)}/${node.style?.fontWeight ?? 400})`, nodes: 1 }
    else if (SHAPES.has(node.type))
      result = { sig: node.fills?.some((p) => p.type === 'IMAGE' && p.visible !== false) ? 'IMG' : 'S', nodes: 1 }
    else {
      const parts: string[] = []
      let nodes = 1
      for (const child of node.children ?? []) {
        const r = sign(child)
        if (r) {
          parts.push(r.sig)
          nodes += r.nodes
        }
      }
      result = { sig: `F${(node.layoutMode ?? 'NONE').charAt(0)}[${parts.join(',')}]`, nodes }
    }
    memo.set(node, result)
    return result
  }
  return sign
}

export function hashSig(sig: string): string {
  return createHash('sha1').update(sig).digest('hex').slice(0, 12)
}

function componentName(node: FigmaNode, tree: SourceTree): string {
  const meta = tree.components[node.id]
  const set = meta?.componentSetId ? tree.componentSets[meta.componentSetId] : undefined
  return set ? `${set.name} / ${node.name}` : node.name
}

function topNames(names: string[], limit = 5): { name: string; count: number }[] {
  const m = new Map<string, number>()
  for (const name of names) m.set(name, (m.get(name) ?? 0) + 1)
  return [...m.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, limit)
}

interface Hit {
  hash: string
  sig: Signature
  node: FigmaNode
  ref: SourceRef
  width: number
  height: number
  /** 祖先中候选结构的签名哈希 */
  ancestors: string[]
}

export function analyzeStructures(trees: SourceTree[], opts: { minOccurrences: number; minNodes: number }): StructureReport {
  // 1. 库组件的签名 → 组件名
  const componentByHash = new Map<string, string>()
  for (const tree of trees) {
    if (tree.role !== 'library') continue
    const sign = makeSigner(tree)
    walk(tree, (node) => {
      if (node.type !== 'COMPONENT') return
      const s = sign(node)
      if (!s || s.nodes < opts.minNodes) return
      const hash = hashSig(s.sig)
      if (!componentByHash.has(hash)) componentByHash.set(hash, componentName(node, tree))
    })
  }

  // 2. 页面里不属于实例、不属于组件定义、也不是整屏的 FRAME / GROUP
  const hits: Hit[] = []
  for (const tree of trees) {
    if (tree.role !== 'pages') continue
    const sign = makeSigner(tree)
    const visit = (node: FigmaNode, frame: FigmaNode | null, inInstance: boolean, inComponent: boolean, ancestors: string[]): void => {
      if (node.visible === false) return
      const isScreen = frame === null && node.type !== 'SECTION'
      const currentFrame = frame ?? (node.type === 'SECTION' ? null : node)
      const nowInInstance = inInstance || node.type === 'INSTANCE'
      const nowInComponent = inComponent || node.type === 'COMPONENT' || node.type === 'COMPONENT_SET'
      let next = ancestors
      if (!nowInInstance && !nowInComponent && !isScreen && CANDIDATE_TYPES.has(node.type)) {
        const s = sign(node)
        if (s && s.nodes >= opts.minNodes) {
          const hash = hashSig(s.sig)
          const box = node.absoluteBoundingBox
          hits.push({
            hash,
            sig: s,
            node,
            ref: {
              fileKey: tree.fileKey,
              pageName: tree.pageName,
              frameId: currentFrame?.id ?? null,
              frameName: currentFrame?.name ?? null,
              nodeId: node.id,
              nodeName: node.name,
            },
            width: round2(box?.width ?? 0),
            height: round2(box?.height ?? 0),
            ancestors,
          })
          next = [...ancestors, hash]
        }
      }
      for (const child of node.children ?? []) visit(child, currentFrame, nowInInstance, nowInComponent, next)
    }
    for (const root of tree.roots) visit(root, null, false, false, [])
  }

  // 3. 按签名分组
  const byHash = new Map<string, Hit[]>()
  for (const h of hits) {
    const list = byHash.get(h.hash)
    if (list) list.push(h)
    else byHash.set(h.hash, [h])
  }
  const toGroup = (hash: string, list: Hit[]): StructureGroup => ({
    id: `component.${hash}`,
    hash,
    signature: list[0].sig.sig,
    count: list.length,
    nodeCount: list[0].sig.nodes,
    frames: new Set(list.map((h) => h.ref.frameId)).size,
    pages: [...new Set(list.map((h) => h.ref.pageName))],
    names: topNames(list.map((h) => h.node.name)),
    samples: list.slice(0, 5).map((h) => ({ ...h.ref, width: h.width, height: h.height })),
    detachedFrom: componentByHash.get(hash) ?? null,
  })

  // 4. 去掉「每次都一对一地出现在另一个候选内部」的结构（它只是那个候选的一部分）
  const counts = new Map([...byHash].map(([hash, list]) => [hash, list.length]))
  const isRedundant = (hash: string, list: Hit[]): boolean => {
    // 所有出现位置共同的祖先候选（list 至少有一项）
    let common = new Set(list[0].ancestors)
    for (const h of list.slice(1)) {
      const own = new Set(h.ancestors)
      common = new Set([...common].filter((x) => own.has(x)))
      if (common.size === 0) return false
    }
    return [...common].some((other) => other !== hash && counts.get(other) === list.length)
  }
  const byCount = (a: StructureGroup, b: StructureGroup): number =>
    b.count - a.count || b.nodeCount - a.nodeCount || a.hash.localeCompare(b.hash)
  const candidates = [...byHash]
    .filter(([hash, list]) => list.length >= opts.minOccurrences && !isRedundant(hash, list))
    .map(([hash, list]) => toGroup(hash, list))
    .sort(byCount)
  const detached = [...byHash]
    .filter(([hash]) => componentByHash.has(hash))
    .map(([hash, list]) => toGroup(hash, list))
    .sort(byCount)

  // 5. 库组件使用率：按组件集聚合，只统计最外层实例
  const usage = new Map<string, LibraryUsage>()
  const ensure = (key: string, name: string, inLibrary: boolean): LibraryUsage => {
    let u = usage.get(key)
    if (!u) {
      u = { key, name, instances: 0, inLibrary }
      usage.set(key, u)
    } else if (inLibrary) u.inLibrary = true
    return u
  }
  for (const tree of trees) {
    if (tree.role !== 'library') continue
    walk(tree, (node) => {
      if (node.type === 'COMPONENT_SET') {
        const meta = tree.componentSets[node.id]
        if (meta) ensure(meta.key, meta.name, true)
      } else if (node.type === 'COMPONENT') {
        const meta = tree.components[node.id]
        if (meta && !meta.componentSetId) ensure(meta.key, meta.name, true)
      }
    })
  }
  for (const tree of trees) {
    if (tree.role !== 'pages') continue
    walk(tree, (node, ctx) => {
      if (node.type !== 'INSTANCE' || ctx.instanceDepth !== 1 || ctx.inComponent) return
      const meta = node.componentId ? tree.components[node.componentId] : undefined
      const set = meta?.componentSetId ? tree.componentSets[meta.componentSetId] : undefined
      const key = set?.key ?? meta?.key
      if (!key) return
      ensure(key, set?.name ?? meta?.name ?? '?', false).instances++
    })
  }
  const libraryUsage = [...usage.values()].sort((a, b) => b.instances - a.instances || a.name.localeCompare(b.name))

  return { candidates, detached, libraryUsage }
}
```

- [ ] **Step 4: 运行测试与类型检查**

Run: `cd ~/App/ddmc-ds/tools/figma && pnpm test && pnpm typecheck`
Expected: 全部 PASS；`tsc` 无输出。

- [ ] **Step 5: 提交**

```bash
cd ~/App/ddmc-ds
git add tools/figma
git commit -m "feat(figma-tools): 结构指纹——候选组件识别（去掉一对一嵌套的部分结构）、疑似拆散实例、库组件使用率"
```

---

### Task 8: 普查配置、Figma 接口客户端与抓取

**Files:**
- Create: `tools/figma/census.config.json`
- Create: `tools/figma/src/paths.ts`、`tools/figma/src/config.ts`、`tools/figma/src/client.ts`、`tools/figma/src/fetch-sources.ts`
- Test: `tools/figma/test/config.test.ts`、`tools/figma/test/client.test.ts`、`tools/figma/test/fetch-sources.test.ts`

**Interfaces:**
- Consumes: `types.ts`
- Produces:
  - `paths.ts`：`TOOL_ROOT`（`tools/figma/`）、`REPO_ROOT`（仓库根目录）
  - `config.ts`：`censusConfigSchema`、`type CensusConfig`、`type CensusSource`、`parseCensusConfig(data, source?)`、`loadCensusConfig(path)`、`loadToken(root: string, env?: NodeJS.ProcessEnv): string`
  - `client.ts`：`class FigmaClient`（`getFileMeta(fileKey)`、`getNodes(fileKey, version, ids, depth?)`、`getImageUrls(fileKey, ids, scale)`、`download(url, dest)`、`requestCount`）、`class RateLimitError`、`interface FileMeta`、`interface NodesResponse`、`interface FigmaClientOptions`
  - `fetch-sources.ts`：`type FigmaReader`、`interface PageChoice`、`interface SourceInfo`、`selectPages(pages, source)`、`describeSource(client, source)`、`fetchSource(client, source, { batchSize, log? }): Promise<{ info: SourceInfo; trees: SourceTree[] }>`
- 缓存布局（`tools/figma/.cache/`）：`<fileKey>/meta.json`（每次联网运行都会刷新）；`<fileKey>/<version>/nodes-<sha1 前 16 位>.json`

- [ ] **Step 1: 普查配置 `tools/figma/census.config.json`**

```json
{
  "sources": [
    { "fileKey": "An7YbG0EWIpL2ha3r1Wd0B", "label": "组件库", "role": "library", "pages": "all", "excludePages": [] },
    { "fileKey": "AJikPirZmrpaP59L6Gqhnn", "label": "UI-Kits · App全链路页面", "role": "pages", "pages": ["25699:12512"] },
    { "fileKey": "AJikPirZmrpaP59L6Gqhnn", "label": "UI-Kits · 其余页面", "role": "library", "pages": "all", "excludePages": ["App全链路页面"] }
  ],
  "batchSize": 8,
  "minIntervalMs": 6500,
  "imageScale": 1,
  "maxImages": 60,
  "structure": { "minOccurrences": 3, "minNodes": 3 }
}
```

`role: "pages"` 的来源参与候选组件识别；`role: "library"` 的来源提供组件定义（用于识别拆散的实例、统计使用率）。两者都参与取值普查。

- [ ] **Step 2: 写失败的测试**

`tools/figma/test/config.test.ts`：

```ts
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { loadCensusConfig, loadToken, parseCensusConfig } from '../src/config.js'

describe('普查配置', () => {
  it('仓库里的配置覆盖组件库文件与全链路页面', () => {
    const cfg = loadCensusConfig(fileURLToPath(new URL('../census.config.json', import.meta.url)))
    expect(cfg.sources.map((s) => [s.fileKey, s.role, s.pages])).toContainEqual(['AJikPirZmrpaP59L6Gqhnn', 'pages', ['25699:12512']])
    expect(cfg.sources.some((s) => s.fileKey === 'An7YbG0EWIpL2ha3r1Wd0B' && s.role === 'library')).toBe(true)
  })
  it('补齐默认值', () => {
    const cfg = parseCensusConfig({ sources: [{ fileKey: 'F', label: '文件', role: 'pages', pages: 'all' }] })
    expect(cfg).toMatchObject({ batchSize: 8, minIntervalMs: 6500, imageScale: 1, maxImages: 60, structure: { minOccurrences: 3, minNodes: 3 } })
    expect(cfg.sources[0].excludePages).toEqual([])
  })
  it('格式错误时报错', () => {
    expect(() => parseCensusConfig({ sources: [] })).toThrow('普查配置格式错误')
  })
})

describe('loadToken', () => {
  const dir = () => mkdtempSync(join(tmpdir(), 'token-'))
  it('优先读环境变量', () => {
    expect(loadToken(dir(), { FIGMA_TOKEN: ' figd_env ' })).toBe('figd_env')
  })
  it('其次读 .env.local，支持引号', () => {
    const root = dir()
    writeFileSync(join(root, '.env.local'), '# 注释\nOTHER=1\nFIGMA_TOKEN="figd_file"\n')
    expect(loadToken(root, {})).toBe('figd_file')
  })
  it('都没有时给出中文提示', () => {
    expect(() => loadToken(dir(), {})).toThrow('未找到 FIGMA_TOKEN')
  })
})
```

`tools/figma/test/client.test.ts`：

```ts
import { existsSync, mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { FigmaClient, RateLimitError, type FigmaClientOptions } from '../src/client.js'

type Reply = Response | ((url: string) => Response)
const json = (body: unknown, init: ResponseInit = {}) => new Response(JSON.stringify(body), { status: 200, ...init })

function setup(replies: Reply[], extra: Partial<FigmaClientOptions> = {}) {
  const calls: { url: string; token: string | null }[] = []
  const sleeps: number[] = []
  let t = 0
  const queue = [...replies]
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input)
    calls.push({ url, token: new Headers(init?.headers).get('x-figma-token') })
    const next = queue.shift()
    if (!next) throw new Error(`意外的请求：${url}`)
    return typeof next === 'function' ? next(url) : next
  }) as typeof fetch
  const cacheDir = mkdtempSync(join(tmpdir(), 'figma-cache-'))
  const client = new FigmaClient({
    token: 'TOKEN',
    cacheDir,
    minIntervalMs: 1000,
    fetchImpl,
    sleep: async (ms) => {
      sleeps.push(ms)
      t += ms
    },
    now: () => t,
    ...extra,
  })
  return { client, calls, sleeps, cacheDir }
}

const META = { name: '文件', version: '42', lastModified: '2026-09-24', document: { children: [{ id: '0:1', name: '页面甲', type: 'CANVAS' }] } }
const NODES = { nodes: { '1:2': { document: { id: '1:2', name: '屏', type: 'FRAME' } } } }

describe('FigmaClient', () => {
  it('节点请求带令牌、结果缓存，第二次不再请求', async () => {
    const { client, calls } = setup([json(NODES)])
    await client.getNodes('F', '42', ['1:2'])
    const again = await client.getNodes('F', '42', ['1:2'])
    expect(again.nodes['1:2']?.document.name).toBe('屏')
    expect(calls).toHaveLength(1)
    expect(calls[0].url).toBe('https://api.figma.com/v1/files/F/nodes?ids=1%3A2')
    expect(calls[0].token).toBe('TOKEN')
    expect(client.requestCount).toBe(1)
  })

  it('两次请求之间按最小间隔等待；文件信息写入缓存供离线使用', async () => {
    const { client, sleeps, cacheDir } = setup([json(META), json(META)])
    await client.getFileMeta('F')
    const meta = await client.getFileMeta('F')
    expect(sleeps).toEqual([1000])
    expect(meta).toEqual({ name: '文件', version: '42', lastModified: '2026-09-24', pages: [{ id: '0:1', name: '页面甲' }] })
    const offline = new FigmaClient({ token: null, cacheDir, offline: true })
    expect((await offline.getFileMeta('F')).version).toBe('42')
  })

  it('429 时按 Retry-After 等待后重试', async () => {
    const { client, sleeps } = setup([new Response('', { status: 429, headers: { 'retry-after': '2' } }), json(META)])
    await client.getFileMeta('F')
    expect(sleeps).toEqual([2000])
  })

  it('低级别席位（rate-limit-type: low）立即停止并提示换令牌', async () => {
    const { client } = setup([new Response('', { status: 429, headers: { 'retry-after': '100', 'x-figma-rate-limit-type': 'low' } })])
    await expect(client.getFileMeta('F')).rejects.toThrow('Dev 或 Full')
  })

  it('需要等待太久时停止', async () => {
    const { client } = setup([new Response('', { status: 429, headers: { 'retry-after': '3600', 'x-figma-rate-limit-type': 'high' } })])
    const err = await client.getFileMeta('F').catch((e: unknown) => e)
    expect(err).toBeInstanceOf(RateLimitError)
    expect((err as RateLimitError).retryAfter).toBe(3600)
  })

  it('5xx 退避重试；403 与接口错误直接报错', async () => {
    const a = setup([new Response('', { status: 500 }), json(META)])
    await a.client.getFileMeta('F')
    expect(a.sleeps).toEqual([1000])
    await expect(setup([new Response('', { status: 403 })]).client.getFileMeta('F')).rejects.toThrow('403')
    await expect(setup([json({ err: '坏了', nodes: {} })]).client.getNodes('F', '42', ['1:2'])).rejects.toThrow('Figma 返回错误')
  })

  it('离线模式缺缓存时报错', async () => {
    const { cacheDir } = setup([])
    const offline = new FigmaClient({ token: null, cacheDir, offline: true })
    await expect(offline.getNodes('F', '42', ['1:2'])).rejects.toThrow('离线模式')
  })

  it('下载截图不附带令牌', async () => {
    const { client, calls, cacheDir } = setup([new Response(new Uint8Array([137, 80, 78, 71]))])
    const dest = join(cacheDir, 'img', 'a.png')
    await client.download('https://s3.example/a.png', dest)
    expect(calls[0].token).toBeNull()
    expect(existsSync(dest)).toBe(true)
    expect(readFileSync(dest)).toHaveLength(4)
  })
})
```

`tools/figma/test/fetch-sources.test.ts`：

```ts
import { describe, expect, it } from 'vitest'
import type { NodesResponse } from '../src/client.js'
import type { CensusSource } from '../src/config.js'
import { fetchSource, selectPages, type FigmaReader } from '../src/fetch-sources.js'
import { n } from './helpers.js'

const source = (extra: Partial<CensusSource> = {}): CensusSource => ({
  fileKey: 'F',
  label: '来源',
  role: 'pages',
  pages: 'all',
  excludePages: [],
  ...extra,
})

describe('selectPages', () => {
  const pages = [{ id: '0:1', name: '页面甲' }, { id: '0:2', name: '归档-旧版' }]
  it('all 时按名字排除', () => {
    expect(selectPages(pages, source({ excludePages: ['归档'] })).map((p) => p.selected)).toEqual([true, false])
  })
  it('指定页面 id；不存在时报错', () => {
    expect(selectPages(pages, source({ pages: ['0:2'] })).map((p) => p.selected)).toEqual([false, true])
    expect(() => selectPages(pages, source({ pages: ['9:9'] }))).toThrow('不存在')
  })
})

describe('fetchSource', () => {
  it('先取页面的顶层节点，再按批次取完整节点树；跳过隐藏和取不到的节点，合并组件信息', async () => {
    const calls: { ids: string[]; depth?: number }[] = []
    const logs: string[] = []
    const reader: FigmaReader = {
      getFileMeta: async () => ({
        name: '文件',
        version: 'v1',
        lastModified: 'x',
        pages: [{ id: '0:1', name: '页面甲' }, { id: '0:2', name: '归档' }],
      }),
      getNodes: async (_fileKey, _version, ids, depth) => {
        calls.push({ ids, depth })
        if (depth === 1) {
          const page = n('CANVAS', '0:1', { children: [n('FRAME', 'A'), n('FRAME', 'B', { visible: false }), n('FRAME', 'C'), n('FRAME', 'D')] })
          return { nodes: { '0:1': { document: page } } }
        }
        const nodes: NodesResponse['nodes'] = {}
        for (const id of ids) nodes[id] = id === 'D' ? null : { document: n('FRAME', id), components: { [`c-${id}`]: { key: `K-${id}`, name: id } } }
        return { nodes }
      },
    }
    const { info, trees } = await fetchSource(reader, source({ excludePages: ['归档'] }), { batchSize: 2, log: (m) => logs.push(m) })
    expect(calls).toEqual([{ ids: ['0:1'], depth: 1 }, { ids: ['A', 'C'], depth: undefined }, { ids: ['D'], depth: undefined }])
    expect(info).toMatchObject({ fileName: '文件', version: 'v1', role: 'pages' })
    expect(trees).toHaveLength(1)
    expect(trees[0].roots.map((r) => r.id)).toEqual(['A', 'C'])
    expect(Object.keys(trees[0].components)).toEqual(['c-A', 'c-C'])
    expect(logs.some((m) => m.includes('跳过') && m.includes('D'))).toBe(true)
  })
})
```

- [ ] **Step 3: 运行测试，确认失败**

Run: `cd ~/App/ddmc-ds/tools/figma && pnpm exec vitest run config client fetch-sources`
Expected: FAIL，找不到 `../src/config.js`、`../src/client.js`、`../src/fetch-sources.js`。

- [ ] **Step 4: 实现 `tools/figma/src/paths.ts` 与 `tools/figma/src/config.ts`**

`tools/figma/src/paths.ts`：

```ts
import { fileURLToPath } from 'node:url'

/** tools/figma/ */
export const TOOL_ROOT = fileURLToPath(new URL('../', import.meta.url))
/** 仓库根目录 */
export const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
```

`tools/figma/src/config.ts`：

```ts
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { z } from 'zod'

const sourceSchema = z.object({
  fileKey: z.string().min(1),
  label: z.string().min(1),
  role: z.enum(['library', 'pages']),
  /** 'all' 或页面节点 id 列表 */
  pages: z.union([z.literal('all'), z.array(z.string().min(1)).min(1)]),
  /** pages 为 'all' 时，页面名包含这些文字的跳过 */
  excludePages: z.array(z.string()).default([]),
})

export const censusConfigSchema = z.object({
  sources: z.array(sourceSchema).min(1),
  batchSize: z.number().int().min(1).max(50).default(8),
  minIntervalMs: z.number().int().min(0).default(6500),
  imageScale: z.number().min(0.01).max(4).default(1),
  maxImages: z.number().int().min(0).default(60),
  structure: z
    .object({
      minOccurrences: z.number().int().min(2).default(3),
      minNodes: z.number().int().min(2).default(3),
    })
    .default({ minOccurrences: 3, minNodes: 3 }),
})

export type CensusConfig = z.infer<typeof censusConfigSchema>
export type CensusSource = CensusConfig['sources'][number]

export function parseCensusConfig(data: unknown, source = '普查配置'): CensusConfig {
  const parsed = censusConfigSchema.safeParse(data)
  if (!parsed.success) throw new Error(`普查配置格式错误：${source}\n${z.prettifyError(parsed.error)}`)
  return parsed.data
}

export function loadCensusConfig(path: string): CensusConfig {
  return parseCensusConfig(JSON.parse(readFileSync(path, 'utf8')), path)
}

const TOKEN_HINT =
  '未找到 FIGMA_TOKEN。请在仓库根目录新建 .env.local，写入一行 FIGMA_TOKEN=你的个人访问令牌（需 Dev 或 Full 席位账号生成；该文件已被 git 忽略）。'

/** 读取令牌：优先环境变量 FIGMA_TOKEN，其次仓库根目录的 .env.local。令牌不打印、不写日志。 */
export function loadToken(root: string, env: NodeJS.ProcessEnv = process.env): string {
  const fromEnv = env.FIGMA_TOKEN?.trim()
  if (fromEnv) return fromEnv
  const file = join(root, '.env.local')
  if (existsSync(file)) {
    for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = /^\s*FIGMA_TOKEN\s*=\s*(.*?)\s*$/.exec(line)
      if (!m) continue
      const value = m[1].replace(/^(['"])(.*)\1$/, '$2').trim()
      if (value) return value
    }
  }
  throw new Error(TOKEN_HINT)
}
```

- [ ] **Step 5: 实现 `tools/figma/src/client.ts`**

```ts
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { ComponentMeta, ComponentSetMeta, FigmaNode } from './types.js'

const API = 'https://api.figma.com'

export interface FileMeta {
  name: string
  version: string
  lastModified: string
  pages: { id: string; name: string }[]
}

export interface NodesResponse {
  name?: string
  nodes: Record<
    string,
    { document: FigmaNode; components?: Record<string, ComponentMeta>; componentSets?: Record<string, ComponentSetMeta> } | null
  >
}

export class RateLimitError extends Error {
  readonly retryAfter: number
  readonly planTier: string | null
  readonly limitType: string | null
  constructor(message: string, info: { retryAfter: number; planTier: string | null; limitType: string | null }) {
    super(message)
    this.name = 'RateLimitError'
    this.retryAfter = info.retryAfter
    this.planTier = info.planTier
    this.limitType = info.limitType
  }
}

export interface FigmaClientOptions {
  /** 离线模式可以为 null */
  token: string | null
  cacheDir: string
  offline?: boolean
  /** 两次接口请求的最小间隔，默认 6500ms（约 9 次/分钟，低于 Starter 席位的 10 次/分钟） */
  minIntervalMs?: number
  maxRetries?: number
  /** Retry-After 超过这个秒数就停止，默认 600 */
  maxRetryAfterSec?: number
  fetchImpl?: typeof fetch
  sleep?: (ms: number) => Promise<void>
  now?: () => number
  log?: (message: string) => void
}

export class FigmaClient {
  requestCount = 0
  private lastRequestAt = Number.NEGATIVE_INFINITY
  private readonly token: string | null
  private readonly cacheDir: string
  private readonly offline: boolean
  private readonly minIntervalMs: number
  private readonly maxRetries: number
  private readonly maxRetryAfterSec: number
  private readonly fetchImpl: typeof fetch
  private readonly sleep: (ms: number) => Promise<void>
  private readonly now: () => number
  private readonly log: (message: string) => void

  constructor(opts: FigmaClientOptions) {
    this.token = opts.token
    this.cacheDir = opts.cacheDir
    this.offline = opts.offline ?? false
    this.minIntervalMs = opts.minIntervalMs ?? 6500
    this.maxRetries = opts.maxRetries ?? 5
    this.maxRetryAfterSec = opts.maxRetryAfterSec ?? 600
    this.fetchImpl = opts.fetchImpl ?? ((input, init) => fetch(input, init))
    this.sleep = opts.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)))
    this.now = opts.now ?? (() => Date.now())
    this.log = opts.log ?? (() => {})
  }

  /** 文件名、版本与页面列表（depth=1）。联网时每次都请求并刷新缓存；离线时读缓存。 */
  async getFileMeta(fileKey: string): Promise<FileMeta> {
    const file = join(this.cacheDir, fileKey, 'meta.json')
    if (this.offline) {
      if (!existsSync(file)) throw new Error(`离线模式下缺少文件信息缓存：${fileKey}/meta.json。请先联网运行一次 pnpm census run。`)
      return JSON.parse(readFileSync(file, 'utf8')) as FileMeta
    }
    const raw = await this.api<{
      name: string
      version: string
      lastModified: string
      document: { children?: { id: string; name: string }[] }
    }>(`/v1/files/${fileKey}?depth=1`, null)
    const meta: FileMeta = {
      name: raw.name,
      version: raw.version,
      lastModified: raw.lastModified,
      pages: (raw.document.children ?? []).map((p) => ({ id: p.id, name: p.name })),
    }
    this.writeCache(file, meta)
    return meta
  }

  async getNodes(fileKey: string, version: string, ids: string[], depth?: number): Promise<NodesResponse> {
    const params = new URLSearchParams({ ids: ids.join(',') })
    if (depth !== undefined) params.set('depth', String(depth))
    const digest = createHash('sha1').update(`${ids.join(',')}|${depth ?? ''}`).digest('hex').slice(0, 16)
    const safeVersion = version.replace(/[^\w.-]/g, '_')
    return this.api<NodesResponse>(`/v1/files/${fileKey}/nodes?${params}`, join(fileKey, safeVersion, `nodes-${digest}.json`))
  }

  async getImageUrls(fileKey: string, ids: string[], scale: number): Promise<Record<string, string | null>> {
    const params = new URLSearchParams({ ids: ids.join(','), scale: String(scale), format: 'png' })
    const res = await this.api<{ images?: Record<string, string | null> }>(`/v1/images/${fileKey}?${params}`, null)
    return res.images ?? {}
  }

  /** 下载截图：地址在 Figma 的存储上，不附带令牌 */
  async download(url: string, dest: string): Promise<void> {
    if (this.offline) throw new Error('离线模式不能下载截图')
    const res = await this.fetchImpl(url)
    if (!res.ok) throw new Error(`截图下载失败：HTTP ${res.status}`)
    mkdirSync(dirname(dest), { recursive: true })
    writeFileSync(dest, Buffer.from(await res.arrayBuffer()))
  }

  private writeCache(file: string, data: unknown): void {
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, JSON.stringify(data))
  }

  private async api<T>(path: string, cacheKey: string | null): Promise<T> {
    const file = cacheKey ? join(this.cacheDir, cacheKey) : null
    if (file && existsSync(file)) return JSON.parse(readFileSync(file, 'utf8')) as T
    if (this.offline) throw new Error(`离线模式下缺少缓存：${cacheKey ?? path}。请先联网运行一次 pnpm census run。`)
    const data = await this.request<T>(`${API}${path}`)
    if (file) this.writeCache(file, data)
    return data
  }

  private async request<T>(url: string): Promise<T> {
    if (!this.token) throw new Error('缺少 FIGMA_TOKEN，无法访问 Figma 接口')
    for (let attempt = 0; ; attempt++) {
      const wait = this.lastRequestAt + this.minIntervalMs - this.now()
      if (wait > 0) await this.sleep(wait)
      this.lastRequestAt = this.now()
      this.requestCount++
      const res = await this.fetchImpl(url, { headers: { 'X-Figma-Token': this.token } })
      if (res.status === 429) {
        const retryAfter = Number(res.headers.get('retry-after') ?? '60') || 60
        const info = {
          retryAfter,
          planTier: res.headers.get('x-figma-plan-tier'),
          limitType: res.headers.get('x-figma-rate-limit-type'),
        }
        if (info.limitType === 'low')
          throw new RateLimitError(
            '当前令牌属于查看/协作（View/Collab）席位，文件接口每月只有约 20 次额度，无法完成普查。请换用 Dev 或 Full 席位账号生成的令牌。',
            info,
          )
        if (retryAfter > this.maxRetryAfterSec || attempt >= this.maxRetries)
          throw new RateLimitError(`Figma 接口限流，需要等待 ${retryAfter} 秒，已停止。请稍后重新运行（已下载的数据有缓存，不会重复请求）。`, info)
        this.log(`接口限流，${retryAfter} 秒后重试（第 ${attempt + 1} 次）`)
        await this.sleep(retryAfter * 1000)
        continue
      }
      if (res.status >= 500 && attempt < this.maxRetries) {
        const backoff = 2 ** attempt * 1000
        this.log(`Figma 服务端错误 ${res.status}，${backoff / 1000} 秒后重试`)
        await this.sleep(backoff)
        continue
      }
      if (res.status === 403) throw new Error('Figma 返回 403：令牌无效、已过期，或没有该文件的访问权限。')
      if (res.status === 404) throw new Error(`Figma 返回 404：文件或节点不存在（${url.slice(API.length)}）。`)
      if (!res.ok) throw new Error(`Figma 请求失败：HTTP ${res.status} ${(await res.text()).slice(0, 200)}`)
      const body = (await res.json()) as T & { err?: string | null }
      if (body.err) throw new Error(`Figma 返回错误：${body.err}`)
      return body
    }
  }
}
```

- [ ] **Step 6: 实现 `tools/figma/src/fetch-sources.ts`**

```ts
import type { FigmaClient } from './client.js'
import type { CensusSource } from './config.js'
import type { ComponentMeta, ComponentSetMeta, FigmaNode, SourceRole, SourceTree } from './types.js'

export type FigmaReader = Pick<FigmaClient, 'getFileMeta' | 'getNodes'>

export interface PageChoice {
  id: string
  name: string
  selected: boolean
}

export interface SourceInfo {
  label: string
  fileKey: string
  fileName: string
  role: SourceRole
  version: string
  pages: PageChoice[]
}

export function selectPages(pages: { id: string; name: string }[], source: CensusSource): PageChoice[] {
  if (source.pages === 'all') {
    return pages.map((p) => ({ ...p, selected: !source.excludePages.some((x) => p.name.includes(x)) }))
  }
  const wanted = new Set(source.pages)
  for (const id of wanted) {
    if (!pages.some((p) => p.id === id)) throw new Error(`「${source.label}」配置的页面 ${id} 不存在于文件 ${source.fileKey}`)
  }
  return pages.map((p) => ({ ...p, selected: wanted.has(p.id) }))
}

export async function describeSource(client: FigmaReader, source: CensusSource): Promise<SourceInfo> {
  const meta = await client.getFileMeta(source.fileKey)
  return {
    label: source.label,
    fileKey: source.fileKey,
    fileName: meta.name,
    role: source.role,
    version: meta.version,
    pages: selectPages(meta.pages, source),
  }
}

/** 逐页抓取：先取页面的顶层节点（depth=1），再按批次取每个顶层节点的完整子树 */
export async function fetchSource(
  client: FigmaReader,
  source: CensusSource,
  opts: { batchSize: number; log?: (message: string) => void },
): Promise<{ info: SourceInfo; trees: SourceTree[] }> {
  const info = await describeSource(client, source)
  const trees: SourceTree[] = []
  for (const page of info.pages.filter((p) => p.selected)) {
    const shallow = await client.getNodes(source.fileKey, info.version, [page.id], 1)
    const pageNode = shallow.nodes[page.id]?.document
    if (!pageNode) throw new Error(`读取页面失败：${info.fileName} / ${page.name}`)
    const childIds = (pageNode.children ?? []).filter((c) => c.visible !== false).map((c) => c.id)
    const roots: FigmaNode[] = []
    const components: Record<string, ComponentMeta> = {}
    const componentSets: Record<string, ComponentSetMeta> = {}
    for (let i = 0; i < childIds.length; i += opts.batchSize) {
      const batch = childIds.slice(i, i + opts.batchSize)
      opts.log?.(`${info.fileName} / ${page.name}：${i + batch.length}/${childIds.length}`)
      const res = await client.getNodes(source.fileKey, info.version, batch)
      for (const id of batch) {
        const entry = res.nodes[id]
        if (!entry) {
          opts.log?.(`跳过无法读取的节点 ${id}`)
          continue
        }
        roots.push(entry.document)
        Object.assign(components, entry.components ?? {})
        Object.assign(componentSets, entry.componentSets ?? {})
      }
    }
    trees.push({
      fileKey: source.fileKey,
      fileName: info.fileName,
      role: source.role,
      pageId: page.id,
      pageName: page.name,
      roots,
      components,
      componentSets,
    })
  }
  return { info, trees }
}
```

- [ ] **Step 7: 运行测试与类型检查**

Run: `cd ~/App/ddmc-ds/tools/figma && pnpm test && pnpm typecheck`
Expected: 全部 PASS；`tsc` 无输出。

- [ ] **Step 8: 提交**

```bash
cd ~/App/ddmc-ds
git add tools/figma
git commit -m "feat(figma-tools): 普查配置与令牌读取；Figma 接口客户端（节流、429/5xx 重试、低席位即停、本地缓存、离线模式）；按来源分批抓取页面节点树"
```

---

### Task 9: 分析总入口与普查报告

**Files:**
- Create: `tools/figma/src/labels.ts`、`tools/figma/src/analyze.ts`、`tools/figma/src/report-md.ts`、`tools/figma/src/report-html.ts`
- Test: `tools/figma/test/report.test.ts`

**Interfaces:**
- Consumes: `extractOccurrences`、`collectStats`（Task 4）；`aggregate`、`buildCandidates`（Task 5）；`simulateSnap`（Task 6）；`analyzeStructures`（Task 7）
- Produces:
  - `labels.ts`：`GROUP_LABELS: Record<ScaleGroup, string>`、`groupAnchor(group: ScaleGroup): string`（`.` 换成 `-`，如 `size-width`）
  - `analyze.ts`：`unboundByFrame(occurrences: Occurrence[], limit?: number): FrameUnbound[]`、`analyze(trees: SourceTree[], rules: SnapRules, structure: { minOccurrences: number; minNodes: number }): AnalysisCore`
  - `report-md.ts`：`pct(x)`、`figmaLink(fileKey, nodeId)`、`typographyLabel(v)`、`sampleIndex(values)`、`renderMarkdown(r: AnalysisResult): string`
  - `report-html.ts`：`esc(s)`、`renderHtml(r: AnalysisResult): string`（单文件静态页面，不含任何脚本）
- 报告锚点（Task 11 的待确认项引用它们）：`overview`、`coverage`、每个分组的 `groupAnchor(group)`（如 `color`、`typography`、`spacing`、`size-height`、`gradient`、`shadow`）、`pending-values`、`components`、`detached`、`library-usage`、`unbound`；每张候选组件卡片为 `component-<hash>`

- [ ] **Step 1: 写失败的测试 `tools/figma/test/report.test.ts`**

```ts
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { analyze, unboundByFrame } from '../src/analyze.js'
import { renderHtml } from '../src/report-html.js'
import { figmaLink, renderMarkdown } from '../src/report-md.js'
import { parseSnapRules } from '../src/rules.js'
import type { AnalysisResult, FigmaNode } from '../src/types.js'
import { n, occ, solid, tree } from './helpers.js'

const rules = parseSnapRules(JSON.parse(readFileSync(new URL('../snap-rules.json', import.meta.url), 'utf8')))

const text = (id: string) =>
  n('TEXT', id, {
    style: { fontFamily: 'PingFang SC', fontWeight: 500, fontSize: 14, lineHeightPx: 20, lineHeightUnit: 'PIXELS' },
    fills: [solid(0.102, 0.102, 0.102)],
  })

const card = (id: string, name: string): FigmaNode =>
  n('FRAME', `${id}:0`, {
    name,
    layoutMode: 'VERTICAL',
    itemSpacing: 6,
    cornerRadius: 8,
    fills: [solid(1, 1, 1)],
    children: [n('RECTANGLE', `${id}:1`, { fills: [{ type: 'IMAGE' }] }), text(`${id}:2`), text(`${id}:3`)],
  })

function result(): AnalysisResult {
  const pages = tree([n('FRAME', '1:1', { name: '屏一', children: [card('2', '商品卡'), card('3', '商品卡'), card('4', '<script>alert(1)</script>')] })])
  const core = analyze([pages], rules, { minOccurrences: 3, minNodes: 3 })
  return {
    ...core,
    generatedAt: '2026-09-24T10:00:00.000Z',
    sources: [{ label: '测试', fileKey: 'FILE', fileName: '测试文件', role: 'pages', version: '1', pages: ['页面甲'] }],
    images: {},
  }
}

describe('analyze', () => {
  it('汇总取值、候选、模拟与结构', () => {
    const r = result()
    expect(r.occurrenceCount).toBe(r.values.reduce((sum, v) => sum + v.count, 0))
    expect(r.candidates.colors.clusters.map((c) => c.representative.hex)).toEqual(['#1A1A1A', '#FFFFFF'])
    expect(r.structures.candidates).toHaveLength(1)
    expect(r.snap.overall).toBe(1)
  })

  it('unboundByFrame 按屏统计未绑定取值，实例内部不计', () => {
    const frames = unboundByFrame([
      ...occ({ category: 'spacing', prop: 'itemSpacing', key: '6', value: 6 }, 2),
      ...occ({ category: 'spacing', prop: 'itemSpacing', key: '6', value: 6, bound: 'variable' }),
      ...occ({ category: 'spacing', prop: 'itemSpacing', key: '6', value: 6, inInstance: true }),
    ])
    expect(frames).toEqual([{ fileKey: 'FILE', pageName: '页面甲', frameId: '1:1', frameName: '屏一', total: 3, unbound: 2 }])
  })
})

describe('renderMarkdown', () => {
  it('包含概览、覆盖率、颜色、候选组件等章节与 Figma 链接', () => {
    const md = renderMarkdown(result())
    expect(md).toContain('# Figma 普查报告（2026-09-24）')
    expect(md).toContain('## 各分组候选覆盖率')
    expect(md).toContain('`#1A1A1A`')
    expect(md).toContain('## 候选组件（1 组')
    expect(md).toContain(figmaLink('FILE', '2:0'))
    expect(figmaLink('FILE', '25699:12512')).toBe('https://www.figma.com/design/FILE/?node-id=25699-12512')
  })
})

describe('renderHtml', () => {
  it('有各章节锚点、转义图层名、引用截图，且不含脚本', () => {
    const r = result()
    const hash = r.structures.candidates[0].hash
    const html = renderHtml({ ...r, images: { '2:0': 'img/2-0.png' } })
    for (const id of ['overview', 'coverage', 'color', 'typography', 'spacing', 'radius', 'gradient', 'shadow', 'pending-values', 'components', 'detached', 'library-usage', 'unbound']) {
      expect(html).toContain(`<section id="${id}">`)
    }
    expect(html).toContain(`id="component-${hash}"`)
    expect(html).toContain('<img src="img/2-0.png"')
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(html).not.toContain('<script')
  })
})
```

- [ ] **Step 2: 运行测试，确认失败**

Run: `cd ~/App/ddmc-ds/tools/figma && pnpm exec vitest run report`
Expected: FAIL，找不到 `../src/analyze.js` 等模块。

- [ ] **Step 3: 实现 `tools/figma/src/labels.ts`**

```ts
import type { ScaleGroup } from './types.js'

export const GROUP_LABELS: Record<ScaleGroup, string> = {
  color: '颜色',
  gradient: '渐变',
  typography: '文字样式',
  spacing: '间距',
  radius: '圆角',
  smoothing: '圆角平滑度',
  'size.width': '组件宽度',
  'size.height': '组件高度',
  'size.strokeWeight': '描边宽度',
  shadow: '阴影',
  blur: '模糊',
  opacity: '图层透明度',
}

/** 报告里各分组的锚点 id */
export function groupAnchor(group: ScaleGroup): string {
  return group.replace('.', '-')
}
```

- [ ] **Step 4: 实现 `tools/figma/src/analyze.ts`**

```ts
import { aggregate, buildCandidates } from './cluster.js'
import { collectStats, extractOccurrences } from './extract/index.js'
import { analyzeStructures } from './fingerprint.js'
import type { SnapRules } from './rules.js'
import { simulateSnap } from './snap.js'
import type { AnalysisCore, FrameUnbound, Occurrence, SourceTree } from './types.js'

/** 按屏统计未绑定变量或样式的取值；实例内部的取值由组件负责，不计入各屏 */
export function unboundByFrame(occurrences: Occurrence[], limit = 50): FrameUnbound[] {
  const map = new Map<string, FrameUnbound>()
  for (const o of occurrences) {
    if (o.inInstance || !o.source.frameId) continue
    const id = `${o.source.fileKey}|${o.source.frameId}`
    let f = map.get(id)
    if (!f) {
      f = { fileKey: o.source.fileKey, pageName: o.source.pageName, frameId: o.source.frameId, frameName: o.source.frameName ?? '', total: 0, unbound: 0 }
      map.set(id, f)
    }
    f.total++
    if (o.bound === null) f.unbound++
  }
  return [...map.values()].sort((a, b) => b.unbound - a.unbound || a.frameName.localeCompare(b.frameName)).slice(0, limit)
}

export function analyze(trees: SourceTree[], rules: SnapRules, structure: { minOccurrences: number; minNodes: number }): AnalysisCore {
  const occurrences = extractOccurrences(trees)
  const values = aggregate(occurrences)
  const candidates = buildCandidates(values, rules)
  return {
    stats: collectStats(trees),
    occurrenceCount: occurrences.length,
    boundCount: occurrences.filter((o) => o.bound !== null).length,
    values,
    candidates,
    snap: simulateSnap(values, candidates, rules),
    structures: analyzeStructures(trees, structure),
    unboundFrames: unboundByFrame(occurrences),
  }
}
```

- [ ] **Step 5: 实现 `tools/figma/src/report-md.ts`**

```ts
import { colorKey } from './color.js'
import { GROUP_LABELS } from './labels.js'
import type { AnalysisResult, SourceRef, TypographyValue, ValueStat } from './types.js'

export function pct(x: number): string {
  return `${(x * 100).toFixed(1)}%`
}

export function figmaLink(fileKey: string, nodeId: string): string {
  return `https://www.figma.com/design/${fileKey}/?node-id=${encodeURIComponent(nodeId.replace(/:/g, '-'))}`
}

export function typographyLabel(v: TypographyValue): string {
  return `${v.fontFamily} ${v.fontWeight} ${v.fontSize}/${v.lineHeight}${v.letterSpacing ? ` 字距 ${v.letterSpacing}` : ''}`
}

/** 「分组|取值键」→ 第一个示例位置 */
export function sampleIndex(values: ValueStat[]): Map<string, SourceRef | undefined> {
  return new Map(values.map((v) => [`${v.group}|${v.key}`, v.samples[0]]))
}

/** 表格单元格里的纯文本：转义竖线、去掉换行 */
const cell = (s: string | number): string => String(s).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')

function where(ref: SourceRef | undefined): string {
  if (!ref) return '—'
  return `[${cell(ref.frameName ?? ref.pageName)} / ${cell(ref.nodeName)}](${figmaLink(ref.fileKey, ref.nodeId)})`
}

function steps(list: { value: unknown; count: number }[]): string {
  return list.map((s) => `${String(s.value)}（${s.count}）`).join(' · ') || '—'
}

export function renderMarkdown(r: AnalysisResult): string {
  const out: string[] = []
  const push = (...lines: string[]): void => {
    out.push(...lines)
  }
  /** rows 里的内容由调用方负责转义 */
  const table = (head: string[], rows: (string | number)[][]): void => {
    if (rows.length === 0) {
      push('无', '')
      return
    }
    push(`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`)
    for (const row of rows) push(`| ${row.join(' | ')} |`)
    push('')
  }

  push(
    `# Figma 普查报告（${r.generatedAt.slice(0, 10)}）`,
    '',
    `> 生成时间 ${r.generatedAt}｜可视化版本 report.html｜数据文件 values.json、candidates.json、simulation.json、structures.json、sources.json`,
    '',
  )

  push('## 概览', '')
  table(
    ['来源', '文件', '角色', '版本', '扫描的页面'],
    r.sources.map((s) => [cell(s.label), cell(s.fileName), s.role === 'library' ? '组件库' : '页面', cell(s.version), cell(s.pages.join('、'))]),
  )
  const frames = r.stats.sources.reduce((sum, s) => sum + s.frames, 0)
  push(
    `- 扫描节点 ${r.stats.totalNodes} 个，屏 ${frames} 个`,
    `- 取值共 ${r.occurrenceCount} 次，已绑定 Figma 变量或样式的 ${r.boundCount} 次（${pct(r.occurrenceCount ? r.boundCount / r.occurrenceCount : 0)}）`,
    `- 有 2 个以上子节点的容器 ${r.stats.containers} 个，其中使用自动布局的 ${r.stats.autoLayoutContainers} 个（${pct(r.stats.containers ? r.stats.autoLayoutContainers / r.stats.containers : 0)}）`,
    `- 候选覆盖率（取值与候选完全一致或可自动归并的比例）：${pct(r.snap.overall)}`,
    '',
  )

  push('## 各分组候选覆盖率', '')
  table(
    ['分组', '取值次数', '完全一致', '自动归并', '待确认', '覆盖率'],
    r.snap.coverage.map((c) => [GROUP_LABELS[c.group], c.total, c.exact, c.auto, c.pending, pct(c.coverage)]),
  )

  const colors = r.candidates.colors
  push(`## 颜色（候选 ${colors.clusters.length} 个，低频 ${colors.lowFrequency.length} 个）`, '')
  table(
    ['ID', '代表色', '出现次数', '组内取值数', '已绑定占比'],
    colors.clusters.slice(0, 40).map((c) => [c.id, `\`${colorKey(c.representative)}\``, c.count, c.members.length, pct(c.boundRatio)]),
  )

  const t = r.candidates.typography
  push(
    `## 文字样式（候选组合 ${t.styles.length} 个，低频 ${t.lowFrequencyStyles.length} 个）`,
    '',
    `- 字号：${steps(t.fontSizes.steps)}`,
    `- 字重：${steps(t.fontWeights.steps)}`,
    `- 行高：${steps(t.lineHeights.steps)}`,
    `- 字族：${steps(t.fontFamilies.steps)}`,
    '',
  )
  table(
    ['ID', '字族', '字重', '字号', '行高', '字间距', '出现次数'],
    t.styles.map((s) => [s.id, cell(s.value.fontFamily), s.value.fontWeight, s.value.fontSize, String(s.value.lineHeight), s.value.letterSpacing, s.count]),
  )

  push('## 数值阶梯', '')
  for (const scale of r.candidates.numeric) {
    if (scale.total === 0) continue
    push(`### ${GROUP_LABELS[scale.group]}（取值 ${scale.total} 次）`, '', `- 候选档：${steps(scale.steps)}`, `- 低频：${steps(scale.lowFrequency.slice(0, 30))}`)
    if (scale.baseUnits.length > 0) push(`- 基数分析：${scale.baseUnits.map((b) => `以 ${b.base} 为基数覆盖 ${pct(b.share)}`).join('；')}`)
    push('')
  }

  const exactSection = (title: string, items: { id: string; key: string; count: number }[], lowCount: number): void => {
    push(`## ${title}（候选 ${items.length} 个，低频 ${lowCount} 个）`, '')
    table(['ID', '取值', '出现次数'], items.map((i) => [i.id, `\`${cell(i.key)}\``, i.count]))
  }
  exactSection('渐变', r.candidates.gradients.items, r.candidates.gradients.lowFrequency.length)
  exactSection('阴影', r.candidates.shadows.items, r.candidates.shadows.lowFrequency.length)

  const samples = sampleIndex(r.values)
  const pending = r.snap.decisions.filter((d) => d.outcome === 'pending').sort((a, b) => b.count - a.count)
  push(`## 待确认的取值（共 ${pending.length} 个，按出现次数列前 50）`, '')
  table(
    ['分组', '取值', '出现次数', '最近的候选', '差距', '示例位置'],
    pending.slice(0, 50).map((d) => [
      GROUP_LABELS[d.group],
      `\`${cell(d.key)}\``,
      d.count,
      d.target ? `\`${cell(d.target)}\`` : '—',
      d.distance ?? '—',
      where(samples.get(`${d.group}|${d.key}`)),
    ]),
  )

  const s = r.structures
  push(`## 候选组件（${s.candidates.length} 组，列前 40）`, '')
  table(
    ['ID', '出现次数', '屏数', '常用图层名', '页面', '疑似拆散自', '示例'],
    s.candidates.slice(0, 40).map((g) => [
      g.id,
      g.count,
      g.frames,
      cell(g.names.map((x) => `${x.name}×${x.count}`).join('、')),
      cell(g.pages.join('、')),
      g.detachedFrom ? cell(g.detachedFrom) : '—',
      where(g.samples[0]),
    ]),
  )

  push(`## 疑似拆散的实例（${s.detached.length} 组）`, '')
  table(['库组件', '出现次数', '示例'], s.detached.slice(0, 40).map((g) => [cell(g.detachedFrom ?? ''), g.count, where(g.samples[0])]))

  const unused = s.libraryUsage.filter((u) => u.inLibrary && u.instances === 0).length
  push(`## 组件使用情况（列前 40；组件库中没被页面使用的有 ${unused} 个）`, '')
  table(['组件', '页面中的实例数', '来自组件库'], s.libraryUsage.slice(0, 40).map((u) => [cell(u.name), u.instances, u.inLibrary ? '是' : '否']))

  push('## 未绑定取值最多的屏（列前 30）', '')
  table(
    ['页面', '屏', '取值次数', '未绑定', '链接'],
    r.unboundFrames.slice(0, 30).map((f) => [cell(f.pageName), cell(f.frameName), f.total, f.unbound, `[打开](${figmaLink(f.fileKey, f.frameId)})`]),
  )

  return `${out.join('\n')}\n`
}
```

- [ ] **Step 6: 实现 `tools/figma/src/report-html.ts`**

```ts
import { colorKey, hexToRgb } from './color.js'
import { GROUP_LABELS, groupAnchor } from './labels.js'
import { figmaLink, pct, sampleIndex, typographyLabel } from './report-md.js'
import type {
  AnalysisResult, ColorCluster, ColorValue, GradientValue, NumericScale, ShadowValue, SourceRef, StructureGroup, TypographyValue,
} from './types.js'

export function esc(s: string | number): string {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

function rgba(c: ColorValue): string {
  const [r, g, b] = hexToRgb(c.hex)
  return `rgba(${r}, ${g}, ${b}, ${c.alpha})`
}

function gradientCss(v: GradientValue): string {
  const stops = v.stops.map((s) => `${rgba(s.color)} ${Math.round(s.position * 100)}%`).join(', ')
  return v.type === 'GRADIENT_LINEAR' ? `linear-gradient(90deg, ${stops})` : `radial-gradient(circle, ${stops})`
}

function shadowCss(v: ShadowValue): string {
  return `${v.type === 'INNER_SHADOW' ? 'inset ' : ''}${v.x}px ${v.y}px ${v.blur}px ${v.spread}px ${rgba(v.color)}`
}

/** 覆盖率最高的基数；并列时取较大的基数 */
function bestBase(scale: NumericScale): number | null {
  let best: { base: number; share: number } | null = null
  for (const b of scale.baseUnits) {
    if (!best || b.share > best.share || (b.share === best.share && b.base > best.base)) best = b
  }
  return best && best.share > 0 ? best.base : null
}

function link(ref: SourceRef | undefined, text?: string): string {
  if (!ref) return '—'
  const label = text ?? `${ref.frameName ?? ref.pageName} / ${ref.nodeName}`
  return `<a href="${esc(figmaLink(ref.fileKey, ref.nodeId))}" target="_blank" rel="noopener">${esc(label)}</a>`
}

/** rows 里的内容是 HTML 片段，由调用方负责转义 */
function table(head: string[], rows: string[][]): string {
  if (rows.length === 0) return '<p class="muted">无</p>'
  const th = head.map((h) => `<th>${esc(h)}</th>`).join('')
  const body = rows.map((row) => `<tr>${row.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')
  return `<table><thead><tr>${th}</tr></thead><tbody>${body}</tbody></table>`
}

const CSS = `
:root { --fg: #1a1a1a; --muted: #6b6b6b; --line: #e6e6e6; --bg: #ffffff; --panel: #f7f7f8; --accent: #00b740; --warn: #f5a623; }
* { box-sizing: border-box; }
body { margin: 0; font: 14px/1.6 -apple-system, "PingFang SC", "Helvetica Neue", sans-serif; color: var(--fg); background: var(--bg); }
header { padding: 24px 32px 8px; }
header h1 { margin: 0 0 4px; font-size: 22px; }
nav { position: sticky; top: 0; z-index: 1; display: flex; flex-wrap: wrap; gap: 4px 12px; padding: 8px 32px; background: var(--bg); border-bottom: 1px solid var(--line); }
nav a { color: var(--muted); text-decoration: none; font-size: 13px; }
nav a:hover { color: var(--accent); }
main { padding: 8px 32px 64px; max-width: 1280px; }
section { margin-top: 32px; scroll-margin-top: 48px; }
h2 { font-size: 18px; margin: 0 0 12px; }
h3 { font-size: 15px; margin: 16px 0 8px; }
table { border-collapse: collapse; width: 100%; font-size: 13px; }
th, td { text-align: left; padding: 6px 8px; border-bottom: 1px solid var(--line); vertical-align: top; }
th { color: var(--muted); font-weight: 500; }
code { font: 12px/1.4 ui-monospace, Menlo, monospace; }
a { color: var(--accent); }
.muted { color: var(--muted); }
.kpis { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 12px; margin-bottom: 16px; }
.kpi { padding: 12px; border-radius: 10px; background: var(--panel); }
.kpi b { display: block; font-size: 20px; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 12px; }
.swatch { border: 1px solid var(--line); border-radius: 8px; overflow: hidden; background: var(--panel); }
.chip { height: 56px; background-image: conic-gradient(#ddd 25%, #fff 0 50%, #ddd 0 75%, #fff 0); background-size: 12px 12px; }
.chip > div { height: 100%; }
.swatch .meta { padding: 6px 8px; font-size: 12px; }
.bar-row { display: grid; grid-template-columns: 180px 1fr 72px; gap: 8px; align-items: center; font-size: 13px; margin: 2px 0; }
.bar { height: 10px; border-radius: 5px; background: var(--accent); }
.bar.off { background: var(--warn); }
.tag { display: inline-block; padding: 0 6px; border-radius: 4px; background: #fff4e0; color: #a86400; font-size: 12px; }
.specimen { padding: 8px 0; border-bottom: 1px solid var(--line); }
.cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 16px; }
.card { border: 1px solid var(--line); border-radius: 10px; overflow: hidden; scroll-margin-top: 48px; }
.card .shot { height: 180px; display: flex; align-items: center; justify-content: center; background: var(--panel); }
.card .shot img { max-width: 100%; max-height: 100%; object-fit: contain; }
.card .body { padding: 10px 12px; font-size: 13px; }
.shadow-box { width: 120px; height: 64px; margin: 16px; border-radius: 8px; background: #fff; }
`

export function renderHtml(r: AnalysisResult): string {
  const date = r.generatedAt.slice(0, 10)
  const samples = sampleIndex(r.values)
  const parts: { id: string; title: string; body: string }[] = []
  const none = '<p class="muted">无</p>'

  // 概览
  const frames = r.stats.sources.reduce((sum, s) => sum + s.frames, 0)
  const kpi = (label: string, value: string): string => `<div class="kpi"><span class="muted">${esc(label)}</span><b>${esc(value)}</b></div>`
  parts.push({
    id: 'overview',
    title: '概览',
    body:
      `<div class="kpis">${[
        kpi('扫描节点', String(r.stats.totalNodes)),
        kpi('屏', String(frames)),
        kpi('已绑定变量或样式的取值', pct(r.occurrenceCount ? r.boundCount / r.occurrenceCount : 0)),
        kpi('容器使用自动布局', pct(r.stats.containers ? r.stats.autoLayoutContainers / r.stats.containers : 0)),
        kpi('候选覆盖率', pct(r.snap.overall)),
      ].join('')}</div>` +
      table(
        ['来源', '文件', '角色', '版本', '扫描的页面'],
        r.sources.map((s) => [esc(s.label), esc(s.fileName), s.role === 'library' ? '组件库' : '页面', esc(s.version), esc(s.pages.join('、'))]),
      ),
  })

  // 各分组覆盖率
  parts.push({
    id: 'coverage',
    title: '各分组候选覆盖率',
    body: table(
      ['分组', '取值次数', '完全一致', '自动归并', '待确认', '覆盖率'],
      r.snap.coverage.map((c) => [
        `<a href="#${groupAnchor(c.group)}">${esc(GROUP_LABELS[c.group])}</a>`,
        esc(c.total),
        esc(c.exact),
        esc(c.auto),
        esc(c.pending),
        esc(pct(c.coverage)),
      ]),
    ),
  })

  // 颜色
  const swatch = (c: ColorCluster): string =>
    `<div class="swatch"><div class="chip"><div style="background:${rgba(c.representative)}"></div></div>` +
    `<div class="meta"><b>${esc(c.id)}</b> <code>${esc(colorKey(c.representative))}</code><br>` +
    `<span class="muted">${esc(c.count)} 次 · ${esc(c.members.length)} 个取值 · 已绑定 ${esc(pct(c.boundRatio))}</span></div></div>`
  const colors = r.candidates.colors
  parts.push({
    id: groupAnchor('color'),
    title: `颜色（候选 ${colors.clusters.length} 个，低频 ${colors.lowFrequency.length} 个）`,
    body:
      (colors.clusters.length ? `<div class="grid">${colors.clusters.map(swatch).join('')}</div>` : none) +
      (colors.lowFrequency.length
        ? `<h3>低频（需要归并或删除）</h3><div class="grid">${colors.lowFrequency.slice(0, 60).map(swatch).join('')}</div>`
        : ''),
  })

  // 文字样式
  const t = r.candidates.typography
  const specimen = (id: string, v: TypographyValue, count: number): string => {
    const lineHeight = v.lineHeight === 'auto' ? 'normal' : `${v.lineHeight}px`
    const style = `font-family: "${v.fontFamily}", -apple-system, sans-serif; font-size: ${v.fontSize}px; font-weight: ${v.fontWeight}; line-height: ${lineHeight}; letter-spacing: ${v.letterSpacing}px`
    return `<div class="specimen"><div style="${esc(style)}">叮咚买菜 新鲜到家 Aa 0123</div><span class="muted">${esc(id)} · ${esc(typographyLabel(v))} · ${esc(count)} 次</span></div>`
  }
  const dist = (label: string, list: { value: unknown; count: number }[]): string =>
    `<p><b>${esc(label)}</b>：${esc(list.map((s) => `${String(s.value)}（${s.count}）`).join(' · ') || '—')}</p>`
  parts.push({
    id: groupAnchor('typography'),
    title: `文字样式（候选组合 ${t.styles.length} 个，低频 ${t.lowFrequencyStyles.length} 个）`,
    body:
      dist('字号', t.fontSizes.steps) +
      dist('字重', t.fontWeights.steps) +
      dist('行高', t.lineHeights.steps) +
      dist('字族', t.fontFamilies.steps) +
      (t.styles.map((s) => specimen(s.id, s.value, s.count)).join('') || none),
  })

  // 数值阶梯：每个有数据的分组一节
  for (const scale of r.candidates.numeric) {
    if (scale.total === 0) continue
    const base = bestBase(scale)
    const max = Math.max(1, ...scale.steps.map((s) => s.count))
    const rows = scale.steps
      .map((s) => {
        const off = base !== null && Math.abs(s.value / base - Math.round(s.value / base)) > 1e-6
        const width = Math.max(2, Math.round((s.count / max) * 100))
        return (
          `<div class="bar-row"><span>${esc(s.value)}${off ? ' <span class="tag">不在基数体系内</span>' : ''}</span>` +
          `<div class="bar${off ? ' off' : ''}" style="width:${width}%"></div><span class="muted">${esc(s.count)} 次</span></div>`
        )
      })
      .join('')
    const bases = scale.baseUnits.length
      ? `<p class="muted">基数分析：${esc(scale.baseUnits.map((b) => `以 ${b.base} 为基数覆盖 ${pct(b.share)}`).join('；'))}</p>`
      : ''
    const low = scale.lowFrequency.length
      ? `<p class="muted">低频：${esc(scale.lowFrequency.slice(0, 40).map((s) => `${s.value}（${s.count}）`).join(' · '))}</p>`
      : ''
    parts.push({
      id: groupAnchor(scale.group),
      title: `${GROUP_LABELS[scale.group]}（取值 ${scale.total} 次，候选 ${scale.steps.length} 档）`,
      body: bases + (rows || '<p class="muted">没有达到候选次数的取值</p>') + low,
    })
  }

  // 渐变、阴影
  const g = r.candidates.gradients
  parts.push({
    id: groupAnchor('gradient'),
    title: `渐变（候选 ${g.items.length} 个，低频 ${g.lowFrequency.length} 个）`,
    body: g.items.length
      ? `<div class="grid">${g.items
          .map(
            (i) =>
              `<div class="swatch"><div class="chip"><div style="background:${esc(gradientCss(i.value))}"></div></div>` +
              `<div class="meta"><b>${esc(i.id)}</b> <span class="muted">${esc(i.count)} 次</span></div></div>`,
          )
          .join('')}</div>`
      : none,
  })
  const sh = r.candidates.shadows
  parts.push({
    id: groupAnchor('shadow'),
    title: `阴影（候选 ${sh.items.length} 个，低频 ${sh.lowFrequency.length} 个）`,
    body: sh.items.length
      ? `<div class="grid">${sh.items
          .map(
            (i) =>
              `<div class="swatch"><div class="shadow-box" style="box-shadow:${esc(shadowCss(i.value))}"></div>` +
              `<div class="meta"><b>${esc(i.id)}</b> <code>${esc(i.key)}</code><br><span class="muted">${esc(i.count)} 次</span></div></div>`,
          )
          .join('')}</div>`
      : none,
  })

  // 待确认的取值
  const pending = r.snap.decisions.filter((d) => d.outcome === 'pending').sort((a, b) => b.count - a.count)
  parts.push({
    id: 'pending-values',
    title: `待确认的取值（共 ${pending.length} 个，列前 100）`,
    body: table(
      ['分组', '取值', '出现次数', '最近的候选', '差距', '示例位置'],
      pending.slice(0, 100).map((d) => [
        esc(GROUP_LABELS[d.group]),
        `<code>${esc(d.key)}</code>`,
        esc(d.count),
        d.target ? `<code>${esc(d.target)}</code>` : '—',
        d.distance === null ? '—' : esc(d.distance),
        link(samples.get(`${d.group}|${d.key}`)),
      ]),
    ),
  })

  // 候选组件与疑似拆散的实例
  const card = (grp: StructureGroup, anchor: boolean): string => {
    const sample = grp.samples[0]
    const img = sample ? r.images[sample.nodeId] : undefined
    const shot = img ? `<img src="${esc(img)}" alt="" loading="lazy">` : '<span class="muted">无截图</span>'
    const names = grp.names.map((x) => `${x.name}×${x.count}`).join('、')
    const detached = grp.detachedFrom ? `<br><span class="tag">与库组件「${esc(grp.detachedFrom)}」结构一致</span>` : ''
    return (
      `<div class="card"${anchor ? ` id="component-${esc(grp.hash)}"` : ''}><div class="shot">${shot}</div><div class="body">` +
      `<b>${esc(grp.names[0]?.name ?? '未命名结构')}</b> <code class="muted">${esc(grp.id)}</code><br>` +
      `出现 ${esc(grp.count)} 次 · ${esc(grp.frames)} 屏 · ${esc(grp.nodeCount)} 个节点<br>` +
      `<span class="muted">图层名：${esc(names)}</span><br><span class="muted">页面：${esc(grp.pages.join('、'))}</span>` +
      `${detached}<br>${link(sample, '在 Figma 中打开')}</div></div>`
    )
  }
  const s = r.structures
  parts.push({
    id: 'components',
    title: `候选组件（${s.candidates.length} 组）`,
    body: s.candidates.length ? `<div class="cards">${s.candidates.map((grp) => card(grp, true)).join('')}</div>` : none,
  })
  parts.push({
    id: 'detached',
    title: `疑似拆散的实例（${s.detached.length} 组）`,
    body: s.detached.length ? `<div class="cards">${s.detached.map((grp) => card(grp, false)).join('')}</div>` : none,
  })

  // 组件使用情况、未绑定取值最多的屏
  const unused = s.libraryUsage.filter((u) => u.inLibrary && u.instances === 0).length
  parts.push({
    id: 'library-usage',
    title: `组件使用情况（组件库中没被页面使用的有 ${unused} 个）`,
    body: table(['组件', '页面中的实例数', '来自组件库'], s.libraryUsage.map((u) => [esc(u.name), esc(u.instances), u.inLibrary ? '是' : '否'])),
  })
  parts.push({
    id: 'unbound',
    title: '未绑定取值最多的屏',
    body: table(
      ['页面', '屏', '取值次数', '未绑定', '链接'],
      r.unboundFrames.map((f) => [
        esc(f.pageName),
        esc(f.frameName),
        esc(f.total),
        esc(f.unbound),
        `<a href="${esc(figmaLink(f.fileKey, f.frameId))}" target="_blank" rel="noopener">打开</a>`,
      ]),
    ),
  })

  const nav = parts.map((p) => `<a href="#${esc(p.id)}">${esc(p.title.replace(/（.*$/, ''))}</a>`).join('')
  const sections = parts.map((p) => `<section id="${esc(p.id)}"><h2>${esc(p.title)}</h2>${p.body}</section>`).join('\n')
  return `<!doctype html>
<html lang="zh-CN">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Figma 普查报告 ${esc(date)}</title><style>${CSS}</style></head>
<body>
<header><h1>Figma 普查报告 ${esc(date)}</h1><p class="muted">生成时间 ${esc(r.generatedAt)}｜候选覆盖率 ${esc(pct(r.snap.overall))}</p></header>
<nav>${nav}</nav>
<main>
${sections}
</main>
</body>
</html>
`
}
```

- [ ] **Step 7: 运行测试与类型检查**

Run: `cd ~/App/ddmc-ds/tools/figma && pnpm test && pnpm typecheck`
Expected: 全部 PASS；`tsc` 无输出。

- [ ] **Step 8: 提交**

```bash
cd ~/App/ddmc-ds
git add tools/figma
git commit -m "feat(figma-tools): 分析总入口；普查报告（Markdown 摘要 + 单文件可视化页面：色板、文字样式样张、数值阶梯与基数分析、待确认取值、候选组件卡片、使用率、未绑定取值最多的屏）"
```

---

### Task 10: 治理工具：待确认项与决策记录

**Files:**
- Create: `tools/governance/package.json`、`tools/governance/tsconfig.json`、`tools/governance/vitest.config.ts`
- Create: `tools/governance/src/pending.ts`、`tools/governance/src/seeds.ts`、`tools/governance/src/index.ts`、`tools/governance/src/cli.ts`
- Test: `tools/governance/test/pending.test.ts`、`tools/governance/test/cli.test.ts`

**Interfaces:**
- Produces（包 `@ddmc-ds/governance`，入口 `src/index.ts`）：
  - 格式：`itemSchema`、`decisionSchema`、`pendingFileSchema`、`decisionFileSchema`
  - 类型：`PendingItem`（`id`、`phase`、`kind: 'scale' | 'component' | 'rule' | 'convention'`、`title`、`summary`、`ref`）、`Decision`（加 `status`、`note`、`decidedAt`）、`DecisionStatus`、`PendingFile`、`DecisionFile`
  - 路径：`pendingPath(root, phase)` → `governance/pending/phase-<n>.json`；`decisionsPath(root, phase)` → `governance/decisions/phase-<n>.json`
  - 读写：`loadPending`、`loadDecisions`（文件不存在视为空）、`savePending`、`saveDecisions`
  - 操作：`mergeItems(pending, decisions, incoming)`、`matchIds(items, selectors)`、`resolveItems(pending, decisions, selectors, status, note, decidedAt)`、`checkPhase(pending)`
  - 固定项：`SEEDS: Record<number, PendingItem[]>`（阶段 0：`rules.snap`、`rules.lintExemptions`、`conventions.naming`）
  - 命令行：`run(argv, root?, out?, today?): number`；`pnpm governance list | check | seed | resolve`
- 语义：待确认文件只放未决项；`resolve` 把项移到决策记录；已有决定的 id 不会被重新加入待确认（方案 §8.2）

- [ ] **Step 1: 包配置**

`tools/governance/package.json`：

```json
{
  "name": "@ddmc-ds/governance",
  "private": true,
  "type": "module",
  "exports": { ".": "./src/index.ts" },
  "scripts": {
    "test": "vitest run",
    "typecheck": "tsc -p tsconfig.json"
  },
  "dependencies": {
    "zod": "^4.6.0"
  },
  "devDependencies": {
    "@types/node": "^24.0.0",
    "tsx": "^4.23.15",
    "typescript": "~5.9.3",
    "vite": "^8.3.0",
    "vitest": "^4.1.11"
  }
}
```

`tools/governance/tsconfig.json`：

```json
{
  "extends": "../../tsconfig.base.json",
  "include": ["src", "test", "vitest.config.ts"]
}
```

`tools/governance/vitest.config.ts`：

```ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: { environment: 'node', include: ['test/**/*.test.ts'] },
})
```

Run: `cd ~/App/ddmc-ds && pnpm install`
Expected: 安装成功。

- [ ] **Step 2: 写失败的测试**

`tools/governance/test/pending.test.ts`：

```ts
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  checkPhase, loadPending, matchIds, mergeItems, resolveItems, savePending,
  type DecisionFile, type PendingFile, type PendingItem,
} from '../src/pending.js'
import { SEEDS } from '../src/seeds.js'

const item = (id: string, extra: Partial<PendingItem> = {}): PendingItem => ({
  id, phase: 0, kind: 'scale', title: id, summary: `${id} 的摘要`, ref: 'x', ...extra,
})
const emptyPending = (): PendingFile => ({ version: 1, items: [] })
const emptyDecisions = (): DecisionFile => ({ version: 1, decisions: [] })

describe('mergeItems', () => {
  it('追加新项、同 id 替换、已有决定的跳过，按 id 排序', () => {
    const decisions = emptyDecisions()
    decisions.decisions.push({ ...item('scale.radius'), status: 'accepted', note: '', decidedAt: '2026-09-24' })
    const merged = mergeItems({ version: 1, items: [item('scale.spacing', { summary: '旧' })] }, decisions, [
      item('scale.spacing', { summary: '新' }),
      item('scale.color'),
      item('scale.radius'),
    ])
    expect(merged.items.map((i) => [i.id, i.summary])).toEqual([
      ['scale.color', 'scale.color 的摘要'],
      ['scale.spacing', '新'],
    ])
  })
  it('拒绝格式不对的 id', () => {
    expect(() => mergeItems(emptyPending(), emptyDecisions(), [item('坏的 id')])).toThrow()
  })
})

describe('resolveItems', () => {
  const pending: PendingFile = { version: 1, items: [item('component.aaa'), item('component.bbb'), item('scale.color')] }
  it('按前缀批量处理：移入决策记录并带上日期与说明', () => {
    const r = resolveItems(pending, emptyDecisions(), ['component.*'], 'rejected', '不组件化', '2026-09-25')
    expect(r.resolved).toEqual(['component.aaa', 'component.bbb'])
    expect(r.pending.items.map((i) => i.id)).toEqual(['scale.color'])
    expect(r.decisions.decisions.map((d) => [d.id, d.status, d.note, d.decidedAt])).toEqual([
      ['component.aaa', 'rejected', '不组件化', '2026-09-25'],
      ['component.bbb', 'rejected', '不组件化', '2026-09-25'],
    ])
  })
  it('驳回或修改不写说明时报错；没有匹配项时报错', () => {
    expect(() => resolveItems(pending, emptyDecisions(), ['scale.color'], 'modified', ' ', '2026-09-25')).toThrow('--note')
    expect(() => resolveItems(pending, emptyDecisions(), ['scale.none'], 'accepted', '', '2026-09-25')).toThrow('没有匹配')
  })
  it('matchIds 支持精确 id 与前缀', () => {
    expect(matchIds(pending.items, ['scale.color', 'component.a*']).map((i) => i.id)).toEqual(['component.aaa', 'scale.color'])
  })
})

describe('读写与检查', () => {
  it('文件不存在时视为空；保存后可读回；有待确认项时检查不通过', () => {
    const root = mkdtempSync(join(tmpdir(), 'gov-'))
    expect(loadPending(root, 0)).toEqual({ version: 1, items: [] })
    savePending(root, 0, { version: 1, items: [item('scale.color')] })
    expect(checkPhase(loadPending(root, 0))).toMatchObject({ ok: false, open: [{ id: 'scale.color' }] })
  })
  it('格式错误的治理文件报出路径', () => {
    const root = mkdtempSync(join(tmpdir(), 'gov-'))
    mkdirSync(join(root, 'governance', 'pending'), { recursive: true })
    writeFileSync(join(root, 'governance', 'pending', 'phase-0.json'), JSON.stringify({ version: 2, items: [] }))
    expect(() => loadPending(root, 0)).toThrow('治理文件格式错误')
  })
  it('阶段 0 的固定待确认项有取舍规则、豁免清单与命名规范', () => {
    expect(SEEDS[0].map((i) => i.id)).toEqual(['rules.snap', 'rules.lintExemptions', 'conventions.naming'])
  })
})
```

`tools/governance/test/cli.test.ts`：

```ts
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { run } from '../src/cli.js'
import { loadDecisions } from '../src/pending.js'

function capture() {
  const logs: string[] = []
  return { logs, out: { log: (s: string) => logs.push(s), error: (s: string) => logs.push(`错误：${s}`) } }
}

describe('governance 命令行', () => {
  it('seed → check 不通过 → resolve 全部 → check 通过', () => {
    const root = mkdtempSync(join(tmpdir(), 'gov-cli-'))
    const { logs, out } = capture()
    const today = () => '2026-09-25'
    expect(run(['seed'], root, out, today)).toBe(0)
    expect(run(['check'], root, out, today)).toBe(1)
    expect(logs.join('\n')).toContain('rules.snap')
    expect(run(['resolve', 'rules.*', '--status', 'accepted'], root, out, today)).toBe(0)
    expect(run(['resolve', 'conventions.naming', '--status', 'modified', '--note', '色阶改为 1–10'], root, out, today)).toBe(0)
    expect(run(['check'], root, out, today)).toBe(0)
    expect(loadDecisions(root, 0).decisions.map((d) => [d.id, d.status, d.decidedAt])).toEqual([
      ['rules.lintExemptions', 'accepted', '2026-09-25'],
      ['rules.snap', 'accepted', '2026-09-25'],
      ['conventions.naming', 'modified', '2026-09-25'],
    ])
  })

  it('驳回不写说明、缺少 --status、未知命令时以非零状态退出；无参数时打印用法', () => {
    const root = mkdtempSync(join(tmpdir(), 'gov-cli-'))
    const { out } = capture()
    run(['seed'], root, out)
    expect(run(['resolve', 'rules.snap', '--status', 'rejected'], root, out)).toBe(1)
    expect(run(['resolve', 'rules.snap'], root, out)).toBe(1)
    expect(run(['oops'], root, out)).toBe(1)
    expect(run([], root, out)).toBe(0)
  })
})
```

- [ ] **Step 3: 运行测试，确认失败**

Run: `cd ~/App/ddmc-ds/tools/governance && pnpm test`
Expected: FAIL，找不到 `../src/pending.js`、`../src/cli.js`。

- [ ] **Step 4: 实现 `tools/governance/src/pending.ts`**

```ts
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { z } from 'zod'

export const itemSchema = z.object({
  /** 「类型.名称」，如 scale.spacing、component.3f2a9c1b7d4e、rules.snap */
  id: z.string().regex(/^[a-z][A-Za-z]*(\.[A-Za-z0-9-]+)+$/, 'id 需为「类型.名称」格式，如 scale.spacing'),
  phase: z.number().int().min(0),
  kind: z.enum(['scale', 'component', 'rule', 'convention']),
  title: z.string().min(1),
  summary: z.string().min(1),
  /** 相关文件或报告锚点（相对仓库根目录） */
  ref: z.string().min(1),
})

export const decisionSchema = itemSchema
  .extend({
    status: z.enum(['accepted', 'rejected', 'modified']),
    note: z.string(),
    decidedAt: z.string().min(1),
  })
  .refine((d) => d.status === 'accepted' || d.note.trim().length > 0, { message: '驳回或修改时必须写明说明（note）' })

export const pendingFileSchema = z.object({ version: z.literal(1), items: z.array(itemSchema) })
export const decisionFileSchema = z.object({ version: z.literal(1), decisions: z.array(decisionSchema) })

export type PendingItem = z.infer<typeof itemSchema>
export type Decision = z.infer<typeof decisionSchema>
export type DecisionStatus = Decision['status']
export type PendingFile = z.infer<typeof pendingFileSchema>
export type DecisionFile = z.infer<typeof decisionFileSchema>

export const pendingPath = (root: string, phase: number): string => join(root, 'governance', 'pending', `phase-${phase}.json`)
export const decisionsPath = (root: string, phase: number): string => join(root, 'governance', 'decisions', `phase-${phase}.json`)

function readJson<T>(file: string, schema: z.ZodType<T>, empty: T): T {
  if (!existsSync(file)) return empty
  const parsed = schema.safeParse(JSON.parse(readFileSync(file, 'utf8')))
  if (!parsed.success) throw new Error(`治理文件格式错误：${file}\n${z.prettifyError(parsed.error)}`)
  return parsed.data
}

function writeJson(file: string, data: unknown): void {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`)
}

export function loadPending(root: string, phase: number): PendingFile {
  return readJson(pendingPath(root, phase), pendingFileSchema, { version: 1, items: [] })
}

export function loadDecisions(root: string, phase: number): DecisionFile {
  return readJson(decisionsPath(root, phase), decisionFileSchema, { version: 1, decisions: [] })
}

export function savePending(root: string, phase: number, file: PendingFile): void {
  writeJson(pendingPath(root, phase), file)
}

export function saveDecisions(root: string, phase: number, file: DecisionFile): void {
  writeJson(decisionsPath(root, phase), file)
}

/** 并入新生成的待确认项：已有决定的 id 跳过；同 id 的待确认项用新内容替换；其余追加。按 id 排序。 */
export function mergeItems(pending: PendingFile, decisions: DecisionFile, incoming: PendingItem[]): PendingFile {
  const decided = new Set(decisions.decisions.map((d) => d.id))
  const byId = new Map(pending.items.map((i) => [i.id, i]))
  for (const item of incoming) {
    if (!decided.has(item.id)) byId.set(item.id, itemSchema.parse(item))
  }
  return { version: 1, items: [...byId.values()].sort((a, b) => a.id.localeCompare(b.id)) }
}

/** 选择器：精确 id，或以 * 结尾的前缀（如 component.*） */
export function matchIds(items: PendingItem[], selectors: string[]): PendingItem[] {
  return items.filter((i) => selectors.some((s) => (s.endsWith('*') ? i.id.startsWith(s.slice(0, -1)) : i.id === s)))
}

export function resolveItems(
  pending: PendingFile,
  decisions: DecisionFile,
  selectors: string[],
  status: DecisionStatus,
  note: string,
  decidedAt: string,
): { pending: PendingFile; decisions: DecisionFile; resolved: string[] } {
  const hits = matchIds(pending.items, selectors)
  if (hits.length === 0) throw new Error(`没有匹配的待确认项：${selectors.join('、')}`)
  if (status !== 'accepted' && note.trim() === '') throw new Error('驳回或修改时必须用 --note 写明说明')
  const ids = new Set(hits.map((i) => i.id))
  return {
    pending: { version: 1, items: pending.items.filter((i) => !ids.has(i.id)) },
    decisions: {
      version: 1,
      decisions: [...decisions.decisions, ...hits.map((i) => decisionSchema.parse({ ...i, status, note, decidedAt }))],
    },
    resolved: [...ids],
  }
}

export function checkPhase(pending: PendingFile): { ok: boolean; open: PendingItem[] } {
  return { ok: pending.items.length === 0, open: pending.items }
}
```

- [ ] **Step 5: 实现 `tools/governance/src/seeds.ts` 与 `tools/governance/src/index.ts`**

`tools/governance/src/seeds.ts`：

```ts
import type { PendingItem } from './pending.js'

/** 各阶段固定要确认的项（与普查结果无关） */
export const SEEDS: Record<number, PendingItem[]> = {
  0: [
    {
      id: 'rules.snap',
      phase: 0,
      kind: 'rule',
      title: '取舍规则',
      summary:
        '颜色色差 < 2 且透明度一致时自动归并；间距、尺寸、圆角、行高相差 ≤ 1px 自动归并；字号、字重、渐变、阴影、平滑度、透明度、模糊不自动归并；候选阶梯的最低出现次数为 3。',
      ref: 'tools/figma/snap-rules.json',
    },
    {
      id: 'rules.lintExemptions',
      phase: 0,
      kind: 'rule',
      title: '写死数值检查的豁免清单',
      summary:
        '允许百分比、0、auto 等关键字，以及 flex、order、aspectRatio 等无单位属性；示例文件、测试文件不检查；其余写死的颜色、长度、Tailwind 任意值和对原始值的直接引用一律拦截。',
      ref: 'tools/token-lint/exemptions.json',
    },
    {
      id: 'conventions.naming',
      phase: 0,
      kind: 'convention',
      title: '命名规范 v1',
      summary: '代码标识用英文、中文作显示名；设计变量路径「类别.用途.变体.状态」；各平台名字转换；色阶、语义用途词与字重名称表。',
      ref: 'docs/conventions/naming.md',
    },
  ],
}
```

`tools/governance/src/index.ts`：

```ts
export * from './pending.js'
export * from './seeds.js'
```

- [ ] **Step 6: 实现 `tools/governance/src/cli.ts`**

```ts
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import {
  checkPhase, loadDecisions, loadPending, mergeItems, resolveItems, saveDecisions, savePending, type DecisionStatus,
} from './pending.js'
import { SEEDS } from './seeds.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
const STATUSES: DecisionStatus[] = ['accepted', 'rejected', 'modified']
const OPTIONS = {
  phase: { type: 'string', default: '0' },
  status: { type: 'string' },
  note: { type: 'string', default: '' },
} as const

const USAGE = `用法：
  pnpm governance list    [--phase 0]      列出待确认项
  pnpm governance check   [--phase 0]      有待确认项时以非零状态退出
  pnpm governance seed    [--phase 0]      写入该阶段固定要确认的项（取舍规则、豁免清单、命名规范）
  pnpm governance resolve <id 或 前缀*>... --status accepted|rejected|modified [--note 说明] [--phase 0]
                                            记录决定：从待确认项移到决策记录；驳回或修改必须写说明`

export interface Output {
  log: (s: string) => void
  error: (s: string) => void
}

const parse = (argv: string[]) => parseArgs({ args: argv, allowPositionals: true, options: OPTIONS })

export function run(
  argv: string[],
  root: string = REPO_ROOT,
  out: Output = console,
  today: () => string = () => new Date().toISOString().slice(0, 10),
): number {
  let parsed: ReturnType<typeof parse>
  try {
    parsed = parse(argv)
  } catch (e) {
    out.error((e as Error).message)
    out.log(USAGE)
    return 1
  }
  const { positionals, values } = parsed
  const [cmd, ...rest] = positionals
  const phase = Number(values.phase)
  if (!Number.isInteger(phase) || phase < 0) {
    out.error(`阶段编号不对：${values.phase}`)
    return 1
  }
  try {
    const pending = loadPending(root, phase)
    switch (cmd) {
      case 'list':
      case 'check': {
        const { ok, open } = checkPhase(pending)
        if (ok) {
          out.log(`阶段 ${phase} 没有待确认项。`)
          return 0
        }
        out.log(`阶段 ${phase} 还有 ${open.length} 条待确认：`)
        for (const i of open) out.log(`  - ${i.id}  ${i.title}：${i.summary}（见 ${i.ref}）`)
        return cmd === 'check' ? 1 : 0
      }
      case 'seed': {
        const merged = mergeItems(pending, loadDecisions(root, phase), SEEDS[phase] ?? [])
        savePending(root, phase, merged)
        out.log(`已写入阶段 ${phase} 的固定待确认项，当前共 ${merged.items.length} 条待确认。`)
        return 0
      }
      case 'resolve': {
        const status = values.status as DecisionStatus | undefined
        if (!status || !STATUSES.includes(status)) {
          out.error('请用 --status 指定 accepted、rejected 或 modified')
          return 1
        }
        if (rest.length === 0) {
          out.error('请指定要处理的待确认项 id（可用「前缀*」批量处理）')
          return 1
        }
        const result = resolveItems(pending, loadDecisions(root, phase), rest, status, values.note ?? '', today())
        savePending(root, phase, result.pending)
        saveDecisions(root, phase, result.decisions)
        out.log(`已记录 ${result.resolved.length} 条决定（${status}）；还剩 ${result.pending.items.length} 条待确认。`)
        return 0
      }
      default:
        out.log(USAGE)
        return cmd ? 1 : 0
    }
  } catch (e) {
    out.error((e as Error).message)
    return 1
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit(run(process.argv.slice(2)))
}
```

- [ ] **Step 7: 运行测试、类型检查与命令行冒烟**

Run: `cd ~/App/ddmc-ds/tools/governance && pnpm test && pnpm typecheck`
Expected: 全部 PASS；`tsc` 无输出。

Run: `cd ~/App/ddmc-ds && pnpm governance`
Expected: 打印用法，退出码 0。

- [ ] **Step 8: 提交**

```bash
cd ~/App/ddmc-ds
git add tools/governance pnpm-lock.yaml
git commit -m "feat(governance): 待确认项与决策记录——格式校验、合并、按前缀批量处理、阶段检查与命令行；阶段 0 固定待确认项"
```

---

### Task 11: 截图、待确认项生成、普查流程与命令行

**Files:**
- Modify: `tools/figma/package.json`（`dependencies` 加 `"@ddmc-ds/governance": "workspace:*"`）
- Create: `tools/figma/src/images.ts`、`tools/figma/src/pending-items.ts`、`tools/figma/src/run.ts`、`tools/figma/src/cli.ts`
- Test: `tools/figma/test/run.test.ts`

**Interfaces:**
- Consumes: Task 8 的 `FigmaClient`、`fetchSource`、`describeSource`、`loadCensusConfig`、`loadToken`、`REPO_ROOT`、`TOOL_ROOT`；Task 9 的 `analyze`、`renderHtml`、`renderMarkdown`、`groupAnchor`、`GROUP_LABELS`、`pct`；Task 5 的 `loadSnapRules`；Task 10 的 `loadPending`、`loadDecisions`、`mergeItems`、`savePending`、`PendingItem`
- Produces:
  - `images.ts`：`imageFileName(nodeId)`、`nodeIdFromImageFile(file)`、`existingImages(outDir)`、`downloadStructureImages(client, groups, { outDir, scale, max, batchSize?, log? })`
  - `pending-items.ts`：`censusItems(r: AnalysisResult, reportRef: string): PendingItem[]`（`scale.color`、`scale.textStyles`、每个有数据的数值分组 `scale.<group>`、`scale.gradient`、`scale.shadow`、每组候选组件 `component.<hash>`）
  - `run.ts`：`interface RunOptions`、`interface RunOutcome`、`runCensus(o: RunOptions): Promise<RunOutcome>`
  - `cli.ts`：`main(argv): Promise<number>`；`pnpm census pages`、`pnpm census run [--offline] [--no-images] [--date YYYY-MM-DD]`
- 输出目录 `governance/census/<日期>/`：`report.html`、`report.md`、`candidates.json`、`simulation.json`、`structures.json`、`values.json`、`sources.json`、`img/*.png`

- [ ] **Step 1: 加依赖**

在 `tools/figma/package.json` 的 `dependencies` 中加入 `"@ddmc-ds/governance": "workspace:*"`，变为：

```json
"dependencies": {
  "@ddmc-ds/governance": "workspace:*",
  "zod": "^4.6.0"
}
```

Run: `cd ~/App/ddmc-ds && pnpm install`
Expected: 安装成功，`tools/figma/node_modules/@ddmc-ds/governance` 链接到 `tools/governance`。

- [ ] **Step 2: 写失败的测试 `tools/figma/test/run.test.ts`**

```ts
import { existsSync, mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { loadPending } from '@ddmc-ds/governance'
import { describe, expect, it } from 'vitest'
import { parseCensusConfig } from '../src/config.js'
import { downloadStructureImages, imageFileName, nodeIdFromImageFile } from '../src/images.js'
import { parseSnapRules } from '../src/rules.js'
import { runCensus } from '../src/run.js'
import type { FigmaNode, StructureGroup } from '../src/types.js'
import { n, solid } from './helpers.js'

const rules = parseSnapRules(JSON.parse(readFileSync(new URL('../snap-rules.json', import.meta.url), 'utf8')))

const text = (id: string) =>
  n('TEXT', id, {
    style: { fontFamily: 'PingFang SC', fontWeight: 500, fontSize: 14, lineHeightPx: 20, lineHeightUnit: 'PIXELS' },
    fills: [solid(0.102, 0.102, 0.102)],
  })

const card = (id: string): FigmaNode =>
  n('FRAME', `${id}:0`, {
    name: '商品卡',
    layoutMode: 'VERTICAL',
    itemSpacing: 6,
    fills: [solid(1, 1, 1)],
    absoluteBoundingBox: { x: 0, y: 0, width: 165, height: 240 },
    children: [n('RECTANGLE', `${id}:1`, { fills: [{ type: 'IMAGE' }] }), text(`${id}:2`), text(`${id}:3`)],
  })

const FILES: Record<string, { name: string; pages: { id: string; name: string; children: FigmaNode[] }[] }> = {
  UIKIT: {
    name: 'UI-Kits',
    pages: [{ id: '0:1', name: 'App全链路页面', children: [n('FRAME', '1:1', { name: '商详', children: [card('2'), card('3'), card('4')] }), n('FRAME', '1:9', { name: '空屏' })] }],
  },
}

/** 模拟 Figma 接口：文件信息、节点、截图地址；img.test 上的地址返回 PNG 字节 */
function fakeFigma() {
  const paths: string[] = []
  const fetchImpl = (async (input: string | URL | Request) => {
    const url = new URL(String(input))
    paths.push(url.pathname)
    const json = (body: unknown) => new Response(JSON.stringify(body))
    if (url.hostname === 'img.test') return new Response(new Uint8Array([137, 80, 78, 71]))
    const [, , kind, fileKey, sub] = url.pathname.split('/')
    const file = FILES[fileKey]
    if (!file) return new Response('', { status: 404 })
    const ids = (url.searchParams.get('ids') ?? '').split(',')
    if (kind === 'images') return json({ err: null, images: Object.fromEntries(ids.map((id) => [id, `https://img.test/${id}.png`])) })
    if (kind === 'files' && !sub) {
      return json({
        name: file.name,
        version: '7',
        lastModified: '2026-09-24',
        document: { id: '0:0', type: 'DOCUMENT', children: file.pages.map((p) => ({ id: p.id, name: p.name, type: 'CANVAS' })) },
      })
    }
    const shallow = url.searchParams.get('depth') === '1'
    const nodes: Record<string, unknown> = {}
    for (const id of ids) {
      const page = file.pages.find((p) => p.id === id)
      if (page) {
        const children = shallow ? page.children.map((c) => ({ id: c.id, name: c.name, type: c.type })) : page.children
        nodes[id] = { document: { id: page.id, name: page.name, type: 'CANVAS', children }, components: {}, componentSets: {} }
      } else {
        const top = file.pages.flatMap((p) => p.children).find((c) => c.id === id)
        nodes[id] = top ? { document: top, components: {}, componentSets: {} } : null
      }
    }
    return json({ nodes })
  }) as typeof fetch
  return { fetchImpl, paths }
}

const config = parseCensusConfig({ sources: [{ fileKey: 'UIKIT', label: '全链路页面', role: 'pages', pages: ['0:1'] }], minIntervalMs: 0 })

describe('runCensus', () => {
  it('联网跑一遍：写出报告与数据文件、下载截图、生成待确认项；再离线重跑沿用缓存与截图', async () => {
    const root = mkdtempSync(join(tmpdir(), 'census-root-'))
    const cacheDir = join(root, 'cache')
    const { fetchImpl, paths } = fakeFigma()
    const first = await runCensus({ root, cacheDir, config, rules, offline: false, images: true, date: '2026-09-24', token: 'TOKEN', fetchImpl, log: () => {} })

    const outDir = join(root, 'governance', 'census', '2026-09-24')
    expect(first.outDir).toBe(outDir)
    for (const f of ['report.html', 'report.md', 'candidates.json', 'simulation.json', 'structures.json', 'values.json', 'sources.json']) {
      expect(existsSync(join(outDir, f))).toBe(true)
    }
    const group = first.result.structures.candidates[0]
    expect(group.count).toBe(3)
    const shot = first.result.images[group.samples[0].nodeId]
    expect(shot).toBe(`img/${imageFileName(group.samples[0].nodeId)}`)
    expect(existsSync(join(outDir, shot))).toBe(true)
    const ids = loadPending(root, 0).items.map((i) => i.id)
    expect(ids).toEqual(expect.arrayContaining(['scale.color', 'scale.textStyles', 'scale.spacing', group.id]))
    expect(first.pendingCount).toBe(ids.length)
    expect(first.requests).toBeGreaterThan(0)
    expect(paths.some((p) => p.startsWith('/v1/images/'))).toBe(true)

    const offlineFetch = (async () => {
      throw new Error('离线时不应访问网络')
    }) as typeof fetch
    const second = await runCensus({ root, cacheDir, config, rules, offline: true, images: true, date: '2026-09-24', token: null, fetchImpl: offlineFetch, log: () => {} })
    expect(second.requests).toBe(0)
    expect(second.result.images).toEqual(first.result.images)
    expect(readFileSync(join(outDir, 'report.html'), 'utf8')).toContain('候选组件')
  })
})

describe('截图', () => {
  it('节点 id 与文件名互转', () => {
    expect(imageFileName('12:34')).toBe('12-34.png')
    expect(nodeIdFromImageFile('12-34.png')).toBe('12:34')
    expect(nodeIdFromImageFile(imageFileName('I1:2;3:4'))).toBe('I1:2;3:4')
  })

  it('按文件分批请求截图地址，最多 max 张，没有地址的跳过', async () => {
    const calls: string[][] = []
    const downloaded: string[] = []
    const client = {
      getImageUrls: async (_fileKey: string, ids: string[]) => {
        calls.push(ids)
        return Object.fromEntries(ids.map((id) => [id, id === 'B:1' ? null : `https://img.test/${id}`]))
      },
      download: async (url: string) => {
        downloaded.push(url)
      },
    }
    const group = (id: string): StructureGroup => ({
      id: `component.${id}`, hash: id, signature: '', count: 3, nodeCount: 3, frames: 1, pages: [], names: [], detachedFrom: null,
      samples: [{ fileKey: 'F', pageName: 'p', frameId: null, frameName: null, nodeId: `${id}:1`, nodeName: 'n', width: 1, height: 1 }],
    })
    const result = await downloadStructureImages(client, [group('A'), group('B'), group('C'), group('D')], { outDir: '/tmp/x', scale: 1, max: 3, batchSize: 2 })
    expect(calls).toEqual([['A:1', 'B:1'], ['C:1']])
    expect(Object.keys(result)).toEqual(['A:1', 'C:1'])
    expect(downloaded).toEqual(['https://img.test/A:1', 'https://img.test/C:1'])
  })
})
```

- [ ] **Step 3: 运行测试，确认失败**

Run: `cd ~/App/ddmc-ds/tools/figma && pnpm exec vitest run run`
Expected: FAIL，找不到 `../src/run.js`、`../src/images.js`。

- [ ] **Step 4: 实现 `tools/figma/src/images.ts`**

```ts
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import type { FigmaClient } from './client.js'
import type { StructureGroup } from './types.js'

/** 节点 id 里的「:」「;」换成文件名可用的「-」「_」（节点 id 本身不含这两个字符） */
export function imageFileName(nodeId: string): string {
  return `${nodeId.replace(/:/g, '-').replace(/;/g, '_')}.png`
}

export function nodeIdFromImageFile(file: string): string {
  return file.replace(/\.png$/, '').replace(/-/g, ':').replace(/_/g, ';')
}

/** 已下载的截图（离线重新分析时沿用） */
export function existingImages(outDir: string): Record<string, string> {
  const dir = join(outDir, 'img')
  if (!existsSync(dir)) return {}
  const result: Record<string, string> = {}
  for (const file of readdirSync(dir)) {
    if (file.endsWith('.png')) result[nodeIdFromImageFile(file)] = `img/${file}`
  }
  return result
}

/** 为每组结构的第一个示例下载截图，最多 max 张 */
export async function downloadStructureImages(
  client: Pick<FigmaClient, 'getImageUrls' | 'download'>,
  groups: StructureGroup[],
  opts: { outDir: string; scale: number; max: number; batchSize?: number; log?: (message: string) => void },
): Promise<Record<string, string>> {
  const byFile = new Map<string, string[]>()
  const picked = new Set<string>()
  for (const g of groups) {
    const sample = g.samples[0]
    if (!sample || picked.has(sample.nodeId)) continue
    if (picked.size >= opts.max) break
    picked.add(sample.nodeId)
    byFile.set(sample.fileKey, [...(byFile.get(sample.fileKey) ?? []), sample.nodeId])
  }
  const result: Record<string, string> = {}
  const batchSize = opts.batchSize ?? 20
  for (const [fileKey, ids] of byFile) {
    for (let i = 0; i < ids.length; i += batchSize) {
      const batch = ids.slice(i, i + batchSize)
      const urls = await client.getImageUrls(fileKey, batch, opts.scale)
      for (const id of batch) {
        const url = urls[id]
        if (!url) {
          opts.log?.(`节点 ${id} 没有生成截图，跳过`)
          continue
        }
        const rel = `img/${imageFileName(id)}`
        await client.download(url, join(opts.outDir, rel))
        result[id] = rel
      }
    }
  }
  return result
}
```

- [ ] **Step 5: 实现 `tools/figma/src/pending-items.ts`**

```ts
import type { PendingItem } from '@ddmc-ds/governance'
import { GROUP_LABELS, groupAnchor } from './labels.js'
import { pct } from './report-md.js'
import type { AnalysisResult, ScaleGroup } from './types.js'

function list(values: (number | string)[], limit = 20): string {
  if (values.length === 0) return '无'
  const shown = values.slice(0, limit).join(' / ')
  return values.length > limit ? `${shown} 等 ${values.length} 档` : shown
}

/** 由普查结果生成阶段 0 的待确认项：各类候选阶梯（每类一条，批量确认）与每组候选组件 */
export function censusItems(r: AnalysisResult, reportRef: string): PendingItem[] {
  const items: PendingItem[] = []
  const coverage = (group: ScaleGroup): string => pct(r.snap.coverage.find((c) => c.group === group)?.coverage ?? 0)
  const ref = (anchor: string): string => `${reportRef}#${anchor}`

  const colors = r.candidates.colors
  if (colors.clusters.length + colors.lowFrequency.length > 0) {
    items.push({
      id: 'scale.color',
      phase: 0,
      kind: 'scale',
      title: '候选色板',
      summary: `${colors.clusters.length} 个候选色，低频 ${colors.lowFrequency.length} 个；候选覆盖率 ${coverage('color')}`,
      ref: ref(groupAnchor('color')),
    })
  }

  const t = r.candidates.typography
  if (t.styles.length + t.lowFrequencyStyles.length > 0) {
    items.push({
      id: 'scale.textStyles',
      phase: 0,
      kind: 'scale',
      title: '候选文字样式',
      summary:
        `${t.styles.length} 个组合；字号 ${list(t.fontSizes.steps.map((s) => s.value))}；` +
        `字重 ${list(t.fontWeights.steps.map((s) => s.value))}；行高 ${list(t.lineHeights.steps.map((s) => s.value))}；` +
        `候选覆盖率 ${coverage('typography')}`,
      ref: ref(groupAnchor('typography')),
    })
  }

  for (const scale of r.candidates.numeric) {
    if (scale.total === 0) continue
    const best = [...scale.baseUnits].sort((a, b) => b.share - a.share || b.base - a.base)[0]
    const base = best && best.share > 0 ? `；以 ${best.base} 为基数覆盖 ${pct(best.share)}` : ''
    items.push({
      id: `scale.${scale.group}`,
      phase: 0,
      kind: 'scale',
      title: `候选${GROUP_LABELS[scale.group]}阶梯`,
      summary: `候选：${list(scale.steps.map((s) => s.value))}${base}；候选覆盖率 ${coverage(scale.group)}`,
      ref: ref(groupAnchor(scale.group)),
    })
  }

  const exact: ['gradient' | 'shadow', number, number][] = [
    ['gradient', r.candidates.gradients.items.length, r.candidates.gradients.lowFrequency.length],
    ['shadow', r.candidates.shadows.items.length, r.candidates.shadows.lowFrequency.length],
  ]
  for (const [group, count, low] of exact) {
    if (count + low === 0) continue
    items.push({
      id: `scale.${group}`,
      phase: 0,
      kind: 'scale',
      title: `候选${GROUP_LABELS[group]}`,
      summary: `${count} 个候选，低频 ${low} 个；候选覆盖率 ${coverage(group)}`,
      ref: ref(groupAnchor(group)),
    })
  }

  for (const g of r.structures.candidates) {
    const detached = g.detachedFrom ? `；与库组件「${g.detachedFrom}」结构一致` : ''
    items.push({
      id: g.id,
      phase: 0,
      kind: 'component',
      title: `候选组件：${g.names[0]?.name ?? '未命名结构'}`,
      summary: `出现 ${g.count} 次，分布在 ${g.frames} 屏；页面：${g.pages.join('、')}${detached}`,
      ref: ref(`component-${g.hash}`),
    })
  }
  return items
}
```

- [ ] **Step 6: 实现 `tools/figma/src/run.ts`**

```ts
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { loadDecisions, loadPending, mergeItems, savePending } from '@ddmc-ds/governance'
import { analyze } from './analyze.js'
import { FigmaClient } from './client.js'
import type { CensusConfig } from './config.js'
import { fetchSource, type SourceInfo } from './fetch-sources.js'
import { downloadStructureImages, existingImages } from './images.js'
import { censusItems } from './pending-items.js'
import { renderHtml } from './report-html.js'
import { renderMarkdown } from './report-md.js'
import type { SnapRules } from './rules.js'
import type { AnalysisResult, SourceTree } from './types.js'

export interface RunOptions {
  /** 仓库根目录：输出写到 <root>/governance/ */
  root: string
  cacheDir: string
  config: CensusConfig
  rules: SnapRules
  offline: boolean
  images: boolean
  /** YYYY-MM-DD，决定输出目录 */
  date: string
  token: string | null
  fetchImpl?: typeof fetch
  sleep?: (ms: number) => Promise<void>
  log: (message: string) => void
}

export interface RunOutcome {
  outDir: string
  result: AnalysisResult
  requests: number
  pendingCount: number
}

export async function runCensus(o: RunOptions): Promise<RunOutcome> {
  const client = new FigmaClient({
    token: o.token,
    cacheDir: o.cacheDir,
    offline: o.offline,
    minIntervalMs: o.config.minIntervalMs,
    fetchImpl: o.fetchImpl,
    sleep: o.sleep,
    log: o.log,
  })

  const infos: SourceInfo[] = []
  const trees: SourceTree[] = []
  for (const source of o.config.sources) {
    o.log(`读取「${source.label}」…`)
    const fetched = await fetchSource(client, source, { batchSize: o.config.batchSize, log: o.log })
    infos.push(fetched.info)
    trees.push(...fetched.trees)
  }

  o.log('分析取值与结构…')
  const core = analyze(trees, o.rules, o.config.structure)

  const outDir = join(o.root, 'governance', 'census', o.date)
  mkdirSync(outDir, { recursive: true })
  let images = existingImages(outDir)
  if (o.images && !o.offline) {
    o.log('下载候选组件截图…')
    const fresh = await downloadStructureImages(client, [...core.structures.candidates, ...core.structures.detached], {
      outDir,
      scale: o.config.imageScale,
      max: o.config.maxImages,
      log: o.log,
    })
    images = { ...images, ...fresh }
  }

  const result: AnalysisResult = {
    ...core,
    generatedAt: new Date().toISOString(),
    sources: infos.map((i) => ({
      label: i.label,
      fileKey: i.fileKey,
      fileName: i.fileName,
      role: i.role,
      version: i.version,
      pages: i.pages.filter((p) => p.selected).map((p) => p.name),
    })),
    images,
  }

  const write = (name: string, content: string): void => writeFileSync(join(outDir, name), content)
  const json = (v: unknown): string => `${JSON.stringify(v, null, 2)}\n`
  write('report.html', renderHtml(result))
  write('report.md', renderMarkdown(result))
  write('candidates.json', json(result.candidates))
  write('simulation.json', json(result.snap))
  write('structures.json', json(result.structures))
  write('values.json', json(result.values))
  write(
    'sources.json',
    json({
      generatedAt: result.generatedAt,
      sources: result.sources,
      stats: result.stats,
      occurrenceCount: result.occurrenceCount,
      boundCount: result.boundCount,
      unboundFrames: result.unboundFrames,
    }),
  )

  const pending = mergeItems(loadPending(o.root, 0), loadDecisions(o.root, 0), censusItems(result, `governance/census/${o.date}/report.html`))
  savePending(o.root, 0, pending)

  return { outDir, result, requests: client.requestCount, pendingCount: pending.items.length }
}
```

- [ ] **Step 7: 实现 `tools/figma/src/cli.ts`**

```ts
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { FigmaClient, RateLimitError } from './client.js'
import { loadCensusConfig, loadToken } from './config.js'
import { describeSource } from './fetch-sources.js'
import { REPO_ROOT, TOOL_ROOT } from './paths.js'
import { loadSnapRules } from './rules.js'
import { runCensus } from './run.js'

const USAGE = `用法：
  pnpm census pages                                   列出各来源文件的页面，以及是否纳入普查（✓）
  pnpm census run [--offline] [--no-images] [--date YYYY-MM-DD]
                                                      执行普查，输出到 governance/census/<日期>/
    --offline     只用本地缓存，不访问 Figma（调整规则后重新分析时用）
    --no-images   不下载候选组件截图`

const OPTIONS = {
  offline: { type: 'boolean', default: false },
  'no-images': { type: 'boolean', default: false },
  date: { type: 'string' },
} as const

export async function main(argv: string[]): Promise<number> {
  const log = (message: string): void => console.log(message)
  try {
    const { positionals, values } = parseArgs({ args: argv, allowPositionals: true, options: OPTIONS })
    const cmd = positionals[0]
    if (cmd !== 'pages' && cmd !== 'run') {
      console.log(USAGE)
      return cmd ? 1 : 0
    }
    const config = loadCensusConfig(join(TOOL_ROOT, 'census.config.json'))
    const cacheDir = join(TOOL_ROOT, '.cache')

    if (cmd === 'pages') {
      const client = new FigmaClient({ token: loadToken(REPO_ROOT), cacheDir, minIntervalMs: config.minIntervalMs, log })
      for (const source of config.sources) {
        const info = await describeSource(client, source)
        console.log(`\n「${info.label}」${info.fileName}（${info.fileKey}，版本 ${info.version}）`)
        for (const p of info.pages) console.log(`  ${p.selected ? '✓' : ' '} ${p.id}  ${p.name}`)
      }
      console.log(`\n共发出 ${client.requestCount} 次接口请求。`)
      return 0
    }

    const offline = values.offline === true
    const date = values.date ?? new Date().toISOString().slice(0, 10)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      console.error('日期格式应为 YYYY-MM-DD')
      return 1
    }
    const outcome = await runCensus({
      root: REPO_ROOT,
      cacheDir,
      config,
      rules: loadSnapRules(join(TOOL_ROOT, 'snap-rules.json')),
      offline,
      images: values['no-images'] !== true,
      date,
      token: offline ? null : loadToken(REPO_ROOT),
      log,
    })
    const r = outcome.result
    console.log(`\n普查完成：${outcome.outDir}`)
    console.log(`  接口请求 ${outcome.requests} 次；取值 ${r.occurrenceCount} 次；候选覆盖率 ${(r.snap.overall * 100).toFixed(1)}%`)
    console.log(
      `  候选色 ${r.candidates.colors.clusters.length} 个；文字样式 ${r.candidates.typography.styles.length} 个；` +
        `候选组件 ${r.structures.candidates.length} 组；疑似拆散的实例 ${r.structures.detached.length} 组`,
    )
    console.log(`  待确认项 ${outcome.pendingCount} 条（governance/pending/phase-0.json）`)
    return 0
  } catch (e) {
    console.error(e instanceof RateLimitError ? `限流：${e.message}` : `出错：${(e as Error).message}`)
    return 1
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then((code) => process.exit(code))
}
```

- [ ] **Step 8: 运行测试、类型检查与命令行冒烟**

Run: `cd ~/App/ddmc-ds/tools/figma && pnpm test && pnpm typecheck`
Expected: 全部 PASS；`tsc` 无输出。

Run: `cd ~/App/ddmc-ds && pnpm census`
Expected: 打印用法，退出码 0。

Run: `cd ~/App/ddmc-ds && env -u FIGMA_TOKEN pnpm census pages`（仓库里还没有 `.env.local` 时）
Expected: 打印「出错：未找到 FIGMA_TOKEN。请在仓库根目录新建 .env.local…」，退出码 1，不发出任何请求。

- [ ] **Step 9: 提交**

```bash
cd ~/App/ddmc-ds
git add tools/figma pnpm-lock.yaml
git commit -m "feat(figma-tools): 普查流程与命令行——抓取、分析、截图、输出报告与数据文件、生成阶段 0 待确认项；支持离线重新分析"
```

---

### Task 12: 写死数值检查脚本与豁免清单

**Files:**
- Create: `tools/token-lint/package.json`、`tools/token-lint/tsconfig.json`、`tools/token-lint/vitest.config.ts`、`tools/token-lint/exemptions.json`
- Create: `tools/token-lint/src/config.ts`、`tools/token-lint/src/checks.ts`、`tools/token-lint/src/scan-ts.ts`、`tools/token-lint/src/scan-css.ts`、`tools/token-lint/src/lint.ts`、`tools/token-lint/src/cli.ts`
- Test: `tools/token-lint/test/checks.test.ts`、`tools/token-lint/test/scan-ts.test.ts`、`tools/token-lint/test/scan-css.test.ts`、`tools/token-lint/test/lint.test.ts`

**Interfaces:**
- Produces（包 `@ddmc-ds/token-lint`）：
  - `config.ts`：`lintConfigSchema`、`type LintConfig`、`loadLintConfig(path)`、`loadPrimitives(manifestPath): Set<string> | null`
  - `checks.ts`：`type RuleId = 'TL_ARBITRARY' | 'TL_COLOR' | 'TL_LENGTH' | 'TL_PRIMITIVE'`、`interface Violation`、`MESSAGES`、`findArbitrary`、`findColor`、`findLength`、`isWholeLength`、`findVarRefs`
  - `scanTs(file, text, cfg, primitives)`、`scanCss(file, text, cfg, primitives)`、`lint(root, cfg, paths?)`、`main(argv, root?, configPath?, out?)`
  - 命令行：`pnpm lint:tokens [相对仓库根目录的文件…]`；有问题时退出码 1
- **交给阶段 1 的约定**：tokens 包必须生成 `packages/tokens/dist/tokens.json`，至少包含 `{ "tokens": [{ "cssVar": "--color-green-500", "tier": "primitive" | "semantic" | "component" }] }`；有了它 `TL_PRIMITIVE` 才会启用，在此之前跳过并提示

检查规则：

| 规则 | 范围 | 说明 |
|---|---|---|
| `TL_ARBITRARY` | TS/TSX 的所有字符串；CSS 的 `@apply` | Tailwind 任意值（`p-[13px]`、`bg-[#F7F7F7]`）与任意属性（`[mask-type:alpha]`）；变体里的方括号（`data-[state=open]:`）不算 |
| `TL_COLOR` | TS/TSX 的所有字符串；CSS 声明 | hex、`rgb()`/`hsl()` 等颜色函数；样式对象里颜色类属性的值不含 `var(` 的也算（拦截 `'red'` 这类颜色名） |
| `TL_LENGTH` | 样式对象（JSX `style`、`CSSProperties` 类型的对象）；CSS 声明；以及整串就是长度的字符串（如 `'375px'`） | 带单位的长度（非 0）；样式对象里非 0 的数字（React 按 px 处理），`unitlessProperties` 除外；百分比按 `allowPercentages` |
| `TL_PRIMITIVE` | TS/TSX 字符串与 CSS 声明中的 `var(--x)`、Tailwind `(--x)` | 引用了设计变量清单里 `tier` 为 `primitive` 的变量 |

注释、导入路径、JSX 文案不检查。已知局限：先赋给变量再放进 `style` 的数字（`const GAP = 12`）查不出来。

- [ ] **Step 1: 包配置与豁免清单**

`tools/token-lint/package.json`：

```json
{
  "name": "@ddmc-ds/token-lint",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "vitest run",
    "typecheck": "tsc -p tsconfig.json"
  },
  "dependencies": {
    "tinyglobby": "^0.2.17",
    "typescript": "~5.9.3",
    "zod": "^4.6.0"
  },
  "devDependencies": {
    "@types/node": "^24.0.0",
    "tsx": "^4.23.15",
    "vite": "^8.3.0",
    "vitest": "^4.1.11"
  }
}
```

`tools/token-lint/tsconfig.json`：

```json
{
  "extends": "../../tsconfig.base.json",
  "include": ["src", "test", "vitest.config.ts"]
}
```

`tools/token-lint/vitest.config.ts`：

```ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: { environment: 'node', include: ['test/**/*.test.ts'] },
})
```

`tools/token-lint/exemptions.json`（待确认项 `rules.lintExemptions` 指向这个文件）：

```json
{
  "description": "写死数值检查的范围与豁免（阶段 0 由设计负责人确认后生效）",
  "files": {
    "include": [
      "packages/*/src/**/*.{ts,tsx,css}",
      "apps/*/src/**/*.{ts,tsx,css}",
      "content/pages/*/drafts/**/*.{ts,tsx,css}"
    ],
    "exclude": ["packages/tokens/**", "**/*.test.{ts,tsx}", "**/*.demos.tsx", "**/node_modules/**", "**/dist/**"]
  },
  "allowedValues": ["0", "auto", "none", "inherit", "initial", "unset", "transparent", "currentColor", "100%", "fit-content", "max-content", "min-content"],
  "allowPercentages": true,
  "unitlessProperties": ["flex", "flexGrow", "flexShrink", "order", "aspectRatio", "gridRow", "gridColumn", "gridRowStart", "gridRowEnd", "gridColumnStart", "gridColumnEnd"],
  "tokensManifest": "packages/tokens/dist/tokens.json"
}
```

Run: `cd ~/App/ddmc-ds && pnpm install`
Expected: 安装成功。

- [ ] **Step 2: 写失败的测试**

`tools/token-lint/test/checks.test.ts`：

```ts
import { describe, expect, it } from 'vitest'
import { findArbitrary, findColor, findLength, findVarRefs, isWholeLength } from '../src/checks.js'

describe('findArbitrary', () => {
  it('识别任意值与任意属性（含变体、!important、负号）', () => {
    expect(findArbitrary('flex p-[13px] bg-brand')).toBe('p-[13px]')
    expect(findArbitrary('hover:bg-[#F7F7F7]')).toBe('hover:bg-[#F7F7F7]')
    expect(findArbitrary('[mask-type:alpha]')).toBe('[mask-type:alpha]')
    expect(findArbitrary('!-mt-[2px]')).toBe('!-mt-[2px]')
  })
  it('变体里的方括号不算；普通类名不算', () => {
    expect(findArbitrary('data-[state=open]:bg-page')).toBeNull()
    expect(findArbitrary('p-3 text-primary')).toBeNull()
  })
})

describe('findColor / findLength', () => {
  it('颜色：hex 与颜色函数', () => {
    expect(findColor("'#F7F7F7'")).toBe('#F7F7F7')
    expect(findColor('rgba(0, 0, 0, .5)')).toBe('rgba(')
    expect(findColor('#main')).toBeNull()
    expect(findColor('#12345')).toBeNull()
  })
  it('长度：跳过 0，百分比按配置', () => {
    expect(findLength('0px 12px', true)).toBe('12px')
    expect(findLength('calc(100% - var(--space-page-gutter))', true)).toBeNull()
    expect(findLength('50%', false)).toBe('50%')
    expect(findLength('translateY(-2px)', true)).toBe('-2px')
    expect(isWholeLength('375px')).toBe(true)
    expect(isWholeLength('宽 375px')).toBe(false)
  })
  it('变量引用：var() 与 Tailwind 的 (--x) 写法', () => {
    expect(findVarRefs('var(--color-green-500) bg-(--color-green-100)')).toEqual(['--color-green-500', '--color-green-100'])
  })
})
```

`tools/token-lint/test/scan-ts.test.ts`：

```ts
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { LintConfig } from '../src/config.js'
import { scanTs } from '../src/scan-ts.js'

const cfg: LintConfig = JSON.parse(readFileSync(new URL('../exemptions.json', import.meta.url), 'utf8'))
const scan = (code: string, primitives: Set<string> | null = null) =>
  scanTs('x.tsx', code, cfg, primitives).map((v) => `${v.rule}:${v.text}`)

describe('scanTs', () => {
  it('className 里的 Tailwind 任意值', () => {
    expect(scan('const a = <div className="p-[13px] bg-brand" />')).toEqual(['TL_ARBITRARY:p-[13px]'])
    expect(scan('const a = <div className={`p-[2px] ${x}`} />')).toEqual(['TL_ARBITRARY:p-[2px]'])
  })

  it('style 里写死的数字与长度；无单位属性、百分比、0 放行', () => {
    expect(scan("const a = <div style={{ padding: 12, flex: 1, width: '100%', top: '-26.08%', margin: 0 }} />")).toEqual(['TL_LENGTH:12'])
    expect(scan('const a = <div style={{ marginTop: -4 }} />')).toEqual(['TL_LENGTH:-4'])
    expect(scan("const a = <div style={{ border: '1px solid var(--color-border-default)' }} />")).toEqual(['TL_LENGTH:1px'])
  })

  it('颜色：字面量一律拦截；颜色属性不用变量也拦截', () => {
    expect(scan("const c = '#F7F7F7'")).toEqual(['TL_COLOR:#F7F7F7'])
    expect(scan("const a = <div style={{ color: 'red' }} />")).toEqual(['TL_COLOR:red'])
    expect(scan("const a = <div style={{ color: 'var(--color-text-primary)', background: 'transparent' }} />")).toEqual([])
  })

  it('注释、导入路径、普通文案里的数值不算；整串长度字面量算', () => {
    expect(scan("// Figma 里是 #F7F7F7\nimport './a.css'\nconst label = '宽 375px 的屏'")).toEqual([])
    expect(scan("const w = '375px'")).toEqual(['TL_LENGTH:375px'])
  })

  it('CSSProperties 类型的对象按样式检查', () => {
    expect(scan("import type { CSSProperties } from 'react'\nconst s: CSSProperties = { gap: 8 }")).toEqual(['TL_LENGTH:8'])
  })

  it('引用原始值：var() 与 Tailwind (--x) 写法', () => {
    const primitives = new Set(['--color-green-500'])
    const code = 'const a = <div style={{ color: \'var(--color-green-500)\' }} className="bg-(--color-green-500)" />'
    expect(scan(code, primitives)).toEqual(['TL_PRIMITIVE:--color-green-500', 'TL_PRIMITIVE:--color-green-500'])
  })

  it('报告行号与列号', () => {
    const [v] = scanTs('x.tsx', "const a = 1\nconst c = '#FFF'", cfg, null)
    expect([v.line, v.column]).toEqual([2, 11])
  })
})
```

`tools/token-lint/test/scan-css.test.ts`：

```ts
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { LintConfig } from '../src/config.js'
import { scanCss } from '../src/scan-css.js'

const cfg: LintConfig = JSON.parse(readFileSync(new URL('../exemptions.json', import.meta.url), 'utf8'))
const scan = (css: string, primitives: Set<string> | null = null) =>
  scanCss('x.css', css, cfg, primitives).map((v) => `${v.rule}:${v.text}@${v.line}`)

describe('scanCss', () => {
  it('声明里的颜色与长度；0、百分比、变量放行；注释与媒体查询不算', () => {
    const css =
      '/* #fff 12px */\n' +
      '.a { color: #fff; padding: 12px; margin: 0; width: 50%; --adm-color-primary: var(--color-brand-default); }\n' +
      '@media (min-width: 375px) { .b { gap: var(--space-3); } }'
    expect(scan(css)).toEqual(['TL_COLOR:#fff@2', 'TL_LENGTH:12px@2'])
  })

  it('@apply 里的任意值、引用原始值', () => {
    expect(scan('.a { @apply p-[3px]; }')).toEqual(['TL_ARBITRARY:p-[3px]@1'])
    expect(scan('.a { color: var(--color-green-500); }', new Set(['--color-green-500']))).toEqual(['TL_PRIMITIVE:--color-green-500@1'])
  })
})
```

`tools/token-lint/test/lint.test.ts`：

```ts
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { main } from '../src/cli.js'
import { loadLintConfig } from '../src/config.js'
import { lint } from '../src/lint.js'

const configPath = fileURLToPath(new URL('../exemptions.json', import.meta.url))
const cfg = loadLintConfig(configPath)

function repo(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'lint-'))
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), content)
  }
  return root
}

function capture() {
  const logs: string[] = []
  return { logs, out: { log: (s: string) => logs.push(s), error: (s: string) => logs.push(s) } }
}

describe('lint', () => {
  it('按范围扫描：示例、测试、tokens 包不检查；清单存在时启用原始值检查', () => {
    const root = repo({
      'packages/ui/src/button/Button.tsx': 'export const B = () => <button style={{ padding: 12 }} />',
      'packages/ui/src/button/button.demos.tsx': 'export const D = () => <div style={{ width: 300 }} />',
      'packages/ui/src/button/Button.test.tsx': "const c = '#fff'",
      'packages/tokens/src/x.ts': "export const c = '#fff'",
      'packages/ui/src/theme.css': '.a { color: var(--color-green-500); }',
      'packages/tokens/dist/tokens.json': JSON.stringify({ tokens: [{ cssVar: '--color-green-500', tier: 'primitive' }] }),
    })
    const result = lint(root, cfg)
    expect(result.files).toEqual(['packages/ui/src/button/Button.tsx', 'packages/ui/src/theme.css'])
    expect(result.primitiveCheck).toBe(true)
    expect(result.violations.map((v) => `${v.file}:${v.rule}`)).toEqual([
      'packages/ui/src/button/Button.tsx:TL_LENGTH',
      'packages/ui/src/theme.css:TL_PRIMITIVE',
    ])
  })
})

describe('命令行', () => {
  it('没有文件时通过并提示', () => {
    const { logs, out } = capture()
    expect(main([], repo({}), configPath, out)).toBe(0)
    expect(logs).toContain('没有需要检查的文件。')
  })

  it('有问题时列出位置并以非零状态退出；缺清单时提示跳过原始值检查', () => {
    const { logs, out } = capture()
    const root = repo({ 'packages/ui/src/a.tsx': "const c = '#fff'" })
    expect(main([], root, configPath, out)).toBe(1)
    expect(logs.some((l) => l.startsWith('packages/ui/src/a.tsx:1:11  TL_COLOR'))).toBe(true)
    expect(logs.some((l) => l.includes('跳过「引用原始值」检查'))).toBe(true)
  })

  it('可以只检查指定文件', () => {
    const { out } = capture()
    const root = repo({ 'packages/ui/src/a.tsx': "const c = '#fff'", 'packages/ui/src/b.tsx': 'export const ok = 1' })
    expect(main(['packages/ui/src/b.tsx'], root, configPath, out)).toBe(0)
  })
})
```

- [ ] **Step 3: 运行测试，确认失败**

Run: `cd ~/App/ddmc-ds/tools/token-lint && pnpm test`
Expected: FAIL，找不到 `../src/checks.js` 等模块。

- [ ] **Step 4: 实现 `tools/token-lint/src/config.ts`**

```ts
import { existsSync, readFileSync } from 'node:fs'
import { z } from 'zod'

export const lintConfigSchema = z.object({
  description: z.string().optional(),
  files: z.object({ include: z.array(z.string()).min(1), exclude: z.array(z.string()) }),
  allowedValues: z.array(z.string()),
  allowPercentages: z.boolean(),
  unitlessProperties: z.array(z.string()),
  /** 设计变量清单（阶段 1 起由 tokens 包生成）：{ tokens: [{ cssVar, tier }] } */
  tokensManifest: z.string(),
})

export type LintConfig = z.infer<typeof lintConfigSchema>

export function loadLintConfig(path: string): LintConfig {
  const parsed = lintConfigSchema.safeParse(JSON.parse(readFileSync(path, 'utf8')))
  if (!parsed.success) throw new Error(`检查配置格式错误：${path}\n${z.prettifyError(parsed.error)}`)
  return parsed.data
}

const manifestSchema = z.object({
  tokens: z.array(z.object({ cssVar: z.string(), tier: z.enum(['primitive', 'semantic', 'component']) })),
})

/** 设计变量清单里原始值的 CSS 变量名；清单不存在时返回 null（跳过 TL_PRIMITIVE） */
export function loadPrimitives(path: string): Set<string> | null {
  if (!existsSync(path)) return null
  const parsed = manifestSchema.safeParse(JSON.parse(readFileSync(path, 'utf8')))
  if (!parsed.success) throw new Error(`设计变量清单格式错误：${path}\n${z.prettifyError(parsed.error)}`)
  return new Set(parsed.data.tokens.filter((t) => t.tier === 'primitive').map((t) => t.cssVar))
}
```

- [ ] **Step 5: 实现 `tools/token-lint/src/checks.ts`**

```ts
export type RuleId = 'TL_ARBITRARY' | 'TL_COLOR' | 'TL_LENGTH' | 'TL_PRIMITIVE'

export interface Violation {
  file: string
  line: number
  column: number
  rule: RuleId
  message: string
  text: string
}

export const MESSAGES: Record<RuleId, string> = {
  TL_ARBITRARY: '禁止使用 Tailwind 任意值写法，请改用设计变量对应的类名',
  TL_COLOR: '禁止写死颜色，请改用设计变量',
  TL_LENGTH: '禁止写死尺寸或数值，请改用设计变量',
  TL_PRIMITIVE: '不能直接引用原始值，请改用语义值或组件值',
}

const HEX = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![0-9a-zA-Z])/
const COLOR_FUNC = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/i
const UNITS = 'px|rem|em|vh|vw|vmin|vmax|dvh|svh|lvh|pt'
const LENGTH = new RegExp(`(?<![\\w.#-])-?(?:\\d+\\.?\\d*|\\.\\d+)(?:${UNITS})(?![\\w-])`, 'g')
const PERCENT = /(?<![\w.#-])-?(?:\d+\.?\d*|\.\d+)%/g
const WHOLE_LENGTH = new RegExp(`^-?(?:\\d+\\.?\\d*|\\.\\d+)(?:${UNITS})$`)
const VAR_REF = /(?:var\(\s*|\()(--[\w-]+)/g

export function findColor(text: string): string | null {
  const m = HEX.exec(text) ?? COLOR_FUNC.exec(text)
  return m ? m[0] : null
}

/** 第一个非 0 的带单位长度；allowPercentages 为 false 时百分比也算 */
export function findLength(text: string, allowPercentages: boolean): string | null {
  for (const m of text.matchAll(LENGTH)) {
    if (!/^-?0+(?:\.0+)?[a-z]+$/.test(m[0])) return m[0]
  }
  if (!allowPercentages) {
    for (const m of text.matchAll(PERCENT)) {
      if (!/^-?0+(?:\.0+)?%$/.test(m[0])) return m[0]
    }
  }
  return null
}

export function isWholeLength(text: string): boolean {
  return WHOLE_LENGTH.test(text)
}

export function findVarRefs(text: string): string[] {
  return [...text.matchAll(VAR_REF)].map((m) => m[1])
}

/** 按方括号、圆括号外的冒号拆出变体 */
function splitVariants(token: string): string[] {
  const parts: string[] = []
  let depth = 0
  let current = ''
  for (const ch of token) {
    if (ch === '[' || ch === '(') depth++
    else if (ch === ']' || ch === ')') depth--
    if (ch === ':' && depth === 0) {
      parts.push(current)
      current = ''
    } else current += ch
  }
  parts.push(current)
  return parts
}

/** Tailwind 任意值（p-[13px]、bg-[#F7F7F7]）或任意属性（[mask-type:alpha]）；变体里的方括号不算 */
export function findArbitrary(text: string): string | null {
  for (const token of text.split(/\s+/)) {
    if (!token.includes('[')) continue
    const utility = (splitVariants(token).at(-1) ?? '').replace(/^!/, '').replace(/^-/, '')
    if (/^\[[a-z-]+:.+\]$/.test(utility) || /^[a-z][a-z0-9-]*-\[.+\]$/.test(utility)) return token
  }
  return null
}
```

- [ ] **Step 6: 实现 `tools/token-lint/src/scan-ts.ts`**

```ts
import ts from 'typescript'
import { findArbitrary, findColor, findLength, findVarRefs, isWholeLength, MESSAGES, type RuleId, type Violation } from './checks.js'
import type { LintConfig } from './config.js'

const COLOR_PROPS = new Set([
  'color', 'background', 'backgroundColor', 'borderColor', 'borderTopColor', 'borderRightColor', 'borderBottomColor',
  'borderLeftColor', 'outlineColor', 'fill', 'stroke', 'caretColor', 'textDecorationColor', 'boxShadow', 'textShadow',
])

function propName(name: ts.PropertyName): string | null {
  if (ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name)) return name.text
  return null
}

function numericValue(e: ts.Expression): number | null {
  if (ts.isNumericLiteral(e)) return Number(e.text)
  if (ts.isPrefixUnaryExpression(e) && e.operator === ts.SyntaxKind.MinusToken && ts.isNumericLiteral(e.operand)) return -Number(e.operand.text)
  return null
}

const isCssPropertiesType = (type: ts.TypeNode, sf: ts.SourceFile): boolean => /\bCSSProperties\b/.test(type.getText(sf))

export function scanTs(file: string, text: string, cfg: LintConfig, primitives: Set<string> | null): Violation[] {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const out: Violation[] = []
  const allowed = new Set(cfg.allowedValues)
  const unitless = new Set(cfg.unitlessProperties)

  const report = (node: ts.Node, rule: RuleId, snippet: string): void => {
    const { line, character } = sf.getLineAndCharacterOfPosition(node.getStart(sf))
    out.push({ file, line: line + 1, column: character + 1, rule, message: MESSAGES[rule], text: snippet })
  }

  const checkString = (node: ts.Node, value: string, inStyle: boolean, styleKey: string | null): void => {
    const trimmed = value.trim()
    if (trimmed === '' || allowed.has(trimmed)) return
    const arbitrary = findArbitrary(value)
    if (arbitrary) report(node, 'TL_ARBITRARY', arbitrary)
    const color = findColor(value)
    if (color) report(node, 'TL_COLOR', color)
    else if (styleKey && COLOR_PROPS.has(styleKey) && !value.includes('var(')) report(node, 'TL_COLOR', trimmed)
    const length = findLength(value, cfg.allowPercentages)
    if (length && (inStyle || isWholeLength(trimmed))) report(node, 'TL_LENGTH', length)
    if (primitives) {
      for (const ref of findVarRefs(value)) if (primitives.has(ref)) report(node, 'TL_PRIMITIVE', ref)
    }
  }

  const visit = (node: ts.Node, inStyle: boolean): void => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      const parent = node.parent
      const isModuleSpecifier =
        ts.isImportDeclaration(parent) ||
        ts.isExportDeclaration(parent) ||
        ts.isExternalModuleReference(parent) ||
        (ts.isCallExpression(parent) && parent.expression.kind === ts.SyntaxKind.ImportKeyword)
      if (!isModuleSpecifier) {
        const key = inStyle && ts.isPropertyAssignment(parent) && parent.initializer === node ? propName(parent.name) : null
        checkString(node, node.text, inStyle, key)
      }
    } else if (ts.isTemplateExpression(node)) {
      checkString(node.head, node.head.text, inStyle, null)
      for (const span of node.templateSpans) checkString(span.literal, span.literal.text, inStyle, null)
    } else if (inStyle && ts.isPropertyAssignment(node)) {
      const key = propName(node.name)
      const num = numericValue(node.initializer)
      if (key && num !== null && num !== 0 && !unitless.has(key)) report(node.initializer, 'TL_LENGTH', node.initializer.getText(sf))
    }

    let childStyle = inStyle
    if (ts.isJsxAttribute(node) && node.name.getText(sf) === 'style') childStyle = true
    else if (ts.isVariableDeclaration(node) && node.type && isCssPropertiesType(node.type, sf)) childStyle = true
    else if (ts.isSatisfiesExpression(node) && isCssPropertiesType(node.type, sf)) childStyle = true
    else if (ts.isAsExpression(node) && isCssPropertiesType(node.type, sf)) childStyle = true
    ts.forEachChild(node, (child) => visit(child, childStyle))
  }

  visit(sf, false)
  return out
}
```

- [ ] **Step 7: 实现 `tools/token-lint/src/scan-css.ts`**

```ts
import { findArbitrary, findColor, findLength, findVarRefs, MESSAGES, type RuleId, type Violation } from './checks.js'
import type { LintConfig } from './config.js'

function position(text: string, index: number): { line: number; column: number } {
  const before = text.slice(0, index)
  return { line: before.split('\n').length, column: index - before.lastIndexOf('\n') }
}

/** 把一段文字换成等长空白，保留换行（行号不变） */
const blank = (s: string): string => s.replace(/[^\n]/g, ' ')

export function scanCss(file: string, text: string, cfg: LintConfig, primitives: Set<string> | null): Violation[] {
  const out: Violation[] = []
  const allowed = new Set(cfg.allowedValues)
  const report = (index: number, rule: RuleId, snippet: string): void => {
    const { line, column } = position(text, index)
    out.push({ file, line, column, rule, message: MESSAGES[rule], text: snippet })
  }

  const noComments = text.replace(/\/\*[\s\S]*?\*\//g, blank)
  for (const m of noComments.matchAll(/@apply\s+([^;}]+)/g)) {
    const arbitrary = findArbitrary(m[1])
    if (arbitrary) report(m.index ?? 0, 'TL_ARBITRARY', arbitrary)
  }

  // 去掉 @media、@apply 等规则的前导部分，只看声明
  const declarations = noComments.replace(/@[^{;]+/g, blank)
  for (const m of declarations.matchAll(/([-\w]+)\s*:\s*([^;{}]+)/g)) {
    const value = m[2].trim()
    if (value === '' || allowed.has(value)) continue
    const index = (m.index ?? 0) + m[0].indexOf(m[2])
    const color = findColor(value)
    if (color) report(index, 'TL_COLOR', color)
    const length = findLength(value, cfg.allowPercentages)
    if (length) report(index, 'TL_LENGTH', length)
    if (primitives) {
      for (const ref of findVarRefs(value)) if (primitives.has(ref)) report(index, 'TL_PRIMITIVE', ref)
    }
  }
  return out
}
```

- [ ] **Step 8: 实现 `tools/token-lint/src/lint.ts` 与 `tools/token-lint/src/cli.ts`**

`tools/token-lint/src/lint.ts`：

```ts
import { existsSync, readFileSync } from 'node:fs'
import { isAbsolute, join, relative } from 'node:path'
import { globSync } from 'tinyglobby'
import type { Violation } from './checks.js'
import { loadPrimitives, type LintConfig } from './config.js'
import { scanCss } from './scan-css.js'
import { scanTs } from './scan-ts.js'

export interface LintResult {
  files: string[]
  violations: Violation[]
  /** 是否找到了设计变量清单（决定 TL_PRIMITIVE 是否生效） */
  primitiveCheck: boolean
}

/** paths 为空时按配置范围扫描；否则只检查给定文件（相对仓库根目录） */
export function lint(root: string, cfg: LintConfig, paths: string[] = []): LintResult {
  const files =
    paths.length > 0
      ? paths.map((p) => (isAbsolute(p) ? relative(root, p) : p))
      : globSync(cfg.files.include, { cwd: root, ignore: cfg.files.exclude }).sort()
  const primitives = loadPrimitives(join(root, cfg.tokensManifest))
  const violations: Violation[] = []
  for (const file of files) {
    const abs = join(root, file)
    if (!existsSync(abs)) throw new Error(`文件不存在：${file}`)
    const text = readFileSync(abs, 'utf8')
    if (file.endsWith('.css')) violations.push(...scanCss(file, text, cfg, primitives))
    else if (/\.tsx?$/.test(file)) violations.push(...scanTs(file, text, cfg, primitives))
  }
  return { files, violations, primitiveCheck: primitives !== null }
}
```

`tools/token-lint/src/cli.ts`：

```ts
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { loadLintConfig } from './config.js'
import { lint } from './lint.js'

const TOOL_ROOT = fileURLToPath(new URL('../', import.meta.url))
const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

export interface Output {
  log: (s: string) => void
  error: (s: string) => void
}

export function main(argv: string[], root: string = REPO_ROOT, configPath: string = join(TOOL_ROOT, 'exemptions.json'), out: Output = console): number {
  try {
    const cfg = loadLintConfig(configPath)
    const result = lint(root, cfg, argv)
    if (result.files.length === 0) {
      out.log('没有需要检查的文件。')
      return 0
    }
    if (!result.primitiveCheck) out.log(`未找到设计变量清单（${cfg.tokensManifest}），跳过「引用原始值」检查。`)
    for (const v of result.violations) out.log(`${v.file}:${v.line}:${v.column}  ${v.rule}  ${v.message}（${v.text}）`)
    if (result.violations.length > 0) {
      out.error(`共 ${result.violations.length} 处问题，涉及 ${new Set(result.violations.map((v) => v.file)).size} 个文件。`)
      return 1
    }
    out.log(`检查了 ${result.files.length} 个文件，没有发现写死的数值。`)
    return 0
  } catch (e) {
    out.error(`出错：${(e as Error).message}`)
    return 1
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit(main(process.argv.slice(2)))
}
```

- [ ] **Step 9: 运行测试、类型检查与命令行冒烟**

Run: `cd ~/App/ddmc-ds/tools/token-lint && pnpm test && pnpm typecheck`
Expected: 全部 PASS；`tsc` 无输出。

Run: `cd ~/App/ddmc-ds && pnpm lint:tokens`
Expected: 输出「没有需要检查的文件。」，退出码 0（阶段 0 还没有 `packages/`、`apps/`）。

Run: `cd ~/App/ddmc-ds && pnpm test && pnpm typecheck`
Expected: 三个包的测试与类型检查全部通过。

- [ ] **Step 10: 提交**

```bash
cd ~/App/ddmc-ds
git add tools/token-lint pnpm-lock.yaml
git commit -m "feat(token-lint): 写死数值检查——Tailwind 任意值、颜色字面量、长度与样式数字、引用原始值；检查范围与豁免清单（待确认）"
```

---

### Task 13: 执行真实普查（需要设计负责人的令牌）

这个任务由主会话执行，不派给子代理：要联网，而且要和设计负责人确认页面范围。

**Files:**
- Modify: `tools/figma/census.config.json`（按设计负责人的意见调整 `excludePages`）
- Create（由工具生成）: `governance/census/<日期>/…`、`governance/pending/phase-0.json`

- [ ] **Step 1: 确认令牌已就位（不读取、不打印令牌内容）**

Run: `cd ~/App/ddmc-ds && test -f .env.local && grep -c '^FIGMA_TOKEN=..*' .env.local`
Expected: 输出 `1`。
如果文件不存在或输出 `0`：停下来，请设计负责人按「前置条件」自己创建 `.env.local`，**不要让对方把令牌贴进对话**。

- [ ] **Step 2: 列出来源页面，确认普查范围**

Run: `pnpm census pages`
Expected: 三个来源各列出页面清单，带 ✓ 的会被普查；末尾显示「共发出 3 次接口请求」。
如果报「当前令牌属于查看/协作（View/Collab）席位」：停下来，请设计负责人换用 Dev 或 Full 席位账号的令牌。

把页面清单给设计负责人看，问清楚组件库文件和 UI-Kits「其余页面」里哪些页面要排除（封面、归档、废弃、历史版本、说明页等）。把要排除的页面名关键词写进对应来源的 `excludePages`，再运行一次 `pnpm census pages` 确认 ✓ 的范围正确。

```bash
git add tools/figma/census.config.json
git commit -m "chore(figma-tools): 按设计负责人意见确定普查的页面范围"
```

- [ ] **Step 3: 执行普查**

Run: `pnpm census run`
Expected：按 6.5 秒间隔逐批请求（几十次请求需要几分钟），最后打印：普查输出目录、接口请求次数、取值次数、候选覆盖率、候选色、文字样式、候选组件、疑似拆散实例的数量，以及待确认项条数。
如果中途报「Figma 接口限流…已停止」：稍后重新运行同一命令；已下载的数据有缓存，不会重复请求。

- [ ] **Step 4: 写入固定待确认项并检查**

Run: `pnpm governance seed && pnpm governance check`
Expected：`seed` 成功；`check` 列出全部待确认项（`scale.*`、`component.*`、`rules.snap`、`rules.lintExemptions`、`conventions.naming`），退出码 1。此时退出码 1 是正常的。

- [ ] **Step 5: 检查报告能正常打开**

在浏览器面板打开 `governance/census/<日期>/report.html`，逐节检查：概览里的来源同时包含组件库文件 `An7YbG0EWIpL2ha3r1Wd0B` 和「App全链路页面」；色板、文字样式样张、数值阶梯、候选组件卡片（含截图）都能正常显示；Figma 链接能跳到对应节点。发现渲染问题先修代码（补测试），再用 `pnpm census run --offline --date <同一日期>` 重新生成。

- [ ] **Step 6: 提交普查结果**

```bash
git add governance
git commit -m "chore: 阶段 0 普查结果（<日期>）与待确认项"
```

---

### Task 14: 设计负责人评审与定稿（阶段 0 验收）

**Files:**
- Modify（按决定）：`tools/figma/snap-rules.json`、`tools/token-lint/exemptions.json`、`docs/conventions/naming.md`
- Modify（由工具维护）：`governance/pending/phase-0.json`、`governance/decisions/phase-0.json`

- [ ] **Step 1: 交付评审材料**

把 `governance/census/<日期>/report.html` 发给设计负责人，同时在对话里给出摘要：候选覆盖率、各类候选的数量、`pnpm governance list` 列出的待确认项。候选组件较多时，先按出现次数给出前 20 组供重点看。

- [ ] **Step 2: 逐类记录决定**

每个决定都用命令记录，不手改治理文件：

```bash
# 接受
pnpm governance resolve scale.spacing --status accepted
# 修改：先改对应文件或写清最终取值，再记录
pnpm governance resolve scale.radius --status modified --note "去掉 5、7，最终阶梯 2/4/6/8/12/16"
# 候选组件：先接受要组件化的，再批量驳回其余
pnpm governance resolve component.<hash> component.<hash> --status accepted --note "组件化，阶段 3/4 实现"
pnpm governance resolve 'component.*' --status rejected --note "不组件化：一次性布局"
```

- 阶梯类（`scale.*`）选「修改」时，`--note` 里必须写出**最终确认的完整取值**，阶段 1/2 按它建设计变量。
- 取舍规则、豁免清单、命名规范选「修改」时，先改对应文件并提交，再记录决定。

- [ ] **Step 3: 规则有改动时重新分析**

如果 `snap-rules.json` 或 `census.config.json` 的 `structure` 改了：

Run: `pnpm census run --offline --date <同一日期>`
Expected：只用缓存重新生成报告与模拟结果，接口请求 0 次。已有决定的项不会重新出现在待确认里；若出现新的候选组件 id，回到 Step 2 处理。

- [ ] **Step 4: 验收检查**

Run: `pnpm governance check`
Expected：「阶段 0 没有待确认项。」退出码 0。

Run: `pnpm test && pnpm typecheck && pnpm lint:tokens`
Expected：全部通过；`lint:tokens` 输出「没有需要检查的文件。」

验收标准（方案 §9 阶段 0）：
- 普查覆盖组件库文件和全链路页面：报告概览的来源同时包含 `An7YbG0EWIpL2ha3r1Wd0B` 与节点 `25699:12512` 所在页面
- 候选阶梯和候选组件清单经设计负责人确认：`governance/decisions/phase-0.json` 包含全部 `scale.*`、`component.*` 以及三条固定项，`pnpm governance check` 通过

- [ ] **Step 5: 提交**

```bash
git add -A
git commit -m "chore: 阶段 0 验收——候选阶梯、候选组件、取舍规则、豁免清单与命名规范经设计负责人确认"
```

阶段 0 结束后，下一步是写阶段 1（商详纵向切片）的方案与计划，输入为本阶段的决策记录。

---

## 规格对照

| 方案要求 | 落在哪个任务 |
|---|---|
| §9 阶段 0：新仓库搭建、方案迁入 | Task 1 |
| §9 阶段 0：Figma 普查脚本 | Task 2–8、Task 11 |
| §9 阶段 0：普查报告 | Task 9、Task 11、Task 13 |
| §9 阶段 0：命名规范 | Task 1（起草）、Task 14（确认） |
| §9 阶段 0：取舍规则定稿 | Task 5（规则文件）、Task 6（模拟）、Task 14（确认） |
| §9 阶段 0：检查脚本豁免清单定稿 | Task 12（脚本与清单）、Task 14（确认） |
| §4.4 第 1 步：普查输入、方式、采集内容、每个取值的记录 | Task 3、Task 4、Task 5（`aggregate`）、Task 8 |
| §4.4 第 2 步：聚类、按次数加权的候选阶梯、批量确认 | Task 5、Task 11（待确认项）、Task 14 |
| §4.4 第 3 步：取舍规则 | Task 5、Task 6。每次自动归并写入 `governance/decisions/` 的记录从阶段 1 真正建设计变量时开始；阶段 0 只做模拟 |
| §4.4 第 4 步：普查报告（分布、覆盖率、未绑定节点清单） | Task 9（未绑定取值最多的屏 + 每个取值的示例位置） |
| §4.4 第 4 步：设计变量源文件 | 不在本计划：阶段 1（商详所需部分）与阶段 2（全量） |
| §5.4 候选组件：结构指纹、≥ 3 次、截图、使用率、拆散实例 | Task 7、Task 11 |
| §8.2 待确认批次、决策记录、阶段结束前清空 | Task 10、Task 14 |
| §3.5 写死数值自动检查 | Task 12 |
| §13 待定：令牌席位额度 | 前置条件、Task 13 Step 1–2 |
| §13 待定：豁免清单、候选阶梯与首批取舍 | Task 14 |
