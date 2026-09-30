# DDMC 设计系统重建 · 交接文档（Claude Code → Antigravity）

> 日期：2026-09-28 ｜ 交接点：阶段 3「基础组件」收尾之后，从阶段 4 开始由 Antigravity 接手
> 仓库：`~/App/ddmc-ds`（分支 `main`，直接在 main 上提交，设计负责人已同意）
> 旧仓库：`~/App/ddds`（冻结，只读，只当素材）
> 状态：**最终版**（阶段 3 已于 2026-09-28 关闭：最终评审、修复波与统一复审均已完成）。机器可读的交接状态见 `docs/handoff/STATUS.md`。
> 本文件是接手后第一份要读的文档。它把分散在方案、计划、验收记录和已删除的执行台账里的约定汇总到一处；与具体文件冲突时，以文中给出的原始文件为准。

---

## 0. 一页速览

- **做什么**：从零重建叮咚买菜（DDMC）移动端设计系统。分层是：设计变量（tokens）→ 基础组件（ui）→ 业务组件（biz）→ 楼层与骨架（blocks）→ 页面配置与渲染（page）→ 应用（单文件 HTML 导出 export、文档站 docs）。用途以原型和提案为主（总体方案 D1），视觉要严格还原、交互可演示。
- **进度**：阶段 0 的代码任务已完成，Task 13–14（真实普查）阻塞在 Figma 令牌上；阶段 1（商详纵向切片）、阶段 2（设计变量全量）、阶段 3（基础组件）已完成。**下一步是阶段 4「业务组件与楼层」**，之后是阶段 5「页面与 AI 生成」。
- **先读这些**（按顺序）：
  1. 本文件
  2. `docs/superpowers/specs/2026-09-24-ds-architecture-design.md`：总体方案，尤其 §2 决策、§5 组件层、§6 页面层、§9 阶段路线
  3. `docs/superpowers/roadmap.md`：阶段状态、等待设计负责人的事项、各阶段遗留表
  4. `packages/ui/CONVENTIONS.md`：跨组件 API 约定，**具有约束力**
  5. `docs/superpowers/reports/2026-09-28-phase3-acceptance.md`：阶段 3 验收记录与决定汇总
  6. `docs/conventions/naming.md`：命名规范
- **最重要的规则**（全文见 §5）：
  - 零写死数值。
  - 颜色、尺寸等取值一律来自设计变量，缺的登记为组件值。
  - 视觉以 ddds 同名组件为准并逐项对照。
  - 不许出现"点了没反应"的可聚焦控件。
  - antd-mobile 只能在 ui 包里用。
  - 治理数据只能用 CLI 改。
  - 提交信息用中文，不带署名行，只 `git add` 具体路径。
- **动手前先跑一遍验证**（§4.3），确认环境正常、测试全绿。

---

## 1. 项目背景与已确认的决策

### 1.1 决策（总体方案 §2，设计负责人已确认）

| 编号 | 决策 | 含义 |
|---|---|---|
| D1 | 原型与提案为主 | 服务非设计师看页面、ddpilot 生成提案、设计走查；质量标准是视觉严格还原、交互可演示 |
| D2 | 以代码为准，回写 Figma | 仓库是设计变量的唯一标准，调优结果回写 Figma 变量 |
| D3 | 新建工程，旧项目当素材 | `ddds` 冻结，按阶段取用素材 |
| D4 | 单页多状态 | 单页内可切换状态、开关浮层、操作组件；不做跨页流程 |
| D5 | AI 生成 + 人工微调 | 不做可视化编辑器 |
| D6 | 规则自动处理，批量确认 | 规则内偏差自动归并并记录；超出规则的汇总成批，由设计负责人确认 |
| D7 | 视觉类自研，复杂交互封装 antd-mobile | 对外（包括 AI）只暴露自有组件接口 |
| D8 | 代码用英文，中文作显示名 | 标识符英文；中文名写进契约与变量元数据 |

### 1.2 Figma 的现实情况
- Figma 不是企业版，用不了 Variables REST API 和 Code Connect。设计系统本身不严谨，页面里也有不走组件的情况，所以不完全依赖 Figma，过程中可以调优（设计负责人原话：「不需要完全依赖 figma，可以在过程中进行调优」）。
- 文件：
  - 组件库「Design System - Mobile」：`An7YbG0EWIpL2ha3r1Wd0B`
  - UI-Kits「DDMC APP UI Kits」：`AJikPirZmrpaP59L6Gqhnn`
- 真实普查需要 Figma 令牌（见 §9）。拿不到令牌时，阶段 2 用的是「代理普查」：离线的设计上下文导出，加上 ddds 源码。

### 1.3 决策授权与记录方式
- 设计负责人在 2026-09-24 授权执行方「自行决策，继续完成剩余阶段的所有任务」。**请先向设计负责人确认这份授权是否延续给 Antigravity。**
- 无论是否延续，代为做出的每个决定都要按「决定：内容｜理由｜代价（如何推翻）」写进该阶段的验收记录「决定汇总」，便于设计负责人逐条推翻。阶段 1–3 的决定汇总都在 `docs/superpowers/reports/` 里。

---

## 2. 当前进度

