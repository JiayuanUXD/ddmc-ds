# 接手 T4 修复轮 1 复审

- 评审对象：`72e9f10..aeac496`（`d66460a` 是实现与测试，`aeac496` 是干净检出 `d66460a` 上的门禁原始输出与反证归档；`aeac496` 只含 `docs/superpowers/reports/` 下的证据，所以 `d66460a` 干净检出上的门禁对 HEAD 的代码同样成立）
- 需求依据：计划 Task 4（第 602–755 行）、`task-T4-notes.md`、上一轮评审 `task-T4-review.md` 的 I-1、M-1–M-7 与「观察」，以及主会话下发的修复轮九项要求
- 评审日期：2026-10-08

## 0. 方法

- diff（4250 行）读一次；然后对 HEAD 当前文件逐处核对 diff 里引用的行号、断言与说法。工作树只读：全程 HEAD 为 `aeac496`，`git status` 为空。
- 唯一的实验在 scratchpad 的副本里做（针对实现方疑虑 (c)，见 §2），已删除，没有碰 main 检出。
- 没有重跑整套测试。GREEN 以干净检出日志为准：g03 共 187 个测试文件、6213 个用例、失败 0，比 `eb98340` 的 6160 多 53，数目对得上——blocks +52（完整性 20 + 点击 14 + 键盘 14 + 触控钉住 3 + isolate 1）、biz +1。

| # | 疑点 | 查了什么 | 结论 |
|---|---|---|---|
| 1 | 六个楼层的 CASE 与契约事件是否一一对应 | 逐份读 6 份契约的 `events` 与 `CASES` | 14 个事件、14 条 CASE，无缺无余 |
| 2 | 文件变长后各 rules.md 的行号是否全部更新 | 21 份引用 `event-payloads.test.tsx` 的 rules.md 全部含 `:221`，没有残留 `:200`/`:210`；六个楼层的具体 CASE 行号逐条对到 | 准确 |
| 3 | 点赞冒泡修复的运行时行为（点名风险） | 读 `review-area/index.tsx:77`–`:93`、`:232`、`packages/ui/src/pressable/Pressable.tsx:32`–`:53`；副本里加 5 条临时用例（§2 (c)） | 正确 |
| 4 | `aria-label` 在没绑回调时是否漏到 `<span>` 上 | 读 `Pressable.tsx:80`–`:100` | 没绑回调时 `aria-label` 被解构丢弃，`<span>` 不带名称，与实现方「只在按钮时生效」一致 |
| 5 | 两个可访问名称的出处 | 只读 `~/App/ddds`：`src/blocks/配料营养/index.tsx:94`、`:128`；`src/components/模块标题/模块标题.tsx:5` 与 `assets/` 下四个字形文件名；仓库内 `module-title.contract.ts:27`、`content/pages/product-detail/page.json:101` | 均属实，见 §2 (a) |
| 6 | 共享判据模块的导入路径与依赖方向 | `../../../ui/test/card-buttons.js` 从 `packages/{biz,blocks}/test/browser/` 向上三级到 `packages/ui/test/`；`tools/structure/src/dependency.ts`、`test/repo.test.ts:72` 的扫描范围；`packages/ui/vitest.config.ts` 的 include | 路径正确；ui 的 47 个文件 / 1639 条用例不变（模块没被当测试收集）；biz 没引 blocks；见 Minor-3 |
| 7 | 判据搬家后语义有没有变 | 把新模块与 diff 里删掉的 biz 版逐行对照 | 判据逐行相同，只少了导出与 `cards`；反证 ⓪ 原样重跑仍失败 2 条 |
| 8 | 触控探针抽函数是否改变主循环 | 读 `touch-targets.test.tsx:236`–`:247`、`:299` 与删掉的内联代码 | 逐行等价 |
| 9 | 例外表与治理是否真的没动 | `TOUCH_EXCEPTIONS`（`touch-targets.test.tsx:46`–`:157`）、`seeds-phase5.ts`、`governance/` 都不在 diff 里 | 没动 |
| 10 | G13、G15 | 两个提交说明无署名行；83 个文件逐路径（无 PNG、无 STATUS、无治理 JSON）；`apps/docs` 只改了一处注释 | 见 §3 注记 |

