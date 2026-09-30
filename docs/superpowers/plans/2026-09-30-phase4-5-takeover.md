# 阶段 4–5 接手修复实施计划（Claude Code 接手，2026-09-30）

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> 本计划由主会话在开工前提交（提交信息「docs(plans): 阶段 4–5 接手修复实施计划」）。执行方一次只做一个任务；每个任务交给独立评审（先符合性、后质量），通过后才开始下一个。执行方只看得到自己的任务，所以每个任务都写全了文件、接口、要求与命令；共用的做法写在「共用做法」一节，任务里按编号（P1…P10）引用。

**Goal:** 把阶段 4–5 复验收（2026-09-30，不通过）列出的全部问题、原评审里仍未完成的项，以及设计负责人的决定（D-1…D-7）在分支 `fix/phase45-takeover` 上落地：门禁在干净检出上全绿；记录、出处逐条可复核；最后准备好 STATUS 变更提案交设计负责人批准（执行方不自行改为 `COMPLETED`）。

**Architecture:** 工作树 `/Users/liujiayuan/App/ddmc-ds/.claude/worktrees/phase45-takeover`（分支 `fix/phase45-takeover`，起点 main `fc29499`）。16 个任务按顺序执行：T1 先在干净检出上把门禁跑绿并更正不实记录；T2 按 D-7 把参考机型换成 390×844（之后的截图与 D-2 还原都按 390 做）；T3–T4 如实登记治理项、补齐守卫与行为测试基建；T5–T9 修页面标注、AI 生成、假交互、视觉回归、「我的」页与资产；T10–T13 按 D-2 从 Figma 取数，重做三个订单楼层、提单页、订单详情页；T14 重做 ddds/Figma 对照表；T15 用 DeepSeek 做 3 条真实生成（需要密钥，单独一步）；T16 在干净检出上终验、写验收记录、准备 STATUS 提案。

**Tech Stack:** pnpm 11.7 工作区，Node 24，TypeScript 5.9，React，zod 4，Tailwind 4，Style Dictionary 5（`packages/tokens`），Vitest 4（node 单元 `unit` 项目 + 浏览器 `browser` 项目，Playwright Chromium），Vite 8，sharp（导出压图），Figma REST API（`tools/figma`），DeepSeek（OpenAI 兼容 `/chat/completions`）。

**Spec:**
- `docs/superpowers/reports/2026-09-30-phase4-5-reacceptance.md`（下称「复验收」）：§1.1 设计负责人决定、§2 门禁、§3 原问题复核、§4 新问题、§5 文档站跟进项、§7 下一步；证据在同名 `-evidence/` 目录（`ra-logs/figma-nodes.txt` 是两帧与三个组件的 Figma 节点结构）。
- `docs/superpowers/reports/2026-09-29-phase4-5-review.md`（下称「评审」）：C1–C5、I1–I6、M1–M8 的修复要求与**完成标准**。
- `docs/handoff/2026-09-28-antigravity-handoff.md`（下称「交接」）：§4.3 门禁、§4.4 令牌安全、§5 绑定规则——同样约束 Claude Code。
- 设计负责人 2026-09-30 追加决定 **D-7**：设计系统参考机型由 375×812 改为 390×844（与 Figma DDMC APP UI Kits 的帧一致）。由主会话转达，T2 写进 `docs/handoff/STATUS.md` 进展记录，T3 用治理 CLI 入账。
- 参考（只作现状依据）：`docs/superpowers/plans/2026-09-29-phase4-5-fixes.md`、`docs/superpowers/reports/2026-09-29-phase4-5-fix-wave.md`（下称「修复波记录」）、`docs/handoff/STATUS.md`、文档站跟进计划 `/Users/liujiayuan/App/ddmc-ds/.claude/worktrees/docs-heroui-followups/docs/superpowers/plans/2026-09-30-docs-heroui-followups.md` 的 F7（已整体并入本计划，见「问题覆盖对照」）。

---

## 范围

**在范围内：** 复验收 §4 全部问题（严重-1/2、重要-1…9、次要-1…6），按 §1.1 调整（D-4、D-5 接受 → 只改原因与统一数字；D-6 → 浮层保留并标注、不再借 Faq）；§3 中「部分解决/未解决」的 C1–C5、I3–I6、M7，按评审的完成标准收口；D-1（DeepSeek）与 C1 的真实生成；D-2（两个 Figma 帧、三个订单楼层按节点重做，吸收订单楼层 4 个代码问题与三份 `rules.md`）；D-3（不代为决定；修复波代为做的决定逐条提请）；D-7（390×844）；文档站跟进计划 F7（11 张失败截图 + 忽略规则、26 个 draft 组件的「组件状态」段、订单楼层代码问题与 rules.md）；如实的记录与对照表；最终在干净检出上的全部门禁、验收记录、STATUS 提案。

**不在范围内（不要做）：**
- 删除三个并行分支 `claude/jovial-herschel-e79b66`、`claude/priceless-rosalind-46ecba`、`claude/wonderful-dijkstra-30f80d`（§1.1 的决定）：需要动其它工作树，违反本计划的工作位置约束，由主会话单独处理（wonderful-dijkstra 已删；另两个的 Safari 修复先挑进文档站分支再删）。
- 合并到 main、推送 origin：由主会话按设计负责人的授权处理（执行方不合并、不推送）。
- 文档站视觉工作（跟进计划 F1–F6、F8）：留在分支 `docs/heroui-followups`。那份计划里的 D8「三份订单楼层 rules.md 已确认」已被复验收 §1.1「恢复为草稿、按 Figma 重做后再确认」取代；F7 已并入本计划，主会话要通知那条分支不再做 F7。

## 前置条件（需要设计负责人提供；缺了只阻塞对应任务，其余照常）

1. **Figma 令牌**：T10 必需（T11–T13 依赖 T10 的取数结果）。**已就绪**：主会话已把设计负责人的 `.env.local`（只含 `FIGMA_TOKEN`）复制到本工作树根目录（已被 git 忽略，权限 600）。执行方不创建、不改写、不显示 `.env.local`，不读取其它检出里的 `.env.local`。
2. **DeepSeek**：T15 必需：`DEEPSEEK_API_KEY` 与 `DEEPSEEK_MODEL`（模型名由设计负责人给，D-1 要求不写死默认值），可选 `DEEPSEEK_BASE_URL`；同样放环境变量或本工作树 `.env.local`。缺了 T15 标为阻塞，T16 的记录如实写「C1 完成标准后半段待密钥」，STATUS 提案据此写。

---

## Global Constraints

下面的简写全文通用：`WT=/Users/liujiayuan/App/ddmc-ds/.claude/worktrees/phase45-takeover`；`EVI=$WT/docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence`；`DDDS=~/App/ddds`；Figma 文件 key `AJikPirZmrpaP59L6Gqhnn`（DDMC APP UI Kits）。每个任务的要求都隐含本节全部条目。

- **G1 工作位置**：只在 `$WT` 里改文件、跑命令（命令前 `cd "$WT" &&`，或 `pnpm -C "$WT"`、`git -C "$WT"`）。**绝不**在 `/Users/liujiayuan/App/ddmc-ds`（main 的检出，也是别的会话的工作区）里改文件、切分支、跑构建或测试；不碰其它工作树（`docs-heroui-followups`、`jovial-herschel-e79b66`、`priceless-rosalind-46ecba`、scratch 里的 `fix/toast-backdrop-filter-guard`）；不删除任何分支或工作树。干净检出只按 P2 在会话 scratchpad 里用 bundle 克隆，用完删掉。
- **G2 旧仓库**：`~/App/ddds` 只读，只当素材与出处。
- **G3 环境**：Node 24、pnpm 11.7；必须在 arm64 原生 shell 里跑（`uname -m` 输出 `arm64`）；不用 `timeout` 包装命令；不运行 `playwright install`；构建（`tokens:build`、`docs:build`、`export`）与测试不要同时跑。
- **G4 零写死数值**（交接 §5.1.1）：`packages/*/src`、`apps/*/src` 不写颜色字面量、带单位长度、样式对象里的非 0 数字、Tailwind 任意值或裸值工具类；`pnpm lint:tokens` 是强制门禁，不加豁免、不用局部常量绕过。示例（`*.demos.tsx`）与测试不受检查，但本计划要求示例里的设备宽度也取 `vars.layout.screen.width`（T2）。
- **G5 设计变量**：缺的取值按 P3 登记为组件值；已有变量相同（颜色 ΔE2000 < 2、间距/尺寸/圆角/行高相差 ≤ 1px，`tools/figma/snap-rules.json`）就复用并在描述/对照表里写明 ΔE 或差值；100px 之类全圆角一律用 `radius.full`（已接受的 `exception.radius-full-round`）；已发布变量改名/删除走弃用流程；每次改 `packages/tokens/src` 都要 `pnpm tokens:build`、提交 `dist/`、`pnpm governance seed --phase 1`（T1 起有测试拦截漂移）。
- **G6 治理与 D-3**：`governance/` 下的 JSON 只能由治理 CLI 写（`pnpm governance seed|resolve|prune`）；新的待确认项写进 `tools/governance/src/seeds-phase5.ts` 后跑 `pnpm governance seed --phase 5`（P7）。**不代为做任何决定**：需要设计负责人决定的事项只登记待确认项、并按「待设计负责人决定」一节给出的「决定前的做法」执行。`--by 设计负责人` 只用于 T3 入账的 D-1…D-7（原文见复验收 §1.1 与 STATUS 的 D-7 进展记录），其它一律不用。
- **G7 文件集与契约**（交接 §5.3、`packages/ui/CONVENTIONS.md`）：组件目录 `<Name>.tsx`、`<kebab>.contract.ts`、`<kebab>.meta.ts`（只放 name/version）、`<kebab>.demos.tsx`、`rules.md`、`index.ts`；楼层目录 `<kebab>.contract.ts`、`index.tsx`、`<kebab>.demos.tsx`、`rules.md`；新楼层按 P4 登记。契约 v2：每个字段（含嵌套）`.meta({ label })`；回调一律可选、载荷要么没有要么恰好一个对象；命名 `onPress`/`onXxxPress`/`onChange`/`onClose`/`onSelect`，楼层事件名用英文驼峰（`payPress`）；枚举值用英文键、中文只作显示名（D8）；`states[]`/`variants[]` 与示例同名一一对应。新建和本计划改过的组件、楼层一律 `status: 'draft'`。
- **G8 交互**（交接 §5.5、P1-R11）：没有回调就渲染成不可交互（`OptionalPressable` 或原生语义正确的元素）；热区用 `hit-area-min`/`-y`/`-e`/`-s`，相邻目标不重叠，用 `document.elementFromPoint` 探针测真实元素；不去掉焦点环；多选用 checkbox 语义（出处：复验收 §4 次要-6，不是交接 §5.5）；以 `<button>` 渲染的卡片显式写左对齐与铺满（交接 §5.5，T3 新增）。页面事件绑定遵守 P9（不许只弹 toast 冒充成功）。
- **G9 截图**（交接 §5.6）：1:1；视口一律取自 `layout.screen`（T2 起 390×844，测试里写 `page.viewport(DEVICE.width, DEVICE.height)`，见 T2 的 `DEVICE`）；基准图 `*-chromium-darwin.png`，只对有意变化的示例更新（P5），新增/变化的每一张都打开看并写原因；失败截图 `*-1.png` 不入库。
- **G10 出处与记录**：每个取值、每条「来自 xx」都要能复核：ddds 写 `src/…/文件.tsx:行`，Figma 写文件 key + 节点 id（如 `AJikPirZmrpaP59L6Gqhnn 25708:176003`）；ddds 里没有的东西不许写「来自 ddds」；找不到出处就写 `无出处（待设计负责人确认，治理项 <id>）` 并登记待确认项。报告里的数字一律来自当次命令输出并注明提交号；「做不到」的结论要附源码或 Figma 证据（交接 §5.4）；记录用中文，放 `docs/superpowers/reports/`，证据按 P10 归档。
- **G11 资产与图标**（P3-R19/P3-R20/P3-R22）：ddds 有 Figma 导出资产就逐字节搬运；ddds 没有、Figma 有的，用 `/v1/images` 导出（T10）；ddds 没渲染过的资产不搬；图层位置写同目录 `layers.ts` 的百分比 inset，不登记逐层变量；图标一律 `<Icon>`，禁止内联 `<svg>`；每个图标 12/16/24/32 四个尺寸，新增图标后 `pnpm --filter @ddmc-ds/ui gen:icons`。
- **G12 密钥**（交接 §4.4、D-1）：`FIGMA_TOKEN`、`DEEPSEEK_API_KEY`（及 `DEEPSEEK_MODEL`/`DEEPSEEK_BASE_URL`）只从进程环境变量或 `$WT/.env.local` 读；绝不打印（不 `echo`、不 `env`/`printenv`、不 `cat .env.local`）、不写进任何文件/日志/证据、不提交；Figma 令牌只发往 `https://api.figma.com`，下载导出图（S3 地址）不带令牌；DeepSeek 密钥只发往 DeepSeek 端点；不因为环境里有其它厂商的密钥就启用它们。每次提交前按 P6 扫描暂存区。
- **G13 Git**（交接 §5.8）：提交信息用中文，**不带任何署名行**（`Co-Authored-By`、`Generated with` 之类）；只 `git add` 具体路径（禁止 `-A`、`.`、`commit -a`）；不用 `git stash`；不改写历史（不 amend/rebase/reset --hard/force）；不推送。每个任务至少一个提交；提交前跑 P1（证据/记录类的补充提交也要跑 P1 里的 g12）。
- **G14 STATUS**：`docs/handoff/STATUS.md` 在 T16 之前保持 `STATUS: BLOCKED`（防止 Antigravity 按 `IN_PROGRESS` 恢复修改），只在 T1、T2、T16 按各自步骤追加进展记录；执行方**绝不**改 `STATUS` 这一行——T16 只写提案，最终取值由主会话按设计负责人的授权在终验通过后改。
- **G15 与文档站分支的边界**：本计划在 `apps/docs` 里只允许改这些文件：`apps/docs/test/browser/tokens-categories.test.tsx`、`apps/docs/src/pages/tokens/ComponentTokens.tsx`（只加 `export`）、`apps/docs/test/browser/preview-rendering.test.tsx`、`apps/docs/test/browser/pages-overview.test.tsx`（只加 T2 的一条断言）、`apps/docs/src/preview/PreviewComponent.tsx`/`PreviewPage.tsx`、`apps/docs/src/pages/components/ExampleCard.tsx`、`apps/docs/src/pages/tokens/LayoutScale.tsx`（后四个只改注释）、删除 `apps/docs/test/browser/__screenshots__/` 下那张失败截图；页面配置或楼层改动导致文档站测试失败时，可以改对应断言（写明原因）。`README.md`、`docs/superpowers/roadmap.md` 两条分支都会改，只改本计划点名的段落。

## 共用做法（任务里按编号引用）

**P1 门禁全套**（交接 §4.3 + 本计划附加项）。在要验证的检出根目录依次运行，每条的完整输出与 exit code 存进日志（`cmd > "$LOG/gNN-名.log" 2>&1; echo "exit=$?" >> "$LOG/gNN-名.log"`）：

```
g0  pnpm install --frozen-lockfile
g1  pnpm tokens:build            # 之后 git status：dist 只允许 tokens.json / tokens-lite.json 的 generatedAt 变化；有别的变化=源与产物不一致，停下修
g2  pnpm -r run typecheck
g2b pnpm manifest                # 测试前先生成清单：文档站 component-page.test.tsx 读 git 忽略的 dist-manifest/（T1 评审 I-3）；文档站分支改成 vitest globalSetup 生成后可去掉，g6 仍保留
g3  pnpm -r --no-bail run test
g4  pnpm lint:tokens
g5  pnpm check:pages
g6  pnpm manifest
g7  pnpm export product-detail
g8  pnpm export                  # 全部 7 页，每页 ≤ 2253 KB（2.2 MB，D-5）
g9  pnpm docs:build
g10 for p in 0 1 2 3 4 5; do pnpm governance check --phase $p; done
g11 pnpm tokens:coverage         # D-4：99.5%（1810/1819），除非 T2 记录了变化
g12 git status --short           # g1/g11 只有时间戳变化时先 git restore 这几个文件，然后必须为空
```

通过标准：g0–g9 exit 0；g3 没有失败用例；g10 的输出里没有「内容已经漂移」「尚未写入阶段」这两种提示，阶段 5 列出的待确认项恰好是 `seeds-phase5.ts` 里还没决定的那些 id（有待确认项时以非 0 退出是正常的，末尾 `undefined` 与 `ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL` 是 pnpm 自己的输出）；g11 与预期一致；g12 为空；`find packages apps -path '*/__screenshots__/*' -name '*-[0-9].png'` 为空（有就删）。

**P2 干净检出**（不碰 main 检出，只读取本工作树的仓库对象）：

```bash
SCRATCH=<你的会话 scratchpad 目录（系统提示里给出）>
git -C "$WT" bundle create "$SCRATCH/takeover.bundle" fix/phase45-takeover
git clone -q -b fix/phase45-takeover "$SCRATCH/takeover.bundle" "$SCRATCH/clean-tNN"
git -C "$SCRATCH/clean-tNN" rev-parse --short HEAD > "$SCRATCH/clean-tNN.commit"
cd "$SCRATCH/clean-tNN" && <按 P1 跑，LOG=$SCRATCH/logs-tNN>
# 跑完把日志复制进 $EVI/tNN-…/，然后 rm -rf "$SCRATCH/clean-tNN" "$SCRATCH/takeover.bundle"
```

**P3 组件值登记**：① 先在 `packages/tokens/dist/tokens.json` 里找相等或按 G5 可归并的已有变量；② 没有就写进 `packages/tokens/src/component/<组>.json`：中文 `label`、`$description`（出处按 G10 + 出处里的原始取值，不写花括号 `{path}`）、`provisional: true`；组名用组件/楼层的 kebab 目录名，骨架用契约名的 kebab 形式 `primary-template`/`secondary-template`/`sheet-template`（这样文档站「组件值」页能按 `kebabToPascal` 关联到契约）；③ `pnpm tokens:build`，提交 `packages/tokens/dist/`；④ `pnpm governance seed --phase 1`，提交 `governance/pending/phase-1.json`；⑤ 已发布变量改名/删除走弃用流程（`$extensions["com.ddmc"].deprecated = { replacedBy, since }`，`$value` 改成指向替代变量的别名，再 `pnpm tokens:migrate`）；只有阶段 4–5 新增、`provisional`、改完后没有任何消费者（`grep -rn "<驼峰访问路径>\|<css 变量名>" packages apps` 为空）的变量可以直接删，并在提交信息与 T16 记录里逐条列出；⑥ 把本任务新增或改写过描述的组名加进 `packages/tokens/test/provenance.test.ts` 的 `CHECKED_GROUPS`（T8 建立该测试；T8 之前的任务不涉及）。

**P4 新楼层/组件登记清单**：目录文件集（G7）；`packages/blocks/src/contracts.ts`（import 定义、`defineBlockContract`、加进映射）；`packages/blocks/src/index.ts`（import 楼层与示例、加进 `blocks` 与 `demos` 映射）；`packages/blocks/test/blocks.test.tsx` 的 `BLOCK_NAMES` 与「contracts 恰好包含 N 个契约」、`packages/blocks/test/node-safe-contracts.test.ts` 的数量与名单；`README.md` 楼层清单；截图基准（P5）；`rules.md` 含 `## 组件状态：draft` 段（T3 起有守卫）；事件载荷表 `COVERED_BLOCKS`/`CASES`（T4 建立）；有组件值的按 P3。biz 组件另加 `packages/biz/src/contracts.ts`、`packages/biz/src/index.ts`、`packages/biz/test/callback-signatures.types.ts`。

**P5 截图基准**：视口按 G9；只对有意变化的示例更新：`pnpm --filter @ddmc-ds/<ui|biz|blocks> exec vitest run --project browser -t "<示例名>" -u`（新示例会自动生成）；更新前先不带 `-u` 跑一遍，确认失败只来自预期的那几张；每张新增/变化的基准都用 Read 工具打开看，在提交信息与本任务证据目录的 `baselines.md` 里逐张写原因（「截图容器高度变化」这类要和真实视觉变化分开写）；跑完删掉 `*-1.png`。

**P6 提交前检查**：

```bash
git -C "$WT" status --short                     # 只含本任务的改动
git -C "$WT" add <逐个具体路径>
git -C "$WT" diff --cached -U0 | grep -nE 'figd_[A-Za-z0-9_-]{8,}|sk-[A-Za-z0-9]{20,}' && echo "发现疑似密钥，停止提交"
git -C "$WT" commit -m "<中文提交信息，不带署名行>"
```

**P7 待确认项登记（D-3）**：① 在 `tools/governance/src/seeds-phase5.ts` 的 `PHASE_5` 里追加一项，或更新已有 id 的 `summary`：`{ id, phase: 5, kind: 'rule' | 'component', title, summary, ref }`，`summary` 必须写「现状」「选项」「建议」「决定前的做法」四部分（T3 的测试会查）；② `pnpm governance seed --phase 5`；③ 提交 `seeds-phase5.ts` 与 `governance/pending/phase-5.json`；④ 不用 `resolve` 替设计负责人做决定。

**P8 读 Figma**：用 T10 的命令 `pnpm census nodes …`（T10 之前只能用已入库的复验收证据 `ra-logs/figma-nodes.txt`）；令牌按 G12；节点里 `visible: false` 的层不还原；读不到（没有令牌、403、404）就停下汇报，不凭印象补值。

**P9 页面事件绑定规则**（评审 C4 第 6 条、复验收重要-9）：每条事件绑定至少包含一个真实动作（`set`/`increment`/`toggle`/`openOverlay`/`closeOverlay`/`setState`）或 `navigate`；toast 只能伴随真实动作，而且不能宣称没发生的结果（例如没有清空就不许写「已清空」）；`navigate.to` 优先写 `content/pages/` 下存在的页面 id，没有对应页面时写中文页名（导出页会显示「将跳转到 <名>」，如实表示跨页未实现，D4）；没有任何去向的控件不绑定（楼层按 P1-R11 渲染成不可交互）；不新增占位浮层（D-6 只覆盖已有的 8 个）。守卫：`packages/page/test/no-toast-only.test.ts`（T4 建立）。

**P10 证据归档**：`$EVI/tNN-<短名>/`；命令原始输出（含 `exit=` 行）、`commit.txt`（被验证的提交号）、`baselines.md`（有截图变化时）、`README.md`（本任务证据说明，一段话 + 文件列表）；脚本放 `$EVI/scripts/`；不存密钥；单个文件超过 5 MB 用 gzip 存。

## Review Focus

修复波两次栽在同样的地方，下面五类最可能再出问题，每条都已钉到某个任务的测试上：