| 阶段 | 状态 | 关键产出 |
|---|---|---|
| 0 普查与规范 | 代码任务完成；Task 13–14 待 Figma 令牌 | 普查工具链、治理工具、写死数值检查、命名规范（`conventions.naming` 待设计负责人确认） |
| 1 商详纵向切片 | 完成（2026-09-26） | 页面配置/校验器/渲染器、商详页 `content/pages/product-detail`、单文件导出、最小文档站 |
| 2 设计变量全量 | 完成（2026-09-27） | 全量设计变量（均为暂定 `provisional`），代理普查覆盖率 99.7%，Figma 回写文件 |
| 3 基础组件 | 完成（2026-09-28，含最终评审、修复波 Track A–F、统一复审） | 契约 v2；ui 层 35 个组件（21 stable / 14 draft，以契约 `status` 字段为准）；跨组件 API 约定 `CONVENTIONS.md`；触控热区机制；共享行为 hooks；token 路径的 node 端校验；关闭时共 4004 个测试全绿，截图基准 206 张，商详导出 661 KB |
| 4 业务组件与楼层 | **未开始，由 Antigravity 接手** | 见 §7 |
| 5 页面与 AI 生成 | 未开始 | 见 §8 |

数字会变。每次开工前以命令输出为准，见 §4.3。截至交接时全量测试全绿；阶段 3 验收记录里有各命令的摘录。

---

## 3. 仓库地图

```
ddmc-ds/
├─ packages/
│  ├─ tokens/      设计变量：src/{primitive,semantic,component,app}/*.json（DTCG），scripts/build.ts（Style Dictionary 5）
│  │               dist/ 已提交，有新鲜度测试；产出 CSS 变量、TS 访问器 vars/values、按类型的路径联合类型、Figma 回写 JSON
│  ├─ ui/          基础组件（唯一允许依赖 antd-mobile 的包）；src/<kebab>/ 每个组件一个目录
│  │               src/contract/（defineContract、token-ref）、src/behavior/（共享 hooks）、src/device/（DeviceProvider）
│  │               src/icon/（图标，svg/<Name>/{12,16,24,32}.svg，names.ts 由 gen:icons 生成）
│  │               CONVENTIONS.md（跨组件 API 约定）、README.md（入口与测试约定）
│  ├─ biz/         业务组件（阶段 1 起：add-to-cart-bar、coupon-card、mind-belt、price）
│  ├─ blocks/      楼层 + 骨架（templates/secondary、templates/sheet）；defineBlock、按契约事件类型化的 ctx.handler/emit
│  └─ page/        页面配置 schema、引用解析（$mock/$asset/$var/$event）、校验器、PageView、清单生成、check-pages
├─ apps/
│  ├─ export/      单文件 HTML 导出（按页 registry、图标子集、图片压缩、2.2 MB 预算——D-5）
│  └─ docs/        文档站（HeroUI 风格；组件页、设计变量页、覆盖率页、图标库）
├─ tools/
│  ├─ token-lint/  写死数值检查（TL_ARBITRARY/BARE/COLOR/LENGTH/PRIMITIVE/APP/DEPRECATED/VALUES/UNKNOWN）
│  ├─ structure/   结构检查（文件集合、依赖方向、名称唯一、状态标注一致性）
│  ├─ figma/       普查（REST 与代理两种适配器）、覆盖率、compare-figma
│  └─ governance/  待确认项与决定（pending/decisions，CLI：seed/check/resolve）
├─ content/pages/  页面配置（目前只有 product-detail）与 mock、资源
├─ census/proxy/   代理普查输入（设计上下文导出 + config.json 的 componentMap/exclude）
├─ governance/     pending/、decisions/、evidence/、census/<日期>(-proxy-N)/（普查与覆盖率结果）
└─ docs/           specs/（各阶段方案）、plans/（实施计划）、reports/（验收记录）、roadmap.md、conventions/、guides/、handoff/
```

依赖方向是单向的，结构测试会强制检查：`tokens ← ui ← biz ← blocks ← page ← apps`。

---

## 4. 环境与命令

### 4.1 环境要求（踩过坑的地方）
- **Node 24、pnpm 11.7**。新依赖的构建脚本被拦截时，把它加进 `pnpm-workspace.yaml` 的 `allowBuilds`。
- **必须在 arm64 原生 shell 里运行。** 在 x86_64 / Rosetta 下运行，esbuild、rolldown、lightningcss 这些原生二进制会报「installed for another platform」，所有构建和测试都会失败。
- **不要用 `timeout` 包装命令**。`/usr/local/bin/timeout` 是 x86_64 程序，会引发上面同样的问题。
- **不要运行 `playwright install`**。Vitest 浏览器模式用的 Chromium 已经装好；如果缺失，先问设计负责人。
- 不创建 `.env.local`，不写任何令牌（见 §4.4）。

### 4.2 常用命令（根目录 `package.json`）

