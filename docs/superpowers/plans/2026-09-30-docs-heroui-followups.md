# 文档站 HeroUI 版式重做 · 跟进计划（设计负责人 2026-09-30 的决定）

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task.

**Goal:** 落实设计负责人对验收记录 §7 待确认项与 §8 遗留问题的决定，以及两条补充要求（文档站图标对齐 HeroUI；段落文案排版不拥挤）。

**Architecture:** 在分支 `docs/heroui-followups`（工作树 `.claude/worktrees/docs-heroui-followups`，起点 main `d98a757`）上按任务逐个实现、逐个评审，最后整体评审，再按设计负责人确认合并到 main 并推送 origin。

**Spec:** `docs/superpowers/specs/2026-09-29-docs-heroui-shell-design.md`（方案）；上一轮验收记录 `docs/superpowers/reports/2026-09-29-docs-heroui-shell-acceptance.md`（§4.2 已知差异、§7 待确认项、§8 遗留问题）。

## Global Constraints

沿用上一轮计划 `docs/superpowers/plans/2026-09-29-docs-heroui-shell.md` 的 Global Constraints（第 17–61 行），只改工作位置：

- **工作位置**：工作树 `/Users/liujiayuan/App/ddmc-ds/.claude/worktrees/docs-heroui-followups`，分支 `docs/heroui-followups`。所有命令在工作树根目录运行（命令前加 `cd` 到工作树，或用 `pnpm -C`、`git -C`）。**绝不在 `/Users/liujiayuan/App/ddmc-ds`（main 的检出，同时是 Antigravity 的工作区）里改文件、切分支、跑构建或测试。**
- **来源约束（DS-3）**：不引入 HeroUI 自己的代码、组件库、Logo、品牌素材。第三方开源资源（例如 HeroUI 也在用的开源图标集、语法高亮库）可以用，但要核对许可证并在提交说明里写明来源与许可证。
- **零写死数值**：`apps/*/src` 不写字面颜色、带单位长度等；新数值登记为 `packages/tokens/src/app/docs.json` 的 `docs.*`（中文 label、写明出处的 `$description`、`provisional: true`），改完 `pnpm tokens:build` 并提交 dist。新的原始色（D2）按设计变量仓库的规矩登记（见 `packages/tokens` 的 README 与交接文档 §5）。
- **图标**：上一轮 Global Constraints 里「图标一律经 `<Icon>`／`ShellIcon`」一条由本计划 R1 取代——文档站外壳与页面的图标用 lucide-react（ISC）与 @gravity-ui/icons（MIT），只装在 `apps/docs`，F2 起 `ShellIcon` 已删除；设计系统组件（`packages/*`）的图标仍走 ui 的 `<Icon>`。
- **首屏**：`apps/docs/test/build-lazy.test.ts` 的 `ENTRY_BUDGET_BYTES = 600_000` 不改；常驻文件守卫 `apps/docs/test/shell-imports.test.ts` 保持通过。
- **提交**：中文提交信息，不带署名行；只 `git add` 具体路径；不用 `git stash`；不改写已有提交。
- **环境**：arm64 原生 shell，不用 `timeout`，不 `playwright install`；构建与测试不要同时跑；浏览器测试失败生成的 `__screenshots__/…-1.png` 自己删掉。

## 设计负责人的决定（2026-09-30）

| 编号 | 决定 |
|---|---|
| D1 | 浅色底色层次对齐 HeroUI（浅灰页底、白色选中项与搜索框），分隔线深浅（T7）一起定；导航项悬停浅底随之补上 |
| D2 | 新登记原始灰 #737373，未选中导航文字用它（对齐 HeroUI） |
| D3 | 做：本页目录点击写入地址栏、标题带锚点链接、标题 id 稳定（含 L39：指南锚点、指南站内链接走路由） |
| D4 | 链接保持品牌绿（不改） |
| D5 | 搜索命中样式保留（不改） |
| D6 | 做代码语法高亮 |
| D7 | 手机顶部栏暂不做 |
| D8 | 三份订单楼层 rules.md 草稿已确认；起草时发现的 3 个代码问题由 Claude 修 |
| D9 | main 上 11 张失败截图由 Claude 删除并加忽略规则 |
| D10 | 楼层用法例子让页面正文里的用法优先于浮层 |
| D11 | 26 个草稿组件缺的「组件状态」一节由 Claude 补 |
| D12 | 修复波复验收由 Claude 做（单独进行，结果入库见 F8） |
| D13 | 更新验收记录 |
| L5、L10、L38 | 修；§8 其余遗留问题不修 |
| 补充 | 文档站图标对齐 HeroUI；段落文案行距或字号优化，现在显得拥挤 |

