# 阶段 2「设计变量全量」Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 用离线的代理普查（Figma 设计上下文 + 旧仓库源码）量化现有设计变量的覆盖率，补全总体方案 §4.3 的十个类别到 ≥ 95% 覆盖，整理分层与弃用机制，提供 Figma 核对工具，并把文档站的「设计变量」栏目做完整。

**Architecture:** `tools/figma` 新增两个离线来源适配器，把设计上下文与 ddds 源码还原成普查的节点树/取值记录，复用阶段 0 的 `analyze` 与报告；新增覆盖率计算；`packages/tokens` 增加 `app` 级别、弃用元数据、模式结构、带校验的清单读取入口；token-lint 新增两条规则；文档站按路由懒加载并补齐设计变量栏目。

**Tech Stack:** 同阶段 1（pnpm 11.7、Node 24、TypeScript 5.9、Style Dictionary 5.5、zod 4、Vitest 4.1、Vite 8.3、React 19.3、Tailwind 4.3、React Router 8）。

**Spec:** `docs/superpowers/specs/2026-09-26-phase2-tokens-design.md`（阶段 2 方案，下称「阶段方案」），上位 `docs/superpowers/specs/2026-09-24-ds-architecture-design.md`（总体方案）。

## Global Constraints

- 仓库 `~/App/ddmc-ds`，分支 main；pnpm 11.7；Node 24；新依赖的构建脚本被拦截时加进 `pnpm-workspace.yaml` 的 `allowBuilds`
- **不要用 `timeout` 命令包装任何命令**（x86_64 程序，导致 Rosetta 与原生绑定错误）
- TypeScript strict、ESM；node 侧包 NodeNext，React 包 `tsconfig.react.json`；相对导入写 `.js` 后缀
- 依赖版本同阶段 1（见阶段 1 计划 Global Constraints），新增依赖须精确说明理由
- 命名：代码标识英文；所有面向人的输出（报错、命令行提示、报告、文档、文档站界面）中文；每个设计变量都有中文名
- 依赖方向单向：`tokens ← ui ← biz ← blocks ← page ← apps`；`tools/*` 可读取任何包；antd-mobile 只在 `packages/ui`
- **零写死数值**：`packages/*/src`、`apps/*/src` 不写颜色字面量、带单位长度、样式对象里的非 0 数字、Tailwind 任意值与裸值工具类；`pnpm lint:tokens` 是强制关卡；不加豁免、不用局部常量；特殊值登记为设计变量
- `packages/tokens/dist/` 已提交并有新鲜度测试：改源文件后必须 `pnpm tokens:build` 并提交产物
- 截图：Vitest 浏览器模式，`page.viewport(375, 812)`，1:1；只在有意的视觉变化时重生成基准图并逐张说明
- 旧仓库 `~/App/ddds` 只读
- 测试：node 单元测试 + 需要 DOM 的用浏览器模式（**不要**运行 `playwright install`）；测试结束后 `git status` 干净、不遗留临时目录
- 提交信息中文、无署名行；只 `git add` 具体路径；不用 `git stash`
- 不创建 `.env.local`、不写任何令牌

## 共享接口

### A. 代理普查输入 `census/proxy/`

```
census/proxy/
  README.md          # 来源说明（中文）：2026-09-23 从 Figma 桌面 MCP 取得的设计上下文，文件 An7YbG0EWIpL2ha3r1Wd0B / AJikPirZmrpaP59L6Gqhnn
  config.json        # { "dddsRoot": "~/App/ddds", "include": ["src/components", "src/blocks"] }
  dc/*.txt           # 设计上下文原文（React + Tailwind），从 .superpowers/material/2026-09-23-figma-dumps/dc/ 复制
```

### B. 普查输出（沿用阶段 0）`governance/census/<日期>-proxy/`

`report.html`、`report.md`、`candidates.json`、`simulation.json`、`structures.json`、`values.json`（`ValueStat[]`：`group`、取值键、次数、样例出处）、`sources.json`。代理普查在 `sources.json` 里把来源标为 `{ label: '设计上下文' | '旧仓库源码', role: 'proxy' }`。

