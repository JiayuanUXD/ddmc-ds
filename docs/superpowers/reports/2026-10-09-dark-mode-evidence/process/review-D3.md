# D3 评审：运行时——主题入口、16% 黑蒙层、背景图 60% 黑、系统组件变体、图标

- 范围：`6717163d..24b8587b`（实现 `f419075b`、报告 `24b8587b`），对照计划 D3、`.superpowers/sdd/dark-mode/D3-notes.md` 裁定 1–7、实现方报告 `docs/superpowers/reports/2026-10-09-dark-mode-evidence/D3/README.md`。
- 实验全部在 scratchpad 的副本里做（rsync 工作树，不含 `.git`、`.env.local`），没有改动工作树、没有碰主检出、没有调 Figma API。副本已删除。

## 结论

- **Spec：✅**（底部导航图片切图有夜间稿却没换，是对裁定 5 的已说明偏离，理由成立，见疑虑 5 的裁定）
- **Assessment：Approved**——没有 Critical / Important；Minor 6 条，可以在 D4/D5 顺手处理。

## 独立核对（我自己跑的）

| 核对项 | 做法 | 结果 |
|---|---|---|
| 蒙层不挡点击 | 副本里把 `NightDimLayer` 的 `pointer-events-none` 删掉，跑 `packages/ui/test/browser/dark-runtime.test.tsx` | 4 条失败（elementFromPoint、真实点击、半屏面板关闭按钮、计算样式）——断言有牙齿 |
| 层叠顺序 vs 夜间帧 `2102:33254` | `product-detail` + `viewCoupons` 暗色，临时把蒙层设成 `pointer-events:auto` 后 `elementFromPoint` 打在关闭按钮、面板正文、弹框遮罩 | 三处命中的都是蒙层（它画在最上面）；还原后都命中下面的元素。截图取色：面板底 `#1F1F1F`（31）有蒙层时 26（= 31×0.84），去掉蒙层回到 31 |
| 宿主 `data-theme` × `PageView theme` | 外层 dark + `theme="light"`、外层 light + `theme="dark"`、外层 dark + 不传、外层 light + 不传 | 蒙层 none/block/block/none，页面底 `#F5F5F5`/`#0C0C0C`/`#0C0C0C`/`#F5F5F5`，就近的说了算，与 D1 显式浅色块一致 |
| 浅色像素不变 | 副本里让 `withImageDim` 可开关，CategoryHeader、ProfileHeader、SecondaryTemplate `immersive-backdrop` 浅色下各截一张（等图片解码），开/关压暗层对比 | 三组 PNG **逐字节相同**（ImageDim、NightDim 浅色是 `display:none`，不需要另比） |
| 导出字节 | 副本里 D3 状态跑 `scripts/export.ts`，再把 54 个改动文件换回 `6717163d`（新增文件删掉）重跑 | 7 页前后字节与 `export-bytes.md` **逐个相同**（如 home 2,279,092 → 2,280,951，+1,859；首页余量 25,916 字节） |
| 治理 | 副本里 `tools/governance` 单测 113 条、`check --phase 6` | 通过；阶段 6 两条，summary 与报告一致 |
| 暗色整页目测 | home、category、checkout、profile、product-detail（开面板）暗色截图 | 蒙层、头图与渐变压暗都在；底部导航与「我的」页设置/通知切图夜间看不见（已知，交 D4）；结账页 tab 连接块白块（已知，交 D4） |

实现方「阈值 0 严格比对」的做法：分别比较 D3 前、后与**基准图**不一致的像素数，8 张前后像素数相同、278 张为 0。像素数相同严格说不等于像素相同（8 张里 profile-header、category-view 是 D3 碰过的），但上面的直接比对已经证明这两处浅色逐字节不变，结论成立。ui 浏览器测试的 RED 是整个文件导入失败（导出还不存在），不是逐条失败；我的变异实验补上了这一环。

## Strengths