1. **记录里的数字与结论和当次命令输出对不上**（「148/5087 全过」、「7 道门禁全绿」）→ T1 Step 10 与 T16 Step 3 的日志归档；T16 Step 6 的 `check-record.mjs` 逐项比对最终记录的门禁表与日志，不一致即失败。
2. **出处写得像真的却无法复核**（黑金卡「来自 ddds」、订单变量把 Figma 说成 ddds、对照表行号指向无关代码）→ T8 建立、T9/T11/T12/T13 扩充的 `packages/tokens/test/provenance.test.ts`（描述必须是 ddds `src/…:行`、Figma 节点 id、由已有变量推导或 `无出处（…治理项…）` 之一）；T14 的 `verify-table.mjs` 对每一行按出处复核，失败行为 0。
3. **假交互**：toast 冒充成功、控件点了没反应、受控值来自静态 mock → T4 的 `no-toast-only.test.ts`（带随修复缩短的名单）与全变体无处理器守卫；T7 的购物车页面浏览器测试（点「+」后数量真的加一，合计、件数、角标按 mock 的算式同步变化，断言写死算式结果）；T16 的逐页点击记录。
4. **改了设计变量没重跑治理种子 / 治理 JSON 手改**（`tokens.provisional` 摘要漂移）→ T1 的 `tools/governance/test/repo-drift.test.ts`：阶段 0–5 每个固定项都已写入且摘要不漂移，否则 `pnpm -r run test` 失败。
5. **真实页面里的布局失效**：写死宽度（372px）、滚动容器被内容撑高（分类页右侧滚不动）、换 390 后更明显 → T2 的 `device-viewport.test.ts`（测试里不许写死视口数字）；T7 的分类页 PrimaryTemplate 滚动测试；T11 的订单楼层宽度测试（390 与 375 两种容器下左右都留 9px）。

## 待设计负责人决定

执行方不决定下面任何一项，只按 P7 登记（登记它的任务写在括号里），并按「决定前的做法」执行。

> **已决定（2026-09-30）**：设计负责人授权主会话「按推荐方案执行，无需拍板」。下表各项因此按「执行方建议」一列落地，登记治理项时 `--status` 写 accepted、`--note` 写「设计负责人授权按推荐执行（2026-09-30）」，`--by` 写 `Claude Code（设计负责人授权）`。具体取舍：Q1 取 A；Q2 若出现变化取 A；Q3 十二个非订单楼层取 A，两个订单楼层由 T11 按 Figma 重做后能去掉例外就去掉；Q4 没有参考，取 A（删除无来源的黑金卡变体、状态与变量）；Q5 取 A′（2026-10-01 主会话裁定，替代原 A：`exception.insufficient-attribution-evidence` 按 accepted 以授权标注重新入账并在 note 写明范围——用 modified 会让整条例外失效、覆盖率降到 99.4%，与 D-4 冲突，且 CLI 撤不回；T3 修复轮已执行）；Q6 在 T11 评审通过后确认（三份 rules.md 去掉草稿标注）；Q7 没有指定其它帧，取 C；Q8 取 A（删除 OrderTimeline）；Q9 取 B；Q10 取 A。「决定前的做法」一列作废，任务按上面的取舍执行。

| # | 事项（治理项 id） | 选项 | 执行方建议 | 决定前的做法 |
|---|---|---|---|---|
| Q1 | 状态栏机型与顶部安全区（`rules.statusBarModel`，T3 登记）：两个 Figma 帧不一致——`25720:188899` 是灵动岛 390×59，`25708:176037` 是刘海 390×44 | A 灵动岛 59（现状：`status-bar.height`=59 与 ddds 状态栏一致）；B 刘海 44；C StatusBar 两种都做成变体 | A（改动最小，与 ddds 和较新的组件 `19359:27982` 一致） | `status-bar.height` 59、`layout.safe-area.top` 44 都不变 |
| Q2 | （条件项，只有 T2 测出覆盖率变化时才登记，`rules.referenceDeviceCoverage`）参考机型改为 390 后覆盖率变化 | A 接受新覆盖率；B 为失配的取值登记例外；C 保留旧值为遗留变量 | 预检：普查 `governance/census/2026-09-26-proxy-5/values.json` 里没有 375/812/390/844 这些取值，预计不变；若真变化，建议 A | 不为此改任何设计变量，记录前后数字 |
| Q3 | 修复波代为登记的 14 个楼层触控例外（`rules.touchTargetExceptions`，T3 登记，D-3 要求逐条提请） | A 全部接受；B 逐条接受/推翻（推翻的要改间距或热区方向，会改视觉）；C 全部推翻 | 12 个非订单楼层建议 A（都是 CONVENTIONS §8.3/§8.4 允许的「相邻目标 / 裁切祖先」情形）；OrderActionBar、OrderItemCorridor 由 T11 按 Figma 重做后重新评估，能不要例外就不要 | 例外留在 `touch-targets.test.tsx`；任何新增或删除都先改本项说明并重跑 seed |
| Q4 | 「我的」页没有设计来源的会员态与黑金卡取值（`component.profileMemberStatesWithoutSource`，T3 登记、T9 补全）：`black-gold` 变体与 3 个变量在 ddds 全仓库查不到（`grep -rn 黑金 ~/App/ddds/src` 为空）；ddds `我的.tsx` 只有过期会员态 | A 删除无来源的变体、状态与变量；B 保留为 draft、取值标「无出处」；C 设计负责人给参考后按参考还原 | C；没有参考就 A | 保留；变量描述与 rules.md 写 `无出处（待设计负责人确认，治理项 component.profileMemberStatesWithoutSource）` |
| Q5 | P3-R9 残留（`rules.p3r9Residual`，T3 登记）：`governance/decisions/phase-2.json` 的 `exception.insufficient-attribution-evidence` 仍列着 `#FFFFFF@0.5`，这个值已由 `product-card.out-of-stock-mask` 覆盖；CLI 能追认/修改这条决定，但改不了它的取值清单 | A 设计负责人 `pnpm governance resolve exception.insufficient-attribution-evidence --phase 2 --status modified --note "…"` 写明该值已变量化；B 给治理 CLI 加编辑取值清单的命令（另起任务）；C 保持 | A | 路线图写「未闭环」，不手改 JSON |
| Q6 | 三份订单楼层 `rules.md`（按 Figma 重做后改写）是否确认（`rules.orderBlocksRulesDraft`，T11 登记；§1.1「按 Figma 重做后再确认」） | 确认 / 提出修改 | 确认（T11 评审通过后） | 标注「草稿，待设计负责人确认」 |
| Q7 | 提单页、订单详情页帧以外的状态与交互去向（`rules.orderPagesStatesSource`，T12 登记、T13 补全）：提单页「未选地址」状态、「站点自提」页签内容；订单详情「待支付」「已送达」状态（若 `10204:23480` 组件集里没有对应变体）、「更多」菜单、「催单/分享/客服」等点击后的去向——两帧都没有设计 | A 设计负责人指定同文件的其它帧；B 保留执行方按逻辑推导的最小状态（标「无设计来源」）；C 删除这些状态、控件不接线 | A；没有帧就 C | 只保留能从 Figma 节点（帧本身、组件变体与组件属性）推出来的状态；这些状态里与状态明显矛盾的模块（如待支付时的小哥面板）用页面变量隐藏，隐藏了哪些逐条列在本项里；推不出来的状态从 page.json 删除并在本项逐条列出；没有去向的控件按 P9 不绑定 |
| Q8 | OrderTimeline（阶段 5 自创；按 D-2 重做订单详情后没有页面使用）是否保留（`component.orderTimelineOrphan`，T13 登记） | A 删除楼层；B 保留为 draft 楼层 | A（没有设计来源、没有使用者） | 保留，rules.md 写「无设计来源，当前没有页面使用」 |
| Q9 | 小哥面板与通知条里的防疫时期文案（`rules.epidemicContent`，T13 登记）：帧里有「骑手每日进行防疫检测」「体温正常/核酸阴性/疫苗已接种/抗原阴性」「疫情期间订单激增…」 | A 按帧 1:1；B 楼层保留这些结构（可选 props），页面 mock 换成当下的中性文案或不传；C 连结构一起删 | B | 按帧 1:1（D-2「按帧补齐」），示例与 mock 用帧里原文 |
| Q10 | 标题栏高度（`rules.navBarHeightConflict`，T12 登记）：订单详情帧 TitleBar `25708:176038` 高 42（与 ddds、`nav-bar.height` 一致），提单页帧标题行 `25720:188900` 高 44 | A 保持 42；B 提单页单独 44 | A | 保持 42，提单页 rules.md 与对照表写明 2px 偏差 |

## 任务总览

| 任务 | 内容 | 主要覆盖 | 依赖 |
|---|---|---|---|
| T1 | 门禁复绿与不实记录更正 | 严重-1、重要-5/6/7、次要-3、C5、F7（失败截图） | — |
| T2 | 参考机型改为 390×844 | D-7 | T1 |
| T3 | 如实登记：设计负责人决定入账、待确认项、26 个「组件状态」段 | D-1…D-7 入账、D-3、I3、I5、C5、F7（组件状态） | T2 |
| T4 | 守卫补强与行为测试基建 | 次要-5、I6、M7、C4、§5 第 1 条 | T3 |
| T5 | 占位浮层中性化（D-6）与页面设计来源字段 | 次要-1、D-6、重要-4（来源标注） | T4 |
| T6 | AI 生成接入 DeepSeek，上下文补使用规则与组件清单 | D-1、次要-4、C1（代码侧） | T4 |
| T7 | 购物车、分类页、商详的真交互与分类页滚动 | C4、I4（滚动）、次要-6 | T5 |
| T8 | 视觉回归与首页头部（今日疯抢划线价、首页头图与状态栏） | 重要-1、重要-8、C2（首页渐变） | T7 |
| T9 | 「我的」页按 ddds 还原、资产与 mock 图文对应、黑金卡如实标注 | C3、C2（黑金卡）、严重-2 | T8 |
| T10 | D-2 取数：Figma 两帧与相关组件 | D-2、重要-4 | T2（需 Figma 令牌） |
| T11 | 三个订单楼层按节点重做 | 重要-2/3、次要-2、§5 第 1–3 条、三份 rules.md、严重-2 | T9、T10 |
| T12 | 提单页按帧补齐 | 重要-4、重要-9（配送时段）、D-2 | T11 |
| T13 | 订单详情页按帧补齐 | 重要-4、重要-9（更多/按钮）、§5 第 3 条、D-2 | T12 |
| T14 | 对照表逐行重做 | C2 完成标准、严重-2 | T13 |
| T15 | C1 真实生成（需要 DeepSeek 密钥） | C1 完成标准后半段 | T6（需密钥） |
| T16 | 终验：干净检出全门禁、逐页点击记录、验收记录、STATUS 提案 | 严重-1、C4 完成标准、C5、§7 第 11 步 | 全部 |

---

### Task 1: 门禁复绿与不实记录更正

覆盖：复验收严重-1、重要-6（摘要漂移）、重要-7（覆盖率原因，D-4）、重要-5（按 D-5 统一 2.2 MB）、次要-3、§3 C5 的记录部分、I5 的路线图矛盾、跟进计划 F7-D9（11 张失败截图与忽略规则）。

**Files:**
- Create: `tools/governance/test/repo-drift.test.ts`
- Create: `tools/structure/test/screenshots.test.ts`
- Modify: `.gitignore`
- Delete（`git rm`，逐个路径）：
  - `apps/docs/test/browser/__screenshots__/docs.test.tsx/-------coverage-------4-5-----Track-5-5----I5-----------------coverage----------------1.png`
  - `packages/biz/test/browser/__screenshots__/badges.test.tsx/IngredientBadge----------------C2-------4px-------1.png`
  - `packages/biz/test/browser/__screenshots__/icon-grid.test.tsx/IconGrid----------------C2--------12px---------4px------E6E6E6-1.png`
  - `packages/biz/test/browser/__screenshots__/product-info-list.test.tsx/ProductInfoList---------------C2---E6E6E6--black10--1.png`
  - `packages/blocks/test/browser/__screenshots__/blocks.test.tsx/---------375----------------category-view-default-1.png`
  - `packages/blocks/test/browser/__screenshots__/interactions.test.tsx/` 下 6 张 `CategoryView-…-1.png`（用 `git ls-files 'packages/blocks/test/browser/__screenshots__/interactions.test.tsx/*-1.png'` 列出后逐个 `git rm`）
- Modify（仅 CLI 写）：`governance/pending/phase-1.json`
- Modify：`apps/export/scripts/export.ts:28-31`（注释）、`apps/export/test/export.test.ts:14-15,55,232,305`
- Modify：`docs/superpowers/specs/2026-09-24-ds-architecture-design.md:388`、`docs/handoff/2026-09-28-antigravity-handoff.md:131,401`
- Modify：`docs/superpowers/reports/2026-09-29-phase4-5-fix-wave.md`、`docs/superpowers/plans/2026-09-29-phase4-5-fixes.md`（顶部状态块）、`docs/superpowers/reports/2026-09-29-phase4-acceptance.md`、`docs/superpowers/reports/2026-09-29-phase5-acceptance.md`（顶部勘误块；§3 决定表加列）
- Modify：`docs/handoff/STATUS.md`、`README.md:8-16,79`、`docs/superpowers/roadmap.md:3,12-13,36-37,61,64,65,69-76`
- Create：`$EVI/t01-gates/baseline/*.log`、`$EVI/t01-gates/final/*.log`、`$EVI/t01-gates/commit.txt`、`$EVI/t01-gates/README.md`

**Interfaces:**
- Consumes：无。
- Produces：`tools/governance/test/repo-drift.test.ts`（阶段 0–5 的治理漂移守卫，T3 起覆盖阶段 5）；`tools/structure/test/screenshots.test.ts`（失败截图守卫）；`.gitignore` 规则；证据目录 `$EVI`；STATUS 的 `HEAD_AT_UPDATE` 写成本任务在干净检出上核对过的提交号。

- [ ] **Step 1: 在干净检出上跑基线**

按 P2 取 `fix/phase45-takeover`（此时是 `fc29499`）的干净检出，按 P1 跑 g0–g12，日志存 `$EVI/t01-gates/baseline/`。把每条命令的 exit code、g3 各包「测试文件数 / 用例数 / 失败数」、g10 每个阶段的输出摘要写进 `$EVI/t01-gates/README.md`。预期：g10 阶段 1 提示 `tokens.provisional` 摘要漂移；其它失败项照实记录。

- [ ] **Step 2: 写失败的守卫测试**

`tools/governance/test/repo-drift.test.ts`：

```ts
// 接手 T1（复验收重要-6）：改了 packages/tokens/src 却没重跑 pnpm governance seed，设计负责人复核暂定变量时
// 就看不到新变量。这里对仓库里提交的治理文件做与 `pnpm governance check` 相同的两项检查，让漂移变成测试失败。
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { detectSeedDrift, loadDecisions, loadPending } from '../src/pending.js'
import { SEEDS } from '../src/seeds.js'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

describe('仓库里的治理记录与最新种子一致（改了设计变量一定要重跑 pnpm governance seed）', () => {
  for (const phase of [0, 1, 2, 3, 4, 5]) {
    it(`阶段 ${phase}：固定待确认项都已写入，摘要没有漂移`, () => {
      const pending = loadPending(REPO_ROOT, phase)
      const decisions = loadDecisions(REPO_ROOT, phase)
      const seeds = SEEDS[phase] ?? []
      const known = new Set([...pending.items.map((i) => i.id), ...decisions.decisions.map((d) => d.id)])
      expect(seeds.filter((s) => !known.has(s.id)).map((s) => s.id), '有固定项还没 seed').toEqual([])
      expect(detectSeedDrift(seeds, pending, decisions), '摘要漂移：请运行 pnpm governance seed --phase ' + phase).toEqual([])
    })
  }
})
```

`tools/structure/test/screenshots.test.ts`：

```ts
// 接手 T1（交接 §4.3、跟进计划 F7-D9）：Vitest 浏览器模式失败时会在 __screenshots__ 下留 <用例名>-1.png，
// 修复波曾把 11 张这样的失败截图提交进库。基准图一律以 -chromium-darwin.png 结尾。
import { execFileSync, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))
const git = (...args: string[]) => execFileSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8' })
const FAILURE_SHOT = /\/__screenshots__\/.+-\d+\.png$/

describe('截图：失败截图不入库，基准图不被忽略（交接 §4.3）', () => {
  it('没有被跟踪的失败截图（*-1.png、*-2.png…）', () => {
    const tracked = git('ls-files', '-z').split('\0').filter(Boolean)
    expect(tracked.filter((f) => FAILURE_SHOT.test(`/${f}`))).toEqual([])
  })

  it('没有任何被跟踪的截图落在忽略规则里（规则不能误伤 *-chromium-darwin.png 基准图）', () => {
    const ignoredTracked = git('ls-files', '-z', '--cached', '--ignored', '--exclude-standard')
      .split('\0')
      .filter((f) => f.includes('__screenshots__'))
    expect(ignoredTracked).toEqual([])
  })

  it('忽略规则覆盖失败截图、不覆盖基准图', () => {
    const exitOf = (p: string) => spawnSync('git', ['check-ignore', '--no-index', '-q', p], { cwd: REPO_ROOT }).status
    expect(exitOf('packages/ui/test/browser/__screenshots__/a.test.tsx/b-1.png')).toBe(0)
    expect(exitOf('packages/ui/test/browser/__screenshots__/a.test.tsx/b-12.png')).toBe(0)
    expect(exitOf('packages/ui/test/browser/__screenshots__/a.test.tsx/b-chromium-darwin.png')).toBe(1)
  })
})
```

- [ ] **Step 3: 确认两个测试都失败**

Run: `cd "$WT" && pnpm --filter @ddmc-ds/governance exec vitest run test/repo-drift.test.ts; pnpm --filter @ddmc-ds/structure exec vitest run test/screenshots.test.ts`
Expected: repo-drift 的「阶段 1」失败（`tokens.provisional` 摘要不一致）；screenshots 的第 1 条列出 11 个路径、第 3 条失败。

- [ ] **Step 4: 修**

1. 逐个 `git rm` 上面列出的 11 张失败截图。
2. `.gitignore` 末尾加：

```
# Vitest 浏览器模式在用例失败时自动保存的截图（<用例名>-1.png、-2.png…），交接 §4.3：不入库。
# 基准图一律以 -chromium-darwin.png 结尾，不会被这两条匹配到（tools/structure/test/screenshots.test.ts 守着）。
**/__screenshots__/**/*-[0-9].png
**/__screenshots__/**/*-[0-9][0-9].png
```

3. `pnpm governance seed --phase 1`（只用 CLI 改 `governance/pending/phase-1.json`）。
4. 重跑 Step 3 的命令，两个测试通过。

- [ ] **Step 5: 修掉基线里的其它失败**

对 Step 1 里任何失败（除已修的两项）按根因修：不放宽断言、不加 `.skip`；确实要改测试的，在提交信息里写原因。修复需要设计决定的，停下来把失败输出交主会话，不自行决定。

- [ ] **Step 6: 按 D-5 统一导出预算为 2.2 MB（只改文字，不改数值）**

- `apps/export/scripts/export.ts:28-31` 注释改为：`// 单文件体积预算 2.2 MB：设计负责人 2026-09-30 决定（复验收报告 §1.1 D-5；原为 2 MB，修复波首页迁到 PrimaryTemplate 后实测 2125 KB 超出旧预算）。`
- `apps/export/test/export.test.ts:14-15` 注释同上意思；第 55、232、305 行的用例名「小于 2 MB」改成「小于 2.2 MB 预算（D-5）」。
- `docs/superpowers/specs/2026-09-24-ds-architecture-design.md:388`：「单页体积上限 2.2 MB（设计负责人 2026-09-30 决定 D-5，原为 2 MB），超出时导出失败，并列出各部分的体积占用。」
- `docs/handoff/2026-09-28-antigravity-handoff.md:131`：「（约 0.7 MB，预算 2.2 MB——D-5，2026-09-30）」；`:401`：「product-detail 为 661 KB（阶段 3 时），预算 2.2 MB（D-5）」。
- `README.md:79`：「（体积超过 2.2 MB 会导出失败并列出占用）」。

- [ ] **Step 7: 更正修复波记录**

在 `docs/superpowers/reports/2026-09-29-phase4-5-fix-wave.md` 标题下插入「## 勘误（2026-09-30，Claude Code 接手时按复验收报告更正）」，一张表「位置｜原说法｜更正｜依据」，逐条写下面各项；同时在正文对应位置就地改掉（用「（勘误见文首）」标注），不删原段落：

| 位置 | 原说法 | 更正 |
|---|---|---|
| §1 表、§2 | 各项数字（导出 category 1487 KB 等、「4977 条全绿」、截图 ui 175 / biz 37 / blocks 63 合计 275） | 这些数字取自早于 `0ebfd28` 的提交；`0ebfd28` 实测见复验收 §2（149 个测试文件 / 5090 个用例，通过 148 / 5087，失败 3）；截图基准真实数为 ui 175、biz 34、blocks 63（biz 的 37 里有 3 张失败截图，接手 T1 已删除） |
| §3 Track 4（第 89 行） | 「`pnpm governance check` 不再报 `tokens.provisional` 摘要漂移」 | `0ebfd28` 上仍报漂移（`f330ac0` 新增 17 个 provisional 变量后没重跑 seed）；接手 T1 已重跑 `pnpm governance seed --phase 1`，并加了 `tools/governance/test/repo-drift.test.ts` |
| §4.1–4.3 标题 | 「（未提交）」 | 已提交：用 `git log --format=%h -1 -- packages/blocks/test/browser/touch-targets.test.tsx`、`… -- packages/tokens/src/component/search-bar.json`、`… -- packages/biz/src/module-title/assets/layers.ts` 查到的提交号分别填进三个标题 |
| §4.4、§4.8、§7 | 「D-2 阻塞解除」 | 修复波自行宣布，当时设计负责人没有决定；设计负责人 2026-09-30 才决定 D-2（采用 `25720:188895`、`25708:175995`），见复验收 §1.1 |
| §4.6 | 「文档站『待迁移』断言已在既有测试里落地」（M7） | 不实：修复波没有改 `apps/docs/test/browser/tokens-categories.test.tsx`；接手 T4 补 |
| §5 表 D-2 行 | 「两页保持 draft」 | 与 §4.8、§7 矛盾；以复验收 §1.1 为准 |
| §5.7 | 执行方把预算调到 2.2 MB | 属于代为决定（D-3：授权不延续）；设计负责人 2026-09-30 接受 2.2 MB（D-5） |
| §5.8 | 「阶段 3 用 `2026-09-26-proxy`、阶段 4/5 用 `proxy-5`，分母变大」 | 不实：阶段 3 也用 `proxy-5`（99.7%，1813/1819，阶段 3 验收记录第 11、252 行），两次分母都是 1819；真正原因是 `98239ec`（标题栏角标改用 Badge）、`98a28c1`（促销栏两个艺术字变量加弃用指向）之后 `51b8613` 重算，`PingFang SC\|600\|9\|10\|0`、`PingFang SC\|900\|11\|11\|-0.5`、`PingFang SC\|900\|12\|12\|0.3` 三次取值失去精确匹配，1813→1810（P3-R8、P3-R13 两处归一化）；设计负责人 2026-09-30 接受 99.5%（D-4），不合并 `claude/wonderful-dijkstra-30f80d` 上的两条例外 |
| §6 第 11 条 | M5「无法复现」 | 不实：`census/proxy/config.json:29` 已由 `875521c` 改为 `"商品瀑布流": "product-card"` |
| §7 | 「7 道门禁在 `7e5c7f9` 上全绿」「148 个测试文件 / 5087 个用例全过」「需要 `CODEBUDDY_SAFE_DELETE_BULK_THRESHOLD`」 | 不实：`7e5c7f9` 干净检出上 `apps/docs` 类型检查 TS2307（`CoveragePage.tsx` 直到 `0ebfd28` 才入库）、`tools/structure` 3 个用例失败；148/5087 是 `0ebfd28` 失败运行里通过的部分；复验收环境里 `docs:build` 不需要那个变量 |
| 第 324 行 | Figma 文件 key `AJikPirZ5Gqhnn` | 应为 `AJikPirZmrpaP59L6Gqhnn`（交接 §1.2） |