### C. 覆盖率 `governance/census/<目录>/coverage.json`

```ts
interface CoverageReport {
  generatedAt: string
  census: string                      // 普查目录
  total: { occurrences: number; covered: number; ratio: number }
  byCategory: Record<'color' | 'typography' | 'spacing' | 'radius' | 'shadow' | 'opacity' | 'blur', { occurrences: number; covered: number; ratio: number }>
  values: {
    group: string; key: string; count: number
    status: 'exact' | 'snapped' | 'exception' | 'uncovered'
    token?: string                    // 命中或归并到的设计变量路径
    distance?: number                 // 颜色 ΔE2000 或尺寸差（px）
    samples: { source: string; ref: string }[]
  }[]
}
```

尺寸（节点宽高）不计入覆盖率（阶段方案 §3：节点宽高是布局结果，不是设计变量取值）。

### D. 设计变量清单新增字段（`packages/tokens/dist/tokens.json`，接口 A 的扩展）

```ts
interface TokenEntry {
  // …阶段 1 字段不变
  tier: 'primitive' | 'semantic' | 'component' | 'app'
  deprecated?: { replacedBy: string; since: string }
  modes?: Record<string, unknown>      // 语义颜色按模式的取值；阶段 2 只有 light
}
```

### E. 清单读取入口 `@ddmc-ds/tokens/manifest`（node）

```ts
export function loadTokenManifest(path?: string): TokenManifest   // 缺失或格式不对时抛中文错误（含修复建议）
export type { TokenEntry, TokenManifest }
```

---

### Task 1: 代理普查——设计上下文适配器与 `census proxy` 命令

**Files:**
- Create: `census/proxy/README.md`、`census/proxy/config.json`、`census/proxy/dc/*.txt`（复制 133 份）
- Create: `tools/figma/src/proxy/design-context.ts`、`tools/figma/src/proxy/load.ts`
- Modify: `tools/figma/src/cli.ts`（新命令 `pnpm census proxy [--date YYYY-MM-DD] [--phase N]`）、`tools/figma/src/run.ts`（抽出与数据来源无关的「分析 + 写报告 + 合并待确认项」部分供两种来源共用）
- Test: `tools/figma/test/proxy-design-context.test.ts`、`tools/figma/test/proxy-run.test.ts`

**Interfaces:**
- Produces: `parseDesignContext(text: string, fileLabel: string): FigmaNode[]`（顶层节点列表）；`loadProxySources(root): SourceTree[]`（去重：同一 `data-node-id` 只保留第一次出现）；`pnpm census proxy` 输出接口 B

**Requirements:**
1. 解析设计上下文里带 `data-node-id`/`data-name` 的元素，按嵌套还原节点树；`className` 与 `style` 映射到普查字段：
   - `bg-[#hex]`/`bg-[rgba(…)]`/`bg-white` 等 → `fills`（SOLID，含透明度）；`border-[#hex]` + `border-[Npx]` → `strokes` 与 `strokeWeight`
   - `rounded-[Npx]`、四角写法 → `cornerRadius`/`rectangleCornerRadii`
   - `p-/px-/py-/pt-/pr-/pb-/pl-[Npx]` → 内边距；`gap-[Npx]` → `itemSpacing`
   - `text-[Npx]`、`leading-[Npx]`、`tracking-[…]`、`font-['PingFang_SC:Medium',sans-serif]`（字族与字重，Medium=500、Semibold=600、Bold=700、Regular=400）→ `style`；文字颜色 `text-[#hex]` → 文字节点的 `fills`
   - `w-/h-/size-[Npx]` → `absoluteBoundingBox`；`opacity-[…]` → `opacity`；`shadow-[…]` → `effects`
   - 类名或 style 里引用 `var(--…)` 的取值记为「已绑定变量」
