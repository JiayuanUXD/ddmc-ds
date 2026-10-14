# 组件示例预览不再用整屏高的设备容器（设计负责人 2026-10-14）

反馈：「去掉组件画布内的设备外壳，否则会产生滚动条」。附图是文档站组件页的示例预览：鼠标在预览上滚动之后，预览里的组件被滚走一截，右边出现滚动条；开发者工具里选中的是 `<div data-ddmc-device="true" class="relative overflow-hidden">`。
分支 `fix/component-preview-height`，基于 main `b57cbeb9`，实现提交 `033e2d3c`（门禁日志 `gates/` 是这个提交之前同一份工作区上跑的，源码与提交一致）。这里的「设备外壳」指的是 `DeviceProvider` 的设备容器（`[data-ddmc-device]`），不是 App 页面预览的手机外壳 `DeviceShell`（那个组件预览本来就不加）。

## 原因

- `apps/docs/src/preview/PreviewComponent.tsx`：非骨架的示例也包在 `<DeviceProvider>` 里，`DeviceProvider` 把容器固定成 `layout.screen` 390×844。
- `apps/docs/src/pages/components/ExampleCard.tsx`：预览 iframe 的高度取示例内容的实测高度（`PreviewComponent` 里 `measureRef` 那个盒子，经 postMessage 上报）。
- 结果：按钮页「用法」预览 iframe 高 78，里面的文档高 844（`scrollingElement.scrollHeight` = 844），滚轮一滚，容器下面的空白被滚上来，组件被滚走。所有非骨架示例都是这样（见下面的量法：287 个示例里 262 个能滚）。

## 改了什么

| 文件 | 改动 |
|---|---|
| `packages/ui/src/device/DeviceProvider.tsx` | 新增可选属性 `size?: 'screen' \| 'content'`，默认 `'screen'`（390×844，与原来一样）；`'content'` 时宽度仍是 `layout.screen.width`、不设高度。`relative`、`overflow-hidden`、`data-ddmc-device`、`data-theme`、浮层挂载、滚动锁、夜间蒙层都不动。属性与组件的注释同步更新 |
| `apps/docs/src/preview/PreviewComponent.tsx` | 非骨架分支与「未找到示例」分支改用 `size="content"`；骨架保持默认整屏。楼层层的 `measureRef` 加 `flow-root`（见下一节「中途发现」）。顶部注释里「按设备宽度（390×844）渲染」的说法改成按类型说明 |
| `apps/docs/src/pages/components/ExampleCard.tsx` | 顶部注释补一句预览里的设备容器也跟着内容走 |
| `packages/ui/test/browser/device-size.test.tsx` | 新增 4 条（`DeviceProvider` 的 `size`） |
| `apps/docs/test/browser/component-preview-height.test.tsx`（新文件） | 7 条（预览 iframe 不能被滚动等） |

`DeviceProvider` 没有规则文档、契约、治理项或 AI 上下文列它的属性（查过 `packages/ui/README.md`、`docs/guides/`、`governance/`、各 `rules.md`：只在「怎么用浮层」里提到要包一层 `DeviceProvider`，没有属性表），所以只有代码注释要同步。默认值不变，所以页面渲染器（`PageView`）、骨架示例、浮层示例、各包截图基准、导出都不受影响，下面用测试与导出字节证明。

### 中途发现：楼层的页边距让 iframe 比文档矮 9px，修成 `flow-root`

第一版只改了 `size="content"`，ui、biz、blocks 的头几个用例都过了，但逐个示例量（下一节）发现 35 个楼层示例仍然能滚 9px（文档 135、iframe 126 这类）。原因：楼层根节点带 `mt-page-gutter`（9），楼层层的 `measureRef` 是普通块，上外边距穿过它（外边距折叠）算到它外面，`measureRef` 的高度因此少了这 9px（它自己下移了 9px），而设备容器包得住这 9px，于是 iframe 比文档矮。原来这 9px 被整屏容器遮住了，只是「也能滚」；楼层底部那 9px 本来就被 iframe 裁掉（见下面「渲染有变化的示例」）。
修法：楼层层的 `measureRef` 加 `flow-root`（`display: flow-root`，自成块格式化上下文，外边距留在盒子里）。ui/biz 层的 `measureRef` 本来就是 flex 容器，不折叠，不用改。
新增了一条先 RED 的用例（`PromoBar`，`red/docs-component-preview-height-margin.txt`：把 `flow-root` 临时拿掉，文档 135、iframe 126，失败）。