- [ ] **Step 8: 更正 STATUS、README、路线图、原验收记录、修复波计划**

- `docs/handoff/STATUS.md`：机器可读区保持 `STATUS: BLOCKED`，`UPDATED_AT` 改为当前时间，`OWNER` 保持 Claude Code；在 2026-09-30 11:30 与 2026-09-29 19:45 两条进展记录末尾各加一行「〔勘误（2026-09-30，Claude Code，依据复验收报告 §2）：……〕」（11:30：148/5087 与「7 道门禁全绿」不实、Figma key 应为 `AJikPirZmrpaP59L6Gqhnn`、「D-2 阻塞解除」为自行宣布；19:45：「4977 条」来自更早的提交）；顶部新增一条进展记录：「<日期 时间> CST：Claude Code 按接手计划 `docs/superpowers/plans/2026-09-30-phase4-5-takeover.md` 开工；T1 完成：门禁在干净检出上复绿、失败截图删除并加忽略规则、修复波记录勘误。STATUS 仍为 BLOCKED（接手期间防止 Antigravity 恢复修改），全部完成后由 Claude Code 提请设计负责人批准再改。」
- `README.md:8-16` 整段替换为：

```
- 当前状态：阶段 0–3 已完成（阶段 0 的真实普查仍待 Figma 令牌）。**阶段 4–5 复验收不通过（2026-09-30）**，设计负责人决定由 Claude Code 接手全部后续工作（分支 `fix/phase45-takeover`，计划 `docs/superpowers/plans/2026-09-30-phase4-5-takeover.md`）；交接状态以 `docs/handoff/STATUS.md` 为准。
  - 阶段 3「基础组件」验收记录：`docs/superpowers/reports/2026-09-28-phase3-acceptance.md`；
  - 阶段 4、5 的原验收记录（`docs/superpowers/reports/2026-09-29-phase4-acceptance.md`、`2026-09-29-phase5-acceptance.md`）已加勘误，事实以修复波记录 `2026-09-29-phase4-5-fix-wave.md`（含接手时的勘误）与复验收报告 `2026-09-30-phase4-5-reacceptance.md` 为准；
  - 单文件 HTML 导出预算 2.2 MB（设计负责人 2026-09-30 决定 D-5，原为 2 MB）；
  - 测试数、设计变量数、各页导出体积等数字在接手完成时按当次命令输出更新，这里不再保留旧数字。
```

- `docs/superpowers/roadmap.md`：
  - 第 3 行末尾加：「（2026-09-30 设计负责人决定 D-3：这份代为决策授权不再延续；此后需要决定的事项只登记待确认项，见 `reports/2026-09-30-phase4-5-reacceptance.md` §1.1。）」
  - 阶段 4、5 两行（第 12–13 行）状态列改为：「**复验收不通过（2026-09-30）→ Claude Code 接手**：修复波记录（含勘误）`reports/2026-09-29-phase4-5-fix-wave.md`；复验收报告 `reports/2026-09-30-phase4-5-reacceptance.md`；接手计划 `plans/2026-09-30-phase4-5-takeover.md`」。
  - 「执行约定」第一条（第 36 行）改为：「阶段 4–5 的后续工作由 Claude Code 接手（设计负责人 2026-09-30 决定，Antigravity 停手）；交接文档的绑定规则同样约束 Claude Code。」
  - 第 61 行：「| 5 | 弹窗（Dialog）补 iOS 感知的滚动锁定——**已在修复波落地**（`packages/ui/src/dialog/Dialog.tsx:150-176`，有测试） |」
  - 第 64 行：「| 4（ProductCard） | **未闭环**：缺货遮罩登记为 `product-card.out-of-stock-mask`（已使用）；原写的 `product-card.out-of-stock-badge` 并不存在；`governance/decisions/phase-2.json` 的 `exception.insufficient-attribution-evidence` 仍列着 `#FFFFFF@0.5`，CLI 改不了例外的取值清单，接手 T3 登记待确认项 `rules.p3r9Residual` |」
  - 第 65 行：「| 5 | antd-mobile 封装组件（日期选择、级联选择、选择器、下拉刷新、索引栏）：**推迟**（设计负责人 2026-09-30 决定 D-6）；推迟的理由与代价写在治理项 `rules.antdWrappers`（接手 T3）；现有 8 个浮层保留为写明原因的中性占位（接手 T5） |」
  - 「阶段 4 遗留」表（第 69–76 行）四行分别改为：页面「**阶段 5 已落地**；提单、订单详情按 D-2 由接手 T12、T13 按 Figma 帧补齐」；AI 生成「**真实调用链路与错误回传已在修复波落地**；按 D-1 接入 DeepSeek、上下文补使用规则由接手 T6 完成，真实生成见 T15」；Tab 联动「**修复波已落地**（四个一级页 `tabChange` → `set activeTab`）」；antd 复杂组件「**推迟**（D-6）」。
- `docs/superpowers/reports/2026-09-29-phase4-acceptance.md`、`…phase5-acceptance.md` 顶部已有勘误块，各加一行：「复验收（2026-09-30，不通过）：`reports/2026-09-30-phase4-5-reacceptance.md`；接手计划：`plans/2026-09-30-phase4-5-takeover.md`。」
- `…phase5-acceptance.md` §3 决定表（第 165–170 行）加一列「代价（如何推翻）」：P5-R1「改 PrimaryTemplate 契约的 `activeTab`/`tabChange` 与四个一级页的 `vars.activeTab` 绑定」；P5-R2「改 `apps/export/scripts/icon-subset.ts` 的别名映射，否则 `Checks` 等图标在导出页缺失」；P5-R3「已被评审 C1 推翻（关键词匹配不是大模型），现状见修复波记录与接手 T6」；P5-R4「体积门槛已由 D-5 改为 2.2 MB」。
- `docs/superpowers/plans/2026-09-29-phase4-5-fixes.md` 顶部执行状态块下加一行：「> 复验收（2026-09-30）：不通过；各任务真实状态以复验收报告 §3 为准，上表「门禁 7 项全绿（提交 `2313d06`）」未经复验收核实。」

- [ ] **Step 9: 工作树内跑 P1，提交**

按 P1 在 `$WT` 里跑（日志放 `$SCRATCH`，不入库）；全部通过后按 P6 提交：
`fix: 阶段 4–5 接手 T1——门禁复绿：重跑阶段 1 治理种子并加漂移守卫、删除 11 张失败截图并加忽略规则与守卫；导出预算统一写成 2.2 MB（D-5）；更正修复波记录、STATUS、README、路线图与原验收记录里的不实说法`

- [ ] **Step 10: 在新的干净检出上复跑并归档**

按 P2 取刚提交的 HEAD，按 P1 全跑；日志复制到 `$EVI/t01-gates/final/`，提交号写进 `$EVI/t01-gates/commit.txt`，`README.md` 补上各包测试数表（文件 / 用例 / 失败）与 g10 摘要；`docs/handoff/STATUS.md` 的 `HEAD_AT_UPDATE` 改成这个提交号。按 P6 提交：`docs: 阶段 4–5 接手 T1——干净检出门禁原始输出归档（<提交号>），STATUS 记录核对过的提交`

---

### Task 2: 参考机型改为 390×844（D-7）

覆盖：设计负责人 2026-09-30 追加决定 D-7。之后所有截图基准、D-2 还原都按 390×844 做。

**Files:**
- Modify：`packages/tokens/src/semantic/layout.json`、`packages/tokens/src/app/viewer.json`；构建产物 `packages/tokens/dist/**`；CLI 写 `governance/pending/phase-1.json`
- Modify：`apps/export/src/viewer/Viewer.tsx`、`apps/export/src/viewer/viewer.css`、`apps/export/test/export.test.ts`
- Modify（视口改取设计变量）：`packages/ui/test/browser/{components,overlays,swiper,infinite-scroll,screenshot-scale}.test.tsx`、`packages/ui/test/touch-target.ts:30-37`、`packages/biz/test/browser/components.test.tsx:145-149`、`packages/blocks/test/browser/blocks.test.tsx`（第 52、56、70、73、82、91、116、127、138、230、237 行附近）、`apps/docs/test/browser/preview-rendering.test.tsx:7,66,80,127,141,145,151,162`、`apps/docs/test/browser/pages-overview.test.tsx`（加一条缩略图尺寸断言）
- Modify（示例里的 375）：`packages/biz/src/{product-info-list,search-bar,today-frenzy,dingdong-features,icon-grid}/*.demos.tsx`、`packages/ui/src/swiper/swiper.demos.tsx:9`、`packages/ui/src/image-viewer/image-viewer.demos.tsx:10`
- Modify（注释与文档里的 375×812）：`packages/ui/src/device/DeviceProvider.tsx:88-89`、`packages/ui/src/image-viewer/image-viewer.css:26,30`、`packages/ui/vitest-preset.ts:72-77`、`apps/docs/src/pages/tokens/LayoutScale.tsx:1`、`apps/docs/src/preview/PreviewComponent.tsx:2,77`、`apps/docs/src/preview/PreviewPage.tsx:2`、`apps/docs/src/pages/components/ExampleCard.tsx:2,44`、`packages/ui/src/image-viewer/rules.md`、`packages/blocks/src/templates/primary/rules.md`、`packages/blocks/src/templates/secondary/rules.md`、`docs/guides/getting-started.mdx`（`grep -n 375` 定位）
- Create：`packages/ui/test/browser/device-size.test.tsx`、`tools/structure/test/device-viewport.test.ts`、`$EVI/scripts/classify-baselines.mjs`
- Regenerate：`packages/{ui,biz,blocks}/test/browser/__screenshots__/**/*-chromium-darwin.png`（全部，有意变化）
- Modify：`docs/handoff/STATUS.md`（D-7 进展记录）
- Create：`$EVI/t02-device/{README.md,baselines.md,classify.txt,coverage-before.txt,coverage-after.txt,export.log,commit.txt}`

**Interfaces:**
- Consumes：T1 的门禁与守卫。
- Produces：`values.layout.screen.width === '390px'`、`values.layout.screen.height === '844px'`；测试里的视口常量写法（所有浏览器测试照抄）：

```ts
import { values } from '@ddmc-ds/tokens'
const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }
```

  新变量 `viewer.screen-width-375`；弃用 `viewer.screen-width-390`（替代 `layout.screen.width`）；STATUS 里的 D-7 进展记录（T3 入账时引用）。

- [ ] **Step 1: 写失败的测试**

`packages/ui/test/browser/device-size.test.tsx`：

```tsx
import { describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-react'
import { values } from '@ddmc-ds/tokens'
import { DeviceProvider } from '../../src/index.js'

const DEVICE = { width: Number.parseFloat(values.layout.screen.width), height: Number.parseFloat(values.layout.screen.height) }

describe('参考机型（设计负责人 2026-09-30 决定 D-7）', () => {
  it('layout.screen 是 390×844', () => {
    expect(DEVICE).toEqual({ width: 390, height: 844 })
  })

  it('DeviceProvider 的手机框按 layout.screen 渲染成 390×844', async () => {
    await page.viewport(DEVICE.width, DEVICE.height)
    const screen = await render(<DeviceProvider><div /></DeviceProvider>)
    const rect = screen.container.querySelector('[data-ddmc-device]')!.getBoundingClientRect()
    expect([rect.width, rect.height]).toEqual([390, 844])
  })
})
```

`tools/structure/test/device-viewport.test.ts`：

```ts
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { globSync } from 'tinyglobby'
import { describe, expect, it } from 'vitest'

const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

describe('测试视口一律取自 layout.screen（D-7：参考机型 390×844，不许写死数字）', () => {
  const files = globSync(['packages/*/test/**/*.{ts,tsx}', 'apps/*/test/**/*.{ts,tsx}'], { cwd: REPO_ROOT, ignore: ['**/node_modules/**'] })

  it('扫到了测试文件（防止 glob 写错让守卫空转）', () => {
    expect(files.length).toBeGreaterThan(50)
  })

  it('没有 page.viewport(<数字>, …) 这种写死的视口', () => {
    const offenders = files.flatMap((f) =>
      readFileSync(join(REPO_ROOT, f), 'utf8')
        .split('\n')
        .flatMap((line, i) => (/\.viewport\(\s*\d/.test(line) ? [`${f}:${i + 1}: ${line.trim()}`] : [])),
    )
    expect(offenders).toEqual([])
  })
})
```

在 `packages/blocks/test/browser/blocks.test.tsx` 的骨架用例里加断言：PrimaryTemplate、SecondaryTemplate 渲染后根元素（带 `data-ddmc-template`）`getBoundingClientRect()` 为 390×844。在 `apps/export/test/export.test.ts` 的 product-detail 组里加：打开导出页后 `[data-ddmc-device]` 宽 390；点工具条按钮「375」后宽 375；再点「390」回到 390。

- [ ] **Step 2: 确认失败**

Run: `pnpm --filter @ddmc-ds/ui exec vitest run --project browser test/browser/device-size.test.tsx; pnpm --filter @ddmc-ds/structure exec vitest run test/device-viewport.test.ts`
Expected: device-size 两条失败（得到 375×812）；device-viewport 列出约 20 处 `viewport(375, 812)`。

- [ ] **Step 3: 改设计变量**

- 改之前先在工作树里跑一次 `pnpm tokens:coverage`，输出存 `$EVI/t02-device/coverage-before.txt`，再 `git restore governance/census/2026-09-26-proxy-5/coverage.json governance/census/2026-09-26-proxy-5/coverage.md`（只留输出，不留产物）。
- `layout.json`：`screen.width` → `390px`，描述：「参考机型屏宽 390（设计负责人 2026-09-30 决定 D-7，原为 375）。出处：Figma DDMC APP UI Kits（AJikPirZmrpaP59L6Gqhnn）帧 25720:188895「提单页」与 25708:175995「订单详情_配送中」均为 390×844；ddds DESIGN.md:129 画布 390px。ddds 组件示例多按 375 宽写（如 src/dev/component-docs/HomeIndicator.tsx:12），与 ddds 做像素对照时要注明屏宽差异」；`screen.height` → `844px`，描述：「参考机型屏高 844（D-7，原为 812），出处同屏宽的两个 Figma 帧；DeviceProvider 手机框、Sheet max85 等按它换算」；`safe-area.bottom`（34px 不变）描述补「Figma 帧 25720:188895 的 Home Indicator 实例 25720:189041（组件 811:51043）为 390×34」；`safe-area.top`（44px 不变）描述补「两个 Figma 帧的状态栏不一致（25720:188899 灵动岛 390×59、25708:176037 刘海 390×44），机型待设计负责人决定（治理项 rules.statusBarModel，T3 登记），决定前保持 44（ddds DESIGN.md:131）」。
- `viewer.json`：`screen-width-390` 标弃用：`$value` 改为 `{layout.screen.width}`，`$extensions.com.ddmc.deprecated = { "replacedBy": "layout.screen.width", "since": "2026-09-30" }`，描述「已弃用（D-7，2026-09-30）：参考机型改为 390 后与 layout.screen.width 相同」；新增 `screen-width-375`（`375px`，label「查看器·屏宽375」，provisional，描述「单文件导出查看器的对照屏宽：ddds 查看器提供 375/390 两档（ddds src/page-engine/viewer/Viewer.tsx:97-98），ddds 组件示例多按 375 宽实现；参考机型改为 390（D-7）后保留 375 供与 ddds 对照」）。
- 依次 `pnpm tokens:build`、`pnpm tokens:migrate`、`pnpm governance seed --phase 1`。

- [ ] **Step 4: 所有视口、示例、注释改为取设计变量**

- 浏览器测试：每个文件顶部按 Interfaces 声明 `DEVICE`，`page.viewport(375, 812)` 全部改成 `page.viewport(DEVICE.width, DEVICE.height)`；describe 标题里的「375 宽视口」改为「参考机型视口（layout.screen）」。
- `packages/ui/test/touch-target.ts:37`：`width: 375` → `width: Number.parseFloat(values.layout.screen.width)`，注释同步。
- `apps/docs/test/browser/preview-rendering.test.tsx`：第 80 行 `812`、第 145 行 `375`、第 162 行 `812` 改成 `DEVICE.height`/`DEVICE.width`，标题与注释同步。`apps/docs/test/browser/shell.test.tsx` 的 `PHONE = { width: 375, height: 812 }` 是文档站外壳在窄屏手机上的排版检查（比 390 更窄、更严格），与参考机型无关，**不改**，在 `$EVI/t02-device/README.md` 里写明。
- 五个 biz 示例的 `width: 375` → `width: vars.layout.screen.width`；`swiper.demos.tsx`、`image-viewer.demos.tsx` 生成占位 SVG 的宽高改为 `Number.parseFloat(values.layout.screen.width/height)`。
- Files 里列出的注释与文档：把「375×812」「375 宽」改成「layout.screen（390×844，D-7）」，意思不变。
- 其余消费方只读设计变量、不需要改代码，但要逐个核实：`grep -n "layout.screen" packages/ui/src/device/DeviceProvider.tsx packages/blocks/src/templates/primary/index.tsx packages/blocks/src/templates/secondary/index.tsx apps/docs/src/pages/components/ExampleCard.tsx apps/docs/src/pages/pages/PagePreview.tsx apps/docs/src/pages/pages/PagesOverview.tsx apps/export/scripts/export.ts` 每处都是 `vars.layout.screen.*`/`values.layout.screen.*`，没有 375/812 字面量；行为由 `device-size.test.tsx`（DeviceProvider）、`blocks.test.tsx` 新断言（两个骨架）、`preview-rendering.test.tsx`（ExampleCard 的预览框）、`shell.test.tsx:762-772`（PagePreview 的手机框宽度等于 `--layout-screen-width`，原样通过即可）、导出查看器测试（apps/export）覆盖；PagesOverview：在 `apps/docs/test/browser/pages-overview.test.tsx` 的「每个页面一张卡片」用例里加一条断言——第一张卡片缩略图里那个按 `layout.screen` 设尺寸的元素（`PagesOverview.tsx:48`，`transform: scale(...)` 之前）的 `offsetWidth`/`offsetHeight` 为 390/844。

- [ ] **Step 5: 导出查看器**

`apps/export/src/viewer/Viewer.tsx`：屏宽状态改为 `type ScreenWidth = 'device' | '375'`，默认 `'device'`（跟随 `layout.screen.width`，按钮文字用 `String(Number.parseFloat(values.layout.screen.width))`，即「390」），另一个按钮「375」；根节点 `data-viewer-screen={screenWidth === '375' ? '375' : undefined}`；文件头注释同步。`viewer.css`：删掉 `[data-viewer-screen='390']` 规则，改为 `[data-viewer-screen='375'] { --layout-screen-width: var(--viewer-screen-width-375); }`，注释写明对照用途。

- [ ] **Step 6: 重建截图基准（有意的全局变化）**

1. 先不带 `-u` 跑三个包的浏览器测试：`pnpm --filter @ddmc-ds/ui exec vitest run --project browser`（biz、blocks 同理），确认失败只有截图不一致；有别的失败（布局、热区探针）先按根因修。
2. 逐包 `… exec vitest run --project browser -u`。
3. 写 `$EVI/scripts/classify-baselines.mjs`：对 `git diff --name-only -- '*__screenshots__*'` 里的每个文件，用 `git show HEAD:<path>` 取旧图，用 sharp 读新旧宽高，`Buffer.equals` 判断是否逐字节相同，输出 `identical|resized|repainted <path> 旧 WxH → 新 WxH`；用 `pnpm --filter @ddmc-ds/export exec node "$EVI/scripts/classify-baselines.mjs"` 运行（sharp 在 export 包里），结果存 `$EVI/t02-device/classify.txt`。
4. 检查：三包基准图数量不变（ui 175、biz 34、blocks 63，`git ls-files '*-chromium-darwin.png' | grep -c` 核对），没有新增或删除；`resized` 与 `repainted` 的每一张都用 Read 打开看（骨架整屏图、整宽楼层重点看有没有写死宽度导致的留白或截断）；发现写死宽度（不随屏宽变化的整宽元素）就修实现、重跑。`$EVI/t02-device/baselines.md` 写三类的数量与每张 `resized`/`repainted` 的一句话说明。
5. 删掉 `*-1.png`。

- [ ] **Step 7: 导出与覆盖率**

- `pnpm export`，7 页体积存 `$EVI/t02-device/export.log`，都要 ≤ 2253 KB。
- 覆盖率：现在再跑一次 `pnpm tokens:coverage` 存 `coverage-after.txt`，与 Step 3 开头的 `coverage-before.txt` 比对总体与各类别。只有 `generatedAt` 变化就 `git restore governance/census/2026-09-26-proxy-5/coverage.json governance/census/2026-09-26-proxy-5/coverage.md`；数字有变化就把变化的取值列进 `README.md`，并交给 T3 登记 Q2（不改任何设计变量）。

- [ ] **Step 8: 记录**

- `$EVI/t02-device/README.md`：决定来源（D-7，主会话转达）；Figma 依据——用 `grep -n '390x844\|"StatusBar"\|Home Indicator\|Status Bar / iPhone' docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/ra-logs/figma-nodes.txt` 找到的行号（两帧 390×844、状态栏 390×59 与 390×44、Home Indicator 390×34），并注明 T10 取数时用 REST 复核这 5 个节点；状态栏冲突（Q1）；覆盖率结果（Q2 是否需要）；**ddds 对照说明**：「ddds 组件示例多按 375 宽实现（ddds DESIGN.md:129 的画布是 390），本仓库自 2026-09-30 起参考机型为 390×844；此前在 375 下做的 ddds 像素对照，数值类取值（间距、字号、颜色）不受影响，整宽元素与百分比布局按 390 重新核对（T14）」；`shell.test.tsx` 为何不改。
- `docs/handoff/STATUS.md` 顶部加进展记录：「<日期 时间> CST：**设计负责人决定（D-7，主会话转达）：设计系统参考机型由 375×812 改为 390×844（与 Figma DDMC APP UI Kits 帧一致）。** 接手 T2 已落地：`layout.screen` 390×844、测试视口改取设计变量、ui/biz/blocks 截图基准按新机型重建。STATUS 仍为 BLOCKED。」

- [ ] **Step 9: 门禁、提交**

按 P1（g3 必须包含新测试且全过），按 P6 提交：
`feat: 阶段 4–5 接手 T2——参考机型改为 390×844（设计负责人 2026-09-30 决定 D-7）：layout.screen 与查看器屏宽改设计变量，测试视口一律取 layout.screen 并加守卫；ui/biz/blocks 截图基准按新机型全部重建（有意变化，分类清单见 t02-device/baselines.md）`

---

### Task 3: 如实登记——设计负责人决定入账、待确认项、26 个「组件状态」段

覆盖：D-1…D-7 用治理 CLI 入账；D-3（修复波代为做的决定逐条提请：14 个触控例外）；I3（P3-R9 残留登记）；I5（`rules.antdWrappers` 写明推迟 + 理由 + 代价）；C5（待确认项清单）；复验收次要-3（`product-card/rules.md` 状态段过时）；跟进计划 F7-D11（26 个 draft 组件缺「组件状态」段）。