## 1. Finding Verdicts

| ID | 判定 | 依据 |
|---|---|---|
| I-1 | **ADDRESSED** | 见下 |
| M-1 | **ADDRESSED** | 见下（措辞小瑕疵计 Minor-4） |
| M-2 | **ADDRESSED** | 见下 |
| M-3 | **ADDRESSED** | 见下 |
| M-4 | **ADDRESSED** | 见下 |
| M-5 | **ADDRESSED** | 见下 |
| M-6 | **ADDRESSED** | 见下（跨包相对导入计 Minor-3） |
| M-7 | **ADDRESSED** | 见下 |
| 观察（文档站 `[Icon] 未找到图标：name="Cart"`） | **ADDRESSED**（故意的测试输入，不是缺陷） | 见下 |

### I-1 COVERED_BLOCKS ——ADDRESSED

- 六个楼层进名单：`packages/blocks/test/browser/event-payloads.test.tsx:30`，与 BottomActionBar 写在同一行，不挪后面各行，各 rules.md 的行号引用才没有漂移。
- 每个契约事件至少一条 CASE：`:151`–`:168` 共 14 条，对 14 个契约事件（`product-gallery.contract.ts:42`–`:43`、`product-summary.contract.ts:46`–`:47`、`promo-bar.contract.ts:41`、`service-bar.contract.ts:27`、`review-area.contract.ts:58`–`:61`、`ingredient-nutrition.contract.ts:64`–`:67`）。点击（`:221`）与键盘（`:231`）两组循环整张 `CASES`，自动覆盖；完整性一组（`:200`–`:219`）漏事件会报错。
- `infoPress` 目标：`packages/blocks/src/ingredient-nutrition/index.tsx:347`–`:354`，`OptionalPressable` + `aria-label="营养特征说明"`，绑定时是原生 `<button>`、没绑定时是不可交互的 `<span>`（G8，`Pressable.tsx:88`–`:94`）；依据写在 `index.tsx:343`–`:346` 与 `ingredient-nutrition/rules.md:11`。
- 六份 rules.md「组件状态」(d)：`product-gallery/rules.md:11`、`product-summary/rules.md:12`、`promo-bar/rules.md:11`、`service-bar/rules.md:11`（T3 格式，「补键盘测试」已从转正条件删去）；`review-area/rules.md:10`–`:12`、`ingredient-nutrition/rules.md:10`–`:12`（旧格式，照订单楼层加「测试」一条，并各记一条修复）。
- 报告第 159 行：现为 `task-T4-report.md:160`（文件头加了一行，下移一行），就地加粗更正，写明「已有点击用例」只对 ProductGallery、ProductSummary、PromoBar、ServiceBar 成立；§12 第 3、6 条也标了已处理。
- RED 真实：`fix1/tdd/1-red-blocks-browser.log` 5 条失败（点赞点击 `called 2 times`、Enter `3 times`；说明图标按名称找不到，点击与 Enter 各一；isolate 一条），同命令 GREEN 334 条全过（`2-green-blocks-browser.log`）。

### M-1 铺满一臂的反证与头注释 ——ADDRESSED

- 反证 ①：去掉 CategoryHeader 搜索条的 `w-full`，守卫报「请输入商品名称」宽 134.0px、父元素内容宽 372.0px——按内容收缩了（`fix1/counterproof/1-category-header-without-w-full.log`）；反证 ②：去掉 AddToCartBar 主按钮的 `fullWidth`，biz 守卫 4 个变体都报按内容收缩（`2-add-to-cart-bar-without-full-width.log`）。两个 diff 与脚本 `scripts/t04-fix1-counterproof.sh:35`–`:47` 对得上；每个做完还原、核对 `git status` 为空。
- 头注释：`packages/blocks/test/browser/card-buttons.test.tsx:7`–`:11` 写明长内容卡片的铺满由 `packages/blocks/test/browser/blocks.test.tsx:228` 一组短文案用例守，`:244` PromoBar、`:251` ServiceBar、`:260` QualityTraceability、`:267` Faq，我逐条核对了 `it` 行号，属实。