| 命令 | 用途 |
|---|---|
| `pnpm test` / `pnpm typecheck` | 全部包的测试 / 类型检查 |
| `pnpm lint:tokens` | 写死数值与未知工具类检查（强制关卡） |
| `pnpm tokens:build` | 构建设计变量；**改了 `packages/tokens/src` 一定要跑，并提交 `dist/`** |
| `pnpm tokens:migrate` | 把对已弃用设计变量的引用改写为替代变量（弃用流程用） |
| `pnpm tokens:coverage` / `pnpm tokens:compare-figma` | 覆盖率计算 / 与 Figma 对比 |
| `pnpm census …` | 普查（`run` 需要令牌；`proxy` 走代理普查） |
| `pnpm governance check [--phase N]` / `resolve …` / `seed …` | 治理：查看待确认项、记录决定、刷新种子项 |
| `pnpm check:pages` | 校验全部页面配置（含 `E_EVENT_FIELD`、`E_TOKEN_PATH` 等） |
| `pnpm manifest` | 生成 `dist-manifest/`（组件/楼层/页面/设计变量清单，给 AI 用） |
| `pnpm export <页面 id>` | 导出单文件 HTML，例如 `pnpm export product-detail`（约 0.7 MB（阶段 3 时），`d3e00a3` 上为 968 KB；预算 2.2 MB——D-5，2026-09-30） |
| `pnpm docs:dev` / `pnpm docs:build` | 文档站开发 / 构建 |
| `pnpm --filter @ddmc-ds/ui gen:icons` | 新增图标目录后重新生成 `names.ts`（不要手改） |

`pnpm governance check` 在还有待确认项时以非 0 退出；末尾的 `undefined` 和 `ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL` 两行是 pnpm 自己的输出，不是报错。

### 4.3 每次提交前的完整验证（组件任务标准 §9）
```
pnpm -r run typecheck
pnpm manifest              # 先于测试：文档站有测试读它生成的 dist-manifest/（见下）
pnpm -r run test
pnpm lint:tokens
pnpm check:pages
pnpm export product-detail
pnpm docs:build
```
`pnpm manifest` 要放在测试之前（2026-09-30 起，与接手计划 P1 的 g2b 一致）：文档站 `apps/docs/test/browser/component-page.test.tsx` 有一条浏览器测试依赖 git 忽略的构建产物 `dist-manifest/`——组件页「设计变量」一节的变量清单撑出页面高度，没有清单时 `#tokens` 滚不到顶部栏下沿。干净检出上先跑测试就会失败 1 条；工作树里通常留着以前生成的 `dist-manifest/`，所以平时看不出来。文档站分支把清单改成由 Vitest globalSetup 自己生成之后，这一步可以回到原来的位置。

提交后 `git status` 必须干净。测试产生的失败截图（`__screenshots__` 下名字很长的 `*-1.png`）要删掉；`.gitignore` 已忽略这类文件（2026-09-30 起），`git status` 里看不到，要用 `find packages apps -path '*/__screenshots__/*' -name '*-[0-9].png'` 查。

### 4.4 Figma 令牌的安全规则（设计负责人明确要求，必须遵守）
- 令牌只从环境变量或 `.env.local` 里的 `FIGMA_TOKEN` 读取。**绝不打印、不写入日志、不提交**；**绝不要求设计负责人把令牌粘贴到对话里**。
- `.env.local` 由设计负责人自己创建，已被 git 忽略。`.env.example` 里只保留空的 `FIGMA_TOKEN=`。
- 令牌只发往 `https://api.figma.com`；下载截图时不附带令牌。
- 替代方案：Figma 桌面端的本地 MCP（`127.0.0.1:3845`）。它只在活动标签页是对应设计文件时可用，能取设计上下文和元数据，精度低于 REST 接口。

---

## 5. 必须遵守的规则（绑定）

> 来源：总体方案、各阶段「全局约束」「组件任务标准」、`packages/ui/CONVENTIONS.md`，以及阶段 1–3 的裁决（P1-R*、P3-R*）。执行台账（`.superpowers/sdd/`）已在阶段收尾时按流程删除，这里是它们的约束汇总；阶段 3 台账里的全部报告与逐项 ddds 对照表原样归档在 `docs/superpowers/reports/2026-09-28-phase3-evidence/`。

### 5.1 取值与设计变量
1. **零写死数值。** `packages/*/src`、`apps/*/src` 里不得出现：颜色字面量、带单位的长度、样式对象里的非 0 数字、Tailwind 任意值（`w-[13px]`）或裸值工具类。百分比、0、`auto` 等关键字除外。`pnpm lint:tokens` 是强制关卡，**不加豁免，不用局部常量绕过**。
2. **缺的取值登记为组件值**，写在 `packages/tokens/src/component/<kebab>.json`。要求：
   - 中文 `label` 与 `$description` 必填，写明出处（ddds 文件:行，或 Figma 节点）；
   - 标 `provisional: true`；
   - 然后跑 `pnpm tokens:build`，并提交 `dist/`。
3. **组件值分组以组件的 kebab 目录名命名**，例如 `tabs.*`。已预先登记的组带 `$extensions["com.ddmc"].plannedComponent`，组件落地时在同一个提交里删掉。有不变式测试检查这一点。
4. **弃用流程**：不直接改名，也不直接删除已发布的变量。
   - 给旧变量写 `deprecated: { replacedBy, since }`，且**别名的取值必须等于替代变量**（构建会校验）。
   - 然后跑 `pnpm tokens:migrate`。
   - 例外：本阶段新增、从未发布、也没有消费者的变量可以直接删。
