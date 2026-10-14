# 弹窗类示例的预览去掉白边（设计负责人 2026-10-14）

要求：「弹窗示例的白边也修一下」。上一轮「组件预览不再用整屏设备容器」的报告（`../2026-10-14-component-preview-height-evidence/README.md`）的疑虑 2、3 就是这个问题。
分支 `fix/overlay-demo-width`，基于 main `e28743e3`，实现提交 `1d7102e6`（门禁日志 `gates/` 是这个提交之后的工作树上跑的，工作树干净）。

## 原因

`apps/docs/src/preview/PreviewComponent.tsx` 里 ui/biz 层示例的测量盒子（`measureRef`）是 `flex items-center justify-center p-24`。弹窗类示例（`Dialog`、`Sheet`、`Toast`、`Menu`、`ImageViewer`，共 12 个）自己在里面又包了一层整屏 `DeviceProvider`（390×844，遮罩要铺满一整屏才有意义）。这层整屏容器成了 24px 内边距里的 flex 子项：
- 宽度被压成 342（改前量到里面那层整屏容器相对 iframe 视口是 `[24, 24, 342, 844]`），遮罩四周露出 24px 的白边；
- 测量盒子高 = 844 + 2×24 = 892，iframe 也是 892。

## 改了什么

| 文件 | 改动 |
|---|---|
| `apps/docs/src/preview/PreviewComponent.tsx` | 测量盒子的类名 `flex items-center justify-center p-24` 后面加 `has-[>[data-ddmc-device]]:p-0`：直接子元素是整屏设备容器时内边距去掉，整屏容器占满 390 宽，iframe 高度就是 844。顶部注释与测量盒子处的注释同步 |
| `apps/docs/test/browser/component-preview-height.test.tsx` | 新增一个 describe（弹窗类 5 条 + 普通组件内边距 2 条）；旧的 Dialog 用例由新的参数化用例取代；头注释与 ImageViewer 那条的注释按新现状改（见「测试」） |

没有改示例文件、没有给 `Demo` 类型加字段、没有改 `DeviceProvider`。生成的 CSS 里是 `.has-\[\>\[data-ddmc-device\]\]\:p-0:has(>[data-ddmc-device]){padding:var(--spacing-0)}`（`docs:build` 产物里核对过）；`p-0` 用的是设计变量 `--spacing-0`，`pnpm lint:tokens` 通过。

### 为什么用 `:has()` 自动识别，不用示例元数据显式标记

- 判定条件本身就是「示例自带整屏设备容器」这个事实，从 DOM 上直接能读出来；显式标记（给 `Demo` 加字段、12 个示例逐个标）是在重复登记同一件事，将来新加的弹窗示例漏标就会重新出现白边，`:has()` 不会漏。
- 改动面最小：一处类名，不碰示例文件（示例文件还是 `ui` 包的契约/源码展示的一部分，改它会牵动示例源码展示、缩略图的源码哈希）。
- 代价：`:has()` 要 Chrome 105 / Safari 15.4 / Firefox 121 以上；更老的浏览器里不识别这条规则，退回改前的样子（有白边，仍能用）。文档站面向开发者，可以接受（疑虑 2）。
- 只认**直接子元素**（`>`）：测量盒子的后代里更深处出现 `[data-ddmc-device]` 不会去掉内边距。当前 ui/biz 层其余 202 个示例里没有任何一个的直接子元素是设备容器（全量比对见下面）。

## 逐个示例检查：改前改后

方法（脚本在 `scripts/`，拷自上一轮的 `survey-demos.mjs`、`survey-shell.mjs`、`compare-surveys.mjs`，`survey-demos.mjs` 只加了「里面那层整屏容器相对视口的位置与尺寸」`innerDevice` 一项测量；Playwright Chromium，开发服务器在工作树里起，端口 5293，用完已关）：

1. `survey-demos.mjs`：文档站全部 **287 个示例**（ui 180、biz 34、blocks 楼层 60、骨架 13）各开一个页面，视口宽 390、高 = 示例卡片给 iframe 的高度（骨架整屏 844），量：示例上报的内容高度、文档 `scrollHeight`/`clientHeight`、`scrollTop` 设 100 读回的值、设备容器尺寸、里面那层整屏容器的位置与尺寸、以最外层设备容器为定位基准的绝对定位元素、**每个元素的几何**（相对设备容器左上角的 x、y、宽、高，1/100 像素）、视口截图。「改前」是本分支的基点 `e28743e3`（改代码之前起的开发服务器，先量），「改后」是同一个开发服务器热更新之后再量。
2. `compare-surveys.mjs`：逐个示例比较（`survey/compare-before-after.txt`）。
3. `survey-shell.mjs`：在**真实的文档站外壳**里打开全部 95 个组件页，量每个预览 iframe（382 个：287 个示例 + 95 个「用法」预览）。「改前」是把 `PreviewComponent.tsx` 临时换回 `e28743e3` 的版本量一遍，量完换回来（当时还没提交，换回的是工作区里保存的改后版本，`git diff --stat` 核对已恢复）；结果 `survey/shell-before.json`、`survey/shell-after.json`，比较 `survey/shell-compare.txt`。