### M-2 stable ui 组件对齐 class 的裁定 ——ADDRESSED

证据 README 第 66–68 行（「M-2：主会话裁定」）：CartButton、QuantityControl、LocationBar（以及 Button）加的是显式对齐声明，计算值与 API 都不变，不触发 G7，不降级。我核对了契约：CartButton、QuantityControl、LocationBar 仍是 `stable`（`cart-button.contract.ts:15`、`quantity-control.contract.ts:12`、`location-bar.contract.ts:9`），Button 是 `draft`（`button.contract.ts:12`），说法属实。

### M-3 CartItemGroup `isolate` ——ADDRESSED

- 实现：`packages/blocks/src/cart-item-group/index.tsx:20` 根节点 `className="isolate flex flex-col"`；两处注释已改（`:17`–`:18`、`:156`–`:159`）。
- 用例：`packages/blocks/test/browser/blocks.test.tsx:505`–`:520`，楼层前面放 `absolute inset-0 z-sticky` 遮罩，断言按钮中心命中的是遮罩。RED 时命中按钮（`1-red-blocks-browser.log`），GREEN 命中遮罩；GREEN 能过也说明遮罩的 `z-sticky` 类在测试环境里生效，不是靠样式缺失碰巧通过。截图用例全过、基准没动。
- rules.md：`cart-item-group/rules.md` (d) 记了层级与测试位置，`index.tsx` 的行号引用 +2 同步（`:62`、`:123`–`:130`，已核对）。

### M-4 触控例外的两处保证 ——ADDRESSED

- 例外表没动（`touch-targets.test.tsx:46`–`:157` 不在 diff 里）。
- `touch-targets.test.tsx:236`–`:247` 抽出 `missedProbes`（与删掉的内联代码逐行等价）；`:333`–`:363` 加三条：`:354` CheckoutAddressDelivery／default「选择收货地址」，`:359` OrderActionBar／pending-sort、in-transit「更多」。每条先断言挂了 `hit-area-*`、5 个探针都在视口内（参考机型视口取 `layout.screen`），再断言落在别处的探针为空。
- rules.md：`checkout-address-delivery/rules.md:30`、`order-action-bar/rules.md:132` 改成「由测试钉住」并写明位置。
- 反证 ③④ 的日志对得上 M-4 描述的漏洞：③ 把两行之间的 gap 改成 `space.0`，钉住的 default 用例失败（探针 `[19, 71]`、`[371, 71]` 落在别处），而主循环里的 default 照样通过；④ 把按钮区改成 `justify-start`，钉住的两条失败，主循环里这两个变体照样通过。

### M-5 提交号 ——ADDRESSED

`packages/biz/src/add-to-cart-bar/rules.md:6`、`packages/blocks/src/profile-order-belt/rules.md:6`、`packages/blocks/src/templates/primary/rules.md:6` 三处 (a) 都补了「提交 `eb98340`」，与 T4 主提交一致。

### M-6 卡片判据只留一份 ——ADDRESSED

- 共享模块 `packages/ui/test/card-buttons.ts`，只导出 `cardButtonProblems`；blocks 守卫（`card-buttons.test.tsx:16`）与 biz 守卫（`card-buttons.test.tsx:14`）按相对路径引用，biz 没有引用 blocks。
- 原来的 `checkCardButtons`、`CardButtonReport`、没人用的 `cards` 返回值已删；全仓库里 `checkCardButtons` 只剩历史日志。
- 判据与删掉的版本逐行相同（§0 第 7 行）；反证 ⓪ 把接手 T2 给 Faq、SoulRecipe 加的 `w-full text-left`/`text-left` 撤掉，原样重跑仍失败 2 条（`0-shared-module-without-t2-fix.log`）。
- 证据 README 第 70–72 行写明判据现在的位置，`audit/` 一行（README 第 17 行）注明脚本是历史记录；两份审计脚本未改，也没引用被删的导出。