5. **token 路径参数**（例如 Tag 的 `tone`/`gradient`）：
   - TS 里用生成的 `ColorTokenPath`/`GradientTokenPath` 类型；
   - zod 契约里只做语法校验，并带 `.meta({ tokenKind })`；
   - 存在性和类型检查在 node 端完成：校验器报 `E_TOKEN_PATH`，清单里给出 `enum`；
   - **运行时代码不得引入变量清单**（P3-R16）。
6. **动效时长**是 DTCG `duration` 类型，CSS 变量自带 `ms`，直接用 `vars.motion.duration.*`，不要再拼 `ms`（P3-R11）。
7. **Style Dictionary 的坑**：`$description` 里出现字面量 `{path}` 会被当成引用解析掉。描述里要提到变量路径时，不要写花括号。
8. **近似色合并**：自动吸附的阈值是 ΔE2000 < 2（`tools/figma/snap-rules.json`）；超出阈值的合并属于人工判定，要在描述里写明 ΔE。

### 5.2 分层与依赖
- 依赖方向只能是 `tokens ← ui ← biz ← blocks ← page ← apps`。**antd-mobile 只能出现在 `packages/ui`**，结构测试会强制检查。
- **浮层挂到设备容器**（`useDeviceContainer`/`getDeviceContainer`），不挂 `document.body`。
- **antd 封装组件**：
  - 先把设计变量映射到 antd 的 CSS 变量；
  - 结构差异只在包装层的 `<kebab>.css` 里，用复合选择器覆盖；
  - 如果需要大面积覆盖 antd 的内部结构，按总体方案 §5.3 的退出条件改为自研，但对外接口不变，并在报告里给出源码证据。放弃 antd 之前，**先考虑 antd 更底层的积木**（例如 `CenterPopup`、`Mask`）。
- **契约节点安全**：`@ddmc-ds/ui/contracts` 等契约入口必须能在纯 node 环境加载，不能间接引入 antd 或 CSS。

### 5.3 组件的四样东西与契约 v2
- 每个组件在 `packages/<ui|biz>/src/<kebab>/` 下有这几个文件：`<Name>.tsx`、`<kebab>.contract.ts`、`<kebab>.meta.ts`、`<kebab>.demos.tsx`、`rules.md`、`index.ts`（antd 封装组件另有 `<kebab>.css`），并在包的 `contracts.ts`（节点安全入口）和 `index.ts` 里登记。结构测试会检查文件集合。
  - `<kebab>.meta.ts` 只放 `name` 和 `version`。组件实现从这里取观测标记所需的信息，**不得 import 完整契约**，结构测试会拦截。
- **契约 v2**（`packages/ui/src/contract/define-contract.ts`）：
  - `source`（组件目录）
  - `status`（`draft`/`stable`）
  - `props`：只放数据参数，每个字段（包括嵌套字段）都要有 `.meta({ label })`
  - `callbacks[]`：`name` 是 TS 里真实的属性名，`label` 是简短中文名，`description` 写说明，`payload` 是对象形状
  - `states[]`：每个状态都要有同名示例，目录测试会强制
  - `variants`、`events`：楼层专用，带 `payload`
- **API 约定以 `packages/ui/CONVENTIONS.md` 为准**：
  - 回调载荷要么没有，要么恰好是一个对象，**不用位置参数**；
  - 回调一律可选；
  - 命名：`onPress` / `onXxxPress` / `onChange` / `onClose` / `onSelect`；
  - 无障碍名称做成可覆盖的 prop，带有上下文的默认值；
  - 禁用态统一用 `disabled: boolean`；
  - 徽标数据统一叫 `badge`，采用 Badge 组件的数据形状；
  - 触控热区政策见第 8 节，共享 hooks 与分层图形见后续章节。

  有类型级测试检查每个契约的回调签名。
- **`stable` 的定义**（P3-R25），四条同时满足：
  - (a) API 符合 CONVENTIONS；
  - (b) 视觉经 ddds 对照、有证据；
  - (c) 示例覆盖全部变体与状态；
  - (d) 有点击和键盘测试。

  设计变量的 `provisional` 与组件状态无关。draft 组件要在 `rules.md` 的「组件状态：draft」里写明原因，以及怎样才能转为 stable。