## 代为决定（执行前）

- **R1 图标**：先实测 heroui.com 文档站用的图标集。若是第三方开源图标集，就在文档站（仅 `apps/docs`）引入同一套，核对许可证；若是 HeroUI 自有图标，按 DS-3 改用风格最接近的开源图标集。主题切换改成与 HeroUI 一样的图标分段控件（方案 §14 实测：容器内边距 4、胶囊形，选项 26×26、内边距 6），每个选项保留中文可访问名称。
- **R2 语法高亮**：优先用 HeroUI 同样的 Shiki（细粒度引入：只带用到的语言与 JavaScript 正则引擎），配色走 CSS 变量主题并映射到新登记的 `docs.color.code-*` 设计变量（浅色、深色各一套）；只在组件页与指南的按需 chunk 里加载。若 Shiki 的按需 chunk gzip 后超过 200 KB，改用 Prism 同样按需加载，并在报告里给出两者体积。
- **R3 排版**（设计负责人 2026-09-30 追加决定，取代原 R3「正文 16/28」）：「正文改为 14 号字，其他字号相应降级」→「仅针对中文部分」→「对，就按这个做，字号值取整」。即：**只缩小汉字与全角标点**，各层级按 14/16 同比缩小后取整——h1 28→25、h2 24→21、h3 20→18、正文/卡片标题/品牌 16→14、搜索框 18→16、导航/标签/表格/表头 14→12、本页目录 13→11、小按钮 12→11、角标 10→9；**英文、数字、代码块保持原字号**（代码块等宽字体不参与）；行高保持现值（缩小后的汉字行距更松，正文 14/24），只把非整数行高取整（本页目录 18.5714→19）。实现：每个层级（与字重）一个只覆盖汉字与全角标点的 `@font-face` 别名（`unicode-range`；`src: local(...)` 列系统中文字体；`size-adjust` = 中文字号 ÷ 原字号），排在该层级字体列表最前面；`@font-face` 里不能用 CSS 变量，所以由设计变量在构建期生成。中文字号登记为 `docs.*` 设计变量（中文 label、`$description` 写明出处为设计负责人 2026-09-30 的决定、`provisional: true`）。改前改后在 1440 浅色下截图对比，交给设计负责人看。
- **R4 D2 的命名**：在现有灰阶里按取值插入（例如在 #808080 与更深一档之间），名字与登记方式照 `packages/tokens` 的规矩；不做 Figma 回写（记为待办）。

## 任务

### F1：浅色底色层次、导航灰度对齐 HeroUI（D1、D2、T7、导航悬停浅底）+ L5 + L10

- 用 Playwright 在 1440×900 实测 heroui.com 文档站浅色（必要时深色）：页面底、侧栏选中项、侧栏悬停、搜索框、代码块、表头、小标签、分隔线、未选中导航文字的颜色。
- 调整 `docs.color.*` 的浅色取值（只用叮咚原始色；D2 新登记 #737373），代码块等需要第三种灰时登记新的 `docs.color.*`。深色只在与 HeroUI 同样不一致时一起改，并在报告里说明。
- 导航项加悬停浅底（D1 决定之后才加）。
- L5：设计变量页里 ui `Pressable` 做的复制、展开、演示按钮给手形光标。
- L10：抽屉打开时锁住底下页面的滚动，关闭后恢复。
- 测试：关键颜色的计算值断言（浅色、深色），悬停浅底，手形光标，抽屉打开时页面不能滚动。

### F2：文档站图标对齐 HeroUI（补充要求）

- 按 R1 选定图标集；替换文档站外壳与页面上的图标（搜索、菜单、关闭、复制、已复制、外链、展开/收起、本页目录标题等），尺寸照 HeroUI 实测。
- 主题切换改为图标分段控件（浅色/深色/跟随系统三个图标），可访问名称与现有测试断言保持一致。
- 首屏预算内；图标只打包用到的。
- 测试：主题切换的可访问名称与切换行为不变；图标都渲染出来。

