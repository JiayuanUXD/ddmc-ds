# 重建路线与进度（主会话维护）

> 授权：设计负责人 2026-09-24「本阶段完成后，授权你自行决策，继续完成剩余阶段的所有任务」。主会话在授权范围内做决定，每个决定写明理由与代价，并汇总在各阶段的总结里，便于集中推翻。（2026-09-30 设计负责人决定 D-3：这份代为决策授权不再延续；此后需要决定的事项只登记待确认项，见 `reports/2026-09-30-phase4-5-reacceptance.md` §1.1。）

## 阶段状态

| 阶段 | 方案 | 计划 | 执行台账（git 忽略） | 状态 |
|---|---|---|---|---|
| 0 普查与规范 | 总体方案 §9 | `plans/2026-09-24-phase0-census.md` | `.superpowers/sdd/2026-09-24-phase0-census/progress.md` | 代码任务 1–12、最终评审与修复完成（198 个测试）；2 处遗留问题并入阶段 1 Task 2；Task 13–14 待令牌 |
| 1 商详纵向切片 | `specs/2026-09-25-phase1-pdp-slice-design.md` | `plans/2026-09-25-phase1-pdp-slice.md` | （已完成，台账已清理） | **完成**（2026-09-26）：12 个任务 + 最终评审（opus）+ 5 条修复跑道；1338 个测试；商详单文件导出 666 KB；验收记录 `reports/2026-09-25-phase1-acceptance.md`（含决定汇总）；设计变量仍为暂定 |
| 2 设计变量全量 | `specs/2026-09-26-phase2-tokens-design.md` | `plans/2026-09-26-phase2-tokens.md` | （已完成，台账已清理） | **完成**（2026-09-27）：8 个任务 + 最终评审（opus）+ 最终修复轮（5 条跑道）；代理普查覆盖率 99.7%（不计阶段 2 新登记组件值约 95%，分层明细见验收记录）；验收记录 `reports/2026-09-26-phase2-acceptance.md`（含决定汇总）；设计变量仍为暂定，待 REST 普查复核 |
| 3 基础组件 | `specs/2026-09-27-phase3-ui-components-design.md` | `plans/2026-09-27-phase3-ui-components.md` | （已完成，台账已清理；证据归档 `reports/2026-09-28-phase3-evidence/`） | **完成**（2026-09-28）：15 个任务 + 最终评审（opus）+ 修复波（Track A–F）+ 统一复审；ui 层 35 个契约（21 stable / 14 draft）；跨组件 API 约定 `packages/ui/CONVENTIONS.md`；4004 个测试；截图基准 206 张；商详导出 661 KB；验收记录 `reports/2026-09-28-phase3-acceptance.md`（含决定汇总 P3-R1…P3-R26，收尾见 §11） |
| 4 业务组件与楼层 | 总体方案 §9 | 任务 1–11 闭环执行 | （已完成，台账已清理） | **接手修复完成（2026-10-08），待设计负责人验收**：见 `reports/2026-10-08-phase4-5-takeover-acceptance.md`。此前复验收不通过（2026-09-30）→ Claude Code 接手：修复波记录（含勘误）`reports/2026-09-29-phase4-5-fix-wave.md`；复验收报告 `reports/2026-09-30-phase4-5-reacceptance.md`；接手计划 `plans/2026-09-30-phase4-5-takeover.md` |
| 5 页面与 AI 生成 | `specs/2026-09-29-phase5-pages-ai-design.md` | `plans/2026-09-29-phase5-pages-ai.md` | （已完成，台账已清理） | **接手修复完成（2026-10-08），待设计负责人验收**：见 `reports/2026-10-08-phase4-5-takeover-acceptance.md`。此前复验收不通过（2026-09-30）→ Claude Code 接手：修复波记录（含勘误）`reports/2026-09-29-phase4-5-fix-wave.md`；复验收报告 `reports/2026-09-30-phase4-5-reacceptance.md`；接手计划 `plans/2026-09-30-phase4-5-takeover.md` |

## 等待设计负责人的事项