### 5.4 视觉还原与证据
- **视觉以 ddds 同名组件为准**（`~/App/ddds/src/components/<中文名>/`，只读），因为它们是按 Figma 设计上下文 1:1 实现的。按新约定重写：英文命名、设计变量、契约。不整段复制中文标识符。`rules.md` 以 ddds 的版本为素材改写。
- 每个组件在任务报告里给一张逐项**对照表**：属性、ddds 取值（**精确到文件:行**）、新设计变量、解析后的值、是否一致。每一处偏差都要说明。这张表是判定 stable 的依据。阶段 3 的评审多次发现行号写错，要逐条核对。
- **不许有估算值、没有出处的值。** 每个值要么能追溯到 ddds/Figma，要么由已有设计变量推导出来，例如用 `calc()` 组合。
- **不许出现不实的「做不到」说法**，比如「schema 不支持字间距」「antd 没法改 alt」。阶段 3 的评审推翻过好几次这类说法。下结论前先读源码。
- **ddds 有 Figma 导出资产时，逐字节搬运**为组件自带资产（`<组件>/assets/`，用裸 `.svg` 默认导入），不要用通用图标或纯色状态来近似（P3-R19）。图层位置按资产内部比例写成百分比 inset，放在同目录的 `layers.ts` 里，不登记成逐层设计变量（P3-R20）。ddds 没有渲染过的资产不搬。多层图形用共享的分层图形 primitive。
- **图标一律用 `<Icon>`**，禁止内联 SVG。单色图形如果图标库里没有忠实的对应项，就从 **ddds 的路径几何**派生一个裸图形图标族，不要从别的带外框的图标里抠内部图形（P3-R10、P3-R12、P3-R22）。**每个图标都要有 12/16/24/32 四个尺寸**，因为文档站和导出的子集插件会导入全部尺寸。原生尺寸处不缩放，其余尺寸等比缩放。图标名用 `gen:icons` 生成。
- 已知的视觉归一化裁决（设计负责人可以推翻）：
  - P3-R8：标题栏角标用 Badge 小号；
  - P3-R13：促销栏标签用 Tag 18 尺寸；
  - P3-R14：两处 ΔE 合并。

### 5.5 交互与无障碍
- 可交互元素用 ui 的 `Pressable`/`OptionalPressable`，或者语义正确的原生元素。**禁止「点了没反应」的可聚焦控件**（P1-R11）：没有回调时，控件要渲染成不可交互，或者设为 `aria-disabled`。
- 触控热区用 `packages/ui/src/styles.css` 里的 `hit-area-min`/`-y`/`-e`/`-s` 工具类，不要再手写 JS 算热区扩展（CONVENTIONS 第 8 节）。相邻目标不能重叠。
- 键盘和焦点交给共享 hooks（`packages/ui/src/behavior/`）：
  - `useRovingFocus`：tablist、radiogroup、menu；
  - `useOverlayFocus`：焦点移入、陷阱、归还；
  - `useEscape`：浮层栈，Escape 只关最上层。

  遵循 WAI-ARIA APG 的模式：tabs 的自动/手动激活按场景选择，radiogroup 跳过禁用项，dialog 带 `role` 与 `aria-modal`。
- 浮层打开时的初始焦点：
  - 输入类弹窗聚焦第一个输入框；
  - Sheet 有标题时聚焦标题（`tabIndex=-1`、无焦点环），避免原型截图里出现焦点环，也避免真机上一打开就弹出键盘（P3-R26）。
- 有遮罩的浮层用 `useDeviceScrollLock(visible)` 锁住设备框里的滚动容器。
- `<button>` 会按内容收缩宽度，需要撑满时加 `w-full`。卡片类可点击容器的页面边距要写在外层 div 上（P3-R15）。
- **卡片类容器渲染成 `<button>` 时，对齐和宽度都要显式写**（例如 `OptionalPressable` 绑定了事件就渲染成原生 `<button>`）：文字写 `text-left`；需要撑满时写 `w-full`，页面边距写在外层 div 上（同上一条）。不要让卡片继承 `<button>` 默认的文字居中和按内容收缩——ddds 对应的卡片都是块级元素，文字靠左。依据：接手 T2 修复的 QualityTraceability（`3b76a1d`；ddds `src/blocks/品控溯源/index.tsx:60`、`:62`）、Faq 与 SoulRecipe（`2abaee8`；ddds `src/blocks/常见问题/index.tsx:25`、`:41`，`src/blocks/灵魂菜谱/index.tsx:44`、`:79`）；测试见 `packages/blocks/test/browser/blocks.test.tsx` 的「卡片宽度铺满容器」「块级 OptionalPressable 卡片的文字靠左」两组。

### 5.6 测试
- **TDD**：先写失败的测试，再实现。
- **Vitest**：node 单元测试，加上浏览器模式（Playwright Chromium）。截图固定 1:1；视口一律取 `layout.screen`：`page.viewport(DEVICE.width, DEVICE.height)`（`DEVICE` 由 `values.layout.screen` 换算，设计负责人 2026-09-30 决定 D-7 起为 390×844；守卫 `tools/structure/test/device-viewport.test.ts`，不许写死数字）。
- 截图循环**由契约推导**（ui/biz/blocks），另有完整性守卫：每个示例都必须有基准图。新示例的基准图会自动生成，**要打开检查**。已有基准图不应变化；有意的变化要逐张说明（附放大对比）。
- 触控和布局测试要**测真实的交互元素**，热区用 `document.elementFromPoint` 探针，不要只量外层包装。阶段 3 出过「量的是外层 div，删掉 `w-full` 也测不出来」的错。
- `packages/ui/src/styles.css` 用 `:root body` 设定设计系统自己的正文排版，压过 antd 的全局 `body` 规则，统一各包的测试环境。截图容器 `lineHeight: 0`，消除行盒支柱带来的高度差。
- 测试结束后 `git status` 必须干净，也不能遗留临时目录。

