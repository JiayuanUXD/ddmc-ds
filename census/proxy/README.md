# 代理普查数据（census/proxy/）

阶段 0 的 Figma REST 普查（`pnpm census run`）依赖设计负责人的个人访问令牌，令牌至今未到位。本目录是
「代理普查」的离线输入：不访问网络、不需要令牌，产出与 REST 普查同格式的数据，供 `pnpm census proxy`
使用。背景见阶段 2 设计方案 `docs/superpowers/specs/2026-09-26-phase2-tokens-design.md` §2。

## 来源与范围

- `dc/*.txt`：2026-09-23 从 Figma 桌面客户端的 Dev Mode MCP（`get_design_context` 工具）取得的设计上下文
  原文，未经改写。每份文件是一段 React + Tailwind 代码，其中的元素带 `data-node-id`、`data-name`，
  颜色/间距/圆角/文字样式等都以字面量 Tailwind 任意值类名（如 `bg-[#1a1a1a]`、`text-[14px]`）体现。
- 涉及两个 Figma 文件：`An7YbG0EWIpL2ha3r1Wd0B`（叮咚买菜移动端组件库主文件）与
  `AJikPirZmrpaP59L6Gqhnn`（UI-Kits，业务组件与全链路页面）。取材范围以商品详情页下半部楼层与其中
  用到的业务组件、原子组件为主（如按钮、标签、配料标识、品控溯源卡片等），**不是全链路 54 屏的完整
  普查**，全链路页面里没有出现在这些楼层的取值不在本目录覆盖范围内。
- `config.json`：只有 `componentMap` 一个字段——取值出处（源码扫描的组件/楼层目录名、设计上下文根屏
  中文名）→ 设计变量组件 kebab 名，供 `pnpm tokens:coverage` 判定取值归属。
- 代理普查（`pnpm census proxy`）只读本目录 `dc/` 下的设计上下文，不读仓库以外的任何目录。已提交的
  代理普查目录（`governance/census/2026-09-26-proxy*`）里另有一个源码扫描来源（数据里的来源名是
  普查当时写下的「旧仓库源码」）：那是当时静态扫描另一个仓库里的组件与楼层源码得到的取值记录，随普查目录
  一起提交，覆盖率只读这份已提交的数据。扫描功能已于 2026-10-09 删除（本仓库与那个仓库不再有关系），之后重跑
  `pnpm census proxy` 只会得到设计上下文这一个来源，取值次数会少于已提交的普查。

## 覆盖率基线：不要提交重跑出来的代理普查目录

覆盖率基线是已提交的 `governance/census/2026-09-26-proxy-5`（99.5%，1810/1819，例外 41 条）。`pnpm tokens:coverage`
不带 `--census`、以及文档站的「设计变量 · 覆盖率」页，都取 `governance/census/` 下**最新**的普查目录；重跑
`pnpm census proxy` 会按当天日期生成一个新目录（只有设计上下文、少了源码扫描的那部分取值记录），一旦提交，
基线就跟着变了。所以：

- 重跑代理普查后，命令会打印提示；要在基线上重算覆盖率，写 `pnpm tokens:coverage --census 2026-09-26-proxy-5`。
- 不要提交重跑出来的新目录。`tools/figma/test/census-baseline.test.ts` 要求最新的普查目录就是基线——新目录一生成（不必提交），这条测试、覆盖率命令与文档站就会改用它；用完删掉。
- 真要换基线（例如拿到真实的 REST 普查），由设计负责人决定，再同步改 `tools/figma/src/coverage.ts` 的
  `COVERAGE_BASELINE_CENSUS`。

本目录只包含设计数据（节点结构、样式类名、渐变/阴影参数等），不包含任何令牌、密钥或其他凭据。

## 关于文件数量：133 份原始记录中只有 24 份是可用的设计上下文

`.superpowers/material/2026-09-23-figma-dumps/dc/`（未提交到 git 的原始素材目录）里一共有 133 个
`.txt` 文件，但逐一核对后发现：

- **24 份**是真正的设计上下文原文（带 `data-node-id`，内容与本说明开头描述的格式一致）——本目录
  `dc/` 下的文件就是这 24 份，文件名保持原样，按 `data-node-id` 去重前共约 1000 次节点出现、约 500
  个不同节点。
- **24 份**是空的占位内容（只有一行「Node ids have been added to the code as data attributes,
  e.g. `data-node-id="1:2"`.」，没有任何实际设计数据），推测是当时对应的 MCP 调用没有取到内容。
- **其余 85 份**内容与 Figma 设计上下文完全无关：是另一项任务（在另一个仓库里实现商品详情楼层）
  留下的智能体会话素材——任务简报、评审说明、diff 片段等纯文本，且发现其中夹带的内容不能
  确认来源可信、不属于本任务应处理的数据。

因此本目录只收录了那 24 份经过核对、格式相符的真实设计上下文，没有按原计划复制 133 份。这个差异、
以及对那 85 份异常内容更详细的记录，写在任务报告
`.superpowers/sdd/2026-09-26-phase2-tokens/task-1-report.md`（未提交到 git）里，供设计负责人与后续
维护者了解取材过程中的这一处异常。

## `governance/census/` 下多份代理普查目录的保留规则

`pnpm census proxy` 不会覆盖已被决策引用的目录，因此重跑几次后 `governance/census/` 下会同时存在
`2026-09-26-proxy`、`-proxy-3`、`-proxy-5` 等多份代理普查产物。判断哪些该留、哪些该删：检查
`governance/decisions/*.json`、`governance/pending/*.json`、`governance/evidence/*` 里任何
`ref`/`note`/`detail` 字段是否提到这个目录名——提到了就保留（它是某条决定/待确认项/例外证据实际
依据的普查结果，删除会让引用失效）；同时永远保留编号最新的一份（当前普查与覆盖率的现状）。两者
都不满足的中间目录（比如只是重跑过程中产生、后续决定改引用了更新目录、自身不带任何独有证据的
那一份）用 `git rm` 删除——历史提交里仍能找到，不占用当前工作区。

## 限制

- 覆盖面偏商品详情页与业务组件，全链路页面（54 屏）的取值不全；令牌到位后应改用 `pnpm census run`
  重新跑一遍 REST 普查，命令行为不变，届时覆盖率可能下降，差额会进入下一批待确认项。
- 设计上下文文本不含圆角平滑度（`cornerSmoothing`）、Figma 变量绑定关系等只有 REST 接口才提供的
  字段；这些字段本阶段维持「暂定」，等 REST 普查到位后核实。
- 同一个 Figma 节点可能被多次抓取、出现在不止一份文件里；`pnpm census proxy` 按 `data-node-id`
  去重，只计入第一次出现。