2. 含文字内容的叶子元素记为 TEXT，其余为 FRAME；`data-name` 作节点名。
3. `pnpm census proxy` 与 `pnpm census run` 共用分析、报告、待确认项合并逻辑；`--phase` 默认 2。
4. **测试**：用 2–3 份真实设计上下文的节选作夹具，断言还原出的字段；对夹具目录跑一次代理普查，断言 `values.json` 含预期的颜色、间距、圆角取值与次数，`sources.json` 标注来源。

- [ ] 写失败测试 → 实现 → `cd tools/figma && pnpm test && pnpm typecheck` → `pnpm census proxy --date 2026-09-26` 能跑通 → 提交 `feat(figma): 代理普查——设计上下文适配器与 census proxy 命令`

---

### Task 2: 代理普查——旧仓库源码适配器

**Files:**
- Create: `tools/figma/src/proxy/ddds-source.ts`
- Modify: `tools/figma/src/analyze.ts`（接受额外的取值记录，参数可选）、`tools/figma/src/proxy/load.ts`
- Test: `tools/figma/test/proxy-ddds-source.test.ts`

**Interfaces:**
- Produces: `scanDddsSource(root: string, include: string[]): Occurrence[]`；`census proxy` 自动合并两个来源

**Requirements:**
1. 扫描 `config.json` 指定的 ddds 目录里的 `.tsx/.ts/.css`（跳过测试与示例）；找不到 ddds 目录时打印中文提示并跳过，不报错。
2. 提取「属性 + 字面量」：Tailwind 任意值类（同 Task 1 的映射）、内联样式对象（`color`、`backgroundColor`、`padding*`、`margin*`、`gap`、`borderRadius`、`fontSize`、`lineHeight`、`fontWeight`、`letterSpacing`、`boxShadow`、`opacity`，数值按 px 解释）、CSS 声明；映射到普查的类别与属性，出处为 `文件:行`，`bound: false`、`inInstance: false`。
3. 已经引用 ddds token 常量（如 `colors.xxx`）的写法不计入（那是变量，不是字面量）。
4. **测试**：夹具文件覆盖三种写法；断言记录的类别、取值、出处。

- [ ] 写失败测试 → 实现 → 测试与类型检查 → `pnpm census proxy` 输出含两个来源 → 提交 `feat(figma): 代理普查——旧仓库源码适配器`

---

### Task 3: 覆盖率命令 `pnpm tokens:coverage`

**Files:**
- Create: `tools/figma/src/coverage.ts`、`tools/figma/src/report-coverage.ts`
- Modify: `tools/figma/src/cli.ts`（子命令 `coverage [--census <目录>]`，默认最新的普查目录）、根 `package.json`（`"tokens:coverage": "pnpm --filter @ddmc-ds/figma-tools exec tsx src/cli.ts coverage"`）
- Modify: `tools/governance/src/pending.ts`（`itemSchema.kind` 增加 `'exception'`；`itemSchema` 增加可选 `values: { group: string; key: string }[]`，只对 `exception` 有意义；`decisionSchema` 增加可选 `decidedBy: string`，取值「设计负责人」或「主会话（代为决定）」）及其测试
- Test: `tools/figma/test/coverage.test.ts`

**Interfaces:**
- Consumes: 接口 B 的 `values.json`、`packages/tokens/dist/tokens.json`、`tools/figma/snap-rules.json`、`governance/decisions/phase-*.json` 中 `kind: 'exception'`、`status: 'accepted'` 的决定（按其 `values` 里的 `group` + `key` 精确匹配普查取值）
- Produces: 接口 C 的 `coverage.json` 与 `coverage.md`（写在普查目录里）