### 结论

| | 改前 | 改后 |
|---|---|---|
| 287 个示例里文档比 iframe 高（能滚） | 0 | 0 |
| `scrollTop` 设 100 读回非 0 | 0 | 0 |
| 真实外壳里 382 个预览 iframe 能滚的 | 0 | 0 |
| **版面有差异的示例**（iframe 高度、定位元素、元素几何、截图尺寸任一不同） | | **12 个，正是弹窗类那 12 个**（见下表） |
| 其余 275 个示例：iframe 高度、定位元素、每个元素的几何 | | 逐个完全一致 |
| 其余 275 个示例：视口截图（逐像素） | | **0 个有任何像素不同**（最大通道差 0） |
| 骨架 13 个（含 SheetTemplate 4 个里面也有一层整屏容器） | iframe 844、外层 844 | 不变 |
| 真实外壳里 iframe 高度、文档高度、设备容器高度任一有变化的 | | 17 个 = 弹窗类 12 个示例各自的示例预览 + 其中 5 个组件页的「用法」预览（Dialog/feedback、Menu、Sheet/auto、Toast、ImageViewer/single）；其余 365 个逐项相同 |

上一轮的比较里有 85 个示例「截图有几个到几千个像素不同」，是因为改前根文档能滚、改后不能滚带来的栅格化差别；这次改前改后根文档的滚动状态都一样（都滚不动），所以那类噪声没有了，其余示例逐像素相同。

### 渲染有变化的 12 个示例（逐个列出，`survey/overlay-demos.txt`）

| 示例 | iframe 高 改前 → 改后 | 里面整屏容器 `[x, y, 宽, 高]` 改前 → 改后 |
|---|---|---|
| Dialog/feedback、confirm、input、stacked、multi-actions、scrollable（6 个） | 892 → 844 | `[24, 24, 342, 844]` → `[0, 0, 390, 844]` |
| Sheet/auto、Sheet/max85 | 892 → 844 | 同上 |
| Toast/basic | 892 → 844 | 同上 |
| Menu/default | 892 → 844 | 同上 |
| ImageViewer/single、multi | 892 → 844 | 同上 |

12 个示例的外层设备容器都从 `[390, 892]` 变成 `[390, 844]`；文档仍滚不动。

可见的变化：
- Dialog、Sheet、ImageViewer：灰色遮罩铺满 390×844，四周没有白边；Dialog 卡片宽度（`dialog.width`）没变、水平位置也没变（改前居中在 342 宽的容器里再偏 24，改后居中在 390 宽的整屏里，都是离左边 35），相对整屏容器的竖直位置不变（整屏容器贴到 iframe 顶上，所以在 iframe 里整体上移 24）。
- Sheet/auto：面板底边贴整屏容器下沿（改前贴 868，再下面 24px 是白边）。
- Toast、Menu：本来没有遮罩，改前那 24px 白边是整屏容器与 iframe 之间的空隙；改后相对整屏容器的位置不变（Toast 在整屏中心，Menu 在右上），整屏容器贴到 iframe 的四边。
- ImageViewer：整屏容器占满 iframe，底部工具条与「关闭」按钮贴 iframe 底边（改前整屏容器离 iframe 底还有 24px 的白边）。

## 测试（先 RED）

`apps/docs/test/browser/component-preview-height.test.tsx`：真实 `ExamplePreview`（真实 iframe、真实 postMessage 高度上报），断言几何事实，不是类名。该文件 9 条 → 15 条。

新增 describe「弹窗类示例：整屏容器占满预览，遮罩四周没有白边」：

