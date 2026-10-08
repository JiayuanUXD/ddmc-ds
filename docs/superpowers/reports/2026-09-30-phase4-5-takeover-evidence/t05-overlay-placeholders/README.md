# 接手 T5 证据：占位浮层中性化（D-6）与页面设计来源字段

接手计划 `docs/superpowers/plans/2026-09-30-phase4-5-takeover.md` Task 5，加主会话补充说明 `.superpowers/sdd/2026-09-30-phase4-5-takeover/task-T5-notes.md`（含文末先做的 T4 遗留小项 1–2）。
除 `gates/` 外，日志都是提交前在工作树里跑的命令原始输出（结尾是 `exit=`）；干净检出上的门禁见 `gates/`，被验证的提交号在 `commit.txt`。

## 文件

| 路径 | 内容 |
|---|---|
| `t4minor1-counterproof.log` | T4 遗留小项 1 的反证：把 ReviewArea 精选评价卡的点击判断临时改成 `e.target === e.currentTarget`（点赞位置的 `<span>` 因此不再算点卡片）后，新用例失败（`reviewPress` 0 次）；改动已还原 |
| `t4minor1-green.log` | 同一用例在真实实现上通过（这条是补覆盖的钉住用例，行为本来就对，所以没有「实现前 RED」，能失败由上面的反证证明） |
| `red-page.log` | 先写测试、改实现之前：`overlay-placeholders.test.ts` 与 `schema.test.ts` 20 条失败（8 个浮层含 Faq、带 placeholder 的浮层不是那 8 个、说明原文不一致、7 个页面没有 source、两个 Figma 节点、schema 不接受 source） |
| `red-blocks.log` | 改实现之前：SheetTemplate 带 placeholder 的浏览器用例失败（面板里没有说明）；跑这次时用例还放在 ProductGallery 之前，后来挪到文件末尾（避免各 rules.md 引用的 blocks.test.tsx 行号整体下移），日志里的行号因此和现在不同 |
| `green-page.log`、`green-blocks.log` | 实现之后同样的命令 |
| `p5-blocks-browser-before-u.log` | P5：更新基准前不带 `-u` 跑 blocks 全量浏览器测试，只有新示例 `sheet：placeholder` 因没有基准失败 |
| `p5-blocks-update.log` | 只对 `-t "sheet：placeholder"` 带 `-u` |
| `baselines.md` | 截图基准变化说明（1 张新增） |
| `sources-verify.log` | 7 个页面 `source` 的核实：ddds 4 个页面文件的文件头、计划给的商详搜索命令与结果、补查 ddds 根目录 `pages/`、`商品详情.page.json` 前 8 行、复验收证据 `figma-nodes.txt` 里两个帧节点 |
| `gates/` | 干净检出上的 P1 全套门禁（`../scripts/p1-gates.sh`），汇总 `gates/summary.md`（`../scripts/p1-summary.mjs`） |
| `commit.txt` | 被干净检出验证的提交号 |

## 干净检出门禁结果（`f3a1d66`，`gates/summary.md`）

g0–g9 全部 exit 0；g3 11 个包 194 个测试文件、6354 条用例全部通过；g4 496 个文件无写死数值；g5 7 个页面无问题；g8 7 页都在 2253 KB 以内（最大 home 2131 KB）；g10 没有「内容已经漂移」「尚未写入阶段」提示，阶段 5 没有待确认项（`seeds-phase5.ts` 的各项都已按授权决定）；g11 99.5%（1810/1819）；g12 `git status --short` 为空；g12b 没有失败截图。