**Files:**
- Create：`tools/governance/src/seeds-phase5.ts`、`tools/governance/test/seeds-phase5.test.ts`
- Modify：`tools/governance/src/seeds.ts`（`SEEDS` 加 5）、`tools/governance/src/seeds-phase3.ts`（`rules.antdWrappers` 的 summary）
- CLI 写：`governance/pending/phase-3.json`、`governance/pending/phase-5.json`（新）、`governance/decisions/phase-5.json`（新）
- Modify：`tools/structure/test/status-pass.test.ts`（扩到 biz 与 blocks，含骨架）
- Modify（补「## 组件状态：draft」段）：`packages/biz/src/{add-to-cart-bar,coupon-card,mind-belt,price}/rules.md`；`packages/blocks/src/{bottom-action-bar,cart-header,cart-item-group,cart-settle-bar,category-header,category-view,checkout-address-delivery,checkout-pay-bar,coupon-list,order-timeline,price-estimate,product-gallery,product-summary,profile-header,profile-order-belt,profile-service-grid,promo-activities,promo-bar,service-bar}/rules.md`；`packages/blocks/src/templates/{primary,secondary,sheet}/rules.md`
- Modify：`packages/biz/src/product-card/rules.md`（状态段里「示例仅覆盖 single-col 与 double-col」已过时）
- Modify：`docs/superpowers/roadmap.md`「等待设计负责人的事项」加第 13 条

**Interfaces:**
- Consumes：T1 的 `repo-drift.test.ts`（会检查阶段 5 的固定项都已 seed）；T2 的 D-7 进展记录与 `$EVI/t02-device/README.md`（Q1、Q2）。
- Produces：`tools/governance/src/seeds-phase5.ts` 导出 `PHASE_5: PendingItem[]`；已决定项 id：`rules.llmProvider`、`rules.orderPagesDesignSource`、`rules.delegatedAuthority`、`rules.coverageAcceptance`、`rules.exportBudget`、`rules.pickerWrappersDeferred`、`rules.referenceDevice`；待确认项 id：`rules.touchTargetExceptions`、`component.profileMemberStatesWithoutSource`、`rules.statusBarModel`、`rules.p3r9Residual`（Q2 成立时加 `rules.referenceDeviceCoverage`）。后续任务按 P7 追加：T11 `rules.orderBlocksRulesDraft`，T12 `rules.orderPagesStatesSource`、`rules.navBarHeightConflict`，T13 `component.orderTimelineOrphan`、`rules.epidemicContent`（并补全 `rules.orderPagesStatesSource`）。状态守卫对 biz/blocks 生效。

- [ ] **Step 1: 写失败的测试**

`tools/governance/test/seeds-phase5.test.ts`：

```ts
import { describe, expect, it } from 'vitest'
import { itemSchema } from '../src/pending.js'
import { PHASE_5 } from '../src/seeds-phase5.js'
import { SEEDS } from '../src/seeds.js'

const DECIDED = ['rules.llmProvider', 'rules.orderPagesDesignSource', 'rules.delegatedAuthority', 'rules.coverageAcceptance', 'rules.exportBudget', 'rules.pickerWrappersDeferred', 'rules.referenceDevice']
const PENDING = ['rules.touchTargetExceptions', 'component.profileMemberStatesWithoutSource', 'rules.statusBarModel', 'rules.p3r9Residual']

describe('阶段 5 固定项（接手 T3）', () => {
  it('SEEDS[5] 就是 PHASE_5', () => expect(SEEDS[5]).toBe(PHASE_5))
  it('每一项都符合 itemSchema，phase 都是 5', () => {
    for (const item of PHASE_5) {
      expect(itemSchema.safeParse(item).success, item.id).toBe(true)
      expect(item.phase).toBe(5)
    }
  })
  it('包含设计负责人已决定的 7 项与待确认的 4 项', () => {
    expect(PHASE_5.map((i) => i.id)).toEqual(expect.arrayContaining([...DECIDED, ...PENDING]))
  })
  it('已决定项的说明引用了决定原文出处', () => {
    for (const id of DECIDED) expect(PHASE_5.find((i) => i.id === id)!.summary).toMatch(/2026-09-30/)
  })
  it('待确认项的说明写了现状、选项、建议与决定前的做法（P7）', () => {
    for (const item of PHASE_5.filter((i) => !DECIDED.includes(i.id))) {
      for (const word of ['现状', '选项', '建议', '决定前']) expect(item.summary, `${item.id} 缺「${word}」`).toContain(word)
    }
  })
})
```

`tools/structure/test/status-pass.test.ts`：保留 ui 那组；新增同构的一组遍历 `import { contracts as bizContracts } from '@ddmc-ds/biz/contracts'` 与 `import { contracts as blockContracts } from '@ddmc-ds/blocks/contracts'`（含骨架），规则相同（draft 必须有 `DRAFT_STATUS_MARKER`，非 draft 不许残留），sanity 断言 biz ≥ 14、blocks ≥ 37。

- [ ] **Step 2: 确认失败**

Run: `pnpm --filter @ddmc-ds/governance exec vitest run test/seeds-phase5.test.ts; pnpm --filter @ddmc-ds/structure exec vitest run test/status-pass.test.ts`
Expected: seeds-phase5 导入失败（文件不存在）；status-pass 列出 26 个缺标记的 rules.md。

- [ ] **Step 3: 写 `seeds-phase5.ts`，seed 并入账**

每项 `ref` 写 `docs/superpowers/reports/2026-09-30-phase4-5-reacceptance.md`（D-7 与 Q1/Q2 写 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/t02-device/README.md`，触控例外写 `packages/blocks/test/browser/touch-targets.test.tsx`，黑金卡写 `packages/tokens/src/component/profile-header.json`，P3-R9 写 `governance/decisions/phase-2.json`）。`summary` 内容：

- `rules.llmProvider`（kind rule，title「AI 生成接入的大模型与密钥方式（D-1）」）：复验收 §1.1 D-1 原文。
- `rules.orderPagesDesignSource`（「提单、订单详情页的设计来源（D-2）」）：D-2 原文。
- `rules.delegatedAuthority`（「交接 §1.3 代为决策授权（D-3）」）：D-3 原文。
- `rules.coverageAcceptance`（「覆盖率 99.5%（D-4）」）：D-4 原文 + 真实原因（同 T1 Step 7 §5.8 更正）。
- `rules.exportBudget`（「单文件导出预算 2.2 MB（D-5）」）：D-5 原文。
- `rules.pickerWrappersDeferred`（「选择器封装推迟、8 个占位浮层保留并标注（D-6）」）：D-6 原文。
- `rules.referenceDevice`（「参考机型 390×844（D-7）」）：「设计负责人 2026-09-30 决定（主会话转达，见 docs/handoff/STATUS.md 当日进展记录）：参考机型由 375×812 改为 390×844，与 Figma DDMC APP UI Kits 帧一致」。
- `rules.touchTargetExceptions`（kind rule，「14 个楼层的触控热区例外（修复波代为登记）」）：现状——逐个列出 `TOUCH_EXCEPTIONS` 里 14 个楼层与每条的约束（照抄测试里的 reason，OrderActionBar 那条注明「原写『Figma 与 ddds 一致』不实，OrderActionBar 没有 ddds 对应物」）；选项/建议/决定前的做法按「待设计负责人决定」Q3。
- `component.profileMemberStatesWithoutSource`：按 Q4（现状先写黑金卡 3 个变量与 `black-gold` 变体，T9 补全其它无来源状态）。
- `rules.statusBarModel`：按 Q1，现状引用 T2 README。
- `rules.p3r9Residual`：按 Q5。
- Q2 成立时加 `rules.referenceDeviceCoverage`，按 Q2。

`seeds.ts`：`import { PHASE_5 } from './seeds-phase5.js'`，`SEEDS` 对象字面量加 `5: PHASE_5`。然后：

```bash
pnpm governance seed --phase 5
pnpm governance resolve rules.llmProvider --phase 5 --status accepted --by 设计负责人 --note "设计负责人 2026-09-30 决定（docs/superpowers/reports/2026-09-30-phase4-5-reacceptance.md §1.1 D-1）：大模型接入 DeepSeek；密钥只从环境变量或 .env.local 读取（如 DEEPSEEK_API_KEY），不提交、不打印；模型名做成配置项，不写死默认值；不再因为环境里有其它厂商的密钥就自动启用。"
pnpm governance resolve rules.orderPagesDesignSource --phase 5 --status accepted --by 设计负责人 --note "设计负责人 2026-09-30 决定（同上 §1.1 D-2）：采用修复波选用的两个 Figma 帧作为设计来源：提单页 25720:188895、订单详情_配送中 25708:175995；两页按帧补齐结构，做不到的模块在 rules.md 和记录里写明暂不做与原因；三个订单楼层按节点还原。"
pnpm governance resolve rules.delegatedAuthority --phase 5 --status accepted --by 设计负责人 --note "设计负责人 2026-09-30 决定（同上 §1.1 D-3）：交接 §1.3 的代为决策授权不延续；修复波里代为做出的决定逐条提请设计负责人；今后需要决定的事项只登记待确认项，不代为决定。"
pnpm governance resolve rules.coverageAcceptance --phase 5 --status accepted --by 设计负责人 --note "设计负责人 2026-09-30 决定（同上 §1.1 D-4）：接受覆盖率 99.5%；只改正修复波记录 §5.8 的原因；不合并 wonderful-dijkstra 分支上的两条例外。"
pnpm governance resolve rules.exportBudget --phase 5 --status accepted --by 设计负责人 --note "设计负责人 2026-09-30 决定（同上 §1.1 D-5）：接受单文件导出预算 2.2 MB；总体方案 §6.5、README 与测试标题统一为 2.2 MB。"
pnpm governance resolve rules.pickerWrappersDeferred --phase 5 --status accepted --by 设计负责人 --note "设计负责人 2026-09-30 决定（同上 §1.1 D-6）：时间、地址等选择器封装推迟；8 个占位浮层保留并标注；浮层说明不再借用业务楼层（Faq）拼装；治理项 rules.antdWrappers 写明推迟、理由与代价。"
pnpm governance resolve rules.referenceDevice --phase 5 --status accepted --by 设计负责人 --note "设计负责人 2026-09-30 决定（主会话转达，docs/handoff/STATUS.md 当日进展记录）：设计系统参考机型由 375×812 改为 390×844，与 Figma DDMC APP UI Kits 帧一致。"
```

- [ ] **Step 4: `rules.antdWrappers` 写明推迟 + 理由 + 代价**

在 `seeds-phase3.ts` 的 `rules.antdWrappers` summary 末尾追加：「2026-09-30 设计负责人决定（D-6）：日期、级联、选择器等按需封装推迟。推迟的理由（执行方整理的事实，供设计负责人核对）：两个页面只有入口、没有选择器的设计细节，原型阶段（D1）以视觉还原与可演示为主。代价：提单页「选择收货地址」「选择配送时段」只能打开写明原因的占位浮层，演示不了真实选择；另外 6 个占位浮层同样只说明原因。何时做：设计负责人给出选择器设计，或决定按 antd 默认样式封装时。」然后 `pnpm governance seed --phase 3`（该项仍是待确认，seed 只替换内容）。

- [ ] **Step 5: 补 26 个「组件状态」段（只写能核实的事实）**

每个文件在第一个二级标题前插入：

```markdown
## 组件状态：draft

按 P3-R25 四条逐条列事实（接手 T3，<日期>；只写仓库里能核实的内容）：
- (a) API：<是否符合 CONVENTIONS；不符合的写出契约或实现的文件:行>；
- (b) 视觉证据：<逐项对照表的位置与行数，或「没有逐项对照表」>；
- (c) 示例：契约变体 <n> 个（<名字>），示例 <m> 个，<一一对应 / 缺哪些>；
- (d) 测试：点击测试 <测试文件:行，或「无」>；键盘测试 <测试文件:行，或「无」>；
- 转为 stable 的条件：<逐条列出未满足的项>。
```

事实用命令核实：变体 `grep -n "name:" <契约文件>`；示例 `grep -n "name:" <demos 文件>`；测试 `grep -rn "<楼层名>" packages/*/test`；对照表 `grep -n "<楼层名>" docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md`。同时改 `packages/biz/src/product-card/rules.md` 状态段：按当前契约写全 5 种布局都有示例（`grep -n "name:" packages/biz/src/product-card/product-card.demos.tsx` 核对）。以后改动这些组件的任务要同步改这一段。

- [ ] **Step 6: 路线图**

`docs/superpowers/roadmap.md`「等待设计负责人的事项」末尾加：「13. **阶段 4–5 接手**：设计负责人 2026-09-30 的决定 D-1…D-7 已用 CLI 入账（`governance/decisions/phase-5.json`）；待确认项见 `pnpm governance check --phase 5`（触控例外、黑金卡等无来源会员态、状态栏机型、P3-R9 残留，以及接手后续任务追加的项），逐项的选项与建议见 `plans/2026-09-30-phase4-5-takeover.md`「待设计负责人决定」。」

- [ ] **Step 7: 验证与提交**

Run: `pnpm --filter @ddmc-ds/governance exec vitest run; pnpm --filter @ddmc-ds/structure exec vitest run; for p in 3 5; do pnpm governance check --phase $p; done`
Expected: 测试全过；阶段 5 只列 4（或 5）个待确认项，7 个已决定项不再出现（最新决定是「设计负责人」）；阶段 3 的 `rules.antdWrappers` 显示新内容。然后 P1、P6 提交：
`docs: 阶段 4–5 接手 T3——设计负责人决定 D-1…D-7 用治理 CLI 入账；登记触控例外、无来源会员态、状态栏机型、P3-R9 残留等待确认项；rules.antdWrappers 写明推迟理由与代价；26 个 draft 组件补「组件状态」段并把状态守卫扩到 biz 与 blocks`

---

### Task 4: 守卫补强与行为测试基建

覆盖：复验收次要-5（守卫只看第一个变体、biz 没有推导守卫）；I6（阶段 5 楼层与订单楼层缺「点击→事件载荷」测试、`tabChange` 只有类型测试）；M7（「待迁移（阶段 N）」断言）；C4（新增「只弹 toast」守卫）；§5 第 1 条（OrderActionBar「更多」热区 28×44）。

**Files:**
- Modify：`packages/blocks/test/blocks.test.tsx:848-897`（无处理器守卫遍历全部变体）
- Modify：`packages/blocks/test/browser/touch-targets.test.tsx`（遍历全部变体；`INTERACTIVE_SELECTOR` 加 `[role="checkbox"]`；OrderActionBar 例外的 reason 改写，第 124–131 行）
- Modify：`packages/blocks/src/order-action-bar/index.tsx:69-75`（「更多」改 `hit-area-min`）
- Create：`packages/biz/test/no-callback-guard.test.tsx`
- Create：`packages/blocks/test/browser/event-payloads.test.tsx`
- Create：`packages/blocks/test/browser/template-events.test.tsx`
- Create：`packages/page/test/browser/real-page.tsx`（真实页面渲染助手）、`packages/page/test/browser/tab-change.test.tsx`
- Create：`packages/page/test/no-toast-only.test.ts`
- Modify：`apps/docs/src/pages/tokens/ComponentTokens.tsx`（`PendingBadge` 加 `export`）、`apps/docs/test/browser/tokens-categories.test.tsx`

**Interfaces:**
- Consumes：T2 的 `DEVICE` 写法。
- Produces（后续任务要维护）：
  - `packages/blocks/test/browser/event-payloads.test.tsx` 导出 `COVERED_BLOCKS: readonly string[]` 与内部 `CASES: PayloadCase[]`，

    ```ts
    interface PayloadCase {
      block: string                     // 契约名
      variant?: string                  // 默认第一个变体
      props?: Record<string, unknown>   // 需要时覆盖变体 props（先过楼层自己的 props schema）
      target: { role: 'button' | 'checkbox' | 'tab' | 'radio'; name: string | RegExp }
      event: string
      payload?: Record<string, unknown> // 没有载荷的事件不写
    }
    ```

    改动或新建楼层的任务必须把楼层加进 `COVERED_BLOCKS` 并给它的每个事件至少一条用例（完整性测试会查）。
  - `packages/page/test/no-toast-only.test.ts` 的 `NOT_YET_FIXED: Record<string, string>`（页面 id → 负责修的任务），修好一页就删一项；T13 删完最后一项后把这个常量与相关分支一起删掉。
  - `packages/page/test/browser/real-page.tsx` 导出 `renderRealPage(pageId: string, state?: string): Promise<RenderResult>`：读 `content/pages/<id>/page.json`，mock 用 `import.meta.glob('../../../../content/mocks/*.json', { eager: true, import: 'default' })`，资产用 `import.meta.glob('../../../../content/assets/**/*', { eager: true, query: '?url', import: 'default' })` 组出 `ContentSource`，注册表用 `@ddmc-ds/blocks` 的全部楼层与骨架，`page.viewport(DEVICE.width, DEVICE.height)` 后渲染 `PageView`。真实页面的浏览器测试一律放 `packages/page/test/browser/` 并用它（`packages/blocks` 不能依赖 `@ddmc-ds/page`，依赖方向只能是 blocks ← page）。
  - 两道守卫遍历全部变体；`INTERACTIVE_SELECTOR` 含 checkbox。

- [ ] **Step 1: 写失败的测试**

1. `blocks.test.tsx` 的「楼层：事件全部未绑定时不渲染任何可交互控件」：把 `const variant = contract.variants?.[0]` 改成 `for (const variant of contract.variants ?? [])` 每个变体一个 `it`（标题含变体名），其余判定不变。
2. `touch-targets.test.tsx`：同样遍历全部变体；`INTERACTIVE_SELECTOR` 加 `[role="checkbox"]`；OrderActionBar 例外的 reason 改为「操作按钮高 30（Figma 订单操作实例 25708:176003 的 Button/_Button Large 80×30），hit-area-min-y 扩到 44 后顶/底探针落在状态标题行或相邻按钮上。OrderActionBar 没有 ddds 对应物，原写『Figma 与 ddds 一致』不实。待设计负责人决定（治理项 rules.touchTargetExceptions）」。
3. `packages/biz/test/no-callback-guard.test.tsx`（node 项目，`renderToStaticMarkup`）：

```tsx
import type { ComponentType } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { DeviceProvider } from '@ddmc-ds/ui'
import * as biz from '../src/index.js'
import { contracts } from '../src/contracts.js'

// 复验收次要-5：与楼层同构的「契约推导」守卫——每个 biz 契约的每个变体，不传任何回调时不许渲染可用按钮（P1-R11）。
const isValueControl = (tag: string) => /aria-label="(减少|增加)[^"]*数量"/.test(tag)

describe('业务组件：不传回调时不渲染可交互控件（契约推导，全部变体）', () => {
  for (const contract of contracts) {
    const Component = (biz as unknown as Record<string, ComponentType<Record<string, unknown>>>)[contract.name]
    for (const variant of contract.variants ?? []) {
      it(`${contract.name}／${variant.name}`, () => {
        expect(Component, `${contract.name} 没有同名导出`).toBeTruthy()
        const html = renderToStaticMarkup(<DeviceProvider><Component {...(variant.props ?? {})} /></DeviceProvider>)
        const buttons = (html.match(/<button[^>]*>/g) ?? []).filter(
          (tag) => !tag.includes('role="tab"') && !tag.includes('role="radio"') && !tag.includes('disabled') && !isValueControl(tag),
        )
        const fakeButtons = html.match(/<(?!button)[a-z]+[^>]*role="button"[^>]*>/g) ?? []
        expect([...buttons, ...fakeButtons]).toEqual([])
      })
    }
  }
})
```

   （若某个 biz 契约没有 `variants` 只有 `states`，对 `states` 用同样的循环。）
4. `packages/blocks/test/browser/event-payloads.test.tsx`：按 Interfaces 的类型写。`COVERED_BLOCKS` 初始为 `['CategoryHeader', 'CategoryView', 'CartHeader', 'CartItemGroup', 'CartSettleBar', 'ProfileHeader', 'ProfileOrderBelt', 'ProfileServiceGrid', 'CheckoutAddressDelivery', 'CheckoutPayBar', 'OrderTimeline', 'OrderActionBar', 'OrderItem', 'OrderItemCorridor']`；每个楼层每个事件一条 `CASES`（可访问名称用 `pnpm --filter @ddmc-ds/blocks exec vitest run --project browser` 渲染变体后按实际名称写；载荷按契约写出具体值，例如 `{ block: 'CartItemGroup', target: { role: 'button', name: '增加崇明生态草莓 500g 精装盒数量' }, event: 'itemQuantityChange', payload: { id: 'c1', quantity: 3 } }`——T7 会改这一行）。两组测试：

```tsx
describe('完整性：列入的楼层，契约里的每个事件都有点击用例', () => {
  for (const name of COVERED_BLOCKS) {
    const contract = contracts.find((c) => c.name === name)!
    for (const ev of contract.events ?? []) {
      it(`${name}.${ev.name} 有用例`, () => expect(CASES.some((c) => c.block === name && c.event === ev.name)).toBe(true))
    }
  }
})

describe('真实点击 → 事件与载荷', () => {
  for (const c of CASES) {
    it(`${c.block}：点「${String(c.target.name)}」发出 ${c.event}`, async () => {
      await page.viewport(DEVICE.width, DEVICE.height)
      const contract = contracts.find((x) => x.name === c.block)!
      const variant = c.variant ? contract.variants!.find((v) => v.name === c.variant)! : contract.variants![0]!
      const props = blocks[c.block]!.props.parse({ ...(variant.props ?? {}), ...(c.props ?? {}) })
      const emit = vi.fn()
      const screen = await render(blocks[c.block]!.render(props, demoBlockContext(`${c.block}-payload`, emit)))
      await screen.getByRole(c.target.role, { name: c.target.name }).click()
      if (c.payload === undefined) {
        expect(emit).toHaveBeenCalledWith(c.event)
      } else {
        expect(emit).toHaveBeenCalledWith(c.event, c.payload)
        const eventDef = contract.events!.find((e) => e.name === c.event)!
        expect(eventDef.payload!.safeParse(c.payload).success, '载荷要符合契约').toBe(true)
      }
    })
  }
})
```

5. `packages/blocks/test/browser/template-events.test.tsx`：渲染 `templates.primary`（`activeTab: 'cart'`），`ctx.handler` 对 `tabChange` 返回 `vi.fn()`；点 `getByRole('tab', { name: '分类' })`，断言被调用一次、参数 `{ key: 'category' }`；不绑 `tabChange` 时点击不抛错。
6. 先按 Interfaces 写 `packages/page/test/browser/real-page.tsx`；`packages/page/test/browser/tab-change.test.tsx` 用 `renderRealPage('cart')`：点「分类」后该 tab `aria-selected="true"`、「购物车」变成 `false`；另用 `renderRealPage('home')` 断言一次同样的切换。
7. `packages/page/test/no-toast-only.test.ts`：

