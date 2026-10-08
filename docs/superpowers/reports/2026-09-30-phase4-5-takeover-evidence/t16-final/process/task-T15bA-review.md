# 整修 A（T15b）评审：先查符合性，再查质量

- 范围：`28234ae..77d4879`，共 4 个提交：`85a431a`、`c46bebb`、`0c55c3a`、`77d4879`。
- 工作树里另有未提交改动（`packages/page/test/*`、`t15b-fixes/b/`），属于修复波 B，不在本次评审范围内。
- 评审方式：只读。没有重跑整套测试。

本次实际做过的核验：
- 在工作树 HEAD `77d4879` 上跑了 `verify-table.mjs`，结果是 421 行：PASS 403、MANUAL 18、FAIL 0，exit 0。去掉耗时后与 `t15b-fixes/verify.txt` 逐行相同。
- 到 ddds 源码里逐行核对了报告引用的出处行号。
- 新旧截图基准各 18 张，抽查了 8 张新图。
- 查了 Button secondary 与 Stepper small 在 biz、blocks、apps 里的所有使用处。

## 一、符合性：✅ 符合（有 3 处 ⚠️）

| 要求 | 结论 | 依据 |
|---|---|---|
| 1 `icon-grid.block-bg-gradient` | ✅ | 改取值为 #F5F5F5。出处已核对：ddds `金刚位区/index.tsx:24` 用的是 `dark.black4`，`tokens/colors.ts:24` 定义 `black4: '#F5F5F5'`，首页内联版 `首页.tsx:445` 也是 #F5F5F5。描述里写明了为什么选择改取值。 |
| 2 品控溯源步骤文案行高 16 | ✅ | `quality-traceability/index.tsx:115` 改用 `text.paragraph.12`。ddds `品控溯源/index.tsx:82` 是 `fontSize: 12, lineHeight: '16px'`，一致。 |
| 3 灵魂菜谱封面字重 600 | ✅ | 新增 `soul-recipe.cover-text`。ddds `:50` 是 600。ddds 里没有 `zihunbudingti` 字体文件（`:18` 的注释写的是回退系统字体），所以字族保留为偏差，符合派发说明。 |
| 4 CategoryHeader | ✅ | 以下几项都已对上 ddds `分类页.tsx`：<br>• `:261` 搜索区 5/9、区高 42<br>• `:264` 图标与文字间距 6<br>• `:267` 占位字 #808080<br>• `:323` 名称 11/14/500<br>• `:348` 「全部」12/14/500<br>• `:361` 下留白 9 |
| 5 CategoryView | ✅ ⚠️ | 侧栏 85（`:368`）、行高 48（`:378`）、标条 3×24、圆角 0 2 2 0（`:389-390`）、文字 12/14 选中 500（`:394-397`）、三级标签栏 40 / 间距 6 / 标签 22 / 圆角 3（`:416-431`）、排序栏 32 / 9 / 0.5（`:460-462`）都已逐项核对。<br>⚠️ 选中行在 ddds `:384` 还有阴影 `boxShadow: '-1px 5px 14px -14px rgba(0,0,0,0.38)'`。这一项既没有还原，也没有写进对照表（见 Minor-1）。<br>侧栏改成楼层自己实现：`tablist`/`tab`、`aria-selected`、`aria-orientation`、roving tabindex 都在，用的是 ui `useRovingFocus`，Home/End 也随之支持，与 ui Tabs 竖排一致。T7 的交互测试文件没有改动。 |
| 6 购物车三楼层 | ✅ | 出处逐行核对，全部对上：<br>• `购物车.tsx:175-178`：75×75、白底、圆角 9、contain、#f8f8f8 multiply<br>• `:183`：14/16/400<br>• `:194`：12/14 GRAY<br>• `:389` / `:406` / `:409`：12/14<br>• `:451` / `:452`：14/16，DARK / RED #FF3133（`:20`）<br>• `:511`：内边距 6/9/6/18<br>• `:514`：12/14 DARK<br>• `:516`：间距 6<br>• `:535-539`：宽 105、`linear-gradient(to right,#ff5758,#ef3d3e)`、`padding 12px 14px`、16/18 白字<br>结算按钮复用了 `gradient.promo-red`。 |
| 7 OrderItemCorridor 叠色 | ✅ | 新增组件值 `order-item-corridor.image-overlay` = #F8F8F8，描述里写了 Figma 文件 key 和节点 id。测试断言 style 里不再出现 `--stepper-`。 |
| 对照表与 rules.md 同步 | ✅ ⚠️ | 对照表 FAIL 0（已复跑）。9 份 rules.md 的「组件状态」段已更新。<br>⚠️ `category-view/rules.md` 有两段旧内容没跟着改（见 Minor-2）。 |
| 第 2 项：ui 描边按钮热区 | ✅ | 新增探针测试 9 条，有 RED 日志（`red-ui-outline-hit-area.log`）。按 T11 的做法把描边改成内侧阴影。两份 rules.md 都写了「决策」一节，并说明了视觉变化。 |
| 第 3 项：IngredientNutrition 说明按钮 | ✅ | 按钮挂了 `hit-area-min`，并加了单独的钉住用例（有 RED 日志）。整楼层例外 `'*'` 保留，原因写实。`seeds-phase5.ts` 已同步。`decisions/phase-5.json` 末尾追加一条，`decidedBy` 是「Claude Code（设计负责人授权）」，`note` 写明了变化；格式与前几次经 CLI 入账的记录一致，pending 里没有残留。 |
| 约束 | ✅ | • 零写死数值：新增的 tsx 行里没有 px、十六进制色或数字字面量。<br>• `tokens:build`、`governance seed --phase 1` 都做了，暂定变量从 808 增加到 820。<br>• provenance 守卫新增了 6 组。<br>• 中文提交信息，没有署名行。<br>• 证据放在 `t15b-fixes/`，有 `commit.txt`，干净检出是 `0c55c3a`。<br>• 导出 7 页都不超过 2253 KB，首页 2211 KB（g8 日志）。<br>• 没有放宽任何断言。 |

