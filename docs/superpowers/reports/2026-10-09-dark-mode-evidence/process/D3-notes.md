# D3 派发补充说明（主会话）

需求来源：计划 `docs/superpowers/plans/2026-10-09-dark-mode.md`（Spec、Global Constraints、D3、Review Focus）。本文件补现状与裁定。

## 现状（D1、D2 已完成）
- 设计变量层：语义颜色 51 个与颜色类组件值 197 个都有夜间处理；构建产出 `[data-theme="dark"]`、跟随系统 `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) }`、`[data-theme="light"]`（嵌套显式浅色）三块；嵌套优先级有浏览器测试。报告：`docs/superpowers/reports/2026-10-09-dark-mode-evidence/D1/README.md`、`D2/README.md`。
- 导出首页离 2253 KB 预算只剩约 27 KB——本任务新增的变量与样式要量字节。

## 裁定
1. **主题入口**：组件不需要 React 上下文；`PageView`（`packages/page`）接受可选 `theme?: 'light' | 'dark'`（不传 = 跟随系统，不写属性），写到页面根节点的 `data-theme`。页面配置（page.json）不新增主题字段。导出页面与文档站的接线在 D5。
2. **16% 黑蒙层**：登记语义变量（例如 `color.overlay.night-dim`：浅色模式下透明或不渲染、暗色 `rgba(0,0,0,0.16)`——出处 Figma `J8ggVhfJYKHceGctw21hOo` 各夜间帧「全局遮罩」，例如 `7256:27807`）；PrimaryTemplate、SecondaryTemplate、SheetTemplate（及其它整屏骨架）在最上层渲染一个 `pointer-events: none`、`aria-hidden` 的覆盖层，覆盖状态栏到 Home Indicator；浅色下不渲染（或透明且不影响截图——优先不渲染，用 CSS 让它只在暗色下 `display:block`，避免需要 JS 读系统主题）。SheetTemplate 的蒙层与其自身遮罩的层叠顺序按设计稿核对。
3. **背景图 60% 黑**：登记语义变量（`color.overlay.image-dim` 暗色 `rgba(0,0,0,0.6)`、浅色透明）；用图片当背景的地方（PrimaryTemplate `heroImage`、SecondaryTemplate `headerBackdrop`、会员卡底图、广告位底图等——自己列全，写进报告）叠这一层。内容图片（商品图）不叠（设计稿「背景图」才叠）——按夜间稿核对一两处写明。
4. **StatusBar、HomeIndicator**：暗色下用浅色字/条。现有 `theme` 参数是「页面主动指定」；本任务让「不指定」时跟随主题（CSS 变量驱动，不读 JS）；HomeHeader 等强制浅色状态栏的保持原样。
5. **Icon**：单色图标走 `currentColor`；写死颜色的多色图标列清单，有夜间设计的换（同一 Figma 文件里找），没有的保留并进 `tokens.darkDerived` 说明。
6. 浅色外观逐像素不变（286 张基准）；暗色下的新行为用浏览器测试钉住：蒙层存在、不挡点击（`elementFromPoint` 命中下面的按钮）、不进无障碍树、浅色下不存在；背景图遮罩；状态栏与 Home Indicator 颜色。
7. 不碰文档站与导出（D5）；不生成暗色截图基准（D4）。

## 工作方式与报告
- 只在工作树 `/Users/liujiayuan/App/ddmc-ds/.claude/worktrees/dark-mode` 工作；绝不改动或在 `/Users/liujiayuan/App/ddmc-ds` 里运行任何命令。Figma 令牌只经环境变量使用，绝不打印。
- 不派子代理；先 RED；断言增删改写进报告；不放宽；治理只经 CLI；零写死数值；现行内容不出现「ddds」；中文提交、无署名；只 add 具体路径；不 stash；不 amend；arm64 原生 shell，不用 `timeout`，不 `playwright install`；失败截图自己删。
- 报告写进 `docs/superpowers/reports/2026-10-09-dark-mode-evidence/D3/README.md`。回复只给：状态、提交列表、一行测试摘要（含导出每页字节变化）、疑虑。