1. **Figma 令牌**：写入 `~/App/ddmc-ds/.env.local`（一行 `FIGMA_TOKEN=…`，需 Dev/Full 席位）。之前误写进 `.env.example` 的令牌已被清除且曾经过子代理上下文，建议作废重新生成。阻塞：阶段 0 Task 13（真实普查）。
   - 替代方案（令牌暂时无法提供时）：在 Figma 桌面端打开 DDMC 设计文件并停留在该标签页。本机的 Figma 桌面 MCP（127.0.0.1:3845）已确认在运行，但只在活动标签页是设计文件时可用；可用后主会话可以改走「设计上下文」方式做近似普查（需要补一个适配器，精度低于 REST 接口）。
2. **阶段 0 评审决定**（Task 14）：候选阶梯、候选组件、取舍规则、豁免清单、命名规范。其中取舍规则（`rules.snap`）与写死数值检查豁免清单（`rules.lintExemptions`）已在阶段 2 依据代理普查代为决定（`governance/decisions/phase-0.json`）；候选阶梯已在阶段 2 依据代理普查代为决定（`governance/decisions/phase-2.json` 的 `scale.*`）；命名规范 v1（`conventions.naming`）仍待设计负责人；候选组件清单留给阶段 3。真实 REST 普查到位后如结论不一致，按治理流程重新提请确认。
3. **Figma 回写插件验证**（阶段 1 起）：只能在 Figma 桌面端操作。回写文件已改为标准嵌套 DTCG：`packages/tokens/dist/figma/{primitive,semantic,component}.json`（复合类型在 `composite.json`），操作步骤见 `docs/guides/figma-writeback.md`，对应待确认项 `rules.figmaWriteback`。
4. **阶段 1 待确认项**（`governance/pending/phase-1.json`，`pnpm governance check --phase 1`）：回写插件验证、暂定设计变量的复核、命名规范修订。
5. **阶段 1 决定汇总**：`docs/superpowers/reports/2026-09-25-phase1-acceptance.md` 末尾，逐条可推翻。
6. **阶段 2 待确认项**（`governance/pending/phase-2.json`，`pnpm governance check --phase 2`）：例外清单确认、弃用流程确认、模式结构确认、`tokens:compare-figma` 的实际核对、`color.yellow.50` 推算色的核对，以及 5 条被 final-fix Track B–D2 重跑代理普查后自动重新提请确认的候选阶梯（`scale.color`/`scale.radius`/`scale.size.strokeWeight`/`scale.spacing`/`scale.textStyles`，例行副作用，非新问题）。另有 19 条「主会话（代为决定）」的决定待追认或推翻（原为 20 条；`exception.insufficient-attribution-evidence` 已在接手 T3 修复轮 1 按设计负责人授权追认，见第 13 条）（`pnpm governance resolve <id> --status accepted|rejected|modified [--by 设计负责人]`，用法与 `check` 输出的三种分类见验收记录 §6.1）。
7. **阶段 2 决定汇总**：`docs/superpowers/reports/2026-09-26-phase2-acceptance.md` 中「阶段 2 决定汇总」一节（已按 final-fix E 替换为 `phase2-decisions-zh-v2.md` 的内容），逐条可推翻。
8. **阶段 3 待确认项**（`governance/pending/phase-3.json`，`pnpm governance check --phase 3`）：候选组件识别（代理普查未产生候选，本阶段按 53 屏使用频次排序代替）、契约 v2 迁移确认、antd-mobile 封装组件名单与退出条件、组件 `status` 标注规则、8 个非 Figma 图标库的衍生图标族（是否回写 Figma）、三处视觉归一化裁决（P3-R8 标题栏角标、P3-R13 促销栏标签尺寸、P3-R14 ΔE 合并）是否推翻。另有阶段 2 的 5 条候选阶梯（`scale.color`/`scale.radius`/`scale.size.strokeWeight`/`scale.spacing`/`scale.textStyles`）已在阶段 3 用最新普查数据重新代为决定，仍待追认。
9. **阶段 3 决定汇总**：`docs/superpowers/reports/2026-09-28-phase3-acceptance.md` 「决定汇总」一节（逐字引用 P3-R1…P3-R23 与已停放事项），逐条可推翻。
10. **阶段 4 决定汇总**：`docs/superpowers/reports/2026-09-29-phase4-acceptance.md` 「核心裁决汇总」一节（P4-R1 至 P4-R5），逐条可推翻。
11. **阶段 5 决定汇总**：`docs/superpowers/reports/2026-09-29-phase5-acceptance.md` 「核心裁决与设计决策汇总」一节（P5-R1 至 P5-R4），逐条可推翻。
12. **文档站 HeroUI 版式重做**（分支 `docs/heroui-shell`）：验收记录 `docs/superpowers/reports/2026-09-29-docs-heroui-shell-acceptance.md` 的 §7「待确认项」（含 main 缺失的覆盖率页源文件）与 §5「决定汇总」，逐条可推翻；合并时机与步骤见同一记录 §6.2。
13. **阶段 4–5 接手**：设计负责人 2026-09-30 的决定 D-1…D-7 已用 CLI 入账（`governance/decisions/phase-5.json`，`decidedBy` 为「设计负责人」）。接手计划「待设计负责人决定」各项，设计负责人同日授权「按推荐方案执行，无需拍板」：状态栏机型（Q1）、14 个楼层的触控例外（Q3）、黑金卡等无来源会员态（Q4）已按推荐项入账（`decidedBy` 为「Claude Code（设计负责人授权）」，`note` 写所取的选项）；P3-R9 残留（Q5，`rules.p3r9Residual`）：原推荐做法 A 会让覆盖率由 99.5% 降到 99.4%、与 D-4 冲突，T3 没有执行；主会话随后依据同一授权裁定取 A′，接手 T3 修复轮 1 用 CLI 入账——阶段 2 的 `exception.insufficient-attribution-evidence` 整条例外（4 个取值）仍为 accepted，只把决定人改标为授权值，note 写明 `#FFFFFF@0.5` 已由 `product-card.out-of-stock-mask` 变量化、CLI 改不了取值清单所以清单仍含该值（见下方阶段 3 遗留表「未闭环」），覆盖率仍为 99.5%；接手后续任务追加的项（Q6–Q10）同样入账。逐项的选项与建议见 `plans/2026-09-30-phase4-5-takeover.md`「待设计负责人决定」。
14. **阶段 4–5 接手的待认可清单与后续事项**：见 `reports/2026-10-08-phase4-5-takeover-acceptance.md` §8（保留的偏差与 T16 改动的交互，逐条附证据）与 §10。其中首页单文件导出 2212 KB，离 2253 KB 预算（D-5）只剩 41 KB——下一次往首页加图会让 `apps/export/test/export.test.ts` 的预算断言失败，届时要么按用途压图，要么请设计负责人重新决定预算。