```ts
// P9 / 评审 C4 第 6 条：页面里不许有「只弹 toast」的事件绑定——做不到的交互不要用 toast 冒充成功。
// NOT_YET_FIXED 是随修复缩短的名单：名单里的页面必须「仍然」有违规（防止修好了忘记删名单），
// 名单外的页面必须一条都没有。T13 删完最后一项后，删掉这个常量与第一个分支。
const NOT_YET_FIXED: Record<string, string> = { cart: 'T7', category: 'T7', 'product-detail': 'T7', profile: 'T9', checkout: 'T12', 'order-detail': 'T13' }

function toastOnlyBindings(config: PageConfig): string[] {
  const out: string[] = []
  const scan = (where: string, on?: Record<string, Action[]>) => {
    for (const [event, actions] of Object.entries(on ?? {})) if (actions.every((a) => a.action === 'toast')) out.push(`${where}.${event}`)
  }
  scan('template', config.template.on)
  const scanSlots = (prefix: string, slots: Record<string, BlockEntry[]>) => {
    for (const entries of Object.values(slots)) for (const e of entries) scan(`${prefix}${e.id}`, e.on)
  }
  scanSlots('', config.slots)
  for (const [name, overlay] of Object.entries(config.overlays ?? {})) {
    scan(`overlay:${name}.template`, overlay.template.on)
    scanSlots(`overlay:${name}/`, overlay.slots)
  }
  return out
}
// 遍历 content/pages/*/page.json：名单内 → expect(length).toBeGreaterThan(0)；名单外 → expect(list).toEqual([])
```

8. M7：`ComponentTokens.tsx` 的 `function PendingBadge` 前加 `export`（只此一处改动）。`tokens-categories.test.tsx` 加两条：(a) 真实数据：「组件值」页里 `home-hero-info` 分组显示「待迁移」（它没有同名契约）；(b) `render(<PendingBadge plannedComponent={{ name: 'Foo', phase: 6 }} />)` 文本为「待迁移（阶段 6）」、`plannedComponent` 为 `undefined` 时为「待迁移」。测试顶部注释写明：M7 原说「home-hero-info、product-main-image 等仍带 plannedComponent」——`ec2de0d`、`0ebfd28`、`fc29499` 的 `packages/tokens/dist/tokens.json` 里带 `plannedComponent` 的变量都是 0 个，「（阶段 N）」分支没有真实数据可测，所以用组件级用例补。

- [ ] **Step 2: 确认失败**

Run: `pnpm --filter @ddmc-ds/blocks exec vitest run; pnpm --filter @ddmc-ds/biz exec vitest run test/no-callback-guard.test.tsx; pnpm --filter @ddmc-ds/page exec vitest run test/no-toast-only.test.ts test/browser/tab-change.test.tsx; pnpm --filter @ddmc-ds/docs exec vitest run --project browser test/browser/tokens-categories.test.tsx`
Expected: 至少 OrderActionBar 的 `pending-sort`/`in-transit` 变体触控探针失败（「更多」28×44）；docs 两条新断言在加 `export` 前失败。其余失败逐条记下。

- [ ] **Step 3: 修**

- OrderActionBar「更多」：`hit-area-min-y` → `hit-area-min`（44×44），探针通过。
- 其它变体暴露的问题按 G8 修实现（OptionalPressable、按回调渲染、热区方向）；确实扩不出 44 的，按 CONVENTIONS §8.3/§8.4 登记例外，**同时**按 P7 更新 `rules.touchTargetExceptions` 的 summary 并重跑 seed。
- biz 守卫、载荷表、tab 测试暴露的实现问题同样按根因修。

- [ ] **Step 4: 验证与提交**

P1 通过后 P6 提交：
`test: 阶段 4–5 接手 T4——无处理器守卫与触控探针遍历全部变体、biz 加契约推导守卫、阶段 5 与订单楼层补点击→载荷测试、tabChange 行为测试、只弹 toast 的页面绑定守卫、补回「待迁移（阶段 N）」断言；OrderActionBar「更多」热区扩到 44×44`

---

### Task 5: 占位浮层中性化（D-6）与页面设计来源字段

覆盖：复验收次要-1、D-6（8 个占位浮层保留并标注、不借 Faq）、重要-4 与评审 D-2「页面配置里标注来源」。

**Files:**
- Modify：`packages/blocks/src/templates/sheet/{sheet.contract.ts,index.tsx,sheet.demos.tsx,rules.md}`
- Modify：`packages/page/src/schema.ts`（`pageConfigSchema` 加 `source`），`packages/page/schema/page.schema.json`（`pnpm --filter @ddmc-ds/page gen:schema` 生成），`packages/page/test/schema.test.ts`
- Modify：`content/pages/{checkout,order-detail,category,profile}/page.json`（8 个浮层）；7 个 `content/pages/*/page.json`（`source`）
- Create：`packages/page/test/overlay-placeholders.test.ts`
- Modify（事件说明里注明页面打开的是占位浮层）：`packages/blocks/src/{checkout-address-delivery,order-item-corridor,order-timeline,category-header,profile-header}/rules.md`
- New baseline：SheetTemplate 新示例 `placeholder`

**Interfaces:**
- Produces：SheetTemplate 契约新增可选 `placeholder: string`（设置后面板只显示这段中性说明、不渲染 content 插槽）；页面配置新增可选顶层字段 `source: string`（设计来源，可复核）。T12/T13 重做两页时保留 4 个浮层名与占位写法。

- [ ] **Step 1: 写失败的测试**

`packages/page/test/overlay-placeholders.test.ts`：

```ts
// D-6（设计负责人 2026-09-30）：8 个占位浮层保留并标注；浮层说明不再借用业务楼层（Faq）拼装。
const EXPECTED = ['category/allCategories', 'checkout/addressSelector', 'checkout/deliveryTime', 'order-detail/orderTracking', 'order-detail/riderContact', 'profile/memberBenefits', 'profile/memberUpgrade', 'profile/settingsPanel']
// 对 content/pages/*/page.json 的每个浮层：
//  - 内容楼层类型里没有 'Faq'；
//  - template.props.placeholder 存在时：匹配 /^占位：.+（.*D-6.*）$/，且所有插槽都是空数组；
//  - 带 placeholder 的浮层恰好是 EXPECTED 这 8 个（D-6 只覆盖这 8 个，不新增）。
// 每个页面都有非空 source；checkout 的 source 含「25720:188895」，order-detail 的含「25708:175995」。
```

`schema.test.ts` 加：带 `source` 的页面配置能通过 `pageConfigSchema`，`source` 不是字符串时报错。SheetTemplate：`blocks.test.tsx` 加一条——带 `placeholder` 渲染出该文字、不渲染插槽内容。

- [ ] **Step 2: 确认失败**：`pnpm --filter @ddmc-ds/page exec vitest run test/overlay-placeholders.test.ts test/schema.test.ts`，Expected：Faq 与 source 相关断言失败。

- [ ] **Step 3: 实现**

- SheetTemplate 契约 props 加 `placeholder: z.string().optional().meta({ label: '占位说明', description: '设置后面板只显示这段中性说明、不渲染 content 插槽，用于尚未实现的功能；页面配置里写明原因（D-6）' })`；实现：有 `placeholder` 时面板正文渲染 `<p className="type-standard-14 text-tertiary" style={{ padding: vars.space['15'] }}>{placeholder}</p>`（只用已有设计变量，不新登记），忽略 content 插槽；加示例 `placeholder`（标题「选择配送时段」，说明「占位：选择配送时段需要时间选择器，尚未封装（D-6：选择器封装推迟）」），按 P5 生成并打开检查基准。rules.md 加「占位说明」一节。
- 8 个浮层：删掉 Faq 楼层（`slots.content` 改为 `[]`），`template.props.placeholder` 写实（不是选择器的不许写「待选择器封装」）：
  - checkout/addressSelector：`占位：选择收货地址需要地址选择器，尚未封装（设计负责人 2026-09-30 决定 D-6：选择器封装推迟）`
  - checkout/deliveryTime：`占位：选择配送时段需要时间选择器，尚未封装（D-6：选择器封装推迟）`
  - order-detail/riderContact：`占位：联系配送员没有设计来源，本原型不实现（D-6：浮层保留并标注）`
  - order-detail/orderTracking：`占位：履约轨迹需要地图组件，本原型不实现（D-6：浮层保留并标注）`
  - category/allCategories：`占位：全部分类面板在 ddds 分类页里没有，本原型不实现（D-6：浮层保留并标注）`
  - profile/memberBenefits、settingsPanel、memberUpgrade：`占位：<会员特权/设置/会员升级>没有设计来源，本原型不实现（D-6：浮层保留并标注）`
- `pageConfigSchema` 加 `source: z.string().min(1).optional().meta({ description: '页面的设计来源（ddds 文件路径或 Figma 文件 key 与节点 id），必须能复核' })`，`pnpm --filter @ddmc-ds/page gen:schema`。
- 7 个页面加 `source`（每个都先核实）：home「ddds src/dev/pages/首页.tsx」；category「ddds src/dev/pages/分类页.tsx」；cart「ddds src/dev/pages/购物车.tsx」；profile「ddds src/dev/pages/我的.tsx（Figma AJikPirZmrpaP59L6Gqhnn 12321:43156，见该文件第 3 行）」；product-detail：先 `grep -rln "商详\|商品详情" ~/App/ddds/src/dev ~/App/ddds/mocks` 找来源，找不到单一来源就写「无单一来源：各楼层出处见各自 rules.md」；checkout「Figma DDMC APP UI Kits（AJikPirZmrpaP59L6Gqhnn）节点 25720:188895「提单页」（设计负责人 2026-09-30 决定 D-2）」；order-detail「…节点 25708:175995「订单详情_配送中」（D-2）」。
- 5 个触发楼层的 rules.md「事件」一节补一句：页面里这个事件打开的是占位浮层（写浮层名与原因）。

- [ ] **Step 4: 验证与提交**

P1（注意 `apps/docs` 的 `shell-data.test.ts`、`component-markdown.test.ts` 引用 SheetTemplate 用例，失败就按新页面配置改断言并写原因）。P6 提交：
`feat: 阶段 4–5 接手 T5——8 个占位浮层改用 SheetTemplate 的中性占位说明并写明原因（D-6），不再借 Faq 拼装；页面配置加 source 字段，7 个页面标注可复核的设计来源`

---

### Task 6: AI 生成接入 DeepSeek（D-1），上下文补使用规则与组件清单（C1）

覆盖：D-1；复验收次要-4；§3 C1 的「使用规则没进上下文、components.json 没读」；评审 C1 第 2 条与总体方案 §6.4 第 2 条（「AI 读取 blocks.json、components.json（含参数定义、使用规则）」）。真实生成放 T15。

**Files:**
- Create：`packages/page/src/ai/env.ts`、`packages/page/test/ai-env.test.ts`
- Modify：`packages/page/src/ai/llm.ts`、`packages/page/src/ai/generator.ts`、`packages/page/src/ai/context.ts`、`packages/page/src/ai/prompt.ts`、`packages/page/scripts/generate-page.ts:80-97`、`packages/page/scripts/manifest.ts`（清单条目加 `rules`）
- Modify：`packages/page/test/ai-llm.test.ts`、`packages/page/test/ai-generate.test.ts`、`packages/page/test/manifest.test.ts`、`packages/page/README.md`（DeepSeek 配置一节）

**Interfaces:**
- Produces：

```ts
// packages/page/src/ai/llm.ts
export interface DeepSeekConfig { label: string; apiKey: string; baseUrl: string; model: string }   // label = `deepseek:${model}`，不含密钥
export type LLMConfigResult =
  | { kind: 'none' }                        // 没有 DEEPSEEK_API_KEY → 离线兜底
  | { kind: 'invalid'; message: string }    // 有密钥但缺 DEEPSEEK_MODEL 等 → 命令行报错退出 1；message 不含密钥
  | { kind: 'ready'; config: DeepSeekConfig }
export function resolveDeepSeekConfig(env: Record<string, string | undefined>): LLMConfigResult
export function createDeepSeekCaller(config: DeepSeekConfig, fetchImpl?: FetchLike): LLMCaller   // POST `${baseUrl}/chat/completions`
export class LLMConfigError extends Error {}
// packages/page/src/ai/env.ts
export function loadLlmEnv(root: string, env?: NodeJS.ProcessEnv): { DEEPSEEK_API_KEY?: string; DEEPSEEK_MODEL?: string; DEEPSEEK_BASE_URL?: string }
// packages/page/src/ai/generator.ts
export const OFFLINE_KEYWORDS: readonly string[]   // 离线兜底 generatePageByIntent 用到的全部关键词（T15 据此选描述）
// packages/page/src/ai/prompt.ts
export const SYSTEM_PROMPT_MAX_CHARS = 80_000
// packages/page/src/ai/context.ts
export interface AIComponentInfo { name: string; label: string; layer: string; summary: string; rulesExcerpt: string }
// AIContext 加 components: AIComponentInfo[]；AIBlockInfo 加 rulesExcerpt: string
```

- [ ] **Step 1: 写失败的测试**

`ai-llm.test.ts` 按新接口改写（删掉 Anthropic/OpenAI/`DDMC_LLM_*` 相关用例）：

```ts
const FAKE_KEY = 'sk-test-not-a-real-key'
it('什么都没配 → none', () => expect(resolveDeepSeekConfig({})).toEqual({ kind: 'none' }))
it('其它厂商的密钥一律不启用（D-1）', () => {
  expect(resolveDeepSeekConfig({ OPENAI_API_KEY: FAKE_KEY, ANTHROPIC_API_KEY: FAKE_KEY, DDMC_LLM_API_KEY: FAKE_KEY })).toEqual({ kind: 'none' })
})
it('有密钥没模型名 → invalid，提示 DEEPSEEK_MODEL，且不含密钥（不写死默认模型）', () => {
  const r = resolveDeepSeekConfig({ DEEPSEEK_API_KEY: FAKE_KEY })
  expect(r.kind).toBe('invalid')
  if (r.kind === 'invalid') { expect(r.message).toContain('DEEPSEEK_MODEL'); expect(r.message).not.toContain(FAKE_KEY) }
})
it('密钥 + 模型名 → ready；默认端点 https://api.deepseek.com/v1，可用 DEEPSEEK_BASE_URL 覆盖（去掉末尾斜杠）', () => { … })
it('label 只有厂商与模型名', () => { … expect(label).toBe('deepseek:m1') … })
it('源码里没有写死任何模型名', () => {
  const src = readFileSync(fileURLToPath(new URL('../src/ai/llm.ts', import.meta.url)), 'utf8')
  expect(src).not.toMatch(/deepseek-chat|deepseek-reasoner|gpt-|claude-/)
})
it('请求发往 `${baseUrl}/chat/completions`，Bearer 头，model 取配置', async () => { /* 注入 fetch 替身记录 url/headers/body */ })
it('HTTP 失败与网络异常的报错里都不出现密钥', async () => { … })
```

`ai-env.test.ts`：在 `mkdtempSync` 临时目录写 `.env.local`（`DEEPSEEK_API_KEY=${FAKE_KEY}`、`DEEPSEEK_MODEL=m1`、`FIGMA_TOKEN=figd_fake_for_test`）：`loadLlmEnv(dir, {})` 只返回三个 DeepSeek 键，不含 `FIGMA_TOKEN`；进程环境优先于文件；没有文件返回 `{}`；加载过程中 `console.log/error` 零调用（`vi.spyOn`）；测试结束删临时目录。

`ai-generate.test.ts` 加：离线时 `main()` 输出的第一行以「[页面生成]」开头、全部输出不含「AI 生成」「[生成成功]」、含「未使用大模型」；`DEEPSEEK_API_KEY` 有、`DEEPSEEK_MODEL` 缺时 `main()` 返回 1、输出含「[配置错误]」且不含密钥；`OFFLINE_KEYWORDS` 按集合等于现有离线兜底用到的 19 个词 `['分类','类目','购物车','结算清单','我的','个人中心','会员','提单','确认订单','西瓜','水果','秒杀','抢购','大促','疯抢','特惠','金刚区','导航','入口']`，且 `generator.ts` 源码里不再有 `req.includes('` 字面量（关键词只从这个常量走）；T15 要用的 3 条描述（见 T15 Step 2）不含其中任何一个词。上下文：临时 manifest 目录写 `blocks.json`（一个楼层，`rules` 里有「## 什么时候用\n用于 SENTINEL_BLOCK_RULE」）与 `components.json`（`summary: 'SENTINEL_COMPONENT'`），`buildSystemPrompt(loadAIContext(dir))` 同时包含两个哨兵；再用真实清单（测试里调用 `packages/page/scripts/manifest.ts` 的 `main(['--out', tmp])` 生成）断言系统提示词长度 ≤ `SYSTEM_PROMPT_MAX_CHARS`，且包含 `packages/blocks/src/cart-item-group/rules.md`「什么时候用」一节的第一句。`manifest.test.ts` 加：blocks.json/components.json 每个条目有 `rules` 字段（字符串或 null），内容等于对应 `rules.md`。

- [ ] **Step 2: 确认失败**：`pnpm --filter @ddmc-ds/page exec vitest run test/ai-llm.test.ts test/ai-env.test.ts test/ai-generate.test.ts test/manifest.test.ts`

- [ ] **Step 3: 实现**

- `llm.ts`：只保留 DeepSeek（OpenAI 兼容协议）：`DEEPSEEK_API_KEY` 必需，`DEEPSEEK_MODEL` 必需（缺了返回 invalid，message 形如「已找到 DEEPSEEK_API_KEY，但没有 DEEPSEEK_MODEL；请在环境变量或仓库根目录 .env.local 里写明模型名」），`DEEPSEEK_BASE_URL` 可选、默认 `https://api.deepseek.com/v1`（厂商官方端点，不是模型偏好）；删掉 Anthropic 分支、`DDMC_LLM_*`、OpenAI 探测与三个默认模型常量；保留 `safeErrorMessage` 与 `extractModelText`（只剩 OpenAI 兼容结构）；文件头注释改写为 D-1。
- `env.ts`：读 `join(root, '.env.local')`（不存在返回 `{}`），用 `node:util` 的 `parseEnv` 解析，只挑三个 DeepSeek 键，进程环境里有值的优先；不打印；解析失败抛 `Error('.env.local 无法解析（内容不显示）')`。
- `generator.ts`：`options.env` 缺省时用 `loadLlmEnv(REPO_ROOT)`；`kind: 'invalid'` 抛 `LLMConfigError`；离线诊断文案改为「未使用大模型：没有找到 DEEPSEEK_API_KEY（环境变量或仓库根目录 .env.local）…」；导出 `OFFLINE_KEYWORDS`（与 `generatePageByIntent` 用同一个常量，不再各写一份字面量）。
- `generate-page.ts`：第一行改 `[页面生成] 需求：「…」`；用法说明改成 DeepSeek 的三个变量；捕获 `LLMConfigError` → `[配置错误] <message>`、返回 1。
- `manifest.ts`：`ManifestEntry` 加 `rules: string | null`（`readFileSync(join(REPO_ROOT, c.source, 'rules.md'))`，没有文件为 null）。
- `context.ts`：读 `blocks.json` 与 `components.json`；`rulesExcerpt` 取 rules.md 里「## 什么时候用」「## 常见误用」两节（各截到 600 字，截断处加「…（全文见 <source>/rules.md）」），两节都没有时取一级标题后第一段的前 600 字；`components` 列表来自 `components.json`（名字、中文名、层、summary、rulesExcerpt 截到 200 字）。
- `prompt.ts`：楼层条目加 `  使用规则摘要: …`；新增一节「### 可用组件（只用来理解楼层；页面配置里只能写楼层）」；导出 `SYSTEM_PROMPT_MAX_CHARS = 80_000`（DeepSeek 对话模型 64K token 上下文的保守换算，给用户提示与 4096 token 输出留余量）。先量现状（写进本任务的提交信息）；超预算按顺序压缩：① 规则摘要上限 600→300；② 清单 JSON Schema 去掉 `$schema`、`additionalProperties: false`，以及与 label 相同的 `description`；③ 组件清单只留名字与中文名。仍超就停下汇报，不删参数定义与事件名。
- `packages/page/README.md` 加「AI 生成（DeepSeek）」一节：三个变量、放在哪、不提交不打印、缺模型名会报错。

- [ ] **Step 4: 验证与提交**

`pnpm --filter @ddmc-ds/page exec vitest run`；离线实跑 `pnpm page:generate "生成一个订单详情页，展示配送状态、骑手信息和订单商品清单"`（没有密钥，应输出离线兜底四处标注），输出存 `$EVI/t06-ai/offline.log`。P1、P6 提交：
`feat: 阶段 4–5 接手 T6——AI 生成按 D-1 只接 DeepSeek（密钥与模型名只从环境变量或 .env.local 读取，不写死默认模型，不再自动启用其它厂商密钥）；清单带上使用规则，生成上下文读 blocks.json 与 components.json；命令行首行不再冒称 AI 生成`

---

### Task 7: 购物车、分类页、商详的真交互与分类页滚动

覆盖：§3 C4（购物车 +/勾选/全选只弹 toast、分类一级分类不变）；I4（分类页右侧列表滚不动）；复验收次要-6（勾选用单选语义）；商详「领取成功」与分享的只弹 toast；P9 在三页落地；C3 的购物车图文不符（元气森林图标成草莓）。

**Files:**
- Modify：`packages/ui/src/select-button/SelectButtonOption.tsx`、`packages/ui/src/select-button/rules.md`、`packages/ui/test/browser/components.test.tsx`（或该组件所在测试文件）
- Modify：`packages/blocks/src/define.ts`（`defineBlock` 支持 `fillHeight`）
- Modify：`packages/blocks/src/cart-item-group/*`、`packages/blocks/src/cart-settle-bar/*`、`packages/blocks/src/category-view/*`、`packages/blocks/src/coupon-list/*`（契约、实现、示例、rules.md）
- Modify：`content/pages/{cart,category,product-detail}/page.json`、`content/mocks/{cart,category,coupon}.json`
- Create：`packages/page/test/browser/cart-page.test.tsx`、`packages/page/test/browser/category-page.test.tsx`（真实页面，用 T4 的 `renderRealPage`）、`packages/blocks/test/browser/category-scroll.test.tsx`（楼层 + 骨架，不依赖 page 包）
- Modify：`packages/blocks/test/browser/event-payloads.test.tsx`（CASES/COVERED_BLOCKS 加 `CouponList`）、`packages/page/test/no-toast-only.test.ts`（删 cart、category、product-detail）、`packages/blocks/test/browser/touch-targets.test.tsx`（若 checkbox 暴露新问题）

**Interfaces:**
- Consumes：T4 的 `renderRealPage`、`COVERED_BLOCKS`/`CASES`、`NOT_YET_FIXED`；T2 的 `DEVICE`；T5 的占位浮层。
- Produces：
  - `SelectButtonOption` 新增 `selectionMode?: 'single' | 'multiple'`（默认 `'single'` 行为不变）；`'multiple'`：有 `onPress` 时 `<button type="button" role="checkbox" aria-checked>`，没有 `onPress` 时 `<span role="checkbox" aria-checked aria-disabled="true">`（不进 Tab 顺序）；视觉不变。
  - `defineBlock(def)` 的 `def` 可带 `fillHeight?: boolean`（不进契约与清单）；为 true 时外包的 `data-ddmc-block` 元素加 `className="flex flex-1 flex-col min-h-0"`，让楼层在不滚动的内容区里吃满剩余高度。
  - CartItemGroup：props 加 `quantities?: Record<string, number>`、`checkedIds?: string[]`、`expiredVisible?: boolean`（默认 true）；事件 `itemQuantityChange` 载荷 `{ id, quantity, quantities, totalQuantity }`，`itemCheck` 载荷 `{ id, checked, checkedIds }`（`quantities`/`checkedIds` 是点击之后的完整新值）。
  - CartSettleBar：props 加 `items?: { id: string; price: string; originPrice?: string }[]`、`quantities?`、`checkedIds?`；传了 `items` 时 `totalPrice`/`discountDesc`/`selectedCount`/`allChecked`/`disabled` 由组件按分为单位的整数计算；`checkAll` 载荷 `{ checked, checkedIds }`。
  - CategoryView：`fillHeight: true`；props 加 `categoryId?: string`（本数据所属的一级分类）、`activeCategoryId?: string`（页面当前选中的一级分类），两者都给且不相等时显示已有空态「该分类下暂无商品」。
  - CouponList：props 加 `claimedIds?: string[]`；列表里 id 在其中的券按钮显示为已有的 `use`（去使用）；`claim` 载荷 `{ couponId, claimedIds }`。

