# D6 派发补充说明（主会话）

需求来源：计划 `docs/superpowers/plans/2026-10-09-dark-mode.md`（D6、Review Focus）。本文件补现状与裁定。

## 现状（D1–D5 已完成）
- 证据与报告：`docs/superpowers/reports/2026-10-09-dark-mode-evidence/D1..D5/`；各任务评审在 `.superpowers/sdd/dark-mode/review-D*.md`（git 忽略——验收记录要引用的话，复制精简后入库到证据目录 `process/`，复制前扫描没有密钥）。
- 待设计负责人认可：治理阶段 6 的 `tokens.darkPalette`、`tokens.darkDerived`（约 41 条推不出与反向证据），以及主会话问过、设计负责人尚未答复的三项：会员文字夜间对比度（2.28:1 / 3.99:1）、分割线 `#2D2D2D` vs 夜间稿 `#515151`、金色描边 `#735520` vs `#7B5A1F`；另有半屏面板夜间稿 60%/`#2D2D2D`、背景图压暗 54–80%、分类页「氛围图屏蔽暗黑」、两张切图（免配送费子卡底图、翻牌卡）需夜间版。

## 要做的
1. 指南 `docs/guides/dark-mode.md`（文档站「指南」可见，按现有指南格式与 slug 规则）：怎么开启（`data-theme`、跟随系统、嵌套优先级）、整屏蒙层与背景图压暗、页面配置与导出查看器的主题切换、写新组件的规则（只用语义颜色或带夜间取值的组件值；不要假设白底；示例不写十六进制颜色；切图用 TintedImg/遮罩着色）、截图基准的深浅两套、待确认清单在哪里看。
2. 验收记录 `docs/superpowers/reports/<完成当天日期>-dark-mode-acceptance.md`：结论、范围、各任务提交与评审结论、门禁（干净检出上跑 P1 全套：install、tokens:build、typecheck、manifest、全部测试、lint:tokens、check:pages、export 7 页字节、docs:build 首屏、governance 0..6、覆盖率；日志进证据目录 `final/`，`commit.txt` 写核对的提交）、截图基准数量（浅色 286、暗色 286、页面暗色 7）、导出与总览图片字节、待设计负责人认可清单（逐条：内容、当前做法、证据位置）。
3. README（根与 `apps/docs/README.md`、`packages/tokens/README.md`）补暗黑模式一节。
4. 不改 `docs/handoff/STATUS.md`。

## 约束
- 只在工作树 `/Users/liujiayuan/App/ddmc-ds/.claude/worktrees/dark-mode` 工作；绝不在 `/Users/liujiayuan/App/ddmc-ds` 里运行任何命令。
- 不派子代理；中文提交、无署名；只 add 具体路径；不 stash；不 amend；现行内容不出现「ddds」；失败截图自己删。
- 回复只给：状态、提交列表、门禁一行摘要、验收记录路径、疑虑。