### 5.7 治理与文档
- `governance/` 下的 JSON **只能用 CLI 修改**（`pnpm governance resolve <id> --status accepted|rejected|modified --by <谁做的决定> --note "<中文依据>"`），不能手改。`--by` 只接受三个值：`设计负责人`（设计负责人本人的决定）；`主会话（代为决定）`（交接 §1.3 的代为决策，2026-09-30 起不再延续（D-3），只剩历史记录）；`Claude Code（设计负责人授权）`（设计负责人明确授权按推荐方案执行的项，`--note` 写所取的选项，接手 T3 起）。哪些决定带这个值由 `tools/governance/test/authorized-decisions.test.ts` 钉住名单，新增一条就要同时改那份名单。
- **已决定的项不能用 `resolve` 直接重新打开**：`resolve` 只找得到待确认列表里的项，以及最新决定是「主会话（代为决定）」的项（`tools/governance/src/pending.ts` 的 `resolveItems` 委托路径）；最新决定是「设计负责人」或「Claude Code（设计负责人授权）」的项它找不到。设计负责人要推翻或重议这样的决定时：
  - 带 digest 的项（如 `rules.touchTargetExceptions`、阶段 2 的例外）：在该阶段的种子里放一条同 id、`detail` 不同的项（digest 随之变化），`pnpm governance seed --phase N` 后它回到待确认列表，再 `resolve`；重新打开**阶段 2 的例外**（`kind: "exception"`）时，种子里的这一项必须带上完整的 `values`（照原决定逐条抄），`digest` 用 `computeItemDigest({ detail, values })` 算（`tools/governance/src/digest.ts` 把 `values` 算进摘要），入账后跑一次 `pnpm tokens:coverage` 核对——漏了 `values`，`seed` 与 `resolve … accepted` 都会成功，但覆盖率普查按 `values` 认例外、找不到这些取值：接手 T3 复审在副本里实测过，覆盖率会从 99.5% 掉到 99.4%（1808/1819）；
  - 不带 digest 的项（如 `rules.statusBarModel`、D-1…D-7）：同 id 重新 seed 会被跳过，要在该阶段的种子里新增一个 id（例如 `rules.statusBarModelRevisit`），summary 写明要重议哪条决定、为什么，seed 后再 `resolve`。
  - 两种做法都只追加记录，原决定保留在 `governance/decisions/` 里；不要手改 JSON。
- 每个阶段收尾时要做三件事：
  - 写验收记录 `docs/superpowers/reports/<日期>-phaseN-acceptance.md`，包括命令摘录、组件清单与状态、截图数量、决定汇总、待确认项；
  - 更新 `docs/superpowers/roadmap.md`，包括阶段状态和「遗留到后续阶段的事项」表；
  - 更新 `README.md`。

### 5.8 Git
- 提交信息用**中文**，**不带任何署名行**（`Co-Authored-By`、`Generated with` 之类）。
- **只 `git add` 具体路径**，禁止 `git add -A` / `git add .` / `git commit -a`。
- 不用 `git stash`。
- 直接提交到 `main`。
- 旧仓库 `~/App/ddds` **只读**。
- 仓库里可能有别的会话留下的未提交改动或分支（见 §10），不要碰，也不要一并提交。

---

## 6. 建议沿用的工作方法

阶段 1–3 都按下面的流程做，效果稳定：

1. **每个阶段先写方案**（`docs/superpowers/specs/<日期>-phaseN-<主题>-design.md`），内容包括目标与验收、清单、决定（附理由与代价）、风险。然后写**实施计划**（`docs/superpowers/plans/`），拆成任务，每个任务都有文件、要求、测试。
2. **逐任务实现，每个任务单独评审**。评审分两部分：
   - 符合性：对照方案、计划和约定；
   - 质量：测试是否有效、有没有写死值、证据是否准确。

   发现问题就进修复轮，修完再复审。
3. **阶段末做一次整体评审**，看跨组件的一致性、架构、测试基础设施、包体积，以及对下一阶段的影响。然后集中做一轮修复。
4. **验收记录 + 路线图**，每个决定都写清理由和代价。

阶段 3 整体评审的经验教训：
- 按任务评审看不到**跨组件的 API 漂移**。阶段 4 方案里应先写一节「约定」，直接引用 CONVENTIONS.md，并在阶段中途安排一次一致性检查。
- 不要把「每个任务调高一次体积预算」当常态。要找根因：文档站入口曾因为导航引入了全部契约而不断膨胀。
- 所有「数字」和「做不到」的结论，都要用命令或源码核实，再写进报告。

---

## 7. 下一步：阶段 4「业务组件与楼层」

总体方案 §9 对这个阶段的验收要求是：业务组件和楼层**只依赖基础组件和设计变量**。开工前先写阶段 4 的方案和计划（见 §6）。

### 7.1 业务组件（`packages/biz`）
ddds 里尚未迁移的业务组件与首页模块：

| 组件（ddds 目录） | 英文名 | 已预登记的组件值组 |
|---|---|---|
| 商品卡片 | `ProductCard` | `product-card`（含缺货公告遮罩 `#FFFFFF@0.5` 的待办，见 §7.4） |
| 搜索栏 | `SearchBar` | — |
| 商品信息列表 | `ProductInfoList` | — |
| 配料标识 | `IngredientBadge` | `ingredient-badge` |
| 分隔标题 | `DividerTitle` | — |
| 今日疯抢 | `TodayFrenzy` | `today-frenzy` |
| 金刚位 | `IconGrid` | `icon-grid` |
| 叮咚特色 | `DingdongFeatures` | `dingdong-features` |
| 模块标题 | `ModuleTitle` | — |

