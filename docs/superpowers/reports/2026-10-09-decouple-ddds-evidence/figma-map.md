# 旧仓库文件 → Figma 节点对照（只读查一次的结果，改写用）

> **修复轮 1 更正（2026-10-09）**：下表里「文件 key 按默认取 An7Yb」的行有一部分写错了。主会话用 Figma API 核对后，只在 AJik 的节点（如 `10145:19273`、`10145:21485`、`10145:67460`、`19359:28308`、`22716:7743`、`22716:25478`、`22716:25520`、全部 `25708:*`）在现行内容里已改成 `AJikPirZmrpaP59L6Gqhnn`。以 `fix1/figma-file-check.md` 与 `tools/structure/test/fixtures/figma-verified-nodes.json` 为准，本表保留改写当时的原样。

2026-10-09 在改写期间只读地查了一次 `~/App/ddds`：三条只读命令——(1) 在 `src/`、`mocks/` 里 grep 含「figma / node / 节点」与「数字:数字」的注释行；
(2) grep 写明 Figma 文件 key 的行；(3) 对 24 个仍缺注释的文件看前 6 行。没有调用 Figma API，没有复制任何文件进仓库。
查到的注释原文摘录见 `lookup-notes.txt`、`lookup-filekeys.txt`（只列主检出，不含旧仓库里的工作树副本）。改写完成后仓库里没有任何东西再读它。