## 逐个示例检查：改前改后渲染是否一样

方法（脚本都在 `scripts/`，Playwright Chromium，开发服务器在工作树里起，端口 5291，用完已关）：

1. `survey-demos.mjs`：对文档站全部 **287 个示例**（ui 180、biz 34、blocks 楼层 60、骨架 13）各开一个页面，视口宽 390、高 = 示例卡片给 iframe 的高度（骨架是整屏 844），量：示例上报的内容高度、文档 `scrollHeight`/`clientHeight`、`scrollTop` 设成 100 读回的值、设备容器尺寸、**以最外层设备容器为定位基准的绝对定位元素**、**每个元素的几何**（相对设备容器左上角的 x、y、宽、高，1/100 像素）、视口截图。
   「改前」是把 `PreviewComponent.tsx` 临时换回 `b57cbeb9` 的版本跑同一个开发服务器，量完换回来（`git diff` 核对已恢复）；「改后」是当前工作区。
2. `compare-surveys.mjs`：逐个示例比两次的结果（`survey/compare-before-after.txt`）。
3. 对照实验（`survey/compare-control-padded.txt`）：改后截图前给文档在设备容器下面补一块空白（`PAD_TO_SCREEN=1`），让根文档重新「比 iframe 高、能滚」，再和改前比。
4. `survey-shell.mjs`：在**真实的文档站外壳**里打开全部 95 个组件页，量每个预览 iframe（382 个：287 个示例 + 95 个「用法」预览；其中 13 个高度带小数，如 293.531px、313.5px）（`survey/shell-before.json`、`survey/shell-after.json`）。

### 结论

| | 改前 | 改后 |
|---|---|---|
| 示例预览里文档比 iframe 高（survey-demos，287 个） | 262 个（全部 274 个非骨架里，除去 12 个弹窗示例） | **0 个** |
| `scrollTop` 设 100 读回非 0 | 262 个 | **0 个** |
| 真实外壳里能滚的预览 iframe（survey-shell，382 个） | 349 个 | **0 个**（含 13 个带小数高度的） |
| 骨架示例（13 个）：设备容器与 iframe 高度 | 844、844 | 844、844，不变 |
| 以最外层设备容器为基准的绝对定位元素 | 0 个示例有 | 0 个示例有（改后没有东西会跑到「原来在 844 底部、看不见」的位置） |
| 每个元素的几何（相对设备容器） | | 285 个示例逐元素完全一致；2 个不同（ImageViewer 的 single、multi，见下） |

「有没有示例把东西定位到设备容器底部」：没有。全部 287 个示例里，以最外层设备容器为定位基准的绝对定位元素为 0（`position: absolute` 且 `offsetParent` 是最外层设备容器）；`position: fixed` 只有 `Toast/basic` 的 2 个，相对 iframe 视口，iframe 高度不变，所以位置不变。

### 渲染有变化的示例（共 44 个，逐个列出）

**A. 楼层示例，iframe 变高（35 个，截图对照见 `changed-PromoBar-default.png`、`changed-HomeBanner-default.png`，左改前右改后）**
`flow-root` 把楼层自己的页边距收进了测量盒子，iframe 高度多出来的就是这段外边距，示例内容的位置不变、元素几何逐个一样；改前楼层底部这几个像素被 iframe 裁掉（上面的图里，改前圆角、内边距的底部是缺的），改后完整。

