# 接手 T6 证据：AI 生成接入 DeepSeek（D-1），上下文补使用规则与组件清单（C1）

接手计划 `docs/superpowers/plans/2026-09-30-phase4-5-takeover.md` Task 6，加主会话补充说明 `.superpowers/sdd/2026-09-30-phase4-5-takeover/task-T6-notes.md`（含先做的 T5 遗留小项）。
除 `gates/` 外，日志都是提交前在工作树里跑的命令原始输出（结尾是 `exit=`）。全程没有 DeepSeek 密钥（工作树 `.env.local` 里没有 `DEEPSEEK*` 键，进程环境也没有），没有任何真实的大模型调用；测试一律用假密钥与注入的 fetch 替身。

## 文件

| 路径 | 内容 |
|---|---|
| `red-sheet-placeholder.log` | T5 遗留小项：先写的契约用例「SheetTemplate 的 placeholder 不接受空字符串」在改契约之前失败（空字符串被接受） |
| `green-sheet-placeholder.log` | 契约改为 `z.string().min(1).optional()` 之后同一命令通过 |
| `red-ai.log` | 先写测试、改实现之前：`ai-env.test.ts` 找不到 `env.js`、`ai-llm.test.ts` 没有 `resolveDeepSeekConfig`，`ai-generate.test.ts` 7 条、`manifest.test.ts` 1 条失败（共 8 条） |
| `green-ai.log` | 实现之后同样四个文件：71 条全部通过 |
| `page-all.log` | `pnpm --filter @ddmc-ds/page exec vitest run`：20 个文件 362 条全部通过 |
| `offline.log` | 没有密钥时离线实跑 `pnpm page:generate "生成一个订单详情页，展示配送状态、骑手信息和订单商品清单"`（第一行是 pnpm 自己回显的命令；之后首行「[页面生成] 需求：…」，四处标注：[离线兜底]、诊断「未使用大模型」、[重要]、[离线兜底结果]/生成方式） |
| `prompt-size.log` | `../scripts/t06-prompt-size.mts`：系统提示词 79036 字（上限 80000），各节字数 |
| `manifest-size.md` | 清单加 `rules` 后 blocks.json/components.json 与文档站懒加载块的体积前后对比 |
| `gates/` | 干净检出 `862d86e` 上的 P1 全套门禁（`../scripts/p1-gates.sh`），汇总 `gates/summary.md`（`../scripts/p1-summary.mjs`） |
| `commit.txt` | 被干净检出验证的提交号 |

## 干净检出门禁结果（`862d86e`，`gates/summary.md`）

g0–g9 全部 exit 0；g3 11 个包 195 个测试文件、6369 条用例全部通过；g4 497 个文件无写死数值；g5 7 个页面无问题；g8 7 页都在 2253 KB 以内（最大 home 2131 KB）；g10 没有「内容已经漂移」「尚未写入阶段」提示，阶段 0–3 的待确认/待追认条数与 T5 相同，阶段 4、5 没有待确认项；g11 99.5%（1810/1819）；g12 `git status --short` 为空；g12b 没有失败截图。
