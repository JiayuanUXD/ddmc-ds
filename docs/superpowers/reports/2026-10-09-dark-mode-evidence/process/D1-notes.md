# D1 派发补充说明（主会话）

需求来源：计划 `docs/superpowers/plans/2026-10-09-dark-mode.md`（Spec、Global Constraints、D1、Review Focus）。本文件只补现状与裁定。

## 现状
- 构建（`packages/tokens/scripts/build.ts`）已支持 `<名>.dark.json` 模式文件并产出 `[data-theme="dark"]` 覆盖块；文档站外壳的 `docs.dark.json` 在用（站点三态切换写 `<html data-theme>`）。语义颜色在 `packages/tokens/src/semantic/color.light.json`（51 个）。
- Figma 对照表的抽取：`docs/superpowers/reports/2026-10-09-dark-mode-evidence/figma/color-spec-rows.txt`（计划 Spec 一节已整理成表）。需要节点细节时可用 Figma API 读 `J8ggVhfJYKHceGctw21hOo`（令牌在工作树根 `.env.local`——若没有，从仓库根 `/Users/liujiayuan/App/ddmc-ds/.env.local` 只读取 `FIGMA_TOKEN` 一行到工作树 `.env.local`，权限 600，绝不打印）。

## 裁定
1. **跟随系统 vs 文档站外壳**：组件/语义层的暗色覆盖块产出两份：`[data-theme="dark"]` 与 `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) }`。文档站外壳自己的 `docs.*` 暗色只认 `data-theme`。注意：文档站主页面 `<html>` 带 `data-theme`，组件暗色块会作用到文档站主页面上直接渲染的组件（若有）——D1 只负责产物与测试，文档站侧的行为在 D5 处理；本任务里加一条测试钉住「`data-theme="light"` 时系统深色不生效」。
2. **原始色命名**：照 `packages/tokens/README.md` 与已有原始色规则（例如 neutral 阶梯按取值插入，新色系按色相登记）。ΔE2000 < 2 时复用已有原始色并写明 ΔE。
3. **对照表外的语义颜色**：逐个判断，推不出的不编，`color.dark.json` 里先给最接近规则的取值并在 `tokens.darkDerived` 列出推导理由——设计负责人确认前标 `provisional: true`。
4. **治理新阶段 6**：先看 `tools/governance` 是否支持新增阶段（seeds-phaseN、CLI `--phase 6`、漂移守卫、`AUTHORIZED_IDS` 等）；需要改工具就先写测试再改，阶段 0–5 的检查与守卫行为不变。
5. 浅色产物：`tokens.css` 的 `:root` 块、figma 回写文件的浅色部分与改动前一致（时间戳除外）；286 张浅色截图基准不变（本任务不改组件，应自然成立——跑一次相关浏览器测试确认）。

## 工作方式与报告
- 只在工作树 `/Users/liujiayuan/App/ddmc-ds/.claude/worktrees/dark-mode` 工作；绝不改动或在 `/Users/liujiayuan/App/ddmc-ds`（main 检出）里运行任何命令（读 `.env.local` 那一行除外，只读）。
- 不派子代理；先 RED；断言增删改写进报告；不放宽；治理只经 CLI；零写死数值；现行内容不出现「ddds」；中文提交、无署名；只 add 具体路径；不 stash；不 amend；arm64 原生 shell，不用 `timeout`，不 `playwright install`；失败截图自己删。
- 报告写进 `docs/superpowers/reports/2026-10-09-dark-mode-evidence/D1/README.md`（子代理写不了 `.superpowers/`）。回复只给：状态、提交列表、一行测试摘要（新增原始色数、语义颜色暗色覆盖数、推导项数）、疑虑。
