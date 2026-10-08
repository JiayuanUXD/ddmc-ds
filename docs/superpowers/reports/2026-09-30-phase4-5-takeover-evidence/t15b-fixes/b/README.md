# 接手整修 B（T15b 第二批，T16 之前）证据

与整修 A（上一级目录 `t15b-fixes/`）分开存放。整修 B 做了三件事：
1. AI 生成补 P9（`bd4b7bb`）：只弹 toast 的事件绑定由 `validatePage` 报 `E_TOAST_ONLY`（判定从 `no-toast-only.test.ts` 抽到 `packages/page/src/bindings.ts`），系统提示词写明事件绑定规则并列出可跳转的真实页面，离线兜底不再给事件绑 toast；之后重跑 T15 三条 DeepSeek 真实生成（`679374d`，证据在 `../../t15-llm/` 的 `*-run3` 与 `review.md`「P9 之后」）。
2. 根 README 文档站「栏目」段的组件详情页数 86 → 95（`27ce848`；数法见 `../../scripts/t15bB-readme-counts.mts`，输出 `readme-counts.log`）。
3. 导出页的第三方许可声明（`6478c33`）：每页在 `<id>.html` 旁边生成 `<id>.third-party-notices.txt`，复用 `apps/docs/scripts/third-party-notices.ts`。

门禁在干净检出 `6478c33` 上运行（按 P2 用 bundle 克隆到 scratchpad，跑完已删除），被验证的提交见 `commit.txt`。

## 门禁汇总（`gates/`，汇总表 `gates/summary.md`）

| 门禁 | 结果 |
|---|---|
| g0–g9 | 全部 exit 0（`gates/arch.txt`：arm64） |
| g1 | 只有 `tokens.json`、`tokens-lite.json` 的时间戳变化（`g01b`） |
| g3 | 215 个测试文件，7,074 条用例，全部通过：tokens 303、governance 99、token-lint 124、ui 1,676、figma 401、biz 372、blocks 1,133、structure 1,346、page 449、export 77、docs 1,094 |
| g4 | 检查了 522 个文件，没有写死的数值 |
| g5 | 检查了 7 个页面，没有发现问题（已含 `E_TOAST_ONLY`） |
| g8 | 7 页都在 2253 KB 以内，最大 home 2211 KB，与整修 A 相同；每页旁边都有 `<id>.third-party-notices.txt`（`export-notices-packages.txt`） |
| g10 | 阶段 0–3 仍有待确认项（exit 1，与基线相同），没有「漂移」「尚未写入」提示；阶段 4、5 没有待确认项 |
| g11 | 覆盖率 99.5%（1810/1819） |
| g12 | 还原只有时间戳变化的文件后为空；g12b 没有失败截图 |

## 文件

- `red-p9.log` → `green-p9-unit.log`、`green-p9-page-all.log`：第 1 项。RED 21 条失败（新测试文件 `ai-toast-only.test.ts` 13 条中 11 条失败，另 2 条「toast 伴随真实动作不报」「提示词长度」是护栏、改前就通过；`check-pages.test.ts` 新增 1 条；`no-toast-only.test.ts` 改为调用 src 函数后 9 条）；GREEN 后 page 包 30 个文件 449 条全部通过。
- `readme-counts.log`：第 2 项的计数输出。
- `red-export-notices.log`（函数不存在）、`red-export-notices-tailwind.log`（第一版实现漏了 tailwindcss）→ `green-export-all.log`（export 6 个文件 77 条）、`green-docs-notices.log`（文档站两份声明测试 21 条）：第 3 项。
- `export-notices-packages.txt`：干净检出上 `pnpm export` 产出的 7 份声明各列了哪些包。
- `gates/`：P1 全套门禁的原始输出，每个日志末尾都有 `exit=` 行。
- 密钥扫描（`sk-`、`figd_`）对本目录为空。
