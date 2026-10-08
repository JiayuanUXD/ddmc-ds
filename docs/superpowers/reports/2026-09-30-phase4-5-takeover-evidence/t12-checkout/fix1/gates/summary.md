# T12 修复轮 1：P1 门禁汇总（干净检出）

被验证的提交：`cb0a0d6`（`commit.txt`；P2：bundle → scratchpad 克隆，跑完已删除）。arm64 原生 shell。

| 门禁 | 结果 |
|---|---|
| g0–g2b | 全部 exit 0；g1 之后只有 `tokens.json`、`tokens-lite.json` 的 generatedAt 一行变化 |
| g3 `pnpm -r --no-bail run test` | exit 0；11 个包、209 个测试文件、6777 个用例全部通过（用例数与主体相同：本轮只是在已有用例里恢复 1 条断言、新增 1 条断言，没有新增用例） |
| g4–g9 | 全部 exit 0；g8 7 页都 ≤ 2253 KB（checkout 603 KB） |
| g10 | 没有漂移、没有「尚未写入」；阶段 5 没有待确认项 |
| g11 | 99.5%（1810/1819） |
| g12 | raw 只有 coverage.json/md 与 tokens(-lite).json 的时间戳；`git restore` 后为空 |
| 失败截图 | 没有 |