### M-7 两个无障碍名称 ——ADDRESSED

- ModuleTitle：`packages/biz/src/module-title/ModuleTitle.tsx:44`–`:46`（`TITLE_TEXT: Record<ModuleTitleVariant, string>`）、`:59`（`aria-label`，只在渲染成按钮时生效）；名称依据是 ddds `模块标题.tsx:5` 与 `assets/` 下四个字形文件 `frenzy-char-jin/ri/feng/qiang.svg`、契约变体中文名 `module-title.contract.ts:27`。
- 用例：`packages/biz/test/browser/titles.test.tsx:78`–`:89` 按 role + 名称「今日疯抢」找并点击；RED（找不到按钮，超时）与 GREEN（11 条全过）日志都在 `fix1/tdd/`。
- 记录：`module-title/rules.md:8`–`:9`（并更正了原写的「键盘测试缺口」——`titles.test.tsx:63` 早有 Tab + Enter 用例）；IngredientNutrition 的记录见 I-1。

### 观察：文档站 Cart 图标告警 ——ADDRESSED（故意的测试输入）

`apps/docs/vitest.config.ts:113`–`:118`：`icon-safety-net-counterproof` project 的图标子集显式 `DOCS_ICON_NAMES.filter((name) => name !== 'Cart')`，所以告警必然来自它；`icon-safety-net` 那条是 Icon 示例故意用的未知名（`packages/ui/src/icon/icon.demos.tsx:46`）。单跑两个 project 的日志（`fix1/icon-warning/`）各只有一行，与全量日志里的两行吻合。说明已写进测试头注释（`apps/docs/test/icon-safety-net-counterproof.test.tsx:14`–`:19`）与证据 README 第 74–76 行。

## 2. 实现方提出的四条疑虑

**(a) 两个可访问名称是推出来的，未经设计负责人确认——接受。** 依据我都核对过。「今日疯抢」几乎没有悬念：ddds 的四个字形资产文件名（jin/ri/feng/qiang）就是这四个字，契约变体中文名也是它。「营养特征说明」依据弱一些但站得住：ddds 这个图标发的事件叫「点击说明」（`配料营养/index.tsx:94`、`:128`），图标紧跟在营养特征列表最后一项后面；仓库里还有一条旁证——商详页把 `infoPress` 绑到 `navigate` →「营养特征说明」（`content/pages/product-detail/page.json:101`），实现方说这条没写进 rules.md，确实没写，可以补上一句（不必）。两个楼层/组件都是 draft，文案改起来只是一个字符串；建议把这两条文案列进下次问设计负责人的清单，不需要改代码。

**(b) 说明按钮 16×16，靠整楼层 `'*'` 例外放行，例外原因不贴切；按 M-4 裁定没改表——接受推迟，但仓库里应留一句记录（Minor-2）。** 属实：`touch-targets.test.tsx:154`–`:156` 的原因写的是「配料表/营养成分表里的一段连续文本中的行内片段」，说明按钮在营养特征列表末尾，不是文本里的行内片段。这个情况在修复前就有（原来是同样 16×16 的 `span role="button"`，吃同一条例外），修复只换了标签、没有改尺寸或命中盒，没有变坏。但它现在是一个真正的原生 `<button>`，而 `ingredient-nutrition/rules.md:72`–`:74`「触控热区」仍把可点片段统称为行内目标，这个差异只记在被 git 忽略的任务报告里——与 M-7 当初的理由相同，应在仓库里留一句。