- `it.each` 5 条（Dialog/confirm、Sheet/auto、Toast/basic、Menu/default、ImageViewer/single）：嵌套两层 `[data-ddmc-device]`；iframe 宽高 = `[390, 844]`；里面整屏容器相对 iframe 视口 `[0, 0, 390, 844]`（宽 = iframe 宽、左边距 0）；外层设备容器高 844；iframe 里文档滚不动（`scrollHeight ≤ clientHeight`，`scrollTop` 设 100 读回 0）；外层容器 `scrollHeight ≤ clientHeight`、`scrollTop` 为 0。尺寸都从设计变量取（`values.layout.screen`），不写死。
- 普通组件 2 条（Button 的用法示例、biz 层 ProductCard）：测量盒子四边内边距都是 `values.space['24']`，示例上沿离 iframe 顶 24，iframe 高 = 示例高 + 2×24，文档滚不动。这两条改前改后都过（守卫：别把普通组件的内边距也去掉）。

RED（`red/docs-overlay-demo-width.txt`，只改了测试、`PreviewComponent.tsx` 还是改前的版本）：15 条里 5 条失败，正是 5 条弹窗类，差值一次列全：

```
期望 { iframe: [390, 844], device: [0, 0, 390, 844] }
实际 { iframe: [390, 892], device: [24, 24, 342, 844] }
```

另外 10 条（含 2 条普通组件内边距的守卫）本来就过。实现之后 15 条全过。

### 原有断言里的改动（逐条）

| 位置 | 原来 | 现在 |
|---|---|---|
| 头注释 | 没有这一条 | 补一段：测量盒子的直接子元素是整屏设备容器时不加内边距 |
| 原「弹窗类示例（Dialog 的 confirm）」用例 | 只钉「里面整屏容器 844 高」「外层高 ≥ 844」「外层高 = iframe 高」，注释写「宽度会被压到 342，这是原来就有的样子，这次不动它」 | 整条删除，由新的参数化用例取代（Dialog/confirm 在其中）：里面整屏容器 844 高仍在，「外层高 ≥ 844」收紧成 `= 844`，「外层 = iframe 高」改成 iframe 本身 = 844，并加了宽、左边距、外层 `scrollTop`；那句 342 的说法去掉 |
| ImageViewer「外层设备容器不会被焦点滚动」的注释 | 「内容 892 高（里面整屏容器 844 + 预览内边距 48）」是改前的原因说明 | 保留原因说明，补一句「弹窗类示例不再加预览内边距之后，外层与内容都是 844，这条仍然成立」；断言本身没改，仍通过 |

整个文件里写字面值 892 的只有那条注释；没有断言写 892（原来的断言用 `DEVICE.height` 与 iframe 高度比较）。

## 门禁（`gates/`，全部在工作树里，提交之后跑的）

| 命令 | 结果 | 日志 |
|---|---|---|
| `pnpm tokens:build` | exit 0；`packages/tokens/dist/` 除 `generatedAt` 时间戳外与提交逐字节一致（两个文件去掉时间戳后的摘要与 `HEAD` 相同；时间戳那一行没有提交，已用 `git checkout` 还原） | `tokens-build.txt` |
| `pnpm -r run typecheck` | exit 0 | `typecheck.txt` |
| `pnpm lint:tokens` | exit 0，547 个文件，没有写死的数值 | `lint-tokens.txt` |
| `pnpm -r run test` | exit 0，一次通过，没有重跑：11 个包 251 个测试文件，8,277 条通过、4 条跳过（`apps/export` 原有）；其中 `apps/docs` 60 个文件 1,344 条（含本文件 15 条）、`packages/ui` 53 个文件 2,132 条、`tools/structure` 9 个文件 1,389 条（独立性、Figma 出处检查在内） | `test.txt` |
| `pnpm docs:build` | exit 0，首屏（index.html 同步加载的 JS）308,125 字节，3 个文件，预算 600,000；与上一轮手机外壳评审修复后的首屏数相同 | `docs-build.txt` |
| `pnpm export` | exit 0，7 页都在 2253 KB 预算内（下表） | `export.txt` |
| `pnpm governance check --phase 0..6` | 没有新增漂移：阶段 0/1/2/3/6 待确认项 1/3/5/6/2 条（exit 1 是「还有待确认项」的原有状态）、阶段 4/5 没有（exit 0），与上一轮输出逐阶段一致（`governance/` 没有改动） | `governance.txt` |

覆盖率普查（99.5%、1810/1819、41 条例外）没有碰：没有改普查、契约、设计变量、治理 JSON；普查相关测试在全量里通过。

### 导出 7 页字节（改前改后逐页相同）

`PreviewComponent.tsx` 不在导出的依赖里。为了不靠推断，我把 `PreviewComponent.tsx` 和测试文件临时换回 `e28743e3` 的版本跑了一遍 `pnpm export`（`gates/export-base.txt`、`gates/export-bytes-before.txt`），再换回 `HEAD`（`git status` 干净）跑了改后（`export.txt`、`gates/export-bytes-after.txt`）：

