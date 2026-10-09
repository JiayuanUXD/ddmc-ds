# 裁定后复跑门禁（提交 975461f，2026-10-09 11:23–11:26）

同一套 `p1-gates.sh`（g00–g12b）加 g13–g14，环境见 `arch.txt`（arm64，不用 timeout，不 playwright install，依次执行）。

| 门禁 | 结果 |
|---|---|
| g00 install / g01 tokens:build / g01b 只差时间戳 | exit 0 / 0 / 0 |
| g02 `pnpm -r run typecheck` | exit 0 |
| g03 `pnpm -r --no-bail run test` | exit 0；223 个文件、7,296 条全部通过（比 6e36eb3 多 tools/figma 的 2 条裁定用例） |
| g04 `pnpm lint:tokens` | exit 0，532 个文件无写死数值 |
| g05 `pnpm check:pages` | exit 0 |
| g06 `pnpm manifest` | exit 0，908 个设计变量 |
| g07/g08 `pnpm export` | exit 0，7 页最大 home 2213 KB ≤ 2253 KB |
| g09 `pnpm docs:build` | exit 0；首屏入口 307,653 字节（`g14-first-screen.txt`，删页前 307,694） |
| g10 `pnpm governance check --phase 0..5` | 0–3 有待确认项（exit 1，正常），4、5 无待确认项；全部无漂移 |
| g11/g11b `pnpm tokens:coverage` | 99.5%（1810/1819）；按层级 语义 1610 / 阶段 1 组件层 29 / 阶段 2 组件层 130 / 例外 41；与提交的只差时间戳 |
| g12/g12b | 工作区干净、没有失败截图 |
| g13 verify-table | exit 0，422 行 FAIL 0 |