- [ ] **Step 1: 写失败的测试**

`packages/page/test/browser/cart-page.test.tsx`（`renderRealPage('cart')`）：
- 默认：数量与 mock 一致；结算栏的合计、已减、件数等于按改完的 mock 用算式算出的值（合计 = Σ 已选商品售价 × 数量；已减 = Σ 已选且有划线价的 (划线价 − 售价) × 数量；件数 = Σ 已选数量），算式与结果写在测试注释里，断言写死结果；
- 点「增加<第一件商品标题>数量」→ 该商品数量加一，合计、已减、件数按算式更新，TabBar 购物车角标同步加一；
- 点 c2 的勾选（`getByRole('checkbox', { name: '勾选<c2 标题>' })`）→ `aria-checked="false"`，合计只剩 c1；
- 点全选 → 两个都选中；再点 → 都不选中、「去结算」不可用；
- 「含失效商品」状态下点「清空失效商品」→ 失效区消失；
- 页面里没有 `role="radio"` 的勾选控件。
`packages/blocks/test/browser/category-scroll.test.tsx`：把 `CategoryHeader` 与 `CategoryView`（8 个商品）放进 `templates.primary`（`scrollContent: false`，`page.viewport(DEVICE.width, DEVICE.height)`），右侧列表滚动容器 `scrollHeight > clientHeight`，`scrollTop` 设到底后最后一个商品卡片的 `getBoundingClientRect().bottom` ≤ TabBar 顶边（这正是复验收用 `ra-cat-scroll*.mjs` 测出的失败）。`packages/page/test/browser/category-page.test.tsx`（`renderRealPage('category')`）：同样的「最后一个商品可见」断言；点「肉禽蛋」→ 该项 `aria-selected="true"`、「水产海鲜」变 false、右侧显示「该分类下暂无商品」；点回「水产海鲜」恢复列表；点「加入购物车」后 TabBar 角标加一。
ui：`SelectButtonOption` 的 `selectionMode="multiple"` 三条（有回调是可聚焦 checkbox、点击调用；无回调不可聚焦且 `aria-disabled`；默认仍是 radio）。
载荷表：CartItemGroup、CartSettleBar、CouponList 的用例按新载荷写；`CategoryView` 行保留。

- [ ] **Step 2: 确认失败**：`pnpm --filter @ddmc-ds/blocks exec vitest run --project browser test/browser/category-scroll.test.tsx test/browser/event-payloads.test.tsx; pnpm --filter @ddmc-ds/page exec vitest run --project browser test/browser/cart-page.test.tsx test/browser/category-page.test.tsx; pnpm --filter @ddmc-ds/ui exec vitest run --project browser -t SelectButtonOption`

- [ ] **Step 3: 实现**

- ui、`define.ts`、四个楼层按 Interfaces 实现；金额用整数分计算，格式化两位小数；没有 `quantities`/`checkedIds` 时退回 `items[].quantity`/`checked`（旧示例不变）；勾选控件改 `selectionMode="multiple"`。
- `content/mocks/cart.json`：商品标题与图片对上（`cart/product-yuanqi.png` 在 ddds `src/dev/pages/购物车.tsx:176-184` 旁的标题是「元气森林气泡水乳酸菌味 1瓶」、售价 ¥8.9、划线 ￥12.8；另外两张图按 ddds 同文件里它们旁边的文字取标题，ddds 没写标题的按图片内容写中性名称，不编品牌）；在 `$EVI/t07-interactions/README.md` 记下每张图 → ddds 文件:行 → 标题。
- `content/pages/cart/page.json`：`vars` 加 `cartQuantities`（按 mock 的数量）、`cartCheckedIds`、`expiredVisible: true`；`cartItemGroup` 的 props 从整份 `$mock` 改为逐字段（`title`/`items`/`expiredItems` 用 `$mock` 深路径，`quantities`/`checkedIds`/`expiredVisible` 用 `$var`）；绑定：`itemQuantityChange` → `set cartQuantities = {$event:'quantities'}` + `set cartCount = {$event:'totalQuantity'}`；`itemCheck` → `set cartCheckedIds = {$event:'checkedIds'}`；`clearExpired` → `set expiredVisible = false`；`itemPress` → `navigate product-detail`；结算栏 props 带 `items`/`quantities`/`checkedIds`，`checkAll` → `set cartCheckedIds`，`settle` → `navigate checkout`；`cartHeader.sitePress`、`addMorePress` 没有去向 → 删除绑定（P9）。`empty` 状态的 vars 同步清空（`cartQuantities: {}`、`cartCheckedIds: []`、`cartCount: 0`）。
- `content/pages/category/page.json`：`vars.categoryId: "seafood"`；header props 逐字段、`selectedId: {$var:'categoryId'}`；`categorySelect` → `set categoryId = {$event:'id'}`；view props 加 `activeCategoryId: {$var:'categoryId'}`，mock `category.view` 加 `categoryId: "seafood"`；`subCategoryChange`/`subTagChange`/`sortChange` 删除只弹 toast 的绑定（楼层自带非受控状态，已有交互测试证明真的变）；`cartAdd` → `increment cartCount` + toast「已加入购物车」；`searchPress` 的 `navigate 搜索页` 保留（P9 允许中文页名）。mock 只有「水产海鲜」一类的数据，其它一级分类如实显示已有空态「该分类下暂无商品」，这一行为写进 `category-view/rules.md`。
- `content/pages/product-detail/page.json`：`vars.claimedCouponIds: []`；两个 CouponList 加 `claimedIds: {$var:'claimedCouponIds'}`，`claim` → `set claimedCouponIds = {$event:'claimedIds'}`；`template.on.share` 只弹 toast → 删除绑定（分享图标按 P1-R11 不可交互）。
- 改过的楼层同步改 rules.md（含「组件状态」段）、示例，按 P5 更新基准（逐张写原因）；`no-toast-only.test.ts` 删掉 cart、category、product-detail 三项。

- [ ] **Step 4: 验证与提交**

P1 通过后 P6 提交：
`fix: 阶段 4–5 接手 T7——购物车数量、勾选、全选、清空失效改用页面变量，结算栏按变量实时计算合计/已减/件数；勾选改多选语义；分类一级分类由变量驱动、右侧列表在一级页里可以独立滚动；商详领券后按钮变为去使用；删除三页只弹 toast 的绑定；购物车商品标题与图片对上`

---

### Task 8: 视觉回归与首页头部（今日疯抢划线价、首页头图与状态栏）

覆盖：复验收重要-1（划线价 #808080 回归）、重要-8（首页没有状态栏）、§3 C2 第 13 行（首页渐变是编造的，`home-header/rules.md:14` 标「一致」）；建立出处格式测试（Review Focus 2）。

**Files:**
- Modify：`packages/biz/src/today-frenzy/TodayFrenzy.tsx:258-264`、`packages/biz/test/browser/today-frenzy.test.tsx:106`
- Modify：`packages/blocks/src/home-header/{index.tsx,home-header.demos.tsx,rules.md}`、`packages/blocks/src/templates/primary/{primary.contract.ts,index.tsx,primary.demos.tsx,rules.md}`
- Modify：`packages/tokens/src/component/home-header.json`（删 `bg-gradient`）；Create：`packages/tokens/src/component/primary-template.json`
- Modify：`content/pages/home/page.json`（`template.props.heroImage`）
- Create：`packages/tokens/test/provenance.test.ts`、`packages/blocks/test/browser/home-header.test.tsx`
- 条件修改：`apps/export/scripts/images.ts`、`apps/export/test/images.test.ts`（只在首页超预算时）

**Interfaces:**
- Produces：PrimaryTemplate 契约新增可选 `heroImage: string`（页面里写 `$asset`）；设置后在可滚动内容区最上层之下渲染 ddds 首页头图：图片 `object-fit: cover; object-position: center top`，高 `primary-template.hero-height`（290px），叠加遮罩 `primary-template.hero-mask`，随内容滚动，位于所有楼层之下。`packages/tokens/test/provenance.test.ts` 导出 `CHECKED_GROUPS`（后续任务按 P3⑥ 追加）。

- [ ] **Step 1: 写失败的测试**

- `today-frenzy.test.tsx:106` 期望改为 `rgb(192, 192, 192)`（ddds `src/components/今日疯抢/今日疯抢.tsx:160` 的 `#C0C0C0`）。
- `packages/tokens/test/provenance.test.ts`：

```ts
// Review Focus 2：出处必须能复核（G10）。只检查接手期间整组重写或新登记的组（CHECKED_GROUPS），
// 每个变量的 $description 必须命中下面四种格式之一，而且提到 ddds 就必须同时给出 src/…:行。
export const CHECKED_GROUPS = ['primary-template']
const DDDS_LINE = /src\/[^\s，。；（）()]+\.(?:tsx|ts|md|json|css):\d+/
const FIGMA_NODE = /Figma[^。]*?(?:AJikPirZmrpaP59L6Gqhnn|An7YbG0EWIpL2ha3r1Wd0B)[^。]*?\b\d+:\d+\b/
const DERIVED = /由 [a-z][a-z0-9.-]+ 推导/
const UNKNOWN = /^无出处（待设计负责人确认，治理项 [a-zA-Z.]+）/
// 读 packages/tokens/dist/tokens.json，对 path 以 `${group}.` 开头的每个条目：
//   expect(DDDS_LINE.test(d) || FIGMA_NODE.test(d) || DERIVED.test(d) || UNKNOWN.test(d)).toBe(true)
//   if (d.includes('ddds')) expect(DDDS_LINE.test(d)).toBe(true)
//   另断言每个组至少有 1 个变量（防止组名写错让测试空转）
```

- `home-header.test.tsx`：HomeHeader 内部渲染 `[data-ddmc-component="StatusBar"]`，时间文字颜色 `rgb(255, 255, 255)`（浅色主题）；HomeHeader 根元素 `background-image` 为 `none`、背景色透明；PrimaryTemplate 带 `heroImage` 时有一张 `img`，计算高度 290px、`object-fit: cover`；遮罩层 `background-image` 含 `rgba(0, 0, 0, 0.45)`；在第一个楼层区域中点 `document.elementFromPoint` 命中的是楼层内的元素而不是头图。

- [ ] **Step 2: 确认失败**：`pnpm --filter @ddmc-ds/biz exec vitest run --project browser test/browser/today-frenzy.test.tsx; pnpm --filter @ddmc-ds/blocks exec vitest run --project browser test/browser/home-header.test.tsx; pnpm --filter @ddmc-ds/tokens exec vitest run test/provenance.test.ts`

- [ ] **Step 3: 实现**

- TodayFrenzy：划线价 `color: vars.todayFrenzy.originalPriceText`（不再是 `text.tertiary`）；按 P5 更新 `today-frenzy-default` 与 HomeTodayFrenzy 相关基准，逐张写原因「恢复 ddds #C0C0C0」。
- 按 P3 新建 `primary-template.json`：`hero-height` 290px（描述：「首页头图高度：ddds src/dev/pages/首页.tsx:413 height: 290」）；`hero-mask` 渐变 180°：`rgba(0,0,0,0.45)` 0、`rgba(0,0,0,0.12)` 0.28、`rgba(0,0,0,0)` 0.55（描述：「首页头图遮罩：ddds src/dev/pages/首页.tsx:416」）。
- PrimaryTemplate：契约加 `heroImage`；可滚动内容区里先渲染头图层（`absolute inset-x-0 top-0`，图片 + 遮罩），再用 `relative` 包住插槽内容（后出现的定位元素画在上面），不需要负 z-index；只用设计变量。
- HomeHeader：去掉 `background: vars.homeHeader.bgGradient` 与 `paddingTop: vars.statusBar.height`，最上方渲染 `<StatusBar theme="light" />`（ddds `src/dev/pages/首页.tsx:420-421`）；示例外包一层深色占位背景（只在示例文件里），否则白色状态栏看不见。
- `home-header.bg-gradient` 已无消费者：按 P3⑤ 直接删（阶段 4 新增、provisional），提交信息与 T16 记录列出；`home-header/rules.md` 对照表第 14 行改成三行：头图（`src/dev/pages/首页.tsx:23,411-414` → PrimaryTemplate `heroImage` + `primary-template.hero-height`）、遮罩（`:416` → `primary-template.hero-mask`）、状态栏（`:420-421` → StatusBar light），结论写实；「组件状态」段同步。
- `content/pages/home/page.json`：`template.props.heroImage: { "$asset": "home/hero-bg.png" }`，`header` 保持 `none`（状态栏由 HomeHeader 自己承接，契约写明的用法）。
- `pnpm export home`：≤ 2253 KB 就结束；超了就在 `apps/export/scripts/images.ts` 加按资产路径的最长边覆盖表（显示尺寸 × 3，例如 `home/tab-img-*.png` 显示约 60px → 180），`images.test.ts` 加对应用例，**不改预算**。
- `CHECKED_GROUPS` 保持 `['primary-template']`。

- [ ] **Step 4: 验证与提交**

P1（g8 首页体积写进 `$EVI/t08-visual/export.log`），P6 提交：
`fix: 阶段 4–5 接手 T8——今日疯抢划线价恢复 ddds #C0C0C0；首页按 ddds 改用 hero-bg 头图加黑色渐变遮罩、头部自带浅色状态栏，删除编造的首页渐变变量；加设计变量出处格式测试`

---

### Task 9: 「我的」页按 ddds 还原、资产与 mock 图文对应、黑金卡如实标注

覆盖：§3 C3 的三处残留（101 件未引用资产含 29 件 ddds 自己的归档、「我的」页用通用图标违反 P3-R19、图不对题）；§3 C2 第 16 行与复验收严重-2（黑金卡「来自 ddds」）；Q4 的登记。

**Files:**
- Modify：`packages/blocks/src/{profile-header,profile-order-belt,profile-service-grid}/*`
- Create（按 ddds 容器边界决定，见 Step 3）：`packages/blocks/src/profile-ad-row/*`，以及 `packages/blocks/src/profile-benefit-bar/*`（仅当 ddds 权益栏是独立容器时）
- Modify：`packages/tokens/src/component/profile-header.json`；按需新建各新楼层的组件值文件
- Modify：`content/pages/profile/page.json`、`content/mocks/{profile,checkout,order-detail,category,home,product}.json`（图文对应）
- Create：`content/assets/PROVENANCE.json`、`packages/page/test/content-assets.test.ts`、`packages/blocks/test/browser/profile-blocks.test.tsx`（「我的」页各楼层的计算样式断言）
- Delete：`content/assets/profile/_archive/**`（29 件）以及 Step 4 判定为删除的其它未引用资产
- Modify：`tools/governance/src/seeds-phase5.ts`（补全 `component.profileMemberStatesWithoutSource`）
- Modify：`packages/tokens/test/provenance.test.ts`（`CHECKED_GROUPS` 加 `profile-header` 与新组）、`event-payloads.test.tsx`、`no-toast-only.test.ts`（删 profile）

**Interfaces:**
- Consumes：T4 的载荷表与 toast 守卫；T5 的 profile 三个占位浮层；T8 的 `CHECKED_GROUPS`。
- Produces：`content/assets/PROVENANCE.json`，形状 `Record<资产相对路径, { source: string; renderedAt: string | null; subject: string | null }>`——`source` 为 ddds 源文件路径或 `Figma AJikPirZmrpaP59L6Gqhnn <节点 id>`，`renderedAt` 为 ddds 渲染位置 `src/…:行`（Figma 导出的写 null），`subject` 为图片内容（商品图写商品名，装饰图写 null）。T12/T13 新增的内容图片必须登记在这里。`content-assets.test.ts` 的三条规则见 Step 1。

- [ ] **Step 1: 写失败的测试**

`packages/page/test/content-assets.test.ts`：
1. `content/assets` 下每个图片文件（png/jpg/jpeg/svg/webp）都被某个页面引用：对 `content/pages/*/page.json` 逐个 `collectContentRefs(config, mocks)` 取并集，未引用的列表必须为空；
2. 每个图片文件都在 `PROVENANCE.json` 里有条目，条目也都对应真实文件；
3. mock 里凡是 `{ image: { $asset: p } , title }` 形状的条目（递归遍历全部 mock），若 `PROVENANCE[p].subject` 非空，`title` 必须包含 `subject`。

- [ ] **Step 2: 确认失败**：`pnpm --filter @ddmc-ds/page exec vitest run test/content-assets.test.ts`，Expected：列出约 101 件未引用资产、缺 PROVENANCE、至少 `cart/product-yuanqi.png` 在 checkout/order-detail mock 里标题不符。

- [ ] **Step 3: 「我的」页按 ddds 还原（P3-R19）**

以 ddds `src/dev/pages/我的.tsx`（过期会员态，Figma `12321:43156`，文件第 1–4 行）为准，楼层边界按 ddds 的容器边界：`ProfileHeader` = 顶部通栏（第 179–247 行）+ 会员栏（第 248–371 行）；权益栏（第 372–405 行）若在会员栏容器里就并入 ProfileHeader，是独立容器就建 `ProfileBenefitBar`；`ProfileOrderBelt` = 订单栏（第 406–445 行）；新建 `ProfileAdRow` = 广告位（第 446–469 行）；`ProfileServiceGrid` = 服务栏（第 470–500 行）。要求：
- 图标与图片全部用 ddds 第 12–50 行导入的那些资产：订单栏五个（待支付/待发货/待评价/售后退款/我的订单）、服务栏十个（商品收藏/菜谱/收货地址/客服与帮助/开具发票/意见反馈/企业采购/微信公众号/人才招募/扫一扫）、广告位五个、会员卡与头部图标；可配置的条目（订单项、服务项、广告项）契约字段从 `icon: IconName` 改为 `image: string`（页面里用 `$asset`），固定装饰（会员卡底图、气泡、绿卡 logo、头部小图标）逐字节搬到楼层自己的 `assets/`，图层位置写 `layers.ts`；文案与数值取 ddds 同位置原文；组件值按 P3 登记，描述写 ddds 行号。
- 默认状态就是 ddds 的过期会员态；现有 `regular`（非会员态）与 `black-gold` 变体、以及「有效绿卡」写法在 ddds 里都没有：保留（Q4 决定前的做法），`profile-header.json` 三个黑金变量描述改为 `无出处（待设计负责人确认，治理项 component.profileMemberStatesWithoutSource）：ddds 全仓库没有黑金卡（grep -rn 黑金 ~/App/ddds/src 为空）`，rules.md 写同样的话；按 P7 把 `component.profileMemberStatesWithoutSource` 的现状补全（列出这些无来源的状态与变体）。
- 绑定（P9）：头像、设置、会员卡 → 已有占位浮层；订单项 → `navigate order-detail`（待收货、全部订单）或中文页名（待支付等）；服务项、广告项 → `navigate <项名>`；`no-toast-only.test.ts` 删 profile。
- 新楼层按 P4 登记；每个楼层至少 3 条计算样式断言，取值出自 ddds 行号（写在用例名里）；载荷表加新旧楼层；按 P5 生成并逐张检查基准。

- [ ] **Step 4: 资产清理与图文对应**

- 逐件处理 `docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/ra-logs/asset-unref.txt` 里仍未引用的资产：ddds 有渲染位置、ddmc 有对应页面位置的（如 `goods/` 下被 ddds 分类页、首页或 `mocks/猜你喜欢.json` 渲染过的商品图）→ 在对应 mock 里用上，标题取 ddds 同位置文字；其余 → `git rm`（`content/assets/profile/_archive/**` 29 件是 ddds 自己的归档、从未渲染，一律删）。处理结果（用上 / 删除 + 依据）写 `$EVI/t09-profile-assets/README.md`。
- `PROVENANCE.json`：用 `docs/superpowers/reports/2026-09-30-phase4-5-reacceptance-evidence/ra-logs/asset-provenance.txt` 与 `ddds-md5.txt` 核对每件的来源，`renderedAt` 用 `grep -rn "<文件名>" ~/App/ddds/src` 找到的导入/渲染行。
- 所有 mock 的商品标题与图片对上：`cart/product-yuanqi.png` 是「元气森林气泡水乳酸菌味 1瓶」（ddds `src/dev/pages/购物车.tsx:176-184`，Figma `10204:25180` 里同图配的也是元气森林），checkout、order-detail 的 mock 同步改（T12/T13 会整体重写，但本任务结束时守卫必须绿）。
- `CHECKED_GROUPS` 加 `profile-header` 与新楼层的组。

- [ ] **Step 5: 验证与提交**

P1（g8 profile 体积 ≤ 2253 KB），`pnpm governance check --phase 5`；P6 提交：
`feat: 阶段 4–5 接手 T9——「我的」页按 ddds 我的.tsx 还原（订单栏、服务栏、广告位、会员卡用 ddds 的 Figma 导出素材）；删除从未渲染的归档素材与其它未引用资产，mock 图文对应并加资产出处清单与守卫；黑金卡等无来源状态如实标注并登记待确认`

---

### Task 10: D-2 取数——Figma 两帧与相关组件

覆盖：D-2（设计来源为 `提单页` 25720:188895、`订单详情_配送中` 25708:175995）；重要-4 的取数部分；T2 的 Figma 复核。前置条件 1（Figma 令牌）。

**Files:**
- Create：`tools/figma/src/pull-nodes.ts`、`tools/figma/test/pull-nodes.test.ts`
- Modify：`tools/figma/src/cli.ts`（新增子命令 `nodes`）；如需注入 fetch，`tools/figma/src/client.ts` 构造函数加可选 `fetchImpl`
- Create：`$EVI/t10-figma/{nodes/*.json(.gz),trees/*.txt,images/*.png,inventory.md,README.md}`

**Interfaces:**
- Produces：命令 `pnpm census nodes --file <key> --ids <id,…> --out <dir> [--images <id,…>] [--scale 3]`：
  - `nodes/<安全文件名>.json`：`GET https://api.figma.com/v1/files/<key>/nodes?ids=…`（不限深度）的原始 JSON；
  - `trees/<安全文件名>.txt`：可读树，每行 `类型 "名字" (id) 宽x高 visible=false? r=/radii= fill= stroke= sw= blend= pad= gap= font=字号/行高/字重/字距 "文字" comp= props=`；
  - `images/<安全文件名>.png`：`GET /v1/images/<key>?ids=…&scale=…&format=png` 拿到地址后下载（下载请求不带令牌）。
  - `renderTree(node, depth = 0): string` 导出供测试；安全文件名把 `:` 与 `;` 换成 `-`。