## 二、优点

- **测试先失败、再修好，证据齐全。** RED 日志里 21 条全部失败，原因都在预期内。键盘模型那条用例有反证日志 `counterproof-sidebar-keyboard.log`，证明它确实能抓到回退。
- **断言写死了出处取值，并写明 ddds 行号。** 要改实现，就不得不先面对断言。
- **探针测试抓住了 `touch-target.ts` 原来量不到的情况。** `outline-hit-area.test.tsx` 按按钮外沿（border box）算期望命中盒，正好能测出原有工具以 padding box 为参照系而漏掉的 1px。
- **截图基准的说明写得清楚。** `baselines.md` 把「截图容器高度变化」和「真实视觉变化」分开写，也写明了 5 张没有更新的基准为什么没变、改由哪些计算样式断言守着。
- **改正了原来写错的描述。** `icon-grid.label-color-small/standard` 两条原先写反了，这次已改正。

## 三、问题

### Critical
无。

### Important
无。

### Minor

**Minor-1 CategoryView 选中行阴影漏还原，对照表也没有这一项**
- 位置：`packages/blocks/src/category-view/index.tsx:333-348`
- ddds `分类页.tsx:384` 的选中行有阴影 `boxShadow: isSel ? '-1px 5px 14px -14px rgba(0,0,0,0.38)' : 'none'`。实现里没有这层阴影。
- 对照表 §4.2 的「选中行底色」只引了 `:380`，没有为这条阴影单列一行；rules.md 却写着「偏差已在接手整修 A 修复」。
- 这条阴影的扩展半径是 -14，几乎看不见，但派发说明要求逐项还原。
- 建议：要么补上，要么在对照表里加一行偏差，交 T16。

