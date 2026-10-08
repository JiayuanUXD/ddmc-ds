# 接手 T10 证据：D-2 取数（Figma 两帧与相关组件）

本任务新增命令 `pnpm census nodes`（`tools/figma/src/pull-nodes.ts`、`cli.ts` 子命令 `nodes`），用它从 Figma 文件 `AJikPirZmrpaP59L6Gqhnn`「DDMC APP UI Kits」（版本 `2407877886408224288`）取回 `提单页` 25720:188895、`订单详情_配送中` 25708:175995 两帧与计划 Task 10 Step 4 列出的全部组件，写出原始 JSON、可读树、切图，再整理成 **`inventory.md`——T11–T13 的唯一取数依据**。本任务不改设计变量、楼层与页面。

令牌：只从工作树根 `.env.local` 读（`loadToken`），只放在发往 `https://api.figma.com` 的请求头里；下载切图（S3 地址）不带令牌；令牌不出现在任何输出、日志或文件里。按 P6 的正则扫描本目录（`grep -rnE 'figd_[A-Za-z0-9_-]{8,}' t10-figma`），结果为空。

## 命令（在工作树根运行，原始输出与 `exit=` 见对应日志）

| 日志 | 命令 | 结果 |
|---|---|---|
| `pull-1-nodes.log` | `pnpm census nodes --file AJikPirZmrpaP59L6Gqhnn --ids <两帧 + 计划列出的 26 个组件/实例> --out <本目录>` | 28 个节点，1 次接口请求 |
| `pull-2-component-sets.log` | 同上，`--ids 4470:134364,5702:192101,10139:52282,10079:54910,19516:58225,19516:58272,21814:32818,13750:16733,21814:31683,19277:26575,1:421` | 11 个组件集，1 次请求 |
| `pull-3-images.log` | `--images <计划列出的 8 个切图 + 树里所有 fill=IMAGE 的图层，共 35 个> --scale 3` | 34 张；广告位图片 `I25708:176020;1:19787` 是 `visible=false`，Figma 不给导出地址 |
| `pull-4-ad-images.log` | `--images 25708:176020,I25708:176020;1:19788` | 广告位整块与字标 |
| `pull-5-extra-images.log` | `--images 25708:176045,I25708:176024;10204:24285` | 标题栏红包、小贴士图标 |
| `fix1/pull-7-resolve-remote.log` | 修复轮 1：`--ids <32 个存根> --out remote --resolve-remote`（第一版遇到 404 就停） | 查第一个 key（`1:421` 的组件集）就 404，停下；原始响应在 `fix1/first-attempt/` |
| `fix1/pull-8-resolve-remote.log` | 同上（改为 404 存证后接着查下一个，403 仍然停下） | 7 个取回（库文件 `An7YbG0EWIpL2ha3r1Wd0B`）、25 个 404，共 34 次请求 |
| `pull-6-icon-images.log` | `--images I25708:176004;10204:53729,I25708:176004;10204:53734,25720:188928,25708:176030,25720:188944` | 图标库里没有的 5 个图标/选择器 |

组件集取的是两个指定组件的所属集合：`10204:23480` 订单操作本身是独立组件（不属于任何组件集，变化靠两个布尔属性），`4470:134365` 属于 `4470:134364` 甬道商卡；其余 10 个集合是帧里用到的实例所属的集合，为了拿到变体名与属性定义一并取了。

## 已知的取数限制

- 首轮取回的 39 个节点里有 32 个 `children` 为空。原因是它们都是远程库组件的引用存根，首轮误判成了接口限制。修复轮用 `--resolve-remote` 去库文件补取：7 个取回，见 `remote/`；25 个按 key 查不到，返回 404，原始响应已存证。详见 `inventory.md` 第 2.5 节。
- 切图总体积 748 KB（43 张），远低于 30 MB，全部保留。两组商品图各自都是同一张占位图（md5 见 `inventory.md` 第 3 节）。
- 单个 JSON 最大 2.2 MB（`nodes/25708-175995.json`），都不到 5 MB，没有 gzip（命令超过 5 MB 时会自动写成 `.json.gz`）。

## 测试（先失败、后通过）

- `red-pull-nodes.log`：先写 `tools/figma/test/pull-nodes.test.ts`，实现文件还不存在时运行，失败（`exit=1`）。测试全部用注入的 fetch 替身：发往 api.figma.com 的请求带令牌、其它主机的下载不带；写出的所有文件不含令牌；`visible=false`、字号/行高/字重/字距、`componentProperties`、`fill=IMAGE`；403 报错不含令牌并提示「令牌无效或无权访问该文件」；其它失败状态报错不含令牌；429 按 Retry-After 退避、最多重试 3 次；切图地址为 null 时记为缺失；超过阈值写 `.json.gz`。
- `red-pull-nodes-stroke-sides.log`、`red-pull-nodes-text-deco.log`：取数后发现可读树缺了「只有部分边有描边」（例如商品卡片只有下边线）与删除线/最多行数，先补失败用例，再改 `renderTree`。改完用 `../scripts/t10-render-trees.ts` 从已保存的 JSON 离线重写 `trees/`，没有再请求 Figma。
- `fix1/red-fix1.log`、`fix1/red-fix1-lookup-404.log`：修复轮先写的失败用例。内容：远程组件经 key 解析后去库文件取；403 存证并停下；按 key 查不到（404）存证后继续；log 回调里不出现令牌（429、5xx、网络错误各走一遍）；限流报错不再重复「限流：」；全零的 radii 不输出。`fix1/green-figma-tools.log`：修复后的全套结果。
- `green-figma-tools.log`：`pnpm --filter @ddmc-ds/figma-tools exec vitest run`，23 个文件 394 条全部通过；`typecheck-figma-tools.log`：`tsc` 通过。

## 取值对照

`value-map.md`（两帧）、`value-map-components.md`（订单操作、商品卡片、甬道商卡组件集、小哥面板）由 `../scripts/t10-map-values.ts` 生成：

```
pnpm --silent --filter @ddmc-ds/figma-tools exec tsx $EVI/scripts/t10-map-values.ts $EVI/t10-figma $WT/packages/tokens/dist/tokens.json "25720:188895,25708:175995" "$(cat $EVI/t10-figma/value-map-skip.txt)"
pnpm --silent --filter @ddmc-ds/figma-tools exec tsx $EVI/scripts/t10-map-values.ts $EVI/t10-figma $WT/packages/tokens/dist/tokens.json "10204:23480,10204:25180,4470:134364,10204:53878" "$(cat $EVI/t10-figma/value-map-skip.txt)"
```

`value-map-skip.txt` 是不计入对照的子树（按切图还原的插画/图标与 ui 已有的 StatusBar）。

## 文件

- `inventory.md`：模块表、订单操作属性与状态、组件取值、切图清单、T2 复核、变量映射摘要、与现有实现的差异、待确认触发点。
- `nodes/*.json`（39）、`trees/*.txt`（39）、`images/*.png`（43）。
- `value-map.md`、`value-map-components.md`、`value-map-skip.txt`。
- `pull-*.log`、`red-*.log`、`green-figma-tools.log`、`typecheck-figma-tools.log`。
- 门禁（P1，干净检出）：首轮在 `gates/`，修复轮在 `fix1/gates/`，被验证的提交号在各自的 `commit.txt`。
- 脚本：`../scripts/t10-map-values.ts`、`../scripts/t10-render-trees.ts`。