**(c) ReviewArea 运行时行为变了（点赞不再连带发 `reviewPress`）；商详没绑 `like`，点点赞图标仍发 `reviewPress`——行为正确；「由测试覆盖」只对一半成立（Minor-1）。**

- 根因判断正确：`Pressable` 调 `onPress` 时不传事件对象（`Pressable.tsx:32`–`:45` 的注释和实现自己写明了），所以原来点赞回调里的 `e?.stopPropagation?.()` 从未执行。
- 修法正确：卡片 `onClick` 只在 `e.target` 最近的按钮语义祖先就是卡片自己时才发 `reviewPress`（`review-area/index.tsx:83`），`onKeyDown` 只在焦点就在卡片上时发（`:90`），点赞回调只发 `like`（`:232`）。契约、载荷、截图都没变；这是在恢复 ddds「点赞阻止冒泡」的原意，rules.md 的对比表一行也据实更正了（`review-area/rules.md:67`）。
- 我在 scratchpad 副本里实测了真实商详的绑定方式（只绑 `headerPress`、`tagPress`、`reviewPress`，`product-detail/page.json:68`）和全绑方式，5 条临时用例全部通过：
  1. 未绑 `like`：没有点赞 `<button>`，点赞图标是 `span.hit-area-min`，点它 → 恰好一次 `reviewPress`，与修复前一致；
  2. 未绑 `like`：聚焦卡片按 Enter → 恰好一次 `reviewPress`；
  3. 全绑：点按钮盒子外、44×44 热区内的点 → 只发 `like`；
  4. 全绑：聚焦点赞按钮按空格 → 只发 `like`；
  5. 全绑：点正文 → 只发 `reviewPress`。
- 覆盖：被改的行为（点赞只发一次 `like`，点击与 Enter 各一条）有仓库内用例钉住，`event-payloads.test.tsx:163` 的 CASE 断言「恰好发出一次事件」，RED 日志证明没修时会失败。没有直接用例的是「未绑 `like` 时点图标仍发 `reviewPress`」（`event-payloads` 的 CASES 都在 `demoBlockContext` 全绑定下跑）。这条分支与已覆盖的「点卡片正文发 `reviewPress`」走同一条代码路径（`closest` 返回卡片），风险很低，补一条自定义 ctx 的用例即可。

**(d) 三条 M-4 钉住用例在 RED 时就通过，能失败只由反证 ③④ 证明——接受。** 钉住的是本来就成立的保证，不可能先红；反证用的变异正好是 M-4 描述的漏洞（③ 间距变 0、④ 对齐变 start），日志显示钉住的用例失败而主循环同一变体被楼层例外吸收、照样通过，说明新用例补的是主循环看不到的东西。这个证明链条完整。

## 3. New Breakage in the Fix Diff

没有 Critical，没有 Important。

**Minor-1（疑虑 (c)）未绑 `like` 时点图标仍发 `reviewPress` 没有直接用例。** 位置：`packages/blocks/test/browser/event-payloads.test.tsx:160`–`:163`；`review-area/index.tsx:83` 的 `closest` 判断在「like 未绑定」这一分支（商详真实配置）没有仓库内用例。已实测正确（§2 (c)）。建议在 `packages/blocks/test/browser/blocks.test.tsx` 末尾加一条自定义 ctx（只绑 `reviewPress`）的用例，约 8 行。

**Minor-2（疑虑 (b)）说明按钮的触控例外原因与实情不符，仓库里没有记录。** 位置：`packages/blocks/test/browser/touch-targets.test.tsx:154`–`:156`、`packages/blocks/src/ingredient-nutrition/rules.md:72`–`:74`。不要求改例外表（M-4 裁定），建议在 `rules.md`「触控热区」或「组件状态」补一句「说明按钮 16×16，靠 `'*'` 例外放行，原因写的是行内片段，对它不贴切，待重做例外表时一并改」。

