# T5 评审：占位浮层中性化（D-6）与页面设计来源字段

范围：`cc17be3..39f216d`（3 个提交）。任务门禁，不是合并评审。

## 一、规格符合度

- ✅ 8 个占位浮层文案与计划逐字一致；`overlay-placeholders.test.ts` 里的 `TEXTS` 常量逐字对照了计划，并有一条「逐字一致」断言。profile 三条的「<…>」按浮层标题填（会员特权、设置、会员升级），合理。
- ✅ 8 个浮层都删掉了 Faq，`slots.content` 为 `[]`，`template.type` 为 sheet，且恰好这 8 个带 placeholder（不新增）。
- ✅ SheetTemplate：契约 `placeholder` 的 label 与 description 照抄计划；`index.tsx:16`–`:22` 渲染方式与计划一致，只用已有变量（`vars.space['15']` 等）；新增契约变体与示例 `placeholder`，名称一一对应；rules.md 加「占位说明」一节，并更新了组件状态 (a)(c)(d)。
- ✅ `pageConfigSchema.source` 加了，且 `.min(1).optional()`；`page.schema.json` 的生成结果与 `schema.ts` 一致，三条 schema 用例都有（接受、非字符串报错、空串报错）。
- ✅ 7 个 `source` 都核实过：
  - ddds 的 `首页.tsx`、`分类页.tsx`、`购物车.tsx`、`我的.tsx` 都在 `~/App/ddds/src/dev/pages/`。
  - `我的.tsx` 第 3 行确为 `Figma: AJikPirZmrpaP59L6Gqhnn, node 12321:43156`，行号正确。
  - `figma-nodes.txt` 第 2 行是 25720:188895「提单页」，第 425 行是 25708:175995「订单详情_配送中」，与 checkout 和 order-detail 的 source 一致。
- ✅ 5 个触发楼层的 rules.md 已补事件说明。除 OrderItemCorridor 外，说明里的事件与浮层对应关系都核对了页面配置：
  - category：`allPress` 打开 `allCategories`。
  - profile：三个事件分别打开三个浮层。
  - order-detail：`contactRider` 打开 `riderContact`，`statusDetailPress` 打开 `orderTracking`。
  - checkout：`addressPress` 和 `deliveryTimePress` 都是 `openOverlay`。
- ✅ OrderTimeline 只补一句、没有提前删除（主会话裁定 1）。
- ✅ 新基准 `template-sheet-placeholder-chromium-darwin.png` 我打开看过：390×844，半屏白色面板，标题「选择配送时段」，灰色说明文字，换行正常，右上角有关闭图标。`git diff --name-status` 里 PNG 只有这一个 `A`，没有其他基准变化。
- ✅ T4 遗留小项 1–2 单独成提交（`3ef652c`）：
  - 用例位于 `blocks.test.tsx:526`，断言了没有「点赞」按钮、`reviewPress` 恰好一次且载荷正确，反证日志在证据目录里。
  - `ingredient-nutrition/rules.md` 补的一段符合附注要求（16×16、`'*'` 例外、原因不贴切、待重做例外表时改）。
- ✅ 我重跑了 `overlay-placeholders`、`schema`、`no-toast-only` 三个文件：71 条全部通过。
- ⚠️ product-detail 的 `source`：见疑虑 1（计划的搜索范围没找到，补查后找到来源；Figma 节点未核实，已如实声明）。
- ⚠️ 浮层事件说明里 OrderItemCorridor 一项：见疑虑 2。

## 二、优点

- 守卫比计划要求更严：逐字文案、`template.type`、扫描空转保护、每个页面一条 `source` 用例。
- `placeholder` 用 `!== undefined` 判断，不会被插槽顶掉；契约变体名与示例名一致；`rules.md` 行号同步更新。
- 为了不让 14 份 rules.md 引用的 `blocks.test.tsx` 行号整体下移，新用例都放在文件末尾，并抽查了引用行号。
- 证据归档完整（RED、GREEN、sources-verify、baselines、门禁 g0–g12）。
- 偏离计划处写得诚实，包括节点未核实和误删基准目录这两件事。

## 三、问题

### Critical
无。

### Important
无。

### Minor（2 条）

1. `packages/blocks/src/templates/sheet/index.tsx:17`：`placeholder` 是空字符串时，`!== undefined` 为真，面板会渲染一个空 `<p>`、同时不渲染插槽。契约允许空字符串（`z.string().optional()`），页面守卫正则只管页面配置。建议契约加 `.min(1)`（与 `source` 对齐），或判断改为真值。但计划原文如此，改动需连带示例、schema，不阻塞。
2. `packages/page/test/manifest.test.ts:270`：`toEqual` 精确列表（`color.text.tertiary`、`space.15`、`text.standard.14`）比旧断言严，但此后 SheetTemplate 任何新增变量都会让它失败，需同步改。这是严格断言的正常代价，不是缺陷；提一下，不必改。

## 四、对实现者疑虑的判断

1. **product-detail 的 source（接受）**：
   - `~/App/ddds/pages/商品详情.page.json` 存在，在 ddds 已入库（`git ls-files pages` 有它，提交 `7444482`）。
   - 文件内容是商品详情页配置：`page: 商品详情`、`meta.描述` 写「商品详情试点」、`meta.figma` 在第 6 行，值为 25708:142879。写的「第 6 行」正确。
   - 计划的兜底只在「找不到单一来源」时才用，这里找到了，选这个更符合「必须能复核」。
   - 写明「楼层取舍与顺序不完全一致」是诚实的限定。
   - 25708:142879 不在 `figma-nodes.txt` 里，source 里写成「该文件写的」，没有把它当作已核实，措辞妥当。
2. **OrderItemCorridor（接受，一致）**：
   - 提单页该楼层 `deliveryPress` 只绑了 toast「打开选择配送时段浮层」（`content/pages/checkout/page.json:57`–`:58`），确实没打开浮层；订单详情页没有这个楼层。rules.md 按实情写，比照抄计划更对。
   - `no-toast-only.test.ts:17` 的 `checkout: 'T12'` 仍成立：该页仍有只弹 toast 的绑定，`NOT_YET_FIXED` 与删掉 Faq 无关（Faq 本无绑定）。我跑了该测试，通过。
   - 不自行改绑到 `deliveryTime` 是对的，那是 T12 的范围。
3. **manifest.test.ts 改断言（接受，更严）**：
   - 旧断言是 `not.toContain('text.standard.14')`，前提是它只出现在 demos；新增实现后这个前提不成立。
   - 新断言保留了 `space.card.padding` 的排除，并把列表改成精确等于实现用到的三个变量。
   - 这样既防止 demos 专用变量漏进来，也防止漏列，比原来强，不是放宽。
4. **docs 测试超时（接受）**：任务内未改动 `apps/docs`，超时的 `plugin-watch-files` 缩略图映射用例与本任务无关；原样重跑通过，干净检出的 g3 也全通过，没有放宽断言或加长超时，符合主会话规则。
5. **基准目录误删恢复（接受）**：diff 里的 PNG 变动只有新增的 `template-sheet-placeholder-chromium-darwin.png`，没有改动或删除其他基准；`git status` 当前干净。

## 五、结论

**Assessment：Approved**（规格符合，无 Critical / Important；Minor 2 条。）
