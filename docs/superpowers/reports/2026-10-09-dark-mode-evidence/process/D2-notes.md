# D2 派发补充说明（主会话）

需求来源：计划 `docs/superpowers/plans/2026-10-09-dark-mode.md`（Spec、Global Constraints、D2、Review Focus）。本文件补现状与裁定。

## 现状（D1 已完成）
- 语义颜色 51 个都有暗色取值（`packages/tokens/src/semantic/color.dark.json`）；暗色原始色已补（含 `neutral.25 #F9F9F9`、`neutral.675 #515151`、`neutral.850 #1F1F1F`、`neutral.950 #0C0C0C` 等，按设计稿原值登记）。构建产出 `[data-theme="dark"]` 与跟随系统两个覆盖块。治理阶段 6 有 `tokens.darkPalette`、`tokens.darkDerived` 两条待确认。D1 报告：`docs/superpowers/reports/2026-10-09-dark-mode-evidence/D1/README.md`。
- D1 报告指出：现有组件值都直接引用原始色或写死颜色，没有一个跟着语义颜色变深——暗色主要靠本任务。

## 裁定
1. **优先改成引用语义颜色**：组件值若浅色取值与某个语义颜色的浅色取值相同（或本来就是那个语义角色——例如卡片底、主要文字、分割线），把浅色取值改成引用该语义颜色（浅色解析值必须不变，测试逐条比对），暗色自然跟随，不必单独写 dark。
2. **不能引用语义颜色的**（品牌彩色、浅色彩底、角标、渐变、阴影、半透明遮罩等）：按对照表与规则给暗色取值写进 `<组件>.dark.json`；对照表外的到成对夜间设计稿里找（Figma `J8ggVhfJYKHceGctw21hOo`，可用 API，令牌在工作树根 `.env.local`），出处写夜间帧节点并加进已核对节点清单；都找不到的进 `tokens.darkDerived`（经 CLI 更新阶段 6 种子），不编造。
3. 彩色主色（绿、红、橙、蓝、黄、棕、金）夜间不变（整屏 16% 蒙层统一压暗，D3 实现）；渐变若由主色组成同样不变，除非夜间设计稿另有（例如「dark 主色渐变」样式）。
4. 范围是全部组件值文件（不只 107 条字面颜色：引用原始色的颜色类组件值同样要过一遍）；守卫测试：每个颜色类组件值要么引用语义颜色、要么有 dark 取值、要么在 `tokens.darkDerived` 清单里、要么明确标为「夜间不变」（写在一个清单里，有理由）。
5. 浅色产物与 286 张浅色截图基准不变；覆盖率 1810/1819、例外 41 不变（引用改写可能影响普查归属——跑 `pnpm tokens:coverage` 核对每个取值的归属不变）。
6. 不写 STATUS；不碰组件实现（实现在 D3/D4）。

## 工作方式与报告
- 只在工作树 `/Users/liujiayuan/App/ddmc-ds/.claude/worktrees/dark-mode` 工作；绝不改动或在 `/Users/liujiayuan/App/ddmc-ds` 里运行任何命令。Figma 令牌只经环境变量使用，绝不打印。
- 不派子代理；先 RED；断言增删改写进报告；不放宽；治理只经 CLI；零写死数值；现行内容不出现「ddds」；中文提交、无署名；只 add 具体路径；不 stash；不 amend；arm64 原生 shell，不用 `timeout`，不 `playwright install`；失败截图自己删。
- 报告写进 `docs/superpowers/reports/2026-10-09-dark-mode-evidence/D2/README.md`（逐条表：组件值、浅色、处理方式〔改引用语义/新增 dark/夜间不变/待确认〕、暗色取值、出处）。回复只给：状态、提交列表、一行摘要（各处理方式条数、新增 Figma 节点数）、疑虑。