**Minor-3 共享判据模块经相对路径跨包引用 `packages/ui/test`。** 位置：`packages/biz/test/browser/card-buttons.test.tsx:14`、`packages/blocks/test/browser/card-buttons.test.tsx:16`。`ui/test/touch-target.ts` 只在 ui 包内被引用，这是仓库里第一处跨包引用别的包的 `test` 目录；`tools/structure` 的依赖方向守卫只扫 `packages/*/src`、`apps/*/src` 里的 `@ddmc-ds/*` 说明符（`tools/structure/test/repo.test.ts:72`、`src/dependency.ts:19`–`:21`），看不到这种相对导入。方向（ui ← biz ← blocks）正确，路径写错会在导入处直接报错，所以只是记一笔，可不改；若以后再有第二个共享测试工具，值得决定一个统一的放法。

**Minor-4 M-1 的措辞比实际多说了一点。** 位置：证据 README 第 50 行与 `task-T4-report.md:193` 写「两份卡片守卫的头注释写明……短文案用例」，实际只有 blocks 守卫头注释（`card-buttons.test.tsx:7`–`:11`）列了短文案用例；biz 守卫头注释（`:5`–`:7`）只写了「只按示例自带内容量宽度」的限制和反证位置。biz 没有这类短文案用例，所以不是缺陷，只是把「两份」改成「blocks 那份」。

注记（不计条数）：

- `apps/docs/test/icon-safety-net-counterproof.test.tsx` 不在计划 G15 的 `apps/docs` 允许改动名单里。这次只加了头注释，且是主会话第 9 条指令明确要求的做法（「在测试里加注释」），所以不算实现方违规；只是名单与指令字面不一致，提一声。
- 提交说明无署名行、中文（G13）；两个提交都只含点名路径；没有截图基准变化、没有治理 JSON 变化、没有 STATUS 写入。

## 4. Out-of-Scope Observations

1. ReviewArea 的精选评价卡仍是 `role="button"` 的 `div`，里面嵌着点赞 `<button>`（嵌套交互控件）。本轮用 `closest` 判断修了事件重复，没有改结构；`packages/biz/src/product-card/ProductCard.tsx:746` 等处用的是「整卡透明按钮与加购按钮做兄弟节点、不嵌套」的做法。商详在 T7 要接真交互，那时可顺带改成兄弟结构。
2. 两份历史审计脚本（`scripts/t04-card-audit-blocks.tsx`、`t04-card-audit-biz.tsx`）仍各带一份私有的判据，这是主会话要求的「历史记录不改」，只是以后判据再变时它们不会跟着变——README 已注明，无需处理。
3. 复现提示（给以后在 macOS 上复现的人）：在复制出来的检出里用 pnpm `.bin` 垫片或用 GNU `timeout` 包一层再启动 vitest，会因为垫片里写死的绝对 `NODE_PATH`（指回原工作树）和 x86_64 架构继承而读到原工作树的模块、或找不到 rolldown 原生绑定；直接 `node ./node_modules/vitest/vitest.mjs run …` 可避免。不影响仓库。

## 5. Verdict

**通过。** 九项要求全部 ADDRESSED，没有 NOT ADDRESSED，没有 Critical 或 Important；Minor 4 条，都是可选的补记（一条补测试、一条补文字记录、一条设计注记、一条措辞更正）。

主要判断依据：

- I-1 补得扎实：六个楼层的 14 个事件各有一条点击与一条键盘用例；补用例时真发现并修了两个缺陷（说明图标没有名称；点赞冒泡），RED 日志证明用例先红后绿，并且我在副本里独立验证了点赞修复在商详真实绑定下的行为。
- 点名风险两处都过关：ReviewArea 的事件改动方向、范围都对，只影响「点赞被误当成点卡片」这一种错误路径；共享判据模块的导入路径正确、依赖方向不变、判据与原版逐行相同，原反证原样重跑仍然有效。
- 证据可核：干净检出 `d66460a` 上 P1 全套通过，反证日志与 diff 对得上，行号引用（21 份 rules.md、六个新 CASE、两个新钉住用例）全部准确。