## 执行约定

- 阶段 4–5 的后续工作由 Claude Code 接手（设计负责人 2026-09-30 决定，Antigravity 停手）；交接文档（`docs/handoff/2026-09-28-antigravity-handoff.md`，状态文件 `docs/handoff/STATUS.md`）的绑定规则同样约束 Claude Code。
- 阶段 0–3 由 Claude Code 子代理驱动；实现与审查默认 sonnet，最终评审与修复升级用 opus，不用 haiku（设计负责人额度要求）。阶段 4 起曾由 Antigravity 全自主闭环执行，2026-09-30 起改由 Claude Code 接手（见上一条）。
- 不用 `/usr/local/bin/timeout` 包装命令（x86_64，导致 Rosetta 与原生绑定错误）。
- 阶段 1 在阶段 0 的真实普查完成前使用旧仓库取值作为「暂定」设计变量，阶段 2 用普查结果统一复核。

## 阶段 1 遗留到后续阶段的事项（最终评审裁定）

| 阶段 | 事项 |
|---|---|
| 2 | **以下 9 项均已完成**（final-fix E 核对，2026-09-27）：字族 CSS 变量命名统一（Task 4a 需求 5，`build.ts` 的 `cssVarFor`，`--font-base`/`--font-price` 统一）；文字样式补字间距（`letterSpacing`，见阶段 2 决定汇总）；`values` 导出绕过原始值检查、加白名单规则（`TL_VALUES` 规则 + `exemptions.json` 的白名单）；文档站/查看器变量移到独立的 `app` 级别（Task 4a 需求 1，`docs.*`/`viewer.*`）；清单读取代码合并为一个带校验的入口（`@ddmc-ds/tokens/manifest`）；原始值渐变的角度输出（`build.ts` 的 `gradientAngleByPath`，`dist/figma/composite.json` 的 `$extensions["com.ddmc"].angle`）；Figma 回写树的路径前缀冲突检查（Task 4 需求 7，`build.ts:780` 起，有测试覆盖）；字体测试的断言加强（价格字体测试改用「探针字体」验证 `@font-face`）；文档站按路由懒加载（Task 7，见阶段 2 验收记录 §1.7）。 |
| 3（阻塞于阶段 0 REST 普查，重新明确推迟，final-fix E） | 卡片圆角改用 Squircle——阻塞：需要阶段 0 的真实 REST 普查测出 `cornerSmoothing`（圆角平滑度）字段后才能定参数；代理普查的两个离线来源（Figma 设计上下文文本、旧仓库源码）都不带这个字段，只有 Figma REST 接口才提供（见 `census/proxy/README.md`「限制」）。阶段 2 未做，不是遗漏，是明确等待 Figma 令牌到位、跑一次 `pnpm census run` 之后再排期到阶段 3。 |
| 3 | 半屏面板关闭按钮的触控面积；角标数字格式重复实现（随徽标组件统一）；列表行（Cell）的交互结构问题；`knownComponentNames` 两处推导合并；契约 `status` 如实标注；契约里的 `className`/回调参数的去留；事件载荷 schema、类型化 `emit`、状态带中文名；未知 Tailwind 类名检查（TL_UNKNOWN）；清单扫描改为契约声明源码目录；未被使用的组件（Cell、TitleTag、Squircle）与促销栏手写标签（扩展 Tag） |
| 4/5 | **部分已在阶段 4 解决**：骨架级事件与动作（标题栏搜索/分享/购物车、二级页 NavBar）、楼层条件显隐已在阶段 4 落地并有完整测试覆盖；按楼层类型生成的编辑器补全 schema、单文件导出支持多页面已落地；一级页 Tab 栏联动与剩余原型页面留待阶段 5 |
| 文档站（`specs/2026-09-29-docs-heroui-shell-design.md`） | **已完成**（2026-09-30，分支 `docs/heroui-shell`，尚未合并到 main；验收记录 `reports/2026-09-29-docs-heroui-shell-acceptance.md`）：阶段 1 方案 §7.2 留到后续阶段的右侧本页目录、搜索、深浅色，连同指南栏目、页面总览，随外壳和组件部分按 HeroUI 版式重做一起补齐。「覆盖率」栏目仍归修复波（Task 5.5）：路由已在 main 上，但页面源文件没有提交（被根目录 `.gitignore` 的 `coverage/` 忽略），合并前要由修复波补交，见验收记录 §7 第 1 条 |