- `$EVI/t10-figma/inventory.md`：T11–T13 的唯一取数依据（模块表、组件变体与属性、切图清单、已有变量映射、与现有实现的差异）。

- [ ] **Step 1: 检查令牌是否可用（不显示）**

Run: `cd "$WT" && node -e "const fs=require('fs');const has=!!process.env.FIGMA_TOKEN||(fs.existsSync('.env.local')&&/^\s*(export\s+)?FIGMA_TOKEN\s*=\s*\S/m.test(fs.readFileSync('.env.local','utf8')));console.log(has?'有令牌':'没有令牌')"`
没有令牌：停下，向主会话汇报「T10 需要设计负责人在工作树根目录 .env.local 写 FIGMA_TOKEN，或导出环境变量」，不继续。

- [ ] **Step 2: 写失败的测试**

`tools/figma/test/pull-nodes.test.ts`（全部用注入的 fetch 替身，不发真实请求）：发往 `https://api.figma.com` 的请求带 `X-Figma-Token`、其它主机的下载请求不带；写出的所有文件内容都不含令牌字符串；`renderTree` 对 `visible: false` 的节点输出 `visible=false`、输出字号/行高/字重/字距、`componentProperties`；HTTP 403 时报错信息不含令牌、提示「令牌无效或无权访问该文件」。

- [ ] **Step 3: 实现并跑通测试**：优先复用 `FigmaClient`（`getNodes`/`getImageUrls`/`download`）与 `loadToken(<工作树根>)`；`pnpm --filter @ddmc-ds/figma-tools exec vitest run test/pull-nodes.test.ts` 通过。

- [ ] **Step 4: 取数**

一次命令取下面全部节点（`--out "$EVI/t10-figma"`）：两帧 `25720:188895`、`25708:175995`；组件/实例 `10204:23480`（订单操作）、`10204:25180`（商品卡片）、`4470:134365`（甬道商卡）、`4299:128902`（透明渐变）、`10139:52293` 与 `10079:54927`（两种通知条）、`10204:53878`（小哥面板）、`5702:192106` 与 `5702:192114`（地址距离提示）、`21814:32819`（提单页背景）、`21814:31524`（地址）、`19516:58238`（开通绿卡）、`19516:58283`（余额）、`10139:55798`、`10137:19073`、`10204:54355`（三种列表）、`10079:53892`（广告位）、`13750:16734`、`13750:16738`、`5303:190815`、`21814:31690`（按钮）、`19277:26580`（标签/营销）、`1:422`（折扣标签）、`19359:27982`（StatusBar）、`811:51043`（Home Indicator）、`539:50734`（Status Bar iPhone X）。另外从 `10204:23480`、`4470:134365` 返回的 `components`/`componentSets` 元数据里找到所属组件集 id，再取一次组件集（拿到全部变体与 `componentPropertyDefinitions`）。
切图（`--images`）：追加商品按钮切图 `I25708:176003;25929:24274`、「免配送费」角标 `I25708:176003;25929:24295`、安心配送切图 `I25708:176004;10204:53707`、骑手默认头像 `I25708:176004;10204:53724`、鱼塘图标 `25708:176010`、广告位图片 `I25708:176020;1:19787`、绿卡 logo `25720:188933`、收货地址页签异形 `25720:188911`、甬道商卡与商品卡片里每个 `fill=IMAGE` 的商品图层（从树里按 `fill=IMAGE` 列出）。

- [ ] **Step 5: 写 inventory.md**

1. **模块表**（两帧各一张）：`Figma 模块｜节点 id｜尺寸｜visible｜目标楼层（现有/新建/重做）｜复用的 ui/biz 组件｜取值 → 已有设计变量（ΔE/差值）｜需要登记的组件值（节点 id）｜切图｜备注`。提单页帧：背景、头部、通知条、收货地址模块（页签、距离较远、地址、地址距离提示、收货备注）、甬道商卡、绿卡会员、价格明细模块（逐行）、支付栏、Home Indicator。订单详情帧：Top Navigation、状态栏行、通知条、订单操作、小哥面板、预约时间/收货地址、鱼塘、广告位、商品信息（商品卡片、「还有 N 种商品」、费用列表）。
2. **订单操作组件集**：列出全部变体名与属性（例如「Show 去支付按钮」绑在哪个按钮上），每个变体的按钮组——T11 的 `state` 枚举与 T13 的页面状态以此为准；缺哪个状态照实写。
3. **与现有实现的差异**：复验收重要-2/3 与 §5 第 1–3 条逐条对照（按钮描边/填充/文字色、说明文字色、行高 16、卡片宽度与 9px 页边距、温层标签渐变 `#3F72F2→#265BE1`、`titlePress` 在帧里没有对应控件等）。
4. **T2 复核**：5 个机型节点（两帧尺寸、`19359:27982`、`811:51043`、`539:50734`）的尺寸结论。与 T2 引用的复验收证据不一致时停下汇报（可能要回改 `layout.json` 的描述、Q1 的现状与 T2 README），不自行改设计变量取值。
5. **待确认触发点**：帧里的占位文字（如「请改为线上真实文案」「标题」）与 `visible` 情况、没有设计的状态与去向（交给 T12/T13 登记 Q7、Q9、Q10）。

- [ ] **Step 6: 验证与提交**

`git -C "$WT" diff --cached` 前按 P6 扫描；`grep -rn "figd_" "$EVI/t10-figma"` 为空；单个 JSON 超过 5 MB 就 gzip。P1（本任务只加工具与证据），P6 提交：
`feat: 阶段 4–5 接手 T10——Figma 节点取数命令（令牌只发往 api.figma.com、下载不带令牌、不落盘）；按 D-2 取回提单页与订单详情两帧及相关组件的完整节点、切图与模块清单`

---

### Task 11: 三个订单楼层按节点重做

覆盖：复验收重要-2（372px 写死、缺 9px 页边距）、重要-3（按钮样式与 Figma 相反）、次要-2（取值卫生）、严重-2（订单变量出处、触控例外 reason）、§5 第 1–2 条（「更多」热区、契约 4 处文案、中文枚举）、§1.1 三份 rules.md（按 Figma 改写、恢复草稿）、Q3 的订单部分与 Q6 登记。

**Files:**
- Modify：`packages/blocks/src/order-action-bar/*`、`packages/blocks/src/order-item/*`、`packages/blocks/src/order-item-corridor/*`（契约、实现、示例、rules.md；新增 `assets/` 与需要时的 `layers.ts`）
- Modify：`packages/tokens/src/component/{order-action-bar,order-item,order-item-corridor}.json`
- Create：`packages/blocks/test/browser/order-blocks.test.tsx`
- Modify：`event-payloads.test.tsx`、`touch-targets.test.tsx`、`packages/tokens/test/provenance.test.ts`（加三个组）、`tools/governance/src/seeds-phase5.ts`（新增 `rules.orderBlocksRulesDraft`；按需更新 `rules.touchTargetExceptions`）
- Modify（保持页面可用，T12/T13 再整体重做）：`content/pages/{checkout,order-detail}/page.json`、`content/mocks/{checkout,order-detail}.json`

**Interfaces:**
- Consumes：`$EVI/t10-figma/inventory.md` 与 `trees/`；T4 的载荷表、全变体守卫；T9 的 `PROVENANCE.json`（新切图若进 `content/assets`）。
- Produces（T12/T13 用）：
  - **OrderActionBar**（实例 `25708:176003`，组件 `10204:23480`）：`state` 枚举 = 组件集里的全部状态变体（英文键，映射写在契约注释与 rules.md）；props：`statusTitle: string`、`tip?: string`（地址距离提示）、`compensationLabel?: string`（「超时补偿」+ 问号）、`statusNote?: string`、`totalAmount?: string`（仅在组件集有待支付变体时）、`showAddItems?: boolean`（追加商品胶囊）；事件（无载荷）：`morePress`、`payPress`、`cancelPress`、`reorderPress`、`sharePress`、`urgePress`、`addItemsPress`、`compensationPress`——每个状态只渲染该变体里有的按钮；删除 `buttonPress` 与中文枚举。
  - **OrderItem**（商品信息模块 `25708:176021`，卡片组件 `10204:25180`）：props `items: { id, title, image, options?: string[], unitPrice?: string, paidPrice: string, quantityText: string, tags?: { text: string; tone: 'discount' | 'marketing' | 'neutral' }[], hints?: string[] }[]`、`moreText?: string`（「还有 N 种商品」）、`feeRows?: { label: string; value: string }[]`；事件：`itemPress {id}`、`refundPress {id}`、`addToCartPress {id}`、`morePress`。
  - **OrderItemCorridor**（组件 `4470:134365`，实例 `25720:188929`）：props `title`、`titleTag?: string`（「即时配送」）、`deliveryText`、`items: { id, title, image, temperatureTag?: string }[]`、`totalText: string`（「共 N 件」）、`note?: string`（「含不支持开发票商品」）；事件：`deliveryPress`、`itemPress {id}`、`morePress`；删除 `titlePress`（帧里标题不是控件）。
  - 三个楼层都**不写死宽度**：外层按 P3-R15 在楼层外包 div 上留左右 `space.9`，卡片自适应。

- [ ] **Step 1: 写失败的测试**

`order-blocks.test.tsx`（浏览器）：
- 宽度：三个楼层分别渲染在宽 390 与 375 的容器里，卡片 `getBoundingClientRect()` 左边 = 容器左 + 9、右边 = 容器右 − 9（±0.5）。
- OrderActionBar（取 `inventory.md` 的数值写死在断言里，用例名注明节点 id）：操作按钮 `border: 0.5px solid rgb(204, 204, 204)`、背景透明、文字 `rgb(26, 26, 26)` 14px/16px、高 30px、圆角 ≥ 15px；状态标题 16px/18px/500；说明文字 `rgb(128, 128, 128)`；追加商品胶囊背景是渐变且切图 `naturalWidth > 0`；每个状态变体渲染的按钮文案集合与组件集变体一致（从契约变体读期望值）。
- OrderItem：「申请退款」「加购物车」是同样的描边按钮；图片 75×75、圆角 9px；费用行与「还有 N 种商品」行存在时渲染。
- OrderItemCorridor：温层标签背景渐变含 `rgb(63, 114, 242)` 与 `rgb(38, 91, 225)`；「共 N 件」12px/14px `rgb(128, 128, 128)`；没有标题按钮。
- 载荷表按新事件重写三个楼层的 CASES；触控探针全变体通过（例外按 Q3 重新评估，reason 只写能复核的事实）。

- [ ] **Step 2: 确认失败**：`pnpm --filter @ddmc-ds/blocks exec vitest run --project browser test/browser/order-blocks.test.tsx test/browser/event-payloads.test.tsx test/browser/touch-targets.test.tsx`

- [ ] **Step 3: 实现**

- 按 `inventory.md` 还原结构与取值：能用已有变量的一律用（文字样式：16/18/500 → `type-header-16`，14/16/400 → `type-standard-14`，12/14 → `type-standard-12`，11/14 → `type-standard-11`，10/12 → `type-standard-10`，9/10.37 按 ≤1px 归并到 `type-standard-9`；颜色 `#1A1A1A` → `text.primary`，`#808080` → `text.tertiary`；全圆角 → `radius.full`；9px 圆角 → `radius.9`；「追加商品」胶囊 `#24D74E→#2EBA5A` 与 `gradient.brand`（`#24D64E→#2DBA59`）逐个色标算 ΔE2000，< 2 就用 `gradient.brand` 并写明 ΔE），找不到的按 P3 登记（描述写 `Figma AJikPirZmrpaP59L6Gqhnn <节点 id>` 与原值，不再写「ddds」）。
- 清理旧变量（P3⑤）：`order-item.card-width`、`order-item-corridor.card-width`（372px）、`order-action-bar.secondary-radius`、`order-item.cart-button-radius`（100px）、`order-item.image-radius`、`order-item-corridor.item-radius`（9px）、`order-item-corridor.more-area-width`（「取整到 78」的估算值）、`order-item-corridor.temperature-tag-bg`（与 Figma 不符）、`order-*-text-line-height`（18px 与 Figma 16 不符）等改完没有消费者的，直接删并列清单；`order-item-corridor/index.tsx` 里把 `vars.size['9']` 当圆角的用法改掉。
- 切图：按 T10 导出的 PNG 放进楼层 `assets/`（追加商品切图、免配送费角标），图层位置写 `layers.ts`；商品图作为内容图片进 `content/assets/order/`（按 P3/T9 规则登记 `PROVENANCE.json`，`source` 写 Figma 节点 id）。
- 三份 rules.md 按新实现改写（不是修补旧文）：开头「> 草稿（按 Figma 节点重做后改写，待设计负责人确认——设计负责人 2026-09-30 决定：三份 rules.md 恢复为草稿，按 Figma 重做后再确认）」；视觉源写节点 id；「组件状态」段按 T3 模板写事实；事件表、变体选择、页面绑定建议（P9）、触控热区。
- 两页 page.json 与 mock 的事件名、props 改成新契约（能通过 `pnpm check:pages`；页面结构留给 T12/T13）；新放进 `content/assets/order/` 的商品图必须同时被 mock 引用、标题与 `PROVENANCE.json` 的 `subject` 一致（T9 的 `content-assets.test.ts` 会查）。
- 按 P7 新增 `rules.orderBlocksRulesDraft`（Q6）；若 OrderActionBar/OrderItemCorridor 的触控例外取消或改变，更新 `rules.touchTargetExceptions` 的现状并 seed。
- `CHECKED_GROUPS` 加三个组；按 P5 更新三个楼层全部基准，逐张写原因。

- [ ] **Step 4: 验证与提交**

P1，P6 提交：
`fix: 阶段 4–5 接手 T11——三个订单楼层按 Figma 节点重做：去掉 372px 写死宽度改为 9px 页边距自适应、按钮改描边样式、说明文字与行高按节点、追加商品胶囊与切图、温层标签按节点；按钮拆成按钮级事件、枚举改英文键；清理无出处与估算的组件值；三份 rules.md 按新实现改写并标为草稿`

---

### Task 12: 提单页按帧补齐（25720:188895）

覆盖：复验收重要-4（提单页结构与帧不符）、重要-9（「尽快送达」只弹 toast）、D-2（按帧补齐；做不到的模块写明暂不做与原因）；Q7（提单页部分）、Q10 登记。

**Files:**
- Modify：`packages/blocks/src/templates/secondary/*`（`headerBackdrop`）；Create：`packages/tokens/src/component/secondary-template.json`
- Modify：`packages/ui/src/nav-bar/*`（仅当 T10 显示标题样式与现有 NavBar 不符时：加可选标题档位）
- Modify：`packages/ui/src/notice-bar/*`（新增 Figma `10139:52293` 对应的通知条类型）
- Create：`packages/blocks/src/page-notice/*`（页面通知条楼层，包 ui NoticeBar）、`packages/blocks/src/checkout-member-card/*`、`packages/blocks/src/checkout-price-detail/*`
- Modify（重做）：`packages/blocks/src/checkout-address-delivery/*`、`packages/blocks/src/checkout-pay-bar/*`
- Modify：`content/pages/checkout/page.json`、`content/mocks/checkout.json`、`content/assets/checkout/**`（Figma 导出的商品图）、`content/assets/PROVENANCE.json`
- Create：`packages/page/test/browser/checkout-page.test.tsx`、`packages/blocks/test/browser/checkout-blocks.test.tsx`（新建与重做楼层的计算样式断言）
- Modify（ui 改动的测试）：NoticeBar、NavBar 已有的测试文件（`grep -ln "NoticeBar\|NavBar" packages/ui/test/browser/*.test.tsx` 定位）加新类型/新属性的用例，按 P5 生成新示例的基准
- Modify：`event-payloads.test.tsx`、`provenance.test.ts`、`no-toast-only.test.ts`（删 checkout）、`seeds-phase5.ts`（`rules.orderPagesStatesSource`、`rules.navBarHeightConflict`）

**Interfaces:**
- Consumes：T10 `inventory.md`；T11 的 OrderItemCorridor；T5 的占位浮层与 `source`；T9 的资产规则。
- Produces（T13 用）：`PageNotice` 楼层（props：ui NoticeBar 的数据参数；事件 `closePress`、`actionPress`，都无载荷）；ui NoticeBar 新类型（类型键按 `inventory.md` 里 Figma 组件变体名定的英文键）；SecondaryTemplate `headerBackdrop?: boolean`（渲染 Figma `21814:32819` 的背景：高 `secondary-template.header-backdrop-height`、渐变 `secondary-template.header-backdrop`，随内容滚动、在楼层之下，实现方式与 T8 的 PrimaryTemplate 头图层相同）。

- [ ] **Step 1: 写失败的测试**

`checkout-page.test.tsx`（浏览器，`renderRealPage('checkout')`）：
- 楼层顺序等于帧里的模块顺序：`PageNotice`、`CheckoutAddressDelivery`、`OrderItemCorridor`、`CheckoutMemberCard`、`CheckoutPriceDetail`（content）+ `CheckoutPayBar`（footer）；
- 头部：浅色状态栏、白色返回箭头与白色标题「确认订单」，背后是渐变背景（背景层 `background-image` 含 `rgb(0, 183, 64)`）；
- 点「尽快送达（预计18:30）」→ 打开 `deliveryTime` 占位浮层，浮层里是「占位：选择配送时段…」；点地址 → 打开 `addressSelector`；
- 绿卡会员的勾选是 checkbox，点击后 `aria-checked` 真的切换；余额开关点击后真的切换；
- 「立即支付」→ `navigate order-detail`（导出页显示「将跳转到 order-detail」）；
- 页面里没有只弹 toast 的绑定（`no-toast-only` 删掉 checkout 后自然覆盖）。
新楼层与改动楼层：至少 3 条取自 `inventory.md` 的计算样式断言；载荷表加进 `COVERED_BLOCKS`。

- [ ] **Step 2: 确认失败**：`pnpm --filter @ddmc-ds/page exec vitest run --project browser test/browser/checkout-page.test.tsx`

- [ ] **Step 3: 实现**

- 按 `inventory.md` 的模块表逐个实现：背景（SecondaryTemplate `headerBackdrop` + 两个组件值）；头部（`header: 'immersive'`，标题「确认订单」；Figma 标题 18/22/600 若与 NavBar 现有标题样式不符，给 NavBar 加可选标题档位并按 P3 登记 18/22/600 的组件值，写测试与示例）；通知条（ui NoticeBar 新类型 + PageNotice）；收货地址模块（重做 CheckoutAddressDelivery：页签「送货上门/站点自提」、距离警示、地址与联系人、地址距离提示、收货备注；页签异形用 T10 切图）；甬道商卡（T11）；绿卡会员（新楼层，选择器用 `SelectButtonOption selectionMode="multiple"`）；价格明细（新楼层，逐行按帧：商品金额、配送费、包装费、开通绿卡、活动立减、优惠券、余额开关、合计行；帧里 `visible: false` 的层不还原）；支付栏（重做 CheckoutPayBar：待支付金额、已优惠、`gradient.promo-red` 按钮「立即支付」、Home Indicator 由骨架负责）。复用已有 ui/biz 组件（Tag、Switch、SelectButtonOption、Icon…）优先，都不合适才新写。
- 帧里的占位文字（如「请改为线上真实文案」）不进 mock：对应的可选说明行不传（不编文案），在 rules.md 与 `$EVI/t12-checkout/README.md` 记下是哪几个节点。
- 做不到的模块（附 Figma/源码证据，G10）：在对应 rules.md 与 README 写「暂不做」与原因（D-2 已授权这种处理）。
- page.json：按新结构重写；`source` 保持；状态：只保留能从 Figma 推出来的（帧只有一个默认态 → 删除「未选收货地址」`no-address` 状态），「站点自提」页签没有内容设计 → 页签渲染但不绑定；按 P7 新增 `rules.orderPagesStatesSource`（Q7，先写提单页部分）与 `rules.navBarHeightConflict`（Q10：NavBar 42 vs 帧 44，决定前保持 42，rules.md 与对照表写明 2px 偏差）。
- 绑定按 P9：`deliveryPress` → `openOverlay deliveryTime`；`addressPress` → `openOverlay addressSelector`；`itemPress` → `navigate product-detail`；`morePress`（共 N 件）→ `navigate 提单商品清单`；绿卡勾选、余额开关 → `set` 页面变量；`payPress` → `navigate order-detail`；返回 → `navigate cart`；其余没有去向的控件不绑定。
- mock：文案取帧；商品图用 T10 导出图放 `content/assets/checkout/`，`PROVENANCE.json` 写 Figma 节点 id 与商品名。
- 新楼层按 P4 登记；`CHECKED_GROUPS` 加新组；P5 生成并逐张检查基准；`no-toast-only.test.ts` 删 checkout。

- [ ] **Step 4: 验证与提交**

P1（g8 checkout ≤ 2253 KB），P6 提交：
`feat: 阶段 4–5 接手 T12——提单页按 Figma 帧 25720:188895 补齐：渐变页头、通知条、带页签的收货地址模块、甬道商卡、绿卡会员、价格明细、支付栏；配送时段与地址打开占位浮层，勾选与余额开关是真状态；删除没有设计来源的「未选地址」状态并登记待确认`

---

### Task 13: 订单详情页按帧补齐（25708:175995）

覆盖：复验收重要-4（订单详情结构与帧不符）、重要-9（「更多」与按钮组只弹 toast）、§5 第 3 条（「已送达」显示「催单」、「待支付」时间轴与预计送达时间不一致）、D-2；Q7（订单详情部分）、Q8、Q9 登记；P9 收口（`no-toast-only` 名单清空）。

**Files:**
- Modify：`packages/ui/src/nav-bar/*`（右侧客服图标，按 `inventory.md` 的 Top Navigation `25708:176036`）、`packages/ui/src/notice-bar/*`（Figma `10079:54927` 类型：带「去开启」按钮）
- Create：`packages/blocks/src/order-status-header/*`、`packages/blocks/src/order-rider-panel/*`、`packages/blocks/src/order-info-rows/*`、`packages/blocks/src/order-reward-entry/*`、`packages/blocks/src/ad-slot/*`
- Modify：`content/pages/order-detail/page.json`、`content/mocks/order-detail.json`、`content/assets/order/**`、`content/assets/PROVENANCE.json`
- Modify：`packages/blocks/src/order-timeline/rules.md`（无页面使用）
- Create：`packages/page/test/browser/order-detail-page.test.tsx`、`packages/blocks/test/browser/order-detail-blocks.test.tsx`（五个新楼层的计算样式断言）
- Modify（ui 改动的测试）：NavBar（右侧客服图标）与 NoticeBar（带按钮的新类型）已有测试文件加用例，按 P5 生成新示例的基准
- Modify：`event-payloads.test.tsx`、`provenance.test.ts`、`no-toast-only.test.ts`（删 order-detail，名单清空后删常量与分支）、`seeds-phase5.ts`（`component.orderTimelineOrphan`、`rules.epidemicContent`，补全 `rules.orderPagesStatesSource`）

**Interfaces:**
- Consumes：T10 `inventory.md`（尤其订单操作组件集的变体）；T11 的 OrderActionBar、OrderItem；T12 的 PageNotice、NoticeBar 新类型。
- Produces：订单详情页新结构；页面状态 = 默认（配送中）+ 组件集里存在的其它状态变体；`no-toast-only.test.ts` 不再有名单。

- [ ] **Step 1: 写失败的测试**