| 示例 | 改前 iframe 高 | 改后 | 差 |
|---|---|---|---|
| PromoBar/default | 126 | 135 | +9 |
| ServiceBar/default | 126 | 135 | +9 |
| ReviewArea/default | 344 | 353 | +9 |
| Faq/default | 169 | 178 | +9 |
| QualityTraceability/default | 84 | 93 | +9 |
| SoulRecipe/default | 390 | 399 | +9 |
| IngredientNutrition/default | 322 | 331 | +9 |
| RichTextDetail/default | 838 | 847 | +9 |
| HomeBanner/default | 112 | 124 | +12 |
| HomeIconGrid/default | 82 | 91 | +9 |
| HomeTodayFrenzy/default | 150 | 159 | +9 |
| HomeFeatures/default | 118 | 127 | +9 |
| ProfileBenefitBar/default | 72 | 81 | +9 |
| ProfileOrderBelt/default | 127 | 136 | +9 |
| ProfileOrderBelt/empty-badge | 127 | 136 | +9 |
| ProfileAdRow/default | 84 | 93 | +9 |
| ProfileServiceGrid/default | 148 | 157 | +9 |
| CheckoutAddressDelivery/default | 182 | 191 | +9 |
| PageNotice/default | 34 | 43 | +9 |
| PageNotice/white-button | 36 | 45 | +9 |
| PageNotice/with-action | 40 | 49 | +9 |
| CheckoutMemberCard/default | 76 | 85 | +9 |
| CheckoutPriceDetail/default | 307 | 316 | +9 |
| OrderStatusHeader/default | 24 | 33 | +9 |
| OrderRiderPanel/default | 59 | 68 | +9 |
| OrderInfoRows/default | 108 | 117 | +9 |
| OrderRewardEntry/default | 45 | 54 | +9 |
| AdSlot/default | 75 | 84 | +9 |
| OrderActionBar/pending-payment | 177 | 186 | +9 |
| OrderActionBar/delivering | 137 | 146 | +9 |
| OrderActionBar/delivering-add-items | 137 | 146 | +9 |
| OrderItem/default | 701 | 710 | +9 |
| OrderItem/with-refund | 147 | 156 | +9 |
| OrderItemCorridor/default | 106 | 115 | +9 |
| OrderItemCorridor/with-tags | 128 | 137 | +9 |

（HomeBanner 的 +12：改前上报 111.59、改后 123.59，高度表里按四舍五入列整数。）

**B. 弹窗类示例，里面整屏容器的最后 24px 不再被裁（9 个：Dialog 6 个、Sheet/auto、ImageViewer/single、ImageViewer/multi；截图对照见 `changed-Dialog-confirm.png`、`changed-Sheet-auto.png`、`changed-ImageViewer-single.png`，左改前右改后）**
这些示例自己在里面又包了一层整屏 `DeviceProvider`（简报第 3 点，结构不动），预览入口给 ui 层示例加 24px 内边距，所以里面那层整屏容器在 iframe 里是 24..868，改前外层固定 844 高、`overflow: hidden`，把它最后的 24px 裁掉了；改后外层跟着内容（892）走，不再裁。可见的变化：
- Dialog 六个：灰色遮罩改前 342×820，改后 342×844（多出下面 24px 的灰）；
- Sheet/auto：改前面板底部被裁，「已为你自动选择最优惠的组合」那一行看不见，改后看得见；
- ImageViewer：改前量到 `overflow: hidden` 的外层容器 `scrollTop` = 12（改后 0），里面的内容整体上移 12px，「关闭」按钮被裁掉一部分；焦点在「关闭」按钮上，应是焦点把它滚进了可见区域（外层 844 高、内容 892 高才滚得动）。改后外层与内容一样高，不位移，整个容器完整（这两个就是上面几何不一致的那 2 个）。

iframe 高度仍是 892（= 844 + 预览内边距 48），没有变，文档不比 iframe 高，滚不动。Sheet/max85、Toast、Menu 三个像素逐点不变（被裁掉的 24px 本来是白的/空的）。骨架 SheetTemplate 的 4 个示例（骨架，整屏，里面也有一层整屏容器）不变。

**其余 243 个示例像素与几何都没变。** 原始比较（`survey/compare-before-after.txt`）里还有 85 个示例「截图有几个到几千个像素不同、最大通道差 1–55」，几何逐元素都一样；对照实验（补一块空白让根文档重新能滚）之后这些差别全部消失，只剩上面 B 类的 9 个（`survey/compare-control-padded.txt`）。所以那些差别是栅格化层面的：根文档能不能滚会改变抗锯齿、图块边界，和版面无关。

## 缩略图

「全部组件」页的缩略图（`pnpm docs:thumbnails`）**不受影响**，依据：

1. 取景页 `apps/docs/scripts/thumbnail-capture/main.tsx` 直接 `demo.render()`，不经过 `PreviewComponent`，也不加 `DeviceProvider`；弹窗类示例里自己带的 `DeviceProvider` 是默认的整屏，没动。
2. `sources.json` 记的是第一个示例的源码哈希与各包截图基准图的哈希，示例源码、截图基准都没改；`test/thumbnails.test.ts` 通过。
3. 直接重新生成了一遍：`pnpm docs:thumbnails`（`gates/docs-thumbnails.txt`，95 个契约，浅色、暗色各 95 张）之后 `git status apps/docs/src/thumbnails` 为空，190 张 webp、两份 manifest、`sources.json` 逐字节没变。

## 测试（先 RED）