## 阶段 2 遗留到后续阶段的事项（最终评审与修复轮裁定）

| 阶段 | 事项 |
|---|---|
| 3 | 覆盖率：组件值在间距/圆角/透明度/渐变类别也按 `componentMap` 归属，替代例外 `exception.component-scoped-values-outside-category-matching`；补全 `componentMap`，替代例外 `exception.insufficient-attribution-evidence`；预先登记的组件值改用结构化的「计划组件」元数据（现在从说明文字里解析阶段），组件契约定稿时按弃用流程改名 |
| 3 | 代码重复：三处颜色解析、文档站复制的覆盖率类型与普查目录选择、ddds 适配器未复用 token-lint 的扫描器 |
| 3 | 文档站 693 KB 的图标共享包（按需加载或子集） |
| REST 普查到位后 | 重跑普查与覆盖率；清理只在代理普查里出现的例外键（覆盖率对「已接受但普查里已不存在」的例外给出提示）；`#FAFAFC` 归并到卡片白是否抹掉层次需设计负责人确认；平滑度普查后决定卡片圆角是否改用 Squircle |
| 回写 Figma 时 | `tokens:compare-figma` 支持斜杠写法的别名、`Primitives` 等集合名、DTCG 2025 的对象取值、多模式子树；字族回写给 Figma 时只写字族名（Figma 不能绑定 CSS 字体栈） |