| 名称（改写时的标记） | Figma 文件 key | 节点 id | 依据 |
|---|---|---|---|
| 我的 | `AJikPirZmrpaP59L6Gqhnn` | `12321:43156` | 页面文件第 3 行注释「Figma: AJik…, node 12321:43156」；仓库 primary 骨架契约已记同节点 |
| 分类页 | `AJikPirZmrpaP59L6Gqhnn` | `19364:84030` | 页面文件第 3 行注释（UI-Kits 链接 node-id=19364-84030）；仓库 category-* 楼层契约已记同节点 |
| 首页 | `AJikPirZmrpaP59L6Gqhnn` | `19356:26329` | 页面文件第 3 行注释（UI-Kits 链接 node-id=19356-26329）；仓库 home-* 楼层契约已记同节点 |
| 购物车 | `AJikPirZmrpaP59L6Gqhnn` | `21895:86322` | 页面文件第 3 行注释只写「21895-86322（初始）/ 21895-88010（上滑后）」；文件 key 按旧仓库 docs/DESIGN.md「App 整页 UI Kit 示例在 AJik…」推断（见报告疑虑） |
| 优惠活动 | `AJikPirZmrpaP59L6Gqhnn` | `25708:144137` | 楼层文件第 1 行「// Figma：… 25708:N」注释；文件 key 按同页业务组件注释「AJikPirZmrpaP59L6Gqhnn / 25708:…」与 t10 取数（UI-Kits 含 25708:175995）定为 UI-Kits（仓库契约写的是 An7Yb，见报告疑虑） |
| 配料营养 | `AJikPirZmrpaP59L6Gqhnn` | `25708:143034` | 楼层文件第 1 行「// Figma：… 25708:N」注释；文件 key 按同页业务组件注释「AJikPirZmrpaP59L6Gqhnn / 25708:…」与 t10 取数（UI-Kits 含 25708:175995）定为 UI-Kits（仓库契约写的是 An7Yb，见报告疑虑） |
| 服务栏 | `AJikPirZmrpaP59L6Gqhnn` | `25708:143012` | 楼层文件第 1 行「// Figma：… 25708:N」注释；文件 key 按同页业务组件注释「AJikPirZmrpaP59L6Gqhnn / 25708:…」与 t10 取数（UI-Kits 含 25708:175995）定为 UI-Kits（仓库契约写的是 An7Yb，见报告疑虑） |
| 预估价明细 | `AJikPirZmrpaP59L6Gqhnn` | `25708:144104` | 楼层文件第 1 行「// Figma：… 25708:N」注释；文件 key 按同页业务组件注释「AJikPirZmrpaP59L6Gqhnn / 25708:…」与 t10 取数（UI-Kits 含 25708:175995）定为 UI-Kits（仓库契约写的是 An7Yb，见报告疑虑） |
| 首屏信息区 | `AJikPirZmrpaP59L6Gqhnn` | `25708:142904` | 楼层文件第 1 行「// Figma：… 25708:N」注释；文件 key 按同页业务组件注释「AJikPirZmrpaP59L6Gqhnn / 25708:…」与 t10 取数（UI-Kits 含 25708:175995）定为 UI-Kits（仓库契约写的是 An7Yb，见报告疑虑） |
| 灵魂菜谱 | `AJikPirZmrpaP59L6Gqhnn` | `25708:143149` | 楼层文件第 1 行「// Figma：… 25708:N」注释；文件 key 按同页业务组件注释「AJikPirZmrpaP59L6Gqhnn / 25708:…」与 t10 取数（UI-Kits 含 25708:175995）定为 UI-Kits（仓库契约写的是 An7Yb，见报告疑虑） |
| 猜你喜欢 | `AJikPirZmrpaP59L6Gqhnn` | `25708:143278` | 楼层文件第 1 行「// Figma：… 25708:N」注释；文件 key 按同页业务组件注释「AJikPirZmrpaP59L6Gqhnn / 25708:…」与 t10 取数（UI-Kits 含 25708:175995）定为 UI-Kits（仓库契约写的是 An7Yb，见报告疑虑） |
| 优惠券列表区 | `AJikPirZmrpaP59L6Gqhnn` | `25708:144209` | 楼层文件第 1 行「// Figma：… 25708:N」注释；文件 key 按同页业务组件注释「AJikPirZmrpaP59L6Gqhnn / 25708:…」与 t10 取数（UI-Kits 含 25708:175995）定为 UI-Kits（仓库契约写的是 An7Yb，见报告疑虑） |
| 关联分类 | `AJikPirZmrpaP59L6Gqhnn` | `25708:143250` | 楼层文件第 1 行「// Figma：… 25708:N」注释；文件 key 按同页业务组件注释「AJikPirZmrpaP59L6Gqhnn / 25708:…」与 t10 取数（UI-Kits 含 25708:175995）定为 UI-Kits（仓库契约写的是 An7Yb，见报告疑虑） |
| 商品主图区 | `AJikPirZmrpaP59L6Gqhnn` | `25708:142881` | 楼层文件第 1 行「// Figma：… 25708:N」注释；文件 key 按同页业务组件注释「AJikPirZmrpaP59L6Gqhnn / 25708:…」与 t10 取数（UI-Kits 含 25708:175995）定为 UI-Kits（仓库契约写的是 An7Yb，见报告疑虑） |
| 品控溯源 | `AJikPirZmrpaP59L6Gqhnn` | `25708:142952` | 楼层文件第 1 行「// Figma：… 25708:N」注释；文件 key 按同页业务组件注释「AJikPirZmrpaP59L6Gqhnn / 25708:…」与 t10 取数（UI-Kits 含 25708:175995）定为 UI-Kits（仓库契约写的是 An7Yb，见报告疑虑） |
| 常见问题 | `AJikPirZmrpaP59L6Gqhnn` | `25708:143133` | 楼层文件第 1 行「// Figma：… 25708:N」注释；文件 key 按同页业务组件注释「AJikPirZmrpaP59L6Gqhnn / 25708:…」与 t10 取数（UI-Kits 含 25708:175995）定为 UI-Kits（仓库契约写的是 An7Yb，见报告疑虑） |
| 评价区 | `AJikPirZmrpaP59L6Gqhnn` | `25708:143098` | 楼层文件第 1 行「// Figma：… 25708:N」注释；文件 key 按同页业务组件注释「AJikPirZmrpaP59L6Gqhnn / 25708:…」与 t10 取数（UI-Kits 含 25708:175995）定为 UI-Kits（仓库契约写的是 An7Yb，见报告疑虑） |
| 促销栏 | `AJikPirZmrpaP59L6Gqhnn` | `25708:142974` | 楼层文件第 1 行「// Figma：… 25708:N」注释；文件 key 按同页业务组件注释「AJikPirZmrpaP59L6Gqhnn / 25708:…」与 t10 取数（UI-Kits 含 25708:175995）定为 UI-Kits（仓库契约写的是 An7Yb，见报告疑虑） |
| 关联推荐 | `AJikPirZmrpaP59L6Gqhnn` | `25708:143259` | 楼层文件第 1 行「// Figma：… 25708:N」注释；文件 key 按同页业务组件注释「AJikPirZmrpaP59L6Gqhnn / 25708:…」与 t10 取数（UI-Kits 含 25708:175995）定为 UI-Kits（仓库契约写的是 An7Yb，见报告疑虑） |
| 图文详情 | `AJikPirZmrpaP59L6Gqhnn` | `25708:143256` | 楼层文件第 1 行「// Figma：… 25708:N」注释；文件 key 按同页业务组件注释「AJikPirZmrpaP59L6Gqhnn / 25708:…」与 t10 取数（UI-Kits 含 25708:175995）定为 UI-Kits（仓库契约写的是 An7Yb，见报告疑虑） |
| 加购栏 | `AJikPirZmrpaP59L6Gqhnn` | `25708:143283` | 业务组件 types.ts 第 2 行「参考实例: AJikPirZmrpaP59L6Gqhnn / 节点」（底部加购栏楼层沿用加购栏实例） |
| 底部加购栏 | `AJikPirZmrpaP59L6Gqhnn` | `25708:143283` | 业务组件 types.ts 第 2 行「参考实例: AJikPirZmrpaP59L6Gqhnn / 节点」（底部加购栏楼层沿用加购栏实例） |
| 半屏面板 | `AJikPirZmrpaP59L6Gqhnn` | `25708:144098` | page-engine/templates 下模板文件第 2 行「Figma 参考：… 25708:N」；文件 key 同商品详情楼层 |
| 二级页 | `AJikPirZmrpaP59L6Gqhnn` | `25708:142893` | page-engine/templates 下模板文件第 2 行「Figma 参考：… 25708:N」；文件 key 同商品详情楼层 |
| 价格 | `AJikPirZmrpaP59L6Gqhnn` | `25708:142915` | 业务组件 types.ts 第 2 行「参考实例: AJikPirZmrpaP59L6Gqhnn / 节点」（底部加购栏楼层沿用加购栏实例） |
| 商品信息列表 | `AJikPirZmrpaP59L6Gqhnn` | `25708:143257` | 业务组件 types.ts 第 2 行「参考实例: AJikPirZmrpaP59L6Gqhnn / 节点」（底部加购栏楼层沿用加购栏实例） |
| 分隔标题 | `AJikPirZmrpaP59L6Gqhnn` | `25708:143278` | 业务组件 types.ts 第 2 行「参考实例: AJikPirZmrpaP59L6Gqhnn / 节点」（底部加购栏楼层沿用加购栏实例） |
| 配料标识 | `AJikPirZmrpaP59L6Gqhnn` | `25708:143037` | 业务组件 types.ts 第 2 行「参考实例: AJikPirZmrpaP59L6Gqhnn / 节点」（底部加购栏楼层沿用加购栏实例） |
| 优惠券卡片 | `AJikPirZmrpaP59L6Gqhnn` | `25708:144224` | 业务组件 types.ts 第 2 行「参考实例: AJikPirZmrpaP59L6Gqhnn / 节点」（底部加购栏楼层沿用加购栏实例） |
| 搜索栏 | `AJikPirZmrpaP59L6Gqhnn` | `25699:17908` | 业务组件 types.ts 第 2 行「参考实例: AJikPirZmrpaP59L6Gqhnn / 节点」（底部加购栏楼层沿用加购栏实例） |
| 心智腰封 | `AJikPirZmrpaP59L6Gqhnn` | `25708:142905` | 业务组件 types.ts 第 2 行「参考实例: AJikPirZmrpaP59L6Gqhnn / 节点」（底部加购栏楼层沿用加购栏实例） |
| 疯抢价标签 | `An7YbG0EWIpL2ha3r1Wd0B` | `10145:21485` | 组件文件/rules.md 的「node: X」注释；文件 key 取旧仓库 CLAUDE.md 第 5 行「Figma 文件：An7Yb…」，与仓库契约里已有的 An7Yb 记录一致 |
| HomeIndicator | `An7YbG0EWIpL2ha3r1Wd0B` | `248:73392` | 组件文件/rules.md 的「node: X」注释；文件 key 取旧仓库 CLAUDE.md 第 5 行「Figma 文件：An7Yb…」，与仓库契约里已有的 An7Yb 记录一致 |
| 选项卡 | `An7YbG0EWIpL2ha3r1Wd0B` | `8284:16424` | 组件文件/rules.md 的「node: X」注释；文件 key 取旧仓库 CLAUDE.md 第 5 行「Figma 文件：An7Yb…」，与仓库契约里已有的 An7Yb 记录一致 |
| 键盘 | `An7YbG0EWIpL2ha3r1Wd0B` | `248:72583` | 组件文件/rules.md 的「node: X」注释；文件 key 取旧仓库 CLAUDE.md 第 5 行「Figma 文件：An7Yb…」，与仓库契约里已有的 An7Yb 记录一致 |
| 步进器 | `An7YbG0EWIpL2ha3r1Wd0B` | `10:56427` | 组件文件/rules.md 的「node: X」注释；文件 key 取旧仓库 CLAUDE.md 第 5 行「Figma 文件：An7Yb…」，与仓库契约里已有的 An7Yb 记录一致 |
| Notification | `An7YbG0EWIpL2ha3r1Wd0B` | `4131:63108` | 组件文件/rules.md 的「node: X」注释；文件 key 取旧仓库 CLAUDE.md 第 5 行「Figma 文件：An7Yb…」，与仓库契约里已有的 An7Yb 记录一致 |
| 加减号 | `An7YbG0EWIpL2ha3r1Wd0B` | `14475:13875` | 组件文件/rules.md 的「node: X」注释；文件 key 取旧仓库 CLAUDE.md 第 5 行「Figma 文件：An7Yb…」，与仓库契约里已有的 An7Yb 记录一致 |
| 金刚位 | `An7YbG0EWIpL2ha3r1Wd0B` | `1826:3646` | 组件文件/rules.md 的「node: X」注释；文件 key 取旧仓库 CLAUDE.md 第 5 行「Figma 文件：An7Yb…」，与仓库契约里已有的 An7Yb 记录一致 |
| 叮咚特色 | `An7YbG0EWIpL2ha3r1Wd0B` | `22716:25478` | 组件文件/rules.md 的「node: X」注释；文件 key 取旧仓库 CLAUDE.md 第 5 行「Figma 文件：An7Yb…」，与仓库契约里已有的 An7Yb 记录一致（rules.md 写 22716:25478 前景图 bar / 22716:25520 心智 tab，取前者） |
| 标签 | `An7YbG0EWIpL2ha3r1Wd0B` | `3617:16873` | 组件文件/rules.md 的「node: X」注释；文件 key 取旧仓库 CLAUDE.md 第 5 行「Figma 文件：An7Yb…」，与仓库契约里已有的 An7Yb 记录一致 |
| 标题栏 | `An7YbG0EWIpL2ha3r1Wd0B` | `4030:60946` | 组件文件/rules.md 的「node: X」注释；文件 key 取旧仓库 CLAUDE.md 第 5 行「Figma 文件：An7Yb…」，与仓库契约里已有的 An7Yb 记录一致 |
| Toast | `An7YbG0EWIpL2ha3r1Wd0B` | `8783:9938` | 组件文件/rules.md 的「node: X」注释；文件 key 取旧仓库 CLAUDE.md 第 5 行「Figma 文件：An7Yb…」，与仓库契约里已有的 An7Yb 记录一致 |
| 购物车按钮 | `An7YbG0EWIpL2ha3r1Wd0B` | `4553:38967` | 组件文件/rules.md 的「node: X」注释；文件 key 取旧仓库 CLAUDE.md 第 5 行「Figma 文件：An7Yb…」，与仓库契约里已有的 An7Yb 记录一致 |
| 模块标题 | `An7YbG0EWIpL2ha3r1Wd0B` | `10145:19273` | 组件文件/rules.md 的「node: X」注释；文件 key 取旧仓库 CLAUDE.md 第 5 行「Figma 文件：An7Yb…」，与仓库契约里已有的 An7Yb 记录一致 |
| 定位 | `An7YbG0EWIpL2ha3r1Wd0B` | `22716:7743` | 组件文件/rules.md 的「node: X」注释；文件 key 取旧仓库 CLAUDE.md 第 5 行「Figma 文件：An7Yb…」，与仓库契约里已有的 An7Yb 记录一致 |
| 底部导航 | `An7YbG0EWIpL2ha3r1Wd0B` | `3908:19561` | 组件文件/rules.md 的「node: X」注释；文件 key 取旧仓库 CLAUDE.md 第 5 行「Figma 文件：An7Yb…」，与仓库契约里已有的 An7Yb 记录一致 |
| 按钮 | `An7YbG0EWIpL2ha3r1Wd0B` | `8284:16216` | 组件文件/rules.md 的「node: X」注释；文件 key 取旧仓库 CLAUDE.md 第 5 行「Figma 文件：An7Yb…」，与仓库契约里已有的 An7Yb 记录一致 |
| 商品卡片 | `An7YbG0EWIpL2ha3r1Wd0B` | `4079:54295` | 组件文件/rules.md 的「node: X」注释；文件 key 取旧仓库 CLAUDE.md 第 5 行「Figma 文件：An7Yb…」，与仓库契约里已有的 An7Yb 记录一致（rules.md：单列 4079:54295 / 双列 4079:54736 / 三列 4079:55465；不区分布局的取值引用单列） |
| 商品卡片-双列 | `An7YbG0EWIpL2ha3r1Wd0B` | `4079:54736` | 组件文件/rules.md 的「node: X」注释；文件 key 取旧仓库 CLAUDE.md 第 5 行「Figma 文件：An7Yb…」，与仓库契约里已有的 An7Yb 记录一致 |
| 商品卡片-三列 | `An7YbG0EWIpL2ha3r1Wd0B` | `4079:55465` | 组件文件/rules.md 的「node: X」注释；文件 key 取旧仓库 CLAUDE.md 第 5 行「Figma 文件：An7Yb…」，与仓库契约里已有的 An7Yb 记录一致 |
| Menu | `An7YbG0EWIpL2ha3r1Wd0B` | `10479:16891` | 组件文件/rules.md 的「node: X」注释；文件 key 取旧仓库 CLAUDE.md 第 5 行「Figma 文件：An7Yb…」，与仓库契约里已有的 An7Yb 记录一致 |
| 价格文字标签 | `An7YbG0EWIpL2ha3r1Wd0B` | `10145:67460` | 组件文件/rules.md 的「node: X」注释；文件 key 取旧仓库 CLAUDE.md 第 5 行「Figma 文件：An7Yb…」，与仓库契约里已有的 An7Yb 记录一致 |
| 徽标 | `An7YbG0EWIpL2ha3r1Wd0B` | `3787:17741` | 组件文件/rules.md 的「node: X」注释；文件 key 取旧仓库 CLAUDE.md 第 5 行「Figma 文件：An7Yb…」，与仓库契约里已有的 An7Yb 记录一致 |
| 开关 | `An7YbG0EWIpL2ha3r1Wd0B` | `3815:17862` | 组件文件/rules.md 的「node: X」注释；文件 key 取旧仓库 CLAUDE.md 第 5 行「Figma 文件：An7Yb…」，与仓库契约里已有的 An7Yb 记录一致 |
| 弹窗 | `An7YbG0EWIpL2ha3r1Wd0B` | `3873:17915` | 组件文件/rules.md 的「node: X」注释；文件 key 取旧仓库 CLAUDE.md 第 5 行「Figma 文件：An7Yb…」，与仓库契约里已有的 An7Yb 记录一致 |
| 状态栏 | `An7YbG0EWIpL2ha3r1Wd0B` | `19359:28308` | 组件文件/rules.md 的「node: X」注释；文件 key 取旧仓库 CLAUDE.md 第 5 行「Figma 文件：An7Yb…」，与仓库契约里已有的 An7Yb 记录一致 |
| 选择按钮 | `An7YbG0EWIpL2ha3r1Wd0B` | `3460:14424` | 组件文件/rules.md 的「node: X」注释；文件 key 取旧仓库 CLAUDE.md 第 5 行「Figma 文件：An7Yb…」，与仓库契约里已有的 An7Yb 记录一致 |
| 标题前标签 | `An7YbG0EWIpL2ha3r1Wd0B` | `2190:4487` | 组件文件/rules.md 的「node: X」注释；文件 key 取旧仓库 CLAUDE.md 第 5 行「Figma 文件：An7Yb…」，与仓库契约里已有的 An7Yb 记录一致 |
| NoticeBar | `An7YbG0EWIpL2ha3r1Wd0B` | `8284:16421` | 组件文件/rules.md 的「node: X」注释；文件 key 取旧仓库 CLAUDE.md 第 5 行「Figma 文件：An7Yb…」，与仓库契约里已有的 An7Yb 记录一致 |
| 色板 | `An7YbG0EWIpL2ha3r1Wd0B` | `10:30648` | tokens/colors.ts 头注释「Source: Figma > Style > Colors (node 10:30648)」；文件 key 同组件库 |
| 金刚位区 | `AJikPirZmrpaP59L6Gqhnn` | `19356:26329` | 旧楼层文件没有节点注释；仓库里对应楼层契约（home-*）已记首页帧 AJik 19356:26329 |
| 今日疯抢区 | `AJikPirZmrpaP59L6Gqhnn` | `19356:26329` | 旧楼层文件没有节点注释；仓库里对应楼层契约（home-*）已记首页帧 AJik 19356:26329 |
| 叮咚特色区 | `AJikPirZmrpaP59L6Gqhnn` | `19356:26329` | 旧楼层文件没有节点注释；仓库里对应楼层契约（home-*）已记首页帧 AJik 19356:26329 |
| Banner | `AJikPirZmrpaP59L6Gqhnn` | `19356:26329` | 旧楼层文件没有节点注释；仓库里对应楼层契约（home-*）已记首页帧 AJik 19356:26329 |
| 商品瀑布流 | `AJikPirZmrpaP59L6Gqhnn` | `19356:26329` | 旧楼层文件没有节点注释；仓库里对应楼层契约（home-*）已记首页帧 AJik 19356:26329 |
| 搜索栏区 | `AJikPirZmrpaP59L6Gqhnn` | `19356:26329` | 旧楼层文件没有节点注释；仓库里对应楼层契约（home-*）已记首页帧 AJik 19356:26329 |
| 定位栏 | `AJikPirZmrpaP59L6Gqhnn` | `19356:26329` | 旧楼层文件没有节点注释；仓库里对应楼层契约（home-*）已记首页帧 AJik 19356:26329 |

## 对不上 Figma 节点、出处删去的（只留取值与用途）

- 「今日疯抢」组件（rules.md 的 Figma node 写的是名称「今日疯抢」，不是节点 id）；
- 「商品图标签-单」「分段筛选器」（源码头部只写组件名）；商品卡片的泳道、新人专区布局（没有对应节点）；
- 页面引擎与导出脚本（resolve/validate/render/schema、build-html、vite 插件）、样式文件（globals.css 等）、设计说明（DESIGN.md、CLAUDE.md）、开发页示例（component-docs、DevShell）、squircle.ts；
- `content/assets` 里商品详情 mock 图（`mocks/assets/商品详情/`）、通用商品图（`src/dev/assets/商品图/`）与一条说明——PROVENANCE.json 的 source 写 null；
- 动效时长、缓动、内联 z-index 这类代码行为取值（Figma 节点里没有对应取值，不硬挂节点）。