| 页面 | 改前（`e28743e3`，字节） | 改后 | 余量（2.2 MiB = 2,306,867） |
|---|---|---|---|
| cart | 904,935 | 904,935 | 1,401,932 |
| category | 1,598,109 | 1,598,109 | 708,758 |
| checkout | 651,332 | 651,332 | 1,655,535 |
| **home** | 2,289,901 | 2,289,901 | **16,966** |
| order-detail | 943,467 | 943,467 | 1,363,400 |
| product-detail | 1,158,430 | 1,158,430 | 1,148,437 |
| profile | 1,095,734 | 1,095,734 | 1,211,133 |

首页改前 2,289,901、余量 16,966，与公共约束里写的「2,289,742 / 17,125」不一致（多 159 字节）：这是基点 `e28743e3` 本身的数，这次改动是 0 字节。159 字节的来源我没有追查（基点最近一次是合并暗黑模式取色的决定 `e41adbaa`，可能与它有关，只是推测）。

## 缩略图

「全部组件」页缩略图不受影响：取景页 `apps/docs/scripts/thumbnail-capture/main.tsx` 直接 `demo.render()`，不经过 `PreviewComponent`（grep 核对：只有注释提到它的名字，没有 import）；`apps/docs/test/thumbnails.test.ts` 在全量里通过。本轮没有重新生成缩略图（没有碰示例源码与截图基准）。

## 截图（`screenshots/`，Playwright Chromium，无损 PNG，左改前右改后，品红是「这里没有内容」，改后矮 48 所以底部有一截品红）

截图取自 `survey-demos.mjs` 的视口截图（宽 390，高 = 示例卡片给 iframe 的高度，改前 390×892、改后 390×844），1 倍像素；拼图脚本 `scripts/compose-overlay.mjs`。

- `before-after-Dialog-confirm.png`：改前遮罩四周留白（左 24、上 24、右 24、下 24），改后遮罩铺满。
- `before-after-Sheet-auto.png`：同上，面板贴底边。
- `before-after-Toast-basic.png`：Toast 本来没有遮罩，位置相对整屏容器不变（整屏中心）。
- `before-after-Menu-default.png`、`before-after-ImageViewer-single.png`：同上。
- `before-after-all-12.png`：12 个弹窗类示例的总图（四列，每对上面一条标签：示例名与 iframe 高度改前 → 改后）。

全量 287 个示例的逐个截图没有提交（改前改后各约 4 MB，脚本能重跑出来）；摘要在 `survey/`。

## 疑虑

1. **12 个弹窗类示例的画面变了**：这是要的修复，但画面确实变了（遮罩铺满、iframe 矮 48），请设计负责人过一眼 `before-after-*.png`。
2. **`:has()` 的浏览器支持**：Chrome 105 / Safari 15.4 / Firefox 121 以上才生效，更老的浏览器退回改前的样子（有白边，可用）；我只在 Playwright Chromium 里验证过，没有在 WebKit/Firefox 里看过。
3. **Menu 示例贴在整屏容器的右边缘**：改前它也贴自己容器（342 宽）的右边缘，只是那个容器离 iframe 右边有 24px 空隙看着不贴；现在整屏容器占满 iframe，Menu 贴 iframe 右边缘。这是 `Menu` 自己的定位（右边距 0）决定的，与本次无关，如果设计觉得应该留出屏幕边距，是 `Menu` 的另一个任务。
4. 判定只看「直接子元素是 `[data-ddmc-device]`」：将来要是有 ui/biz 层示例把自己的 `DeviceProvider` 再包一层 div，就识别不到、仍会带内边距；目前 ui/biz 的 214 个示例里没有这种写法（弹窗类 12 个都是 `DeviceProvider` 直接作为示例的根）。如果将来有，改成显式标记的代价很小。
5. 一个示例如果直接子元素是 `DeviceProvider size="content"`（非整屏）也会被去掉内边距；目前没有这种示例。
6. 首页导出的余量是 16,966 字节（公共约束写的是 17,125，见上面的导出一节）：不是这次引起的，但是余量确实在被基点上的其他改动一点点吃掉。
7. `gates/governance.txt` 是 `pnpm governance check` 的原始输出，里面带着治理 JSON 原文里本来就有的出处词句（上一轮的同名日志逐字相同），不是现行内容；`tools/structure` 的独立性检查（`independent-repo.test.ts`）在写完报告之后又单独跑了一遍，9 个文件 1,389 条通过。