新增 11 条：ui 4 条、文档站 7 条。原有断言一条没改（文档站原有的预览测试 `preview-rendering.test.tsx`、`component-page.test.tsx`、`preview-theme.test.tsx` 等照旧通过）。

- `packages/ui/test/browser/device-size.test.tsx`（`DeviceProvider` 的 `size`）：不传 `size` 与 `size="screen"` 都是 390×844（默认不变）；`size="content"` 宽 390、高等于内容高度（120）；内容比一屏高（964）时容器跟着变高；`size="content"` 下 `relative` + `overflow: hidden`、`data-ddmc-device`、`data-theme`、`useDeviceContainer()` 仍是这个容器。
- `apps/docs/test/browser/component-preview-height.test.tsx`：真实的 `ExamplePreview`（真实 iframe、真实 postMessage 高度上报）。ui（Button）、biz（ProductCard）、blocks 非骨架（ProductGallery、带页边距的 PromoBar）：iframe 里文档不比 iframe 高、`scrollTop` 设 100 读回 0、示例底边在 iframe 里（没被裁）、设备容器宽 390、高度是内容高度（不是 844）；Dialog 的 confirm：同样滚不动，里面整屏容器仍是 844 高，外层与 iframe 高度一致；骨架 SecondaryTemplate：iframe、设备容器都是 844 高；「未找到示例」：设备容器高度只是那一行提示。

RED（`red/`）：

- `red/ui-device-size.txt`：6 条里 2 条失败（`size="content"` 读到 844 而不是 120、844 而不是 964）；另外 4 条（含默认 390×844、`relative`/`overflow` 等不变的守卫）本来就过，它们守的是「不能被改坏」。
- `red/docs-component-preview-height.txt`：当时 6 条里 5 条失败：Button 文档高 844 > iframe 78、ProductCard 844 > 333、ProductGallery 844 > 390、Dialog 外层 844 而 iframe 892、未找到示例 844 不小于 211；另外 1 条（骨架仍整屏）本来就过。PromoBar 那一条是逐个示例量出 9px 问题之后才加的，下一条是它的 RED。
- `red/docs-component-preview-height-margin.txt`：加上 `size="content"` 之后、拿掉 `flow-root` 时 PromoBar 一条失败（文档 135 > iframe 126），其余 6 条过。
- 诚实记录：第一次写 Dialog 的用例时还断言了里面整屏容器宽 390，跑出来是 342（预览内边距把它挤窄，是原来就有的样子，见疑虑 2），与这次改动无关，所以改成只断言高度 844，再重跑 RED，`red/` 里是改后的那次。

## 门禁（`gates/`，全部在工作树里一次通过，没有重跑）

| 命令 | 结果 | 日志 |
|---|---|---|
| `pnpm tokens:build` | exit 0；`packages/tokens/dist/` 除 `generatedAt` 时间戳外与提交逐字节一致（时间戳那一行我没有提交，已还原） | `tokens-build.txt` |
| `pnpm -r run typecheck` | exit 0 | `typecheck.txt` |
| `pnpm lint:tokens` | exit 0，545 个文件，没有写死的数值 | `lint-tokens.txt` |
| `pnpm -r run test` | exit 0：250 个测试文件，8,237 条通过，4 条跳过（`apps/export` 原有）；比上一轮（249 个文件 8,226 条）多 1 个文件、11 条 | `test.txt` |
| `pnpm docs:build` | exit 0，首屏 308,038 字节（不变），预算 600,000 | `docs-build.txt` |
| `pnpm export` | exit 0，7 页都在预算内（下表） | `export.txt` |
| `pnpm governance check --phase 0..6` | 没有新增漂移：阶段 0/1/2/3/6 待确认项 1/3/5/6/2 条、阶段 4/5 没有，与上一轮逐阶段一致（`governance/` 没有改动） | `governance.txt` |
| `pnpm docs:thumbnails` | 重新生成后 `apps/docs/src/thumbnails/` 逐字节没变 | `docs-thumbnails.txt` |

覆盖率普查（99.5%、1810/1819、41 条例外）没有改动：没有碰普查、契约、设计变量；`apps/docs` 的 `coverage` 相关测试包含在全量里通过。

### 导出 7 页字节（每页多 36 字节，`size` 属性与条件的代码）