1. **整屏蒙层只画一层**：骨架用 `NightDim` 向 `DeviceProvider` 请求计数（与滚动锁同一写法），设备容器只画一层；页面骨架 + 打开的半屏面板也只有一层，每个像素只压一次 16%，与 33 个夜间帧「全局遮罩」是屏帧最后一个图层一致（`figma/global-mask.md`）。`useLayoutEffect` 让第一帧就有蒙层，没有闪烁。没有 `DeviceProvider` 时就地画，骨架示例单独渲染也成立。
2. **浅色不渲染靠纯 CSS**：`--ddmc-dark-only-display` 是自定义属性，按 DOM 继承，层叠方式与颜色变量完全相同；iframe 里把系统浅/深 × 不写/light/dark × 嵌套 11 种组合都钉住了。颜色本身浅色也是全透明，两道保险。
3. **`withImageDim` 不加元素**：渐变背景上多叠一层纯色，不改层叠与布局，浅色逐字节不变（已独立验证）；会员卡因为不能 `overflow-hidden` 而给 `ImageDim` 单独加 `rounded-card`，细节到位。
4. **证据扎实**：两个 Figma 变量（背景图蒙层 60%、商品图片蒙层 0%）绑在哪些图层上逐条列出，内容图片不压暗有夜间稿依据（首页 banner `1119:32134`）；新用到的 17 个节点全部登记进 `figma-verified-nodes.json`，设计变量说明里引用的节点都在清单里。
5. **对既有断言只改计数、不放宽**：名单仍是精确相等，D2 的 197 条浅色解析值 fixture 原样比对，新增的 1 条单独钉住。
6. HomeIndicator 不传 `mode` 跟随主题，键盘内置横条有意保持固定黑条（键盘底夜间仍是浅色，`keyboard.bg` 夜间不变），判断正确。

## Issues

### Critical
无。

### Important
无。

### Minor

1. **「压暗层在文字之下」的断言是空的；半屏面板的层叠只比了 z-index 数字。**
   `packages/blocks/test/browser/dark-runtime.test.tsx:158-162` 用 `elementFromPoint` 证明会员卡文字「不在压暗层下面」，但 `ImageDim` 本身 `pointer-events:none`，`elementFromPoint` 永远跳过它。我在副本里把会员卡的 `ImageDim` 加上 `z-night-dim`（压到文字上面），这条用例**照样通过**。
   同理，`packages/ui/test/browser/dark-runtime.test.tsx:221-225`、blocks `:84`、page `page-theme.test.tsx:66` 比较的是 z-index 数字，`.ddmc-sheet-body` 在 popup 自己的层叠上下文里，和蒙层的数字没有可比性；只要以后层叠上下文变了（比如面板改挂到 body、设备容器加 `z-index`），数字照样成立而实际顺序已经反了。
   建议：测试里临时把压暗层/蒙层设成 `pointer-events:auto` 再 `elementFromPoint`（命中文字、命中蒙层），或者截图取色。现在的实现是对的（DOM 顺序 + 内容都是定位元素，截图核对过），D4 的暗色截图基准也能兜住，所以只算 Minor。

2. **半屏面板遮罩的新证据没有回写到设计变量与治理。** `packages/tokens/src/semantic/color.dark.json:494` 的 `color.overlay.mask` 仍写「推不出：对照表没有……遮罩的夜间取值」，`tokens.darkDerived` summary 仍是「遮罩保留黑色 50%」；D3 已经读到夜间帧弹框遮罩 `2102:33452` 图层不透明度 0.6（也已登记进节点清单）。按 D2 的取舍顺序（对照表与规则 → 夜间稿 → 推不出），这一条现在有夜间稿可依，「推不出」的状态过时了。报告 §9/§10.8 交给了 D4，但设计负责人看的治理项里没有这条证据。建议 D4 至少把说明与治理项更新（是否改成 60% 由主会话裁定），面板底 `#2D2D2D` vs 卡片底 `#1F1F1F` 一并列上。

3. **`tokens.darkPalette` summary 把 D3 的两个原始色算成「D1 按对照表」。** `tools/governance/src/seeds-phase6.ts:231` 按说明里有没有 `7256:28010` 计 `d1Added`，`neutral.1000-a16`、`a60` 的说明也引用了对照表，于是 summary（`:249`）写成「D1 按对照表 18 个」（D1 实际登记 16 个）。设计负责人看到的数字归属不准。建议改成「对照表与规则 18 个（D1 16、D3 两个遮罩黑）」之类。

4. **主题选择器同步测试只查了一个方向。** `packages/ui/test/browser/dark-runtime.test.tsx:56-63` 断言开关的三条规则头都在 `tokens.css` 里；如果以后构建脚本**新增**一种主题块（比如类名切换），开关不会跟着加，测试也不会失败。建议再断言：`tokens.css` 里设置 `--color-bg-page` 的规则头去掉 `:root` 后，与开关的规则头集合相等。