### F3：中文字号降一级（补充要求，按 R3）

- 按 R3 给各层级文字加「只缩小汉字」的字体别名；英文、数字、代码字号不变；行高除本页目录取整外不变。
- 共用设计变量 `font.family.base` 不改（组件预览与导出页面也用它）；只改文档站 `docs.text.*` 的字体列表。
- 前后对比截图（组件页使用规则、指南、首页导语、设计变量页表格，1440 浅色）交给设计负责人。
- 测试：各层级里汉字的实际字宽等于中文字号（例如正文两个汉字宽 28±0.5）、同一元素里拉丁字母宽度与改前一致、计算后的 `font-size` 不变；深色同样成立。
### F4：锚点（D3 + L39）

- 本页目录点击用路由把 hash 写进地址栏（`replace`），不触发整页跳转。
- 二、三级标题带 `#` 锚点链接（悬停显示，键盘可达，可访问名称清楚）。
- 标题 id 稳定：MDX 指南在构建期按标题文字生成 slug（重名加序号）；设计变量页、组件页已有 id 的保持；补 id 不再依赖本页目录是否显示（1280 以下同样有 id）。
- 指南里的站内链接走路由，不整页刷新。
- 测试：点目录后地址栏带 hash、刷新后停在原处；1280 以下 `#slug` 深链接能跳；指南站内链接不整页刷新。

### F5：代码语法高亮（D6）

- 按 R2 实现；`CodeBlock` 与指南里的围栏代码都高亮；复制出的代码不含高亮标记。
- 配色登记为 `docs.color.code-*`（浅色、深色），对比度达标。
- 只在按需 chunk 里加载，首屏不变。
- 测试：tsx、json 代码块出现高亮分段；深色下颜色随主题变；复制内容不变。

### F6：楼层用法正文优先（D10）+ 指南 .md（L38）

- `scripts/block-usage-plugin.ts`：同一个楼层有多处用法时，页面正文里的用法优先于浮层里的（Faq 的例子应回到页面正文里的真实用法）。
- 指南：`remark-gfm` 设 `singleTilde: false`；`.md` 指南会丢原始 HTML 这一点写进注释与指南写作说明（或接入安全的原始 HTML 支持，二选一，说明理由）。
- 测试：Faq 的用法来自正文；「3~5 天」不被当成删除线。

### F7：main 的代码与内容修复（D8、D9、D11）

- D8 草稿确认：三份订单楼层 rules.md 去掉「草稿，待确认」的说明，改为已由设计负责人确认（2026-09-30）。
- D8 代码问题：OrderActionBar「更多」按钮点击区达到 44×44；契约里 4 处与实现不符的文案改对（以实现与 Figma 记录为准，拿不准时对齐实现并在报告里说明）；订单页「已送达」状态不再显示「催单」（按 Figma 与修复波记录找到设计意图；契约里没有合适状态时，报告里说明做法）。补对应测试（点击区尺寸、各状态的按钮组）。
- D9：删除 main 上跟踪的 11 张 `__screenshots__/**/*-1.png` 失败截图，`.gitignore` 加规则忽略这类文件（不能误伤 `*-chromium-darwin.png` 基准图）。
- D11：26 个草稿组件（业务组件 4 个、楼层与骨架 22 个）的 rules.md 补「组件状态」一节：照现有「## 组件状态：draft」小节的写法，写明为什么是草稿、转为稳定需要什么；只写仓库里能核实的事实。
- 全部关卡：`pnpm -r run test`、`pnpm -r run typecheck`、`pnpm lint:tokens`、`pnpm check:pages`、`pnpm manifest`、`pnpm docs:build`。

### F8：验收记录、README 与复验收报告（D13、D12）

- 更新 `docs/superpowers/reports/2026-09-29-docs-heroui-shell-acceptance.md`：合并到 main（`d98a757`）并推送 origin；三份 rules.md 草稿已确认；README 修正；§7 各项改为设计负责人的决定与落实情况；§8 删去本轮修掉的；新增本轮提交与关卡数字。
- 复验收报告入库：`docs/superpowers/reports/2026-09-30-phase4-5-reacceptance.md`（内容来自 D12 的复验收）。
- README 的文档站一节按本轮改动更新（图标、主题切换、语法高亮、锚点）。