| 页面 | 改前（`b57cbeb9`，字节） | 改后 | 增加 | 余量（2.2 MiB = 2,306,867） |
|---|---|---|---|---|
| cart | 904,776 | 904,812 | 36 | 1,402,055 |
| category | 1,597,950 | 1,597,986 | 36 | 708,881 |
| checkout | 651,169 | 651,205 | 36 | 1,655,662 |
| **home** | 2,289,742 | 2,289,778 | 36 | **17,089** |
| order-detail | 943,304 | 943,340 | 36 | 1,363,527 |
| product-detail | 1,158,267 | 1,158,303 | 36 | 1,148,564 |
| profile | 1,095,585 | 1,095,621 | 36 | 1,211,246 |

改前的数取自上一轮证据（`2026-10-13-phone-shell-evidence/README.md` 评审修复后一列）；改后是本轮 `ls -l dist-html/*.html`。首页余量 17,125 → 17,089。

## 截图

都在本目录，Playwright Chromium，无损 PNG。

- `before-after-button-usage.png`：按钮组件页「用法」预览（Button/default），从上到下四张：改前初始、改前滚轮之后、改后初始、改后滚轮之后。改前滚一下（`scrollTop` 100），按钮整个被滚走、右边出现滚动条的圆角条；改后滚不动（文档 78、iframe 78，`scrollTop` 仍是 0）。四张单独的：`before-button-usage-initial.png`、`before-button-usage-wheel.png`、`after-button-usage-initial.png`、`after-button-usage-wheel.png`；脚本 `scripts/shot.mjs`、`scripts/compose.mjs`。读数：改前 `scrollHeight` 844、`clientHeight` 78，滚轮后 `scrollTop` 100、按钮上沿 −76；改后 78/78/0。
- `changed-*.png`：渲染有变化的示例，左改前、右改后（`scripts/compose-changed.mjs`，截图来自 `survey-demos.mjs` 的视口截图，1 倍像素）：`changed-PromoBar-default.png`、`changed-HomeBanner-default.png`（A 类）、`changed-Dialog-confirm.png`、`changed-Sheet-auto.png`、`changed-ImageViewer-single.png`（B 类）。
- `screenshots/changed-all-44.png`：44 个渲染有变化的示例的改前改后总图（评审修复新增，见末尾「评审修复」）。
- 全量 287 个示例的逐个截图没有提交（改前改后各 4 MB，脚本能重跑出来）；摘要在 `survey/`。

## 疑虑

1. **弹窗类示例的画面变了（9 个）。** 简报写「保持原样」，结构确实没动，但外层不再是固定 844，改前被裁掉的最后 24px 现在显示出来了（B 类）。我认为是修好了一处原来就有的裁切（Sheet 的最后一行、ImageViewer 的关闭按钮改前看不全），不是回归；但它确实让这 9 个示例的预览画面与改前不同，请设计负责人过一眼 `changed-*.png`。
2. **弹窗类示例预览本身有个老毛病没碰**：预览入口给 ui 层示例加了 24px 内边距，里面那层整屏容器是 flex 子项，宽度被压成 342（不是 390），遮罩四周留白 24px。这是原来就有的，按简报不动。要改的话应该把弹窗示例的外层改成不加内边距（或者让它们走骨架那条整屏路径），是另一个任务。
3. **楼层预览的 iframe 多了页边距那几个像素（35 个，+9 或 +12）。** 这是 `flow-root` 的直接结果，也是原来就该有的（楼层底部原来被裁）；如果设计负责人更想让预览紧贴楼层的上下边，需要另外把楼层根节点的外边距在预览里去掉，那会改变楼层在页面里的真实外观，所以没做。
4. `size="content"` 是 `DeviceProvider` 公开属性的新增；容器里没有撑出高度的内容（空容器、内容全是绝对定位）时高度是 0，浮层（遮罩铺满容器）也只铺这么高，注释里写明了，要整屏浮层用默认的整屏。目前只有文档站的组件示例预览用它。
5. 全量对比用的是 Playwright Chromium 153 的视口截图与真实外壳的 iframe；别的浏览器（Safari/WebKit）里带小数高度的 iframe（13 个）是否也滚不动，没有验证。

## 评审修复（2026-10-14，同一分支新提交）

评审结论：需求符合、代码质量 Approved，5 条 Minor，逐条处理如下。