5. **渐变页头末尾压暗后与页面底出现一道硬边。** `packages/blocks/src/templates/secondary/index.tsx:47`：`header-backdrop` 的渐变本来在 98% 处过渡到页面底色，压暗层铺满整个 196 高的盒子，盒子底边处变成 4/255，紧接着的页面底是 10/255（暗色、独立渲染取色，含 16% 蒙层）。近黑色上差 6 级，肉眼很难看出，但在卡片之间的留白处是一条直线。夜间稿 `6105:5784`（54%）的覆盖范围报告没写。交 D4 截图核对时留意；需要的话压暗层改成随渐变一起收尾。

6. **z 400 会漏到宿主的层叠上下文。** `packages/ui/src/device/DeviceProvider.tsx:145` 设备容器只是 `relative overflow-hidden`，不建层叠上下文；骨架单独渲染时的根节点也一样。蒙层被 `overflow-hidden` 裁在手机框/骨架范围里，所以只会压暗**叠在手机框上、层级低于 400** 的宿主元素。现状：文档站预览在 iframe 里、导出查看器没有带层级的元素，没有实际影响。建议 D5 接线时给设备容器（和骨架单独渲染时的根节点）加 `isolation: isolate`——浅色像素不变，面板、轻提示、蒙层的相对顺序都还在容器里——或者在 D5 报告里写明不加的理由。

## 疑虑逐条裁定

| # | 疑虑 | 裁定 |
|---|---|---|
| 1 | 背景图统一 60%，夜间稿 54%–80% | **接受**。计划 D3 与对照表规则明写「背景图叠加60%的黑色」，绑定 Figma 变量的只有 60% 那一个（`481:35974`），其余是没绑变量的手调值；已进 `tokens.darkDerived`。提醒设计负责人：分类页头部夜间稿是 80%，我们的 60% 下头部比设计稿亮一倍（取色约 (76,85,79) vs (38,42,40)），目测能看出来；要改按位置分值，只动设计变量。 |
| 2 | 广告位不压暗 | **接受**。`AdSlot` 是带 `alt` 的整卡广告图（内容图片），不是衬在内容下面的底图，与首页 banner 绑定「商品图片蒙层 0%」同类；补充说明里的「广告位底图」只是举例。白底占位图在暗色下是一块白卡，交 D4（`assets-inventory.md` B 类）。 |
| 3 | 横条 `#FFFFFF` vs 夜间稿 `#F9F9F9` | **接受**。与 D2 定下的「对照表与规则优先」一致，已记 `darkDesignOverride` 并在 `tokens.darkPalette` 单独点名；色差很小，再叠 16% 蒙层后几乎一样，改起来只动一个设计变量。 |
| 4 | z 400 压暗宿主（D5 风险） | **风险真实但有边界**，见 Minor 6；D5 处理。 |
| 5 | 底部导航图片切图夜间看不见，交 D4 用 CSS mask | **接受推迟，但列为 D4 必做、合入 main 之前必须完成**。这是对裁定 5「有夜间设计的换」的偏离；理由成立（复制夜间切图约 52 KB，首页余量只有 25 KB）。D4 注意：`mask-image` + 背景色的抗锯齿边缘可能与直接画 SVG 不同，ui tab-bar 与一级页骨架 4 张浅色基准要用阈值 0 逐像素核对；选中态的渐变块与 AI 位不能一起被 mask 掉。 |
| 6 | 半屏面板夜间稿遮罩 60%、面板底 `#2D2D2D` | 不在 D3 范围，交 D4 **接受**；但证据要回写到设计变量说明与治理项，见 Minor 2。 |
| 7 | 显示开关重复了 `tokens.css` 的主题选择器 | **接受**。`display` 不是设计取值，不进设计变量的理由成立；有测试钉住，建议补成双向，见 Minor 4。 |
| 8 | 实现方在主检出跑了只读 `git status` | **流程违规，记录在案**；只读、没有造成影响，不需要补救。下次派发时重申「主检出连只读 git 也不许」。 |

## 给主会话的交接

- D4：Minor 1（把空断言改实）、Minor 2（遮罩证据回写）、Minor 5（渐变页头收尾硬边）、疑虑 5（底部导航 mask，合入前必做）、疑虑 6。
- D5：Minor 6（设备容器 `isolation`）。另外，文档站预览 iframe 现在不写 `data-theme`，系统深色时骨架示例会带上蒙层（D1 起颜色就已经跟随系统），D5 接线前不合入 main 的安排不变。
- 随手可修：Minor 3、Minor 4。
