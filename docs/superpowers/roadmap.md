# 重建路线与进度（主会话维护）

> 授权：设计负责人 2026-09-24「本阶段完成后，授权你自行决策，继续完成剩余阶段的所有任务」。主会话在授权范围内做决定，每个决定写明理由与代价，并汇总在各阶段的总结里，便于集中推翻。

## 阶段状态

| 阶段 | 方案 | 计划 | 执行台账（git 忽略） | 状态 |
|---|---|---|---|---|
| 0 普查与规范 | 总体方案 §9 | `plans/2026-09-24-phase0-census.md` | `.superpowers/sdd/2026-09-24-phase0-census/progress.md` | 代码任务 1–12、最终评审与修复完成（198 个测试）；2 处遗留问题并入阶段 1 Task 2；Task 13–14 待令牌 |
| 1 商详纵向切片 | `specs/2026-09-25-phase1-pdp-slice-design.md` | `plans/2026-09-25-phase1-pdp-slice.md` | （已完成，台账已清理） | **完成**（2026-09-26）：12 个任务 + 最终评审（opus）+ 5 条修复跑道；1338 个测试；商详单文件导出 666 KB；验收记录 `reports/2026-09-25-phase1-acceptance.md`（含决定汇总）；设计变量仍为暂定 |
| 2 设计变量全量 | `specs/2026-09-26-phase2-tokens-design.md` | `plans/2026-09-26-phase2-tokens.md` | （已完成，台账已清理） | **完成**（2026-09-27）：8 个任务 + 最终评审（opus）+ 最终修复轮（5 条跑道）；代理普查覆盖率 99.7%（不计阶段 2 新登记组件值约 95%，分层明细见验收记录）；验收记录 `reports/2026-09-26-phase2-acceptance.md`（含决定汇总）；设计变量仍为暂定，待 REST 普查复核 |
| 3 基础组件 | 待写 | 待写 | — | 下一步 |
| 4 业务组件与楼层 | 待写 | 待写 | — | 未开始 |
| 5 页面与 AI 生成 | 待写 | 待写 | — | 未开始 |

## 等待设计负责人的事项

1. **Figma 令牌**：写入 `~/App/ddmc-ds/.env.local`（一行 `FIGMA_TOKEN=…`，需 Dev/Full 席位）。之前误写进 `.env.example` 的令牌已被清除且曾经过子代理上下文，建议作废重新生成。阻塞：阶段 0 Task 13（真实普查）。
   - 替代方案（令牌暂时无法提供时）：在 Figma 桌面端打开 DDMC 设计文件并停留在该标签页。本机的 Figma 桌面 MCP（127.0.0.1:3845）已确认在运行，但只在活动标签页是设计文件时可用；可用后主会话可以改走「设计上下文」方式做近似普查（需要补一个适配器，精度低于 REST 接口）。
2. **阶段 0 评审决定**（Task 14）：候选阶梯、候选组件、取舍规则、豁免清单、命名规范。其中取舍规则（`rules.snap`）与写死数值检查豁免清单（`rules.lintExemptions`）已在阶段 2 依据代理普查代为决定（`governance/decisions/phase-0.json`）；候选阶梯已在阶段 2 依据代理普查代为决定（`governance/decisions/phase-2.json` 的 `scale.*`）；命名规范 v1（`conventions.naming`）仍待设计负责人；候选组件清单留给阶段 3。真实 REST 普查到位后如结论不一致，按治理流程重新提请确认。
3. **Figma 回写插件验证**（阶段 1 起）：只能在 Figma 桌面端操作。回写文件已改为标准嵌套 DTCG：`packages/tokens/dist/figma/{primitive,semantic,component}.json`（复合类型在 `composite.json`），操作步骤见 `docs/guides/figma-writeback.md`，对应待确认项 `rules.figmaWriteback`。
4. **阶段 1 待确认项**（`governance/pending/phase-1.json`，`pnpm governance check --phase 1`）：回写插件验证、暂定设计变量的复核、命名规范修订。
5. **阶段 1 决定汇总**：`docs/superpowers/reports/2026-09-25-phase1-acceptance.md` 末尾，逐条可推翻。
6. **阶段 2 待确认项**（`governance/pending/phase-2.json`，`pnpm governance check --phase 2`）：例外清单确认、弃用流程确认、模式结构确认、`tokens:compare-figma` 的实际核对、`color.yellow.50` 推算色的核对，以及 5 条被 final-fix Track B–D2 重跑代理普查后自动重新提请确认的候选阶梯（`scale.color`/`scale.radius`/`scale.size.strokeWeight`/`scale.spacing`/`scale.textStyles`，例行副作用，非新问题）。另有 20 条「主会话（代为决定）」的决定待追认或推翻（`pnpm governance resolve <id> --status accepted|rejected|modified [--by 设计负责人]`，用法与 `check` 输出的三种分类见验收记录 §6.1）。
7. **阶段 2 决定汇总**：`docs/superpowers/reports/2026-09-26-phase2-acceptance.md` 中「阶段 2 决定汇总」一节（已按 final-fix E 替换为 `phase2-decisions-zh-v2.md` 的内容），逐条可推翻。