另外还有这些已预登记为阶段 4 的组件值组：`review-area`、`faq`、`quality-traceability`、`member-badge`、`soul-recipe`、`home-hero-info`、`product-main-image`、`ingredient-nutrition`，对应商详和首页的其余楼层或业务组件。完整清单可以这样查：

```
grep -l plannedComponent packages/tokens/src/component/*.json
```

每个组件落地时：
- 删掉 `plannedComponent`；
- 核对组名是否等于组件的 kebab 名，不一致就走弃用流程；
- 同步更新 `census/proxy/config.json` 的 `componentMap`，有守卫测试。

### 7.2 楼层与骨架（`packages/blocks`）
- 补齐商详页的其余楼层，以及首页楼层。楼层用 `defineBlock`，事件在契约里声明 `payload`，`ctx.handler(event)` / `emit` 的类型由契约推导。
- 楼层把 ui 组件的回调接到 `ctx.handler`。按 CONVENTIONS，回调载荷都是对象，可以直接转发。
- 页面配置放在 `content/pages/<id>/page.json`，`pnpm check:pages` 必须通过。组件库覆盖不了的楼层先做成草稿区块，按总体方案 §6 执行。

### 7.3 阶段 1 起推迟到阶段 4/5 的页面模型事项（路线图）
- 骨架级事件与动作：标题栏的搜索、分享、购物车，一级页的 Tab 栏。
- 楼层显隐。
- 按楼层类型生成编辑器补全用的 schema。
- 导出前用无头浏览器渲染所有状态，检查缺图标等问题（安全网）。
- 浮层关闭动画。
- 商详主图的锚点切换。

### 7.4 阶段 3 遗留给阶段 4 的事项
- **ProductCard 的缺货公告遮罩取值** `#FFFFFF@0.5`。它现在是 `exception.insufficient-attribution-evidence` 的一条残留，实现 ProductCard 时按它自身的遮罩/禁用态需求登记设计变量（P3-R9）。
- 修复波之后仍然保留的事项（验收记录 §11.5，均已记录，风险低）：
  - 文档站 `PreviewComponent` 仍一次性全量加载示例：非急切 glob 会触发 `@vitest/mocker` 的限制，见文件头注释。
  - `componentMap` 的修正范围比未合并分支 `claude/wonderful-dijkstra-30f80d` 窄，合并时需手工协调。
  - LocationBar「消息」图标的无障碍名称仍然写死。
  - NoticeBar 关闭热区略超出组件右内边距。
  - `docs:build` 里 TokensPage 与全量图标懒加载分包超过 500 KB 的警告是之前就有的。
- 完整的遗留表见 `docs/superpowers/roadmap.md` 的「阶段 3 遗留到后续阶段的事项」。

---

## 8. 阶段 5「页面与 AI 生成」概览

- 迁入页面：首页、分类、购物车、我的、提单、订单。ddds 的 `src/dev/pages/` 里有分类页、我的、购物车、首页的原型可以参考。
- 打通 AI 生成流程：AI 根据文字描述生成页面配置，并通过校验。文档站上线「覆盖率」栏目。
- 按需补 antd-mobile 封装：日期选择、级联选择、选择器、下拉刷新、索引栏（阶段 3 的决定：阶段 5 真正需要时再加）。
- Dialog 补 iOS 感知的滚动锁定（P3-R18 记录的已知限制）。
- `packages/ui/src/styles.css` 的 Tailwind 扫描范围要覆盖 `content/pages/*/drafts/**`（草稿区块）。

---

## 9. 阻塞项与待设计负责人确认的事项

1. **Figma 令牌**：写进 `~/App/ddmc-ds/.env.local`，一行 `FIGMA_TOKEN=…`，需要 Dev 或 Full 席位。它阻塞了：
   - 阶段 0 Task 13–14 的真实 REST 普查（`pnpm census run`）；
   - 候选组件识别；
   - 卡片的 Squircle 平滑度（`cornerSmoothing` 只有 REST 接口提供）；
   - 若干组件由 draft 转为 stable 所需的 Figma 证据：Swiper、ImageViewer、InfiniteScroll，以及 11 个阶段 1 组件的属性级对照表。

   替代方案是 Figma 桌面端 MCP，见 §4.4。
2. **治理待确认项**（`pnpm governance check --phase 0|1|2|3`）：
   - 阶段 0：命名规范 `conventions.naming`；
   - 阶段 1：回写插件验证、暂定设计变量复核（`tokens.provisional`）、命名规范修订；
   - 阶段 2：若干待确认项，外加一批「代为决定」待追认；
   - 阶段 3：6 条待确认——候选组件识别、契约 v2 迁移、antd 封装名单与退出条件、组件状态标注规则、8 个非 Figma 图标库的衍生图标族是否回写 Figma、三处视觉归一化是否推翻。
3. **Figma 回写插件验证**：只能在 Figma 桌面端操作，步骤见 `docs/guides/figma-writeback.md`。
4. 各阶段的**决定汇总**都在 `docs/superpowers/reports/*-acceptance.md` 里，逐条可以推翻。