**Minor-2 `category-view/rules.md` 有两段旧内容与现状矛盾**
- `:37` 写的是 `vars.dimension['85']`。这个变量不存在，现在实际用的是 `vars.categoryView.sidebarWidth`。这句是原有内容，但这次的改动正好改到了它。
- `:42`「触控热区」一节还写着「胶囊之间只隔 `space.2`」「胶囊视觉高 24px」，现在应为 `space.6` 和 22px。`touch-targets.test.tsx` 与治理记录里的原因已经改了，这里没跟着改。

**Minor-3 勾选框热区与商品图重叠 2px，目前只在 rules.md 里写了「由勾选框占住」，没有登记为 G8 偏差**
- 位置：`cart-item-group/index.tsx:85-88`
- 结论见下文「疑虑一」。

**Minor-4 Button secondary 在 2 倍屏上比 ddds 窄 1px，对照表没有记录**
- 位置：`packages/ui/src/button/Button.tsx:545`
- ddds `按钮.tsx:44` 用的是 `border-[0.5px]`，描边占盒子宽度；改成内侧阴影后不占宽度。
- rules.md 的「决策」一节已经写了，但对照表或 T16 的偏差清单里没有这一行。差值不超过 2px，属于小偏差，记一笔即可。

**Minor-5 结算按钮在 JSX 里用立即执行函数挑分支，可读性一般**
- 位置：`cart-settle-bar/index.tsx:178-206`
- 用 `(() => {…})()` 选择 disabled 和可点击两个分支。抽成楼层内的一个小组件或局部变量会更清楚。行为没有问题。

## 四、对执行方疑虑的结论

### 疑虑一：`z-sticky` 解决勾选框与商品图的 2px 重叠，是否可以接受？

**结论：作为保持原状的做法可以接受；但它不等于满足了 G8，应当如实登记。**

几何关系：
- 勾选框 24 宽，`hit-area-min` 向右探出 10。
- 勾选框与商品图之间隔 `space.8`。
- 所以两者重叠 2px。这次改版前就是这样，并不是本次引入的。
- 这次商品图里加了定位的叠色层，如果不处理，这 2px 会改归商品图。`z-sticky` 把归属恢复成原来那样，层级由根节点的 `isolate` 关在楼层里，不会外溢。

为什么不算满足 G8：
- 探针测试只能判断「这个点归谁」，量不出「两个目标是否重叠」。
- `z-sticky` 只是决定了谁赢，重叠本身还在。G8 要求的是「相邻目标不重叠」。

能不能消除重叠：
- 在不改布局、只用现有工具类的前提下做不到。勾选框左边 9（卡片内边距）+ 24 + 右边 8 = 41，小于 44。
- 可行的办法是做一个非对称热区（向左扩 12、向右扩 8），可以借用页面左右 9 的留白。但目前没有这样的工具类，需要新增 ui 能力，超出本任务范围。
- 把间距按 ddds 改回 9 也只能把重叠缩到 1px。

建议：在 `cart-item-group/rules.md` 的「触控热区」一节，以及 T16 的待认可清单里写明「已知重叠 2px（G8 偏差）、为什么做不到、备选方案」，由设计负责人认可，或另起任务新增非对称热区。

### 疑虑二：5 张截图基准没有更新，是否有计算样式断言兜底？

**结论：成立，每一处都有断言守着。**

| 没更新的基准 | 守着它的断言 |
|---|---|
| `home-icon-grid` | `ddds-restore`「建议修复 1」：渐变里有 `rgb(245, 245, 245)`，且不含 `rgb(250, 250, 252)` |
| `order-item-corridor` 两张 | 「建议修复 7」：叠色 `rgb(248, 248, 248)`、multiply，并且 style 里不含 `--stepper-` |
| `soul-recipe` | 「建议修复 3」：字重 600 |
| `ingredient-nutrition` | `touch-targets.test.tsx` 末尾的钉住用例：命中盒不小于 44×44，5 个探针都落在按钮自己身上。按钮本身没有视觉变化 |

### 疑虑三：按裁定保留的 19 条偏差交 T16

**结论：可以。**
- 对照表复跑：偏差 19 条，与报告一致。
- 其中「已减金额 11 号对 12 号」是字号差，严格说不属于「≤ 2px」，但主会话已裁定不处理，所以不算本任务的问题。
- 另外，按 Minor-1，应再补一行侧栏选中行阴影。