**Requirements:**
1. 判定：颜色按 ΔE2000（阈值取 `snap-rules.json`）比对语义值与组件值；间距、圆角、行高按 px 差；字号、字重、字间距精确比对（文字样式按「字号 + 行高 + 字重」组合比对 `text.*`）；阴影、渐变按规范化字符串精确比对；透明度 ±0.01。
2. 不参与比对：原始值（组件不能直接用）、`app` 级别、已弃用变量。
3. 覆盖率按出现次数计；按类别与总数输出；未覆盖取值按次数排序，附最多 5 个出处。
4. `coverage.md` 为中文报告，开头写明普查来源与范围局限（代理普查偏商详）。
5. **测试**：构造小型 `values.json` 与 `tokens.json` 夹具，逐类断言精确、归并、例外、未覆盖四种判定与比率。

- [ ] 写失败测试 → 实现 → 测试与类型检查 → 对 Task 2 的真实普查输出运行，记录当前覆盖率 → 提交 `feat(figma): 设计变量覆盖率命令`

---

### Task 4: 设计变量基础设施整理

**Files:**
- Modify: `packages/tokens/scripts/build.ts`、`packages/tokens/src/**`、`packages/tokens/package.json`（`exports` 加 `./manifest`）、`packages/tokens/README.md`
- Create: `packages/tokens/src/app/{docs,viewer}.json`（从 `component/` 移入）、`packages/tokens/src/manifest.ts`、`packages/tokens/scripts/migrate.ts`
- Modify: `tools/token-lint/src/{checks,scan-ts,scan-css,config}.ts`、`tools/token-lint/exemptions.json`
- Modify: 各处重复的清单读取代码（`tools/governance`、`packages/page/scripts`、`tools/figma`、`apps/docs` 的类型）改用 `@ddmc-ds/tokens/manifest`
- Test: `packages/tokens/test/*`、`tools/token-lint/test/*`

**Interfaces:**
- Produces: 接口 D、E；`pnpm tokens:migrate`（根脚本）；token-lint 规则 `TL_DEPRECATED`（警告）、`TL_VALUES`（错误）

**Requirements:**
1. **`app` 级别**：`src/app/*.json` 输出到 `tokens.css` 与 `theme.css`，但不进入 Figma 回写、不计入暂定清单与覆盖率；token-lint 只允许 `apps/*/src` 使用 `app` 级别变量。
2. **弃用**：源文件 `$extensions["com.ddmc"].deprecated = { replacedBy, since }`；构建仍输出该变量（取值引用替代变量）与其工具类；清单带 `deprecated`；`TL_DEPRECATED` 对用到已弃用变量或工具类报警告（不影响退出码）；`pnpm tokens:migrate` 把 `packages/*/src`、`apps/*/src` 中的已弃用工具类与 `vars.*` 路径改写为替代项并打印改动清单。
3. **`TL_VALUES`**：从 `@ddmc-ds/tokens` 导入 `values` 只允许出现在 `packages/ui/src/token-values.ts`、`apps/docs/src/pages/tokens/**`、`tools/**`、测试文件；其他位置报错。
4. **清单读取入口**：`loadTokenManifest()` 用 zod 校验结构，缺失时建议运行 `pnpm tokens:build`，格式错误时指出位置；替换各处重复实现（`TokenEntry`/`TokenManifest` 类型只定义一次）。
5. **字族变量**：`font.family.*` 的 CSS 变量名与 `font-*` 工具类引用的变量统一。
6. **模式结构**：`src/semantic/color.json` 改名为 `color.light.json`；构建支持 `<名>.<模式>.json`，`light` 写入 `:root`，其他模式输出到 `[data-theme="<模式>"]`（本阶段没有其他模式文件，结构与测试就位即可）；清单与 Figma 语义集合带 `modes`。
7. **构建修复**：原始值渐变按角度输出；Figma 回写树遇到路径前缀冲突时报中文错误；`packages/ui/test/browser/fonts.test.tsx` 的断言改为能区分「字体未加载」（例如比较价格数字在 DdmcSans 与后备字体下的排版宽度）。
8. **测试**：每一项都有测试；新鲜度测试保持通过。

- [ ] 写失败测试 → 实现 → `pnpm tokens:build` → 各包测试与类型检查 → `pnpm lint:tokens` → 提交（可按主题分多次）

---

