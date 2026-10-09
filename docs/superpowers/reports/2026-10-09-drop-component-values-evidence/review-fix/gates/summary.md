# 评审后修复的复跑门禁（提交 82f2069，2026-10-09 11:53–11:57）

同一套 `p1-gates.sh`（g00–g12b）加 g13–g14，环境见 `arch.txt`（arm64，不用 timeout，不 playwright install，依次执行）。

| 门禁 | 结果 |
|---|---|
| g00 install / g01 tokens:build / g01b 只差时间戳 | exit 0 / 0 / 0 |
| g02 `pnpm -r run typecheck` | exit 0 |
| g03 `pnpm -r --no-bail run test` | exit 0；223 个文件、7,304 条全部通过（比 975461f 多 8 条：tools/figma 的 #333333 归属 1 条，docs 浏览器的原型链键 4 + 3 条） |
| g04 `pnpm lint:tokens` | exit 0，532 个文件无写死数值 |
| g05 `pnpm check:pages` | exit 0 |
| g06 `pnpm manifest` | exit 0，909 个设计变量 |
| g07/g08 `pnpm export` | exit 0，7 页最大 home 2214 KB ≤ 2253 KB（恢复的变量进了 tokens.css，比上一轮多 1 KB） |
| g09 `pnpm docs:build` | exit 0；首屏入口 307,653 字节（`g14-first-screen.txt`，与上一轮相同，删页前 307,694） |
| g10 `pnpm governance check --phase 0..5` | 0–3 有待确认项（exit 1，正常），4、5 无待确认项；全部无漂移 |
| g11/g11b `pnpm tokens:coverage` | 99.5%（1810/1819）；按层级 1610 / 29 / 130 / 41；与提交的只差时间戳 |
| g12/g12b | 工作区干净、没有失败截图 |
| g13 verify-table | exit 0，422 行 FAIL 0 |