### 疑虑四：结算按钮禁用态、排序项选中态是执行方推断

**结论：可以接受，已如实写明。**
- 结算按钮禁用态沿用了原来 ui Button 的 `opacity-disabled` 与原生 `disabled`，不能被 Tab 聚焦，也不会触发 `settle`。
- 排序项选中态只换颜色，字号仍按 ddds 是 12。
- 两处 rules.md 和对照表都写了「ddds 没有」。建议放进 T16 的「待设计负责人认可」清单。

### 疑虑五：ui Button secondary 与 Stepper small 改成内侧阴影，对各变体和各使用处的影响

**结论：视觉上等价（2 倍屏下），没有遗漏的使用处。**

焦点环：
- 仓库里没有自定义 `focus-visible` 的 box-shadow 或 ring，焦点环用的是浏览器默认的 outline，不会被这次的内联 `boxShadow` 覆盖。

Button secondary：
- 四档尺寸都有内侧阴影断言（每档 1 条）和外沿探针（每档 1 条）。
- 截图基准只有 large、medium 两张，都已更新。
- 使用处一共三处：
  - 楼层 `promo-activities`：基准已更新。
  - `apps/export/src/viewer/Viewer.tsx:81,87`：small 号，属于导出查看器的外壳，没有截图基准。
  - ui 示例：基准已更新。
- 楼层不再用 Button：`cart-settle-bar` 改用了 Pressable。

Stepper small：
- biz、blocks、apps 里都没有使用处，只有 ui 示例，4 张基准都已更新。
- 2 倍屏下逐像素推算：相邻格叠合 0.5px，两条内侧阴影正好落在同一条线上，与原来 border 叠合的效果相同。
- 1 倍屏下描边会更淡（抗锯齿后的 0.5px），这是已知的、rules.md 写明的视觉变化。

### 疑虑六：分类侧栏改成自己实现后，键盘行为与 T7 测试是否保留

**结论：保留。**
- `interactions.test.tsx`、`event-payloads.test.tsx`、`category-page.test.tsx` 都没有改动，g3 全部通过。
- 新增的键盘用例有反证：撤掉键盘处理后，这条用例会失败。
- 方向键会回绕，Home/End 来自 `useRovingFocus` 的默认设置，`aria-orientation="vertical"` 与 ui Tabs 一致。

## 五、抽查明细

ddds 出处行号（全部与报告、代码注释一致）：

| ddds 文件 | 抽查的行 |
|---|---|
| `金刚位区/index.tsx` | 24 |
| `tokens/colors.ts` | 24 |
| `首页.tsx` | 445 |
| `品控溯源/index.tsx` | 82 |
| `灵魂菜谱/index.tsx` | 11、12、18、50 |
| `购物车.tsx` | 20、21、23、24、175、176、177、178、181、183、194、389、406、409、451、452、511、514、516、535–539 |
| `分类页.tsx` | 261–267、318–361、364–470 |

其他核验：

| 项目 | 结果 |
|---|---|
| `verify-table.mjs` | 本次复跑：FAIL 0，exit 0 |
| 写死数值 | 新增的 tsx 行全部经 `vars.*` 取值；新增的组件值描述都带 ddds 行号或 Figma 节点 |
| 导出体积 | g8：home 2211、category 1536、product-detail 1107、profile 1045、order-detail 897、cart 859、checkout 612（KB），都在 2253 以内 |
| 截图基准 | 抽查了 8 张新图：cart-settle-bar-default、cart-settle-bar-empty、cart-item-group-default、cart-item-group-with-expired、category-view、category-header、button-secondary-large、stepper-small-default。与 `baselines.md` 的描述一致。临时文件已删除。 |

## 六、结论

**Approved（批准）**

5 条 Minor 不影响合入，建议在 T16 之前或 T16 里一并处理，尤其是 Minor-1 到 Minor-3 的记录补齐。