### Task 5: 按覆盖率补全设计变量

**Files:**
- Modify: `packages/tokens/src/semantic/*.json`、`packages/tokens/src/primitive/*.json`（必要时）、新增 `packages/tokens/src/semantic/motion.json`
- Modify: `governance/decisions/phase-2.json`、`governance/pending/phase-2.json`（例外，标「代为决定」）
- Modify: 使用了被弃用变量的组件（经 `pnpm tokens:migrate`）
- Test: `packages/tokens/test/*`

**Requirements:**
1. 运行 `pnpm census proxy` 与 `pnpm tokens:coverage`，按未覆盖清单从出现次数高到低处理：能归入现有阶梯的补语义值或阶梯档位；一次性的插画色、图片色等登记为例外：写入 `governance/decisions/phase-2.json` 的决定（`kind: 'exception'`、`id: 'exception.<简名>'`、`values` 列出取值、`summary` 写原因与出处、`status: 'accepted'`、`decidedBy: '主会话（代为决定）'`），同时写入待确认文件供设计负责人复核。
2. 补齐阶段方案 §4.1 表中列出的类别：动效（`motion.duration.fast|normal|slow`、`motion.easing.standard|decelerate|accelerate`，取值说明依据）、版式安全区（`layout.safe-area.top` 44、`layout.safe-area.bottom` 34）、透明度（遮罩、按压）、层级（下拉菜单）、文字样式的字间距（来自设计上下文的 `tracking` 取值）、功能色浅底与描边。
3. 需要合并的阶梯档位走弃用流程（Task 4），不直接改名。
4. 新增变量全部 `provisional: true`，中文名与说明齐全。
5. 目标：代理普查覆盖率 ≥ 95%（按出现次数，含例外）；在提交信息与报告里给出前后对比。

- [ ] 实现 → `pnpm tokens:build` → `pnpm tokens:coverage` 达标 → 全量测试、类型检查、`pnpm lint:tokens` → 提交 `feat(tokens): 按代理普查补全设计变量（覆盖率 X% → Y%）`

---

### Task 6: Figma 核对工具与回写说明更新

**Files:**
- Create: `tools/figma/src/compare-figma.ts`；根 `package.json` 加 `"tokens:compare-figma": "pnpm --filter @ddmc-ds/figma-tools exec tsx src/cli.ts compare-figma"`
- Modify: `packages/tokens/scripts/build.ts`（生成 `dist/figma/composite-checklist.md`：复合类型的中文清单，供在 Figma 手工建立文字/效果样式）
- Modify: `docs/guides/figma-writeback.md`
- Test: `tools/figma/test/compare-figma.test.ts`

**Requirements:**
1. 输入支持两种格式：嵌套 DTCG（与回写文件同构）与扁平映射（`{ "color/text/primary": "#1A1A1A" }`）；自动识别。
2. 与 `dist/figma/{primitive,semantic,component}.json` 逐条比对，输出缺失、多余、取值不同、别名不同四类清单（中文，含路径），有差异时退出码 1。
3. 说明文档补「从 Figma 导出变量用于核对」的步骤（插件界面相关的步骤写「按插件界面提示」，不编造按钮名）。
4. **测试**：两种格式的夹具各覆盖四类差异与完全一致的情况。

- [ ] 写失败测试 → 实现 → 测试与类型检查 → `pnpm tokens:build`（新鲜度）→ 提交 `feat(figma): Figma 变量核对工具；复合类型清单；回写说明更新`

---

### Task 7: 文档站「设计变量」栏目补全

**Files:**
- Modify/Create: `apps/docs/src/pages/tokens/*`（各类别页、`TokenRow`、`TokenSearch`、`CoveragePage`）、`apps/docs/src/App.tsx`（懒加载路由）、`apps/docs/src/data/*`
- Modify: `packages/tokens/src/app/docs.json`（文档站自用变量）
- Test: `apps/docs/test/**`

