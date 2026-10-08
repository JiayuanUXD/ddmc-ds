# 接手 T16 证据：终验——干净检出全门禁、逐页点击记录、验收记录、STATUS 提案

最终被验证的提交是 `388aee8`（`commit.txt`），包含整体评审修复波。做法：按 P2 用 `git bundle` 把分支克隆到会话 scratchpad，在那份干净检出里按 P1 跑 g0–g12（`scripts/p1-gates.sh`），再在同一检出里跑逐页点击（`scripts/click-through.mjs`），跑完把日志复制到这里并删除克隆与 bundle。最终验收记录 `docs/superpowers/reports/2026-10-08-phase4-5-takeover-acceptance.md` 的 §2 由 `scripts/check-record.mjs` 与 `gates/*.log` 逐项比对（`check-record.txt`）。

| 文件 | 内容 |
|---|---|
| `commit.txt` | 被验证的提交号（`388aee8`） |
| `gates/g*.log` | P1 每条命令的完整输出，文件头是命令、检出与提交号、开始时间，最后一行 `exit=` |
| `gates/summary.md` | `scripts/p1-summary.mjs` 从日志摘出的汇总（只摘录） |
| `gates/arch.txt` | `uname -m`（arm64） |
| `click-through.txt` | 7 个导出页、15 个状态、每个可交互元素与「看起来可点」元素的点击记录与汇总（失败 0） |
| `shots/<页>--<状态>.png` | 每页每个状态一张手机框截图（390×844，断网） |
| `gates-593ad0d/`、`click-through-593ad0d.txt` | 首次终验（`593ad0d`，整体评审之前）的门禁日志与点击记录 |
| `click-through-run1-before-fixes.txt` | 第一轮（修复前，工作树导出产物、`76a3731`、旧版脚本）：50 条失败，用来说明 `001e4c4` 修了什么 |
| `click-through-5c67b69-before-empty-state.txt` | 整体评审修复后、加「Tab 只换选中态判失败」的新判定在 `5c67b69` 上第一次跑：20 条失败，全是分类页「筛选结果为空」状态下切分类，用来说明 `388aee8` 的空态归类 |
| `components.md` | 组件清单与状态（干净检出 `388aee8` 的 `dist-manifest/`） |
| `verify-table.txt` | 对照表逐行复核（422 行，FAIL 0） |
| `step1-closeout.txt` | Step 1 收口检查原始输出 |
| `status-proposal.md` | STATUS 变更提案（未应用） |
| `check-record.txt`、`check-record-counterproof.log` | 记录与日志一致性检查输出、7 处反证 |
| `red-*.log`、`green-*.log` | T16 改动的 RED/GREEN：分类侧栏选中行阴影（`76a3731`）；OptionalPressable 手形光标、分类 aria-pressed、购物车空态全选、订单详情加购物车、提单页商品条（`001e4c4`） |
| `review-fixes/` | 整体评审修复波的 RED/GREEN 与证据：I-1 navigate 取事件载荷与一级页 TabBar、点击脚本新判定在修复前产物上的 RED；I-2 治理 detail；I-3 收藏 aria-pressed；Minor-5/9/10/14、整修 B Minor-2/3（含文档站许可声明挪动前后的哈希对比）；空态标记 |
| `process/` | 主会话台账与各任务评审、整体评审的归档（原在 git 忽略的 `.superpowers/`，复制前扫描无密钥），见 `process/README.md` |

说明：逐页点击的第一轮在工作树的导出产物上跑（提交 `76a3731` 时），发现 50 条失败，其中真实缺陷 5 类已在 `001e4c4` 修好；其余是脚本自身的判定问题（已选中的单选项再点一次不变、模态浮层打开时点背景），脚本改为单列归类。整体评审指出首次终验把「Tab 只换选中态」也算成了状态变化，脚本因此加了这条失败判定，并对「前后都是空态」单列。全部规则写在脚本头注释与验收记录 §9。