---

## 10. 并行会话的遗留（需设计负责人决定去留）

阶段 3 期间，设计负责人另外启动了几个并行会话。已经落地到 main 的有：`8332b32`、`be6e091`，内容是状态栏时间文字的字间距修正。**尚未合并的分支和工作树**如下：

| 分支 | 内容 | 注意 |
|---|---|---|
| `claude/jovial-herschel-e79b66` | Toast/模糊背景 `-webkit-backdrop-filter` 前缀相关（文档站演示） | 与下一行是同一问题的两个独立修复 |
| `claude/priceless-rosalind-46ecba` | Notification 组件本体的 `-webkit-` 前缀修复 | 同上，择一合并 |
| `claude/wonderful-dijkstra-30f80d`（游离 HEAD） | `componentMap` 修正与覆盖率重算 | 与阶段 3 修复波 Track D 在 main 上的 `componentMap` 修正重叠，比它更宽；合并时手工协调；可能与 `governance/*/phase-3.json` 冲突 |
| `fix/toast-backdrop-filter-guard` | 空分支（指向 main 的祖先，没有独有提交） | 可以删除 |

另外还有两处：
- `packages/ui/src/icon/names.ts` 里有一个图标名的首字母是西里尔字母 `С`（U+0421），即 `Сalculator`。尚未修复，另一个会话在核对 Figma 里的原名。
- main 工作区里有一个别的会话的未提交改动 `packages/page/test/node-safe-core.test.ts`，归属那个会话。

---

## 11. 已知坑与经验（阶段 1–3 汇总）

- **Tailwind 4 的 Vite 插件会扫描模块图**。文档站样式要导入 `@ddmc-ds/ui/styles.css`，不要自己写 `@source` 路径（阶段 1 出过预览全白的问题，有 `css-sources` 测试守着）。
- **系统里装了 DdmcSans 字体会掩盖字体加载问题**。字体测试用「探针字体」验证 `@font-face`。
- **Lightning CSS 会合并 `backdrop-filter` 前缀对**，只写标准属性。Safari 前缀问题见 §10 里未合并的修复。
- **antd-mobile 的 ESM 入口会注入全局 `body` 样式**。设计系统用 `:root body` 覆盖。antd 封装组件的测试单独放文件，不再是硬性要求，但保留现状。
- **antd 的高层 API 不暴露标记位时**，可以用占位元素技巧（`Toast.tsx`），`withNativeProps` 会按前缀转发 `data-*`/`aria-*`。
- **`$event` 引用**：空字符串表示整个载荷，其余按 `.` 逐级下钻。校验器（`E_EVENT_FIELD`）与运行时一致。
- **截图基准变化要放大检查**：比如一次「66 张基准变化」其实只是截图容器高度变了，组件像素完全一致。这种要和真实回归区分开。
- **子代理和工具链的环境差异**：有评审在 x86 shell 里跑，原生二进制报错，这不代表仓库有问题。
- **`pnpm export` 的体积**：product-detail 为 661 KB（阶段 3 时），预算 2.2 MB（D-5）。运行时不要引入契约全文或变量清单：组件标记从 `<kebab>.meta.ts` 取 `name`/`version`（结构测试会拦截组件实现里对完整契约的引用），数值取值走 `@ddmc-ds/tokens/numeric`（阶段 3 修复波 Track F）。

---

## 12. 关键文件索引

| 文件 | 用途 |
|---|---|
| `docs/superpowers/specs/2026-09-24-ds-architecture-design.md` | 总体方案（决策、分层、组件与页面模型、治理、阶段路线） |
| `docs/superpowers/specs/2026-09-2{5,6,7}-phase*-design.md` | 阶段 1/2/3 方案 |
| `docs/superpowers/plans/*.md` | 各阶段实施计划（可作为阶段 4/5 计划的格式参考） |
| `docs/superpowers/reports/*-acceptance.md` | 各阶段验收记录与决定汇总 |
| `docs/superpowers/roadmap.md` | 阶段状态、等待设计负责人的事项、遗留表 |
| `docs/conventions/naming.md` | 命名规范 |
| `docs/guides/figma-writeback.md` | Figma 回写操作说明 |
| `packages/ui/CONVENTIONS.md` | 跨组件 API 约定（绑定） |
| `packages/ui/README.md` | ui 包入口、vitest 预设、测试约定 |
| `packages/page/README.md` | 页面配置、引用、动作、错误编号表 |
| `packages/tokens/src/manifest.ts` | 设计变量清单读取与校验（node 端） |
| `tools/figma/snap-rules.json` | 普查取舍规则（阈值） |
| `census/proxy/config.json` | 代理普查的 `componentMap`/`exclude` |
| `governance/` | 待确认项、决定、证据、普查结果 |
| `docs/superpowers/reports/2026-09-28-phase3-evidence/` | 阶段 3 执行证据归档（任务报告与逐项 ddds 对照表、裁决、最终评审、修复波报告） |
| `docs/handoff/STATUS.md` | 交接状态（机器可读：`STATUS: IN_PROGRESS\|READY\|BLOCKED`） |