| 条 | 处理 |
|---|---|
| 1. 注释把骨架 SheetTemplate 算进「外层跟着内容走」 | `PreviewComponent.tsx` 顶部注释与 `component-preview-height.test.tsx` 头注释：弹窗类示例的列表里去掉 SheetTemplate，单独加一句「骨架 SheetTemplate 里面也有一层整屏的 DeviceProvider，但它是骨架，走整屏分支：外层也是整屏，不跟着内容走」。代码行为本来就对（骨架走 `isTemplateContract` 分支），只改注释 |
| 2. ui 新增断言写了字面值 390/844 | `device-size.test.tsx` 新增的 4 条改用文件里已有的 `DEVICE.width`/`DEVICE.height`，用例标题里的 390×844 也改成「整屏（layout.screen）」，内容高度常量的注释同步；文件头清单不用改（清单里的两条字面值断言还是原来那两条），头注释里补一句说明新增这几条不钉 D-7 |
| 3. 上报的小数高度原样当 iframe 高度 | `useReportContentHeight` 上报前 `Math.ceil`。先 RED：新增 1 条（`ProductCard/single-col`，内容高度 236.375），断言上报的是整数、不小于内容实际高度、iframe 高度就是它、文档滚不动；取整前 `red-review/docs-ceil.txt` 失败（上报的高度 236.375 不是整数，1 条失败、8 条过），取整后过 |
| 4. 守住「外层 overflow:hidden 容器被焦点滚动」 | 新增 1 条：`ImageViewer/single`，等焦点移进浮层之后（等到了再读，不然改前的代码也读到 0，守不住）断言外层设备容器（`PreviewComponent` 那一层）`scrollHeight` 不大于 `clientHeight`、`scrollTop` 为 0。**改前代码上的失败结果**：临时把非骨架分支的 `size="content"` 改回 `size="screen"` 跑这一条，失败，`外层设备容器没有可滚的内容: expected 892 to be less than or equal to 844`（`red-review/docs-imageviewer-size-screen.txt`，`scrollTop` 那一行没执行到，前一行已失败；之前 survey 里量到的是 12）；还原后过。临时改动已还原（`git diff` 核对只剩本轮的改动） |
| 5. 44 个有变化示例的改前改后总图 | `scripts/compose-changed.mjs` 加 `--all`：把全部「渲染有变化」的示例拼成一张，四列，每对上面一条标签（示例名与 iframe 高度改前->改后，弹窗类标 popup），左改前右改后，品红是「改前没有这块」。`screenshots/changed-all-44.png`（3320×4465，44 个 = 楼层 iframe 变高 35 + 弹窗类 9）。「渲染有变化」的判定写在脚本头注释里：上报高度差超过 1px，或弹窗类示例截图有像素不同 |

### 取整之后重新量了一遍

用取整后的代码把 `survey-demos.mjs`、`survey-shell.mjs` 各重跑一遍（`survey/compare-before-after-ceil.txt`、`survey/shell-after-ceil.json`）：

- 287 个示例里能滚的仍是 0 个、`scrollTop` 设 100 读回非 0 的仍是 0 个；真实外壳里 382 个预览 iframe 能滚的仍是 0 个。
- 与取整前的比较输出相比，多出的只有 `ProductCard/single-col`：iframe 236.375 → 237（survey 里「改前」是四舍五入的 236，所以显示成 +1）。取整让所有内容高度带小数的示例的 iframe 多出不到 1px 的空白，除已在 35 个之列的（HomeBanner、ReviewArea、OrderItem/default）外，还有 Swiper 两个、ProductCard/single-col、ProductWaterfall；内容位置不变，不计入 44 个。
- 上面表格与列表里的 iframe 高度是取整前按四舍五入列的整数；HomeBanner 取整后是 124，与表里一致。

### 门禁（`gates-review/`，一次通过）

| 命令 | 结果 | 日志 |
|---|---|---|
| 受影响的测试文件 | `component-preview-height.test.tsx` 9 条、`device-size.test.tsx` 6 条，都过 | `docs-component-preview-height.txt`、`ui-device-size.txt` |
| `pnpm -r run typecheck` | exit 0 | `typecheck.txt` |
| `pnpm lint:tokens` | exit 0，545 个文件，没有写死的数值 | `lint-tokens.txt` |
| `pnpm --filter @ddmc-ds/docs test` | exit 0：60 个文件 1,335 条通过（上一轮 1,333，多 2 条） | `docs-test.txt` |
| `pnpm --filter @ddmc-ds/ui test` | exit 0：53 个文件 2,128 条通过（与上一轮一致，4 条新增已在上一轮的数里） | `ui-test.txt` |

失败截图（`__screenshots__`、`.vitest-attachments`）已删，没有提交。本轮没有碰导出相关代码，不重跑 export（`PreviewComponent` 不在导出里）。