**Requirements:**
1. 类别页覆盖：颜色（原始色板 + 语义分组 + 渐变）、文字（样张含字间距）、间距、尺寸、圆角（平滑度说明）、阴影、透明度、层级、模糊、动效（演示）、版式。路由 `/tokens/:category` 的类别集合相应扩展。
2. 每个变量一行：中文名、路径、CSS 变量、工具类（复制按钮）、取值、「暂定」「已弃用」标记、Figma 路径、说明、使用它的组件与楼层（清单反向索引，缺清单时提示先运行 `pnpm manifest`）、普查证据（来自最新 `coverage.json`，缺失时提示先运行 `pnpm census proxy && pnpm tokens:coverage`）。
3. 全局搜索：按路径、中文名、取值过滤。
4. 「普查与覆盖」页：总覆盖率与分类覆盖率、未覆盖取值（按次数排序，附出处）、已登记例外。
5. 按路由懒加载（`React.lazy`），示例与预览模块不进首屏；测试断言首屏入口包体积低于阈值（在测试里读取构建产物，阈值写进 `app` 级别设计变量之外的测试常量即可）。
6. 界面中文；样式只用设计变量。
7. **测试**：每类页面至少一个渲染断言；搜索过滤；覆盖页读取夹具 `coverage.json`；懒加载后 `pnpm docs:build` 成功且首屏包变小。

- [ ] 写失败测试 → 实现 → `cd apps/docs && pnpm test && pnpm typecheck` → `pnpm docs:build` → `pnpm lint:tokens` → 提交 `feat(docs): 设计变量栏目补全——全部类别、搜索、普查与覆盖、按路由懒加载`

---

### Task 8: 治理、代为决定与验收

**Files:**
- Create: `tools/governance/src/seeds-phase2.ts`；Modify: `tools/governance/src/seeds.ts`（`SEEDS[2]`）、测试
- Modify: `governance/decisions/phase-0.json`（阶段 0 Task 14 中与设计变量有关的项，代为决定）
- Create: `docs/superpowers/reports/2026-09-26-phase2-acceptance.md`
- Modify: `README.md`、`docs/superpowers/roadmap.md`

**Requirements:**
1. `SEEDS[2]`：候选阶梯确认（颜色、文字、间距、尺寸、圆角，`ref` 指向最新代理普查报告）、例外清单、弃用清单、模式结构、`tokens:compare-figma` 的实际核对（设计负责人操作）。
2. 阶段 0 Task 14 与设计变量有关的评审项（候选阶梯、取舍规则 `snap-rules.json`、豁免清单）依据代理普查代为决定，写入 `governance/decisions/phase-0.json`，每条 `status: 'accepted'`（或 `modified` 并写明修改）、`decidedBy: '主会话（代为决定）'`、`note` 写依据；候选组件清单不在此处决定（阶段 3）。
3. 运行 `pnpm governance seed --phase 2` 并提交待确认文件。
4. 验收（阶段方案 §1）：逐条运行 `pnpm census proxy`、`pnpm tokens:coverage`（≥ 95%）、`pnpm test && pnpm typecheck`、`pnpm lint:tokens`、`pnpm check:pages`、`pnpm export product-detail`、`pnpm docs:build`、`pnpm governance check --phase 2`（列出待确认项，退出码 1 属预期），把输出摘录写进验收记录，并附阶段 2 决定汇总（由主会话提供）。

- [ ] 实现 → 运行验收 → 提交 `docs: 阶段 2 待确认项、代为决定记录与验收`

---

## 规格对照

| 阶段方案 | 任务 |
|---|---|
| §2 代理普查 | Task 1、2 |
| §3 覆盖率 | Task 3、5 |
| §4.1 类别补全 | Task 5 |
| §4.2 弃用流程 | Task 4 |
| §4.3 分层与工具整理 | Task 4 |
| §4.4 模式结构 | Task 4 |
| §5 Figma 回写与核对 | Task 6 |
| §6 文档站 | Task 7 |
| §7 治理 | Task 8 |
| §1 验收 | Task 8 |
