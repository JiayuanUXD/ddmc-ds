# 接手整修 A（T15b，T16 之前）证据

整修 A 做了三件事：按 ddds/Figma 改正 T14 报告「五、建议修复」第 1–7 条（提交 `c46bebb`）；ui Button 的 secondary 与 Stepper 的 small 改用内侧阴影画 0.5px 描边，修好热区落空（`85a431a`）；IngredientNutrition「营养特征说明」按钮的热区扩到 44，触控例外原因同步，治理项重新入账（`0c55c3a`）。门禁在干净检出 `0c55c3a` 上运行（按 P2 用 bundle 克隆到 scratchpad，跑完已删除）。

## 门禁汇总（`gates/`，被验证的提交见 `commit.txt`）

| 门禁 | 结果 |
|---|---|
| g0–g9 | 全部 exit 0（`arch.txt`：arm64） |
| g1 | 构建后只有 `tokens.json`、`tokens-lite.json` 两个文件变化（`g1-status-after-build.txt`），都是 generatedAt |
| g3 | 214 个测试文件，7,056 条用例，全部通过。各包分别是：tokens 303、governance 99、token-lint 124、ui 1,676、figma 401、biz 372、blocks 1,133、structure 1,344、page 435、export 75、docs 1,094 |
| g4 | 检查了 521 个文件，没有写死的数值 |
| g8 | 7 页都在 2253 KB 以内；最大的是 home，2211 KB，与修改前相同；cart 859 KB，category 1536 KB |
| g10 | 阶段 0–3 仍有待确认项，以 exit 1 结束，与基线相同；没有出现「漂移」或「尚未写入」的提示；阶段 4、5 没有待确认项 |
| g11 | 覆盖率 99.5%（1810/1819） |
| g12 | g11 改写了 `coverage.json/.md`，变化只有生成时间（`g12-status-raw.txt`）；恢复这两个文件后，状态为空（`g12-status-after-restore.txt`，0 字节）。g12b 没有失败截图 |
| g13 | 对照表复核：`verify-table.mjs` 共 421 行，PASS 403，MANUAL 18，FAIL 0（`verify.txt`） |

## 文件

- `red-*.log` / `green-*.log`：先写测试拿到的 RED 日志，以及改完后的 GREEN 日志。
  - ui 描边热区：9 条用例，改前全部失败，改后 9 条通过。
  - 楼层还原：改前 21 条全部失败，改后 22 条通过（多出的 1 条是键盘模型保持用例）。
  - 「营养特征说明」热区：改前 1 条失败，改后整个 touch-targets 测试文件 65 条全部通过。
- `counterproof-sidebar-keyboard.log`：临时把侧栏方向键改成不切换选中项，键盘用例因此失败；改动已还原。
- `baselines.md`：截图基准的变化，每一张都打开看过并写了原因。
- `verify.txt`：在干净检出上复跑对照表校验的输出。
- `gates/`：P1 全套门禁的原始输出，每个日志末尾都有 `exit=` 行。