## 执行约定

- 子代理驱动；实现与审查默认 sonnet，最终评审与修复升级用 opus，不用 haiku（设计负责人额度要求）。
- 不用 `/usr/local/bin/timeout` 包装命令（x86_64，导致 Rosetta 与原生绑定错误）。
- 阶段 1 在阶段 0 的真实普查完成前使用旧仓库取值作为「暂定」设计变量，阶段 2 用普查结果统一复核。

## 阶段 1 遗留到后续阶段的事项（最终评审裁定）

| 阶段 | 事项 |
|---|---|
| 2 | **以下 9 项均已完成**（final-fix E 核对，2026-09-27）：字族 CSS 变量命名统一（Task 4a 需求 5，`build.ts` 的 `cssVarFor`，`--font-base`/`--font-price` 统一）；文字样式补字间距（`letterSpacing`，见阶段 2 决定汇总）；`values` 导出绕过原始值检查、加白名单规则（`TL_VALUES` 规则 + `exemptions.json` 的白名单）；文档站/查看器变量移到独立的 `app` 级别（Task 4a 需求 1，`docs.*`/`viewer.*`）；清单读取代码合并为一个带校验的入口（`@ddmc-ds/tokens/manifest`）；原始值渐变的角度输出（`build.ts` 的 `gradientAngleByPath`，`dist/figma/composite.json` 的 `$extensions["com.ddmc"].angle`）；Figma 回写树的路径前缀冲突检查（Task 4 需求 7，`build.ts:780` 起，有测试覆盖）；字体测试的断言加强（价格字体测试改用「探针字体」验证 `@font-face`）；文档站按路由懒加载（Task 7，见阶段 2 验收记录 §1.7）。 |
| 3（阻塞于阶段 0 REST 普查，重新明确推迟，final-fix E） | 卡片圆角改用 Squircle——阻塞：需要阶段 0 的真实 REST 普查测出 `cornerSmoothing`（圆角平滑度）字段后才能定参数；代理普查的两个离线来源（Figma 设计上下文文本、旧仓库源码）都不带这个字段，只有 Figma REST 接口才提供（见 `census/proxy/README.md`「限制」）。阶段 2 未做，不是遗漏，是明确等待 Figma 令牌到位、跑一次 `pnpm census run` 之后再排期到阶段 3。 |
| 3 | 半屏面板关闭按钮的触控面积；角标数字格式重复实现（随徽标组件统一）；列表行（Cell）的交互结构问题；`knownComponentNames` 两处推导合并；契约 `status` 如实标注；契约里的 `className`/回调参数的去留；事件载荷 schema、类型化 `emit`、状态带中文名；未知 Tailwind 类名检查（TL_UNKNOWN）；清单扫描改为契约声明源码目录；未被使用的组件（Cell、TitleTag、Squircle）与促销栏手写标签（扩展 Tag） |
| 4/5 | 页面模型：骨架级事件与动作（标题栏搜索/分享/购物车、一级页 Tab 栏）、楼层显隐、按楼层类型生成的编辑器补全 schema；导出前无头渲染所有状态并检查缺图标/问题；浮层关闭动画；主图锚点切换 |

## 阶段 2 遗留到后续阶段的事项（最终评审与修复轮裁定）

| 阶段 | 事项 |
|---|---|
| 3 | 覆盖率：组件值在间距/圆角/透明度/渐变类别也按 `componentMap` 归属，替代例外 `exception.component-scoped-values-outside-category-matching`；补全 `componentMap`，替代例外 `exception.insufficient-attribution-evidence`；预先登记的组件值改用结构化的「计划组件」元数据（现在从说明文字里解析阶段），组件契约定稿时按弃用流程改名 |
| 3 | 代码重复：三处颜色解析、文档站复制的覆盖率类型与普查目录选择、ddds 适配器未复用 token-lint 的扫描器 |
| 3 | 文档站 693 KB 的图标共享包（按需加载或子集） |
| REST 普查到位后 | 重跑普查与覆盖率；清理只在代理普查里出现的例外键（覆盖率对「已接受但普查里已不存在」的例外给出提示）；`#FAFAFC` 归并到卡片白是否抹掉层次需设计负责人确认；平滑度普查后决定卡片圆角是否改用 Squircle |
| 回写 Figma 时 | `tokens:compare-figma` 支持斜杠写法的别名、`Primitives` 等集合名、DTCG 2025 的对象取值、多模式子树；字族回写给 Figma 时只写字族名（Figma 不能绑定 CSS 字体栈） |