## 阶段 3 遗留到后续阶段的事项（验收记录 `reports/2026-09-28-phase3-acceptance.md` 裁定）

| 阶段 | 事项 |
|---|---|
| 5 | 弹窗（Dialog）补 iOS 感知的滚动锁定——**已在修复波落地**（`packages/ui/src/dialog/Dialog.tsx:150-176`，有测试） |
| 3 末 / 待 Figma 令牌 | 轮播（Swiper）、图片查看器（ImageViewer）、无限滚动（InfiniteScroll）三个组件转为 `stable` 需要的 Figma/ddds 证据：Swiper 的指示器颜色/尺寸目前是从最相近的同类证据（关联推荐分页点、商品主图区浅色叠层）推断而来，需要首页 Banner／商详主图的真实设计上下文核对；ImageViewer 需要商详「看大图」相关设计上下文；InfiniteScroll 需要列表页底部加载状态的设计上下文（三者均见验收记录 §3.2，`rules.md`「组件状态：draft」小节写明具体缺口） |
| 待办（无固定阶段） | 11 个阶段 1 组件（Button、Cell、HomeIndicator、Icon、NavBar、Pressable、Sheet、Squircle、StatusBar、TitleTag、Toast）目前都因为「缺少与 ddds 逐项对照的证据表」停在 `draft` |
| 4（ProductCard） | **未闭环**：缺货遮罩登记为 `product-card.out-of-stock-mask`（已使用）；原写的 `product-card.out-of-stock-badge` 并不存在；`governance/decisions/phase-2.json` 的 `exception.insufficient-attribution-evidence` 仍列着 `#FFFFFF@0.5`，CLI 改不了例外的取值清单，接手 T3 登记待确认项 `rules.p3r9Residual`；主会话按授权裁定取 A′（接手 T3 修复轮 1）：该例外仍为 accepted、只改决定人标注，note 写明该值已变量化，但取值清单里仍有 `#FFFFFF@0.5` |
| 5 | antd-mobile 封装组件（日期选择、级联选择、选择器、下拉刷新、索引栏）：**推迟**（设计负责人 2026-09-30 决定 D-6）；推迟的理由与代价写在治理项 `rules.antdWrappers`（接手 T3）；现有 8 个浮层保留为写明原因的中性占位（接手 T5） |
| （已解决） | P3-PARK-1、P3-PARK-2、P3-PARK-4 已在阶段 3 修复波中解决（验收记录 §11）；P3-PARK-3 由并行会话解决（`8332b32`、`be6e091`） |
| 4 | `componentMap` 已补充新增组件映射（`divider-title`、`module-title`、`product-info-list`、`search-bar`、`home-header`）；LocationBar「消息」图标无障碍名称写死；NoticeBar 关闭热区略超右内边距；`docs:build` 分包警告在控制范围内 |

## 阶段 4 遗留到后续阶段的事项（验收记录 `reports/2026-09-29-phase4-acceptance.md` 裁定）

| 阶段 | 事项 |
|---|---|
| 5 | 剩余移动端原型页面（分类、购物车、「我的」、订单详情、提单）：**阶段 5 已落地**；提单、订单详情按 D-2 由接手 T12、T13 按 Figma 帧补齐 |
| 5 | AI 生成管道与命令行装配工具：**真实调用链路与错误回传已在修复波落地**；按 D-1 接入 DeepSeek、上下文补使用规则由接手 T6 完成，真实生成见 T15 |
| 5 | 一级页面 Tab 栏联动：**修复波已落地**（四个一级页 `tabChange` → `set activeTab`） |
| 5 | antd-mobile 复杂组件（级联选择、日期选择、下拉刷新）：**推迟**（D-6） |