`order-detail-page.test.tsx`（浏览器，`renderRealPage('order-detail')`，状态用 `renderRealPage('order-detail', '<状态名>')`）：
- 楼层顺序等于帧：`OrderStatusHeader`、`PageNotice`、`OrderActionBar`、`OrderRiderPanel`、`OrderInfoRows`、`OrderRewardEntry`、`AdSlot`、`OrderItem`；页面里没有 `OrderTimeline`、`PriceEstimate`、`Faq`；
- 默认态：状态「配送中」；操作栏按钮组等于组件集「配送中」变体；mock 里的时间自洽（下单时间早于预计送达，断言用 mock 里的两个时间字符串比较）；
- 对每个存在的其它状态变体：`setState` 后操作栏按钮组等于该变体；任何状态下「催单」只在配送中出现；待支付类状态下小哥面板不可见（`visible` 变量）——这两条逻辑推导写进 `rules.orderPagesStatesSource`；
- 「详细信息」→ `orderTracking` 占位浮层；「在线联系」「拨打电话」→ `riderContact` 占位浮层；「更多」若没有设计去向 → 不绑定（渲染为不可交互文字，没有 `button` 角色）；
- 新楼层至少 3 条取自 `inventory.md` 的计算样式断言；全部加进载荷表。

- [ ] **Step 2: 确认失败**：`pnpm --filter @ddmc-ds/page exec vitest run --project browser test/browser/order-detail-page.test.tsx`

- [ ] **Step 3: 实现**

- 按 `inventory.md` 模块表实现：Top Navigation（SecondaryTemplate standard，标题用页面标题「订单详情」——帧里「标题」是占位文字；右侧客服图标按帧，NavBar 扩展带测试与示例）；状态栏行（新楼层 OrderStatusHeader：「配送中」20/24/500 → `type-header-20`，「详细信息 >」）；通知条（PageNotice + NoticeBar 新类型，「去开启」按钮渐变与 `gradient.brand` 算 ΔE）；订单操作（T11）；小哥面板（新楼层：安心配送切图、防疫说明、骑手头像与名字、在线联系（带数字角标用 ui Badge）与拨打电话、检测标签行——Q9 决定前按帧 1:1，防疫相关做成可选 props）；预约时间/收货地址（新楼层 OrderInfoRows，静态）；鱼塘（新楼层 OrderRewardEntry，切图 + 两段文字 + 箭头）；广告位（新楼层 AdSlot，帧里的默认图）；商品信息（T11 的 OrderItem，带「还有 N 种商品」与费用行）。
- 状态：按 `inventory.md` 的组件集变体建页面状态（只换操作栏变体与文案、按变量隐藏明显矛盾的模块）；组件集里没有的状态（例如「已送达」若不存在）从 page.json 删除；逐条写进 `rules.orderPagesStatesSource`（Q7）。这同时解决 §5 第 3 条：不会再出现「已送达」配「催单」；时间轴已随帧移除，mock 时间统一改为自洽的值。
- 绑定按 P9：返回 → `navigate profile`；详细信息 → `openOverlay orderTracking`；联系骑手两个入口 → `openOverlay riderContact`；「立即支付」（若有待支付变体）→ `setState` 到配送中；「再来一单」→ `navigate cart`；「加购物车」→ `increment` 页面变量 + toast；`itemPress` → `navigate product-detail`；「更多」「催单」「分享」「申请退款」「追加商品」「客服」「鱼塘」「广告位」等没有设计去向的不绑定。
- OrderTimeline：页面不再使用，楼层保留（Q8 决定前的做法），rules.md 加「无设计来源（阶段 5 自创），当前没有页面使用，待设计负责人决定（治理项 component.orderTimelineOrphan）」；按 P7 登记 `component.orderTimelineOrphan`、`rules.epidemicContent`，补全 `rules.orderPagesStatesSource`。
- `no-toast-only.test.ts` 删掉 order-detail；名单已空 → 删掉 `NOT_YET_FIXED` 常量与名单分支，测试变为「所有页面都没有只弹 toast 的绑定」。
- 新楼层按 P4 登记；`CHECKED_GROUPS` 加新组；P5 生成并逐张检查基准；商品图等按 `PROVENANCE.json` 登记。

- [ ] **Step 4: 验证与提交**

P1（g8 order-detail ≤ 2253 KB；g10 阶段 5 列出 Q3–Q10 对应的全部待确认项），P6 提交：
`feat: 阶段 4–5 接手 T13——订单详情页按 Figma 帧 25708:175995 补齐：状态行、通知条、订单操作、小哥面板、预约时间与收货地址、鱼塘、广告位、商品信息；页面状态只保留组件集里有的变体（不再有已送达配催单），没有设计去向的按钮不接线；自创的时间轴不再使用并登记待确认；页面绑定全部去掉只弹 toast 的写法`

---

### Task 14: 对照表逐行重做

覆盖：评审 C2 第 3 条与完成标准（「对照表的每一行都能按 ddds 文件:行复核」）、复验收严重-2（阶段 5 各节行号指向无关代码、数值不符、每节 1–4 行）、§3 C2 列出的错行；D-7 的屏宽说明。

**Files:**
- Modify（整篇重写）：`docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md`
- Create：`$EVI/scripts/verify-table.mjs`、`$EVI/t14-table/{verify.txt,manual-check.md,README.md}`
- Modify：各组件/楼层 `rules.md` 里与新表矛盾的对照行（例如 `soul-recipe`、`category-view`、`cart-*`、`profile-*` 的表格）

**Interfaces:**
- Consumes：T7–T13 的最终实现；T10 的 Figma 树。
- Produces：对照表（后续评审与 T16 引用）；`verify-table.mjs`（T16 复跑）。

- [ ] **Step 1: 定格式并写校验脚本**

每一行固定六列：`| 属性 | 出处 | 出处原文取值 | 实现（设计变量 / 组件） | 解析值 | 结论 |`。`出处` 写 `ddds:src/…/文件.tsx:行` 或 `figma:<节点 id>`；`出处原文取值` 照抄源码或 Figma 树里的原文（如 `color: '#C0C0C0'`、`font=14/16/400`）；`实现` 写设计变量路径（多个用 `、` 分隔）或组件名；`结论` 为「一致」或「偏差：<原因与处理>」。
`verify-table.mjs`：逐行解析；ddds 行打开 `~/App/ddds/<路径>`，检查「出处原文取值」里的每个值（十六进制颜色忽略大小写，数字按词匹配）出现在第 行−1 … 行+1 之间；figma 行在 `$EVI/t10-figma/trees/` 里找到该节点那一行并检查取值出现在该行；`实现` 列的设计变量路径在 `packages/tokens/dist/tokens.json` 里解析，结果与「解析值」一致；解析不了格式的行列入 `manual-check.md` 由人逐行核对并写结论。输出 `PASS/FAIL <节>#<行> 原因`。

- [ ] **Step 2: 重写表格**

覆盖：10 个 biz（SearchBar、IconGrid、TodayFrenzy、DingdongFeatures、ProductInfoList、ProductCard、IngredientBadge、MemberBadge、ModuleTitle、DividerTitle）、阶段 4 的 12 个楼层（HomeHeader、HomeBanner、HomeIconGrid、HomeTodayFrenzy、HomeFeatures、ProductWaterfall、ReviewArea、Faq、QualityTraceability、SoulRecipe、IngredientNutrition、RichTextDetail）、阶段 5 的 11 个楼层（CategoryHeader、CategoryView、CartHeader、CartItemGroup、CartSettleBar、ProfileHeader、ProfileOrderBelt、ProfileServiceGrid、CheckoutAddressDelivery、CheckoutPayBar、OrderTimeline）与 PrimaryTemplate，以及接手新增/重做的楼层与 ui 改动（ProfileAdRow、ProfileBenefitBar（若建）、PageNotice、CheckoutMemberCard、CheckoutPriceDetail、OrderStatusHeader、OrderRiderPanel、OrderInfoRows、OrderRewardEntry、AdSlot、OrderActionBar、OrderItem、OrderItemCorridor、NoticeBar 新类型、NavBar 新属性）。**每个组件至少 5 行**，优先覆盖颜色、字号/行高/字重、间距、尺寸、圆角、描边、图片与图标。复验收点名的错行必须改对：SoulRecipe 卡片 306/230/18（`灵魂菜谱/index.tsx:45` 附近按实际行号）、CategoryView 侧栏 `#FAFAFA`（`分类页.tsx:368`）与标条 w3 h24（`:389`）、今日疯抢划线价出处 `今日疯抢.tsx:160`（不是 `:133`）、黑金卡两行改为 `无出处（治理项 component.profileMemberStatesWithoutSource）`、全选行按 T7 的真实行为写。表头加说明：「ddds 组件示例多按 375 宽实现（ddds DESIGN.md:129 的画布为 390），本仓库自设计负责人 2026-09-30 决定（D-7）起参考机型为 390×844；与屏宽有关的行（整宽元素、百分比布局）按 390 核对并在结论里注明，数值类取值不受影响」。

- [ ] **Step 3: 跑校验、同步 rules.md**

Run: `node "$EVI/scripts/verify-table.mjs" > "$EVI/t14-table/verify.txt"`
Expected：FAIL 为 0；`manual-check.md` 每一行都有人工结论。然后把各 `rules.md` 里与新表矛盾的对照行改成与表一致（或改为「见对照表 §x」）。

- [ ] **Step 4: 提交**

P1，P6 提交：`docs: 阶段 4–5 接手 T14——ddds/Figma 逐项对照表整篇重做（每个组件至少 5 行，逐行可按文件:行或节点复核，校验脚本 0 失败），同步各 rules.md 的对照行`

---

### Task 15: C1 真实生成（需要 DeepSeek 密钥）

覆盖：评审 C1 完成标准后半段（「用 3 条不在关键词表里的描述生成页面：结构要符合描述，`pnpm check:pages` 要通过，报告里附上实际命令输出」）；D-1。前置条件 2。

**Files:**
- Create：`$EVI/t15-llm/{precheck.txt,gen-1.log,gen-2.log,gen-3.log,check-pages.log,review.md,README.md}`

**Interfaces:**
- Consumes：T6 的 `loadLlmEnv`、`OFFLINE_KEYWORDS`、`pnpm page:generate`。

- [ ] **Step 1: 检查配置是否齐（只输出有/没有）**

Run: `cd "$WT" && pnpm --filter @ddmc-ds/page exec tsx -e "import('./src/ai/env.ts').then(({loadLlmEnv})=>{const e=loadLlmEnv(process.cwd()+'/../..');console.log('DEEPSEEK_API_KEY:',e.DEEPSEEK_API_KEY?'有':'没有','DEEPSEEK_MODEL:',e.DEEPSEEK_MODEL?'有':'没有')})" > "$EVI/t15-llm/precheck.txt"`
有任何一项「没有」：停下，向主会话汇报「T15 需要设计负责人提供 DEEPSEEK_API_KEY 与 DEEPSEEK_MODEL（工作树根目录 .env.local 或环境变量）」，T15 标为阻塞。

- [ ] **Step 2: ⚠️ 真实生成（本计划唯一会调用大模型的一步）**

三条描述（都不含 `OFFLINE_KEYWORDS` 里的任何词——评审举的「会员积分商城」含「会员」，会命中关键词表，所以换成「积分商城」）：
1. `生成一个订单详情页，展示配送状态、骑手信息和订单商品清单`
2. `生成一个搜索结果页：顶部是搜索框，下面按销量排列的双列商品流`
3. `生成一个积分商城页：顶部显示积分余额和签到按钮，下面是可兑换的商品列表`

```bash
cd "$WT"
SC="$SCRATCH/t15-content"; rm -rf "$SC"; cp -R "$WT/content" "$SC"
pnpm page:generate "生成一个订单详情页，展示配送状态、骑手信息和订单商品清单" --output ai-demo-1 --dir "$SC" --write > "$EVI/t15-llm/gen-1.log" 2>&1; echo "exit=$?" >> "$EVI/t15-llm/gen-1.log"
pnpm page:generate "生成一个搜索结果页：顶部是搜索框，下面按销量排列的双列商品流" --output ai-demo-2 --dir "$SC" --write > "$EVI/t15-llm/gen-2.log" 2>&1; echo "exit=$?" >> "$EVI/t15-llm/gen-2.log"
pnpm page:generate "生成一个积分商城页：顶部显示积分余额和签到按钮，下面是可兑换的商品列表" --output ai-demo-3 --dir "$SC" --write > "$EVI/t15-llm/gen-3.log" 2>&1; echo "exit=$?" >> "$EVI/t15-llm/gen-3.log"
pnpm check:pages --root "$SC" > "$EVI/t15-llm/check-pages.log" 2>&1; echo "exit=$?" >> "$EVI/t15-llm/check-pages.log"
for i in 1 2 3; do cp "$SC/pages/ai-demo-$i/page.json" "$EVI/t15-llm/ai-demo-$i.page.json"; done
rm -rf "$SC"
```

（`--dir` 是 `packages/page/scripts/generate-page.ts:66-67` 已有的参数，`--root` 是 `packages/page/scripts/check-pages.ts:28-36` 已有的参数；生成结果只写进 scratchpad 里的副本，不进仓库的 `content/`。）

Expected：三份日志都有「[大模型] 第 N/3 轮：deepseek:<模型名>」与「[生成成功]」，exit=0；`check-pages.log` exit=0。

- [ ] **Step 3: 人工核对与记录**

`review.md`：每条描述一张表——生成的楼层清单、是否符合描述（逐项说明）、用了几轮、校验错误如何被回传修正；不符合描述的如实写。`grep -rnE 'sk-[A-Za-z0-9]{20,}' "$EVI/t15-llm"` 必须为空。

- [ ] **Step 4: 提交**：P1 的 g12 与 P6，提交 `docs: 阶段 4–5 接手 T15——DeepSeek（D-1）下 3 条非关键词描述的真实生成与校验输出归档（评审 C1 完成标准）`

---

### Task 16: 终验——干净检出全门禁、逐页点击记录、验收记录、STATUS 提案

覆盖：复验收严重-1（干净检出、原始输出、提交号）、评审 C4 完成标准（7 个导出页逐一点一遍并附操作记录）、C5（组件清单与状态、截图数量、决定汇总、待确认项、README/路线图）、复验收 §7 第 11 步与 §8、评审 §8 复验收清单。

**Files:**
- Create：`$EVI/scripts/click-through.mjs`、`$EVI/scripts/check-record.mjs`、`$EVI/t16-final/{gates/*.log,commit.txt,click-through.txt,shots/*.png,status-proposal.md,README.md}`
- Create：`docs/superpowers/reports/<完成当天日期，date +%F>-phase4-5-takeover-acceptance.md`
- Modify：`README.md`（状态行与数字）、`docs/superpowers/roadmap.md`（阶段 4、5 行）
- Modify（仅在设计负责人同意后）：`docs/handoff/STATUS.md`

**Interfaces:**
- Consumes：全部任务。
- Produces：最终验收记录；STATUS 提案。

- [ ] **Step 1: 收口检查（不通过就回到对应任务修）**

`grep -n "NOT_YET_FIXED" packages/page/test/no-toast-only.test.ts` 为空；`git diff --name-only fc29499..HEAD -- packages/tokens/src/component` 涉及的组名都在 `CHECKED_GROUPS` 里；`node "$EVI/scripts/verify-table.mjs"` 0 失败；`pnpm governance check --phase 5` 列出的待确认项与本计划「待设计负责人决定」一一对应（Q2 只在成立时出现）；T15 是完成还是阻塞写清楚。

- [ ] **Step 2: 逐页点击脚本**

`click-through.mjs`（用 `apps/export` 自带的 playwright，`createRequire` 从 `$WT/apps/export/package.json` 解析，参考复验收证据 `scripts/ra-click.mjs`）：`pnpm export` 后以 390×844 断网打开 `dist-html/*.html`（`page.route(/^https?:\/\//, r => r.abort())`）；对每页的每个可交互元素（`button, [role=button], [role=checkbox], [role=tab], [role=switch], a[href]`）点击前后记录：可访问名称、`aria-checked/selected/pressed`、页面变量驱动的关键文字（合计、数量、角标）、是否打开浮层（浮层标题与占位说明）、toast 文案；每次点击后重新加载页面避免串扰。每个控件归类为「状态变化 / 打开浮层 / 跳转提示（将跳转到…） / 不可交互」；出现「只有 toast、没有别的变化」或「可聚焦却没有任何变化」即视为失败并打印。对每页的每个状态（`#state=<名>`）截图存 `shots/`。另外记录：外部请求数、坏图数、页面错误数（都必须为 0）、键盘 Tab 焦点是否都有可见焦点环。

- [ ] **Step 3: 干净检出全门禁**

按 P2 取 HEAD，按 P1 跑 g0–g12，日志存 `$EVI/t16-final/gates/`，提交号写 `commit.txt`；在同一个检出里跑 `click-through.mjs`，输出存 `click-through.txt`，失败项为 0（有失败就回到对应任务修，然后重跑 Step 3）。

- [ ] **Step 4: 写最终验收记录**

`docs/superpowers/reports/<日期>-phase4-5-takeover-acceptance.md`，所有数字从 Step 3 的日志复制并注明提交号：
1. 结论与范围（本计划、复验收、评审）；
2. 门禁表（g0–g12：命令、exit、关键数字；g3 按包列「文件 / 用例 / 失败」；g8 七页体积；g10 各阶段摘要；g11 覆盖率）；
3. 逐条对照：复验收 §3 的 C1–C5、I1–I6、M1–M8，§4 的严重/重要/次要，§5 第 1–5 条，§1.1 各决定——每条写「状态｜修复提交｜测试文件:用例名」；
4. 组件清单与状态（交接 §5.7）：ui、biz、blocks 全部契约名与 `status`（从 `dist-manifest/*.json` 生成），本次新增/重做的单列；
5. 截图基准数量（`git ls-files '*-chromium-darwin.png'` 按包计数）与本次变化汇总（引用各任务 `baselines.md`）；
6. 决定汇总：设计负责人决定 D-1…D-7（引用 `governance/decisions/phase-5.json`）；执行方**没有**代为决定的事项；按 P3⑤ 直接删除的变量清单；
7. 待确认项（`pnpm governance check --phase 1..5` 的阶段 5 部分，逐条附本计划 Q 编号与建议）；
8. 与 Figma/ddds 的已知偏差（T12/T13 的「暂不做」、NavBar 42/44 等）；
9. 逐页点击记录摘要（引用 `click-through.txt`）；
10. 未完成项（例如 T15 因缺密钥阻塞）与代价。
同时把 `README.md` 状态行与数字（测试数、设计变量数、导出体积、楼层数）按 Step 3 日志更新；路线图阶段 4、5 行改为「接手修复完成（<日期>），待设计负责人验收：见 `reports/<日期>-phase4-5-takeover-acceptance.md`」。

- [ ] **Step 5: 准备 STATUS 提案（不改 STATUS）**

`$EVI/t16-final/status-proposal.md` 写出拟替换的机器可读区全文：`STATUS: READY`（T15 阻塞时改为保持 `BLOCKED` 并写原因「等待 DeepSeek 密钥做 C1 真实生成」）、`HANDOFF_READY: false`、`OWNER: Claude Code`、`UPDATED_AT`、`PHASE4`/`PHASE5`（「接手修复完成，待设计负责人验收」）、`HEAD_AT_UPDATE: <commit.txt 的提交号>`、新增 `TAKEOVER_DOC: docs/superpowers/reports/<日期>-phase4-5-takeover-acceptance.md`，以及拟加的进展记录全文。

- [ ] **Step 6: 记录与日志一致性检查**

`check-record.mjs`：读最终记录的门禁表（各包用例数、失败数、七页体积、覆盖率、治理检查摘要）与 `$EVI/t16-final/gates/*.log`，逐项比对；任何不一致输出差异并以非 0 退出。Run: `node "$EVI/scripts/check-record.mjs"`，Expected：exit 0。

- [ ] **Step 7: 提交，然后停下等设计负责人**

P6 提交：`docs: 阶段 4–5 接手 T16——干净检出全门禁与逐页点击记录归档（<提交号>），写最终验收记录，README 与路线图更新；STATUS 变更提案待设计负责人批准`
然后向主会话汇报：验收记录路径、提案路径、待确认项清单，请设计负责人决定。**只有设计负责人在对话里明确同意后**，才把提案应用到 `docs/handoff/STATUS.md` 并提交（`docs(handoff): 经设计负责人同意，阶段 4–5 接手修复 STATUS 置 READY`）。`COMPLETED` 不在本计划的任何步骤里——只有设计负责人另行指示才改。

---

## 问题覆盖对照

| 来源 | 条目 | 任务 |
|---|---|---|
| 复验收 §4 | 严重-1 门禁不绿、数字不实 | T1、T16 |
| | 严重-2 出处不实 | T4（触控 reason）、T8（出处测试）、T9（黑金卡）、T11（订单变量）、T14（对照表） |
| | 重要-1 划线价回归 | T8 |
| | 重要-2 372px 与 9px 页边距 | T11 |
| | 重要-3 按钮样式与节点相反 | T11 |
| | 重要-4 两页结构与帧不符、来源标注 | T5（source）、T10、T12、T13 |
| | 重要-5 预算（D-5 接受） | T1（统一 2.2 MB）、T3（入账） |
| | 重要-6 治理摘要漂移 | T1（seed + 守卫）、P3④ |
| | 重要-7 覆盖率原因（D-4 接受） | T1（记录）、T3（入账） |
| | 重要-8 首页状态栏 | T8 |
| | 重要-9 toast 冒充成功 | T4（守卫）、T7、T12、T13 |
| | 次要-1 占位浮层借 Faq（D-6） | T5 |
| | 次要-2 组件值取值卫生 | T11 |
| | 次要-3 记录与规则文件陈旧 | T1、T3 |
| | 次要-4 大模型自动探测（D-1） | T6 |
| | 次要-5 守卫只看第一个变体、biz 无推导守卫 | T4 |
| | 次要-6 勾选单选语义 | T7 |
| 复验收 §3 | C1 | T6（上下文、DeepSeek）、T15（真实生成） |
| | C2 | T8、T9、T14 |
| | C3 | T7（购物车图文）、T9（资产、我的页、图文守卫） |
| | C4 | T4、T7、T12、T13、T16（逐页点击记录） |
| | C5 | T1、T3、T16 |
| | I3 | T1（漂移、覆盖率原因）、T3（P3-R9 残留） |
| | I4 | T5、T7（分类滚动）、T12、T13 |
| | I5 | T1（路线图）、T3（antdWrappers）、T5（占位标注） |
| | I6 | T4 |
| | M7 | T4 |
| 复验收 §5 / 跟进计划 F7 | 第 1 条「更多」热区 | T4、T11 |
| | 第 2 条契约文案与中文枚举 | T11 |
| | 第 3 条已送达显示催单、待支付时间不一致 | T13 |
| | 第 4 条 11 张失败截图与忽略规则 | T1 |
| | 第 5 条 26 个组件状态段、三份订单 rules.md | T3、T11 |
| §1.1 与追加决定 | D-1 / D-2 / D-3 / D-4 / D-5 / D-6 / D-7 | T6+T15 / T10–T13 / T3+P7 / T1+T3 / T1+T3 / T3+T5 / T2+T3 |
| | 并行分支删除 | 不在范围（主会话另行处理） |
| 评审 §8 复验收清单 | 7 条 | T16 |
