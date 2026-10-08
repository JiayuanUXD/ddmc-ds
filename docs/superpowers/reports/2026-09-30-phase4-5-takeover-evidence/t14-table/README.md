# 接手 T14 证据：ddds/Figma 对照表逐行重做

对照表 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/ddds-comparison-table.md` 整篇重写：48 节（10 个业务组件、12 个阶段 4 楼层、10 个阶段 5 楼层与 PrimaryTemplate、15 个接手新增/重做的楼层与 ui 改动），共 419 行，每节至少 5 行；每行六列，出处写 `ddds:<路径>:行` 或 `figma:<节点 id>`，「出处原文取值」照抄源码或 T10 Figma 树里的原文。OrderTimeline 已按 Q8 删除，不进表。本任务没有调用 Figma 接口，Figma 行全部取自 `../t10-figma/trees/` 与 `../t10-figma/remote/trees/`；ddds（`~/App/ddds`）只读。本任务不改实现，发现的偏差只写在「结论」列。

## 校验

`node docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/scripts/verify-table.mjs`（工作树根运行）逐行检查：

- 出处：ddds 行在第 行−1…行+1 的拼接文本里找到每段原文，原文里的每个颜色、每个数字也都在；Figma 行在树里找到 `(<节点 id>)` 那一行，原文与颜色、数字都在这一行。
- 实现：设计变量路径在 `packages/tokens/dist/tokens.json` 解析，解析值必须出现在「解析值」列；还要在本节「实现文件」里找到它真的被用到（vars 访问、CSS 变量、`theme.css` 工具类、Tailwind 间距/圆角类、以字符串传给组件的路径）。
- 结论：「一致」或「偏差：…」开头；写「一致」的行，原文颜色（含 ddds 色板名、Figma 的 `#RRGGBB@a` 与 `op=… fill=…`）必须等于某个设计变量的解析颜色。
- 数值（修复轮 1 加，评审 Important-1）：写「一致」的行，尺寸/间距/圆角/数字类设计变量的解析值必须在原文里找到相等的数值（负数按绝对值，`radius.full` 例外）；文字样式按原文写出的字号、行高（差 ≤ 1px，G5）、字重逐项比，三项都读不到时 FAIL。规则写在脚本注释里。
- 实现一列不是设计变量的行（组件名、`layers.ts` inset、`<img>` 样式、缺失元素）列为 MANUAL，必须在 `manual-check.md` 有同一行号的人工结论，否则判 FAIL。

结果（`verify.txt`，修复轮 1 重跑）：419 行，PASS 399，MANUAL 20，FAIL 0，`exit=0`。结论分布：§2–§5 的 419 行里一致 373、偏差 46（修复轮把 5.13#9 模糊值换算一行由「一致」改为「偏差」）；§6 另有 3 行「帧里可见、没有还原」不计入这两个数。

反证（`counterproof.log`，脚本 `../scripts/t14-verify-counterproof.sh`）：在临时副本里改坏 11 处，每处都 FAIL、`exit=1`——修复轮 1 新增 3 处：评审的反证（变量换成实现里也用到的 `space.2`、解析值同步改 2px、出处 9px）、文字样式换成字重不同的变量、数字类变量对不上；原有 8 处——把复验收点名的三处旧错行写回去（今日疯抢划线价 `:133`、灵魂菜谱 140/180/9、分类侧栏 `:290` #F7F8FA）、划线价换成 `text.tertiary` 仍写一致、写一个实现里没用到的变量、Figma 原文字重写错、解析值写错、删掉一行人工结论。

## 文件

- `verify.txt`：校验脚本完整输出与 `exit=`。
- `manual-check.md`：20 行人工核对，每行写依据（实现源码位置、换算过程、sha1）与结论。
- `counterproof.log`：反证输出。
- `t13-minor/`：本任务前置的 T13 评审 Minor 2–6（单独提交 `6bdadda`），RED（临时变异）与 GREEN 日志。
- `gates/`：P1 门禁（干净检出 `687aa5e`）原始输出与 `commit.txt`。
- `fix1/`：修复轮 1——「加购物车」改为真实页面点击后的 RED/GREEN 日志，修复轮的 P1 门禁在 `fix1/gates/`。
- 脚本：`../scripts/verify-table.mjs`（T16 复跑）、`../scripts/t14-verify-counterproof.sh`。
