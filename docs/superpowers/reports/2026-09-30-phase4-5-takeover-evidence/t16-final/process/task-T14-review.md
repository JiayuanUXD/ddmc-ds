# T14 评审报告（base a5bb398 → head b8c94a8）

## 结论
- Spec 合规：通过，带 ⚠️（见下）
- 质量：通过，带 2 条 Important

## 一、Spec 合规

独立复验：
- `node .../scripts/verify-table.mjs` 重跑：419 行 / 48 节，PASS 399、MANUAL 20、FAIL 0，exit 0，与报告一致。45 个「偏差」行与报告一致。每节最少 5 行（HomeBanner、ProductWaterfall、ProfileServiceGrid、ProfileBenefitBar 各恰好 5）。
- 反证（在 scratchpad 副本里改表，用 `VERIFY_TABLE` 指向，已删除）：
  - 出处行号改错（`:19` → `:25`）：FAIL。
  - 解析值改错（32px → 31px）：FAIL。
  - 设计变量换成别的（`space.9` → `space.2`，解析值同步改 2px，结论仍写「一致」，出处原文是 9px）：**PASS，没抓住**（见 Important-1）。
- 复验收点名的错行：SoulRecipe `:45` 306/18、`:46` 230/12；CategoryView 侧栏 `分类页.tsx:368` #FAFAFA、标条 `:389-390` w3 h24；今日疯抢划线价 `今日疯抢.tsx:160` #C0C0C0；黑金卡不再出现；全选行按 T7 真实行为写。我对照 ddds 原文逐条核过，都对。
- 抽样 20 行（ddds：SoulRecipe 4 行、CategoryView 5 行、今日疯抢划线价；Figma：5.6、5.7、5.8、5.9 共 10 行；对照 `tokens.json` 与实现源码）：数值、颜色、偏差说明都与出处、实现一致。人工核对表抽 8 行（Button `h-30`/`gradient.brand`、AdSlot 切图 sha1 与 t10 图相同、IngredientBadge `scale(0.8333)`、OrderRiderPanel Badge 等）核对属实。
- 人工核对：`manual-check.md` 20 行，每行有源码依据与结论；脚本对缺结论的行判 FAIL。
- 覆盖：stage 4–5、§5 接手新增的组件全部在表（含 ProfileAdRow、ProfileBenefitBar、PageNotice 等），OrderTimeline 已删不在表；表头写了 D-7 与 Figma key 未核实的说明（符合通知要求）。
- rules.md 改动只有 27 份（报告写 28，差 1），都只改「视觉证据」/「转为 stable 条件」，加上 3 处与新表矛盾的行（home-icon-grid 渐变、quality-traceability 步骤文案、nav-bar 红包）。没有改实现代码、没有写 STATUS。AI 提示词额度报告称未变，本次未复跑（不在范围内）。
- T13 遗留 1–5：见下，RED 证据日志存在且失败信息正确（`expected +0 to be 1`；`expected 6 to be close to 3`）。

⚠️ 覆盖范围：报告把阶段 1–3 的组件（biz：AddToCartBar、CouponCard、MindBelt、Price；blocks：BottomActionBar、CouponList、PriceEstimate、ProductGallery、ProductSummary、PromoActivities、PromoBar、ServiceBar；blocks/templates 的 secondary、sheet）排除在外，理由是「不在范围」。计划清单确实没有它们，但通知写的是「覆盖＝现存组件」。这些组件在 `contracts.ts` 里存在、表里没有。报告已如实列出差异，所以不算隐瞒，但与通知字面不符，需主会话裁定。

## 二、优点
- 校验脚本比计划要求的更严：多检了「实现文件里真的用到该变量」「写一致的行，原文颜色必须等于设计变量颜色（含色板名、`@alpha`、`op= fill=`）」。
- 偏差行都写了原因与处理，没有为了凑 0 失败而把偏差改成一致（抽到 CategoryView、CartSettleBar 等都如实标偏差）。
- 反证脚本与日志入库，`VERIFY_TABLE` 环境变量便于复跑。
- 「建议修复」与「交 T16 清单」分得清楚，没有越界改实现。
- 前置 T13 小项单独提交、先有 RED 日志。

## 三、问题

### Critical
无。

### Important
1. `verify-table.mjs` 不比较「出处里的数值」与「设计变量解析值」是否相等：只检查（a）原文出现在出处、（b）解析值列等于变量真实值、（c）颜色类「一致」行。尺寸、间距、字号、字重类的「一致」行，只要换成实现文件里另有用到的变量并把解析值列同步改掉，就是 PASS（我改的 `space.9` → `space.2` 即是）。报告说「写『一致』的行……」只覆盖颜色。我用一段粗略脚本扫了 374 个「一致」行，原文数字与解析值数字完全没有交集的只有 18 行，人工看都是合理的（渐变、百分比 inset 等），所以现有表的内容没发现错，但「校验过」的保证比报告说的弱。建议：对非颜色的数值行，要求出处数字集合与解析值数字集合有交集（或显式标注例外），文件 `docs/superpowers/reports/2026-09-30-phase4-5-takeover-evidence/scripts/verify-table.mjs`（结论段，约第 262–278 行）。
2. T13 遗留 1「加购物车」新断言没有走页面点击后的状态：`packages/page/test/browser/order-detail-page.test.tsx:177-184` 是把页面 JSON 里的绑定拿出来交给 `runActions`，测的是引擎对这条配置的执行；真实渲染的页面点击后 `cartCount` 是否变化仍然没验（点击之后只断言了 toast，第 185 行起）。如果按钮没接到 `addToCartPress`、或渲染层没把事件派发给引擎，这条仍会通过。通知写的是「点击后页面变量 `cartCount` 真的加一（读引擎状态或任何显示它的位置）」。RED 也只是改了 JSON 的 `by`。建议把断言挂在点击之后的真实状态上。

### Minor
1. 14 份 rules.md 的 (b) 里仍留着旧句「全局对照表由接手 T14 重做；」，后面又接着写已完成的新内容，前后矛盾（如 `packages/blocks/src/ad-slot/rules.md:9`、`packages/blocks/src/order-action-bar/rules.md:11`，另 12 份同）。
2. 报告写「28 份 rules.md」，diff 里是 27 份。
3. 表尾「偏差」数 45 与报告一致，但 §0 的结论分布（374/45）和表里 §6 的 3 行未计入；报告可注明。
4. `manual-check.md` 头部「核对时的提交」写基于 `6bdadda`，实际核对对象是 `687aa5e` 的代码（前者是其父），易误导。
5. `rules.md` 同步只改「视觉证据」指针；`soul-recipe/rules.md`「与 ddds 对比表」没写字重 600/字族这条已知偏差（它不算与新表矛盾，故不违规，仅提示 T16 一并处理）。

## 四、Assessment
**Spec 合规：通过（⚠️ 覆盖范围需主会话裁定）。质量：Needs fixes（Important 2 条，均不阻塞合并，可在整体评审修复波处理）。**
