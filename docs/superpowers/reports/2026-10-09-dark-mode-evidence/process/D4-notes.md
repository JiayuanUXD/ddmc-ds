# D4 派发补充说明（主会话）

需求来源：计划 `docs/superpowers/plans/2026-10-09-dark-mode.md`（Spec、Global Constraints、D4、Review Focus）。本文件补现状与裁定。

## 现状（D1–D3 已完成）
- 设计变量：语义颜色 51、颜色类组件值 197 都有夜间处理（待确认 39 条在治理阶段 6 `tokens.darkDerived`）。运行时：`PageView`/`DeviceProvider` 的 `theme`、骨架统一 16% 蒙层、背景图 60% 压暗、横条跟随主题。报告：`docs/superpowers/reports/2026-10-09-dark-mode-evidence/D1..D3/README.md`。
- 导出首页离预算约 26 KB——新增资源要量字节。

## 必做（主会话裁定）
1. **暗色截图基准**：ui、biz、blocks、骨架的每个示例变体在 `data-theme="dark"` 下截图，新增 `*-dark-chromium-darwin.png`（现有浅色基准一张不变）。用和浅色同一套测试结构（同一视口 390×844、同一取景），截图背景是暗色页面底。
2. **逐张看图**：每张暗色截图打开看，找「浅色残留块」「看不清的字/图标」「白底假设」，修组件或补组件值（按 D2 的规则：对照表与规则 → 夜间稿 → 待确认），修完再截。已知要修：
   - 底部导航（TabBar）的图片切图图标在夜间看不见（D3 评审定为本任务必做）：用 CSS mask（图标图片当遮罩、颜色走设计变量）或同等不增大导出体积的办法；夜间颜色按夜间稿（Figma `J8ggVhfJYKHceGctw21hOo`，令牌在工作树根 `.env.local`）。
   - 键盘（Keyboard）字母键上的字夜间 1.27:1：字母键底跟随卡片底变深、字没变——改成引用语义文字色或按夜间稿取值。
   - `coupon-card.member-accent` 拆成两个变量（面额文字、按钮文字），夜间按夜间稿 `#FFF4CB`、`#77553A`（D2 报告）。
   - D2 报告 §10.9 列的 3 处明显浅色块。
3. **对照夜间稿核对重点组件**：商卡（Figma `7256:27710` 的夜间实例与同页夜间帧）、标签、checkbox、按钮、分割线、购物车商品行、提单页模块、我的页会员卡、底部导航、标题栏、半屏面板——每个至少 3 条暗色计算样式断言，用例名写 Figma 夜间节点。
4. **先做 D3 评审遗留**（`.superpowers/sdd/dark-mode/review-D3.md` Minor 1–5）：①「压暗层在文字之下」断言改成能失败的（用叠放顺序或 elementFromPoint 证明）；②半屏面板遮罩夜间稿 60% 写回 `color.overlay.mask` 说明与治理项（取值仍按待确认处理，不擅改）；③`tokens.darkPalette` 摘要计数更正；④主题写法一致性测试改双向；⑤二级页渐变页头压暗后与页面底的硬边——按夜间稿处理或记录。
5. 产出 `docs/superpowers/reports/2026-10-09-dark-mode-evidence/D4/dark-review.md`：每个组件的暗色截图路径、与夜间稿是否一致、偏差与处理（修了／待确认／按规则）。

## 约束
- 浅色外观与 286 张浅色截图基准不变；覆盖率 1810/1819、例外 41 不变；治理只经 CLI；推不出的不编造。
- 只在工作树 `/Users/liujiayuan/App/ddmc-ds/.claude/worktrees/dark-mode` 工作；**绝不在 `/Users/liujiayuan/App/ddmc-ds` 里运行任何命令，包括只读的 git status**（前几个任务都违反过一次）。
- 不派子代理；先 RED；断言增删改写进报告；不放宽；零写死数值；现行内容不出现「ddds」；中文提交、无署名；只 add 具体路径；不 stash；不 amend；arm64 原生 shell，不用 `timeout`，不 `playwright install`；失败截图（`*-1.png`）自己删，不要删基准。
- 工作量大，可分批提交（基础组件、业务组件、楼层、骨架）；每批截图都要看过。
- 报告写进 `docs/superpowers/reports/2026-10-09-dark-mode-evidence/D4/README.md`。回复只给：状态、提交列表、一行摘要（暗色基准张数、修复的组件数、新增待确认数、导出字节变化）、疑虑。
