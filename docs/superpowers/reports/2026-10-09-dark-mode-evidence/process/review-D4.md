# D4 评审：组件逐个核对与暗色截图基准

- 范围：`24b8587b..e15da11e`（`7797777e` D3 遗留、`5ee8d99f` 组件修复与设计变量、`cabd17e0` 暗色基准与守卫、`e15da11e` 报告），对照计划 D4、`.superpowers/sdd/dark-mode/D4-notes.md` 必做 1–5、实现方报告 `docs/superpowers/reports/2026-10-09-dark-mode-evidence/D4/README.md` 与 `dark-review.md`。
- 做法：diff 分几轮读完（源码、设计变量、测试、治理、证据）；**286 对浅色/暗色基准逐对并排看过**（拼成左浅右暗的联系表，再对可疑处放大、取像素值）；实验只在 scratchpad 的副本里做（rsync 工作树，不含 `.git`、`.env.local`），做完已删。没有改工作树（本文件除外），没有碰主检出，没有调 Figma API。

## 结论

- **Spec：❌**——必做项大体完成，但差两处：底部导航「榜单」图标夜间仍看不见（必做 2 的 TabBar 一项没做完）；4 个示例、6 张暗色基准仍是浅色衬底（必做 2「白底假设」漏看，`dark-review.md` 还写成「一致」）。两处都是几行的改动，导出零字节。
- **Assessment：Needs fixes**——Critical 0、Important 2、Minor 8。

## 独立核对（我自己做的）

| 核对项 | 做法 | 结果 |
|---|---|---|
| 浅色 286 张不变 | `git diff --name-status 24b8587b..HEAD -- '*.png'` | 286 个 `A`、0 个 `M`；`__screenshots__` 共 572 张 = 286 浅 + 286 暗，每张浅色都有 `-dark` 孪生、没有多余的暗色图（`home-indicator-dark`、`status-bar-dark` 两张以 `-dark-chromium-darwin.png` 结尾的是原有浅色基准） |
| 逐张看暗色基准 | 286 对全部看过（ui 179、biz 34、blocks 73），可疑处放大并取像素 | 见下文「视觉核对」：底部导航 5 个切图图标、键盘都确认可读；新发现 2 处 Important、4 处 Minor 级的视觉问题 |
| ui `dark-review.test.tsx` | 副本里 `vitest run --project browser` | 19/19 通过 |
| 截图完整性守卫有牙齿 | 副本里挪走 `price-integer-dark-chromium-darwin.png` 跑 biz `screenshot-completeness.test.ts` | 1 条失败「缺暗色基准图：…」，挪回后 83/83 通过 |
| 「榜单」图标能不能顺手修 | 副本里给 `rank` 的 `default` 层加 `tint: OUTLINE`（一行），跑 `-t "tab-bar：six-tab"` | 浅色那张照样通过（像素不变）；暗色差 84 个像素——榜单图标变成 `#F9F9F9`、看得见（与其余 4 个未选中图标一致） |
| 示例衬底能不能顺手修 | 副本里把 `today-frenzy.demos.tsx` 的 `'#F5F5F5'` 换成 `vars.color.bg.page`，跑 `-t "today-frenzy"` | 浅色通过（同值）；暗色差 12,108 个像素——外圈 `#F5F5F5` 框没了 |

## Strengths

1. **D3 遗留处理得扎实**：「实际绘制顺序」改用临时开指针 + `elementsFromPoint`，三处（ui、blocks、page）都加，旧断言不删；变异 M1/M3 正好证明旧断言是空的、新断言会失败。Minor 4 改双向、Minor 2/3 回写证据与计数，都先 RED。
2. **`TintedImg` 的思路对**：浅色仍画原切图（只多一个 `display:none` 兄弟节点），夜间用同一个导入当 `mask-image`，零新增图片字节；开关与 `ddmc-dark-only` 同一组主题选择器，并有双向一致性测试；`.ddmc-*` 是未分层规则，压得住 Tailwind `block` 等工具类（ui 测试用 `className="block"` 钉住了）。严格比对证明浅色逐像素不变。
3. **checkbox、灰色标签的改正读对了设计稿**（见疑虑 1），而且与计划 Spec ⑤ 一致；改动都写了 `darkSpecOverride`、节点、RED。
4. **重点组件断言到位**：11 个组件每个 ≥3 条计算样式断言，`describe`/`it` 名写夜间节点；商卡发现计划写错节点（7256:27710 是白天），用 API 核实成对的 7256:27749，两者都登记了。
5. **主题根节点文字色**（`[data-theme] { color }` 放 base 层）一条规则解决了 Icon、Pressable、页头图标一整类「继承色停在浅色」的问题，嵌套 light 回到 `#1A1A1A` 有测试。
6. 证据完整：三轮生成与看图、联系表、RED 原始输出、导出逐页字节、覆盖率重算、治理 CLI 输出、提交信息节点数的更正都写进报告。

## 视觉核对（逐张看暗色基准的结果）

确认没问题的（重点）：

- 底部导航：`packages/ui/test/browser/__screenshots__/components.test.tsx/tab-bar-{default,no-home-indicator,selected-mine,with-ai-slot,with-badge}-dark-chromium-darwin.png` 首页/分类/吃什么/购物车/我的 5 个切图图标夜间都是 `#F9F9F9`、清楚可见，选中态渐变块保留；一级页骨架 `packages/blocks/test/browser/__screenshots__/blocks.test.tsx/template-primary-{home,category,cart,mine}-dark-…` 同样可见。
- 键盘：`keyboard-{lower,upper,symbol}-dark-…` 整套浅色键盘，字母键白底黑字，可读。
- 修过的都核实了：`icon-basic/sizes-dark`、`pressable-icon-only-dark`、`cart-header-*-dark`、`category-header-default-dark` 的继承色图标；`module-title-today-frenzy-dark` 字形；`coupon-card-member-*-dark` 面额 `#FFF4CB`、按钮字 `#77553A`；`checkout-address-delivery-default-dark` 连接块与箭头；`order-rider-panel-default-dark`；`soul-recipe-default-dark`；`quality-traceability-default-dark` 标题字；`dingdong-features-default-dark`、`home-features-default-dark` 商品图；`select-button-*-dark` 描边（取样约 `#8C8C8C` 抗锯齿，即 `#999999` 1px）；`tag-basic-dark` 灰标签 `#2D2D2D`。

还没解决的（新发现，进 Issues）：

| # | 基准 | 现象 | 对应 |
|---|---|---|---|
| V1 | `packages/ui/test/browser/__screenshots__/components.test.tsx/tab-bar-six-tab-dark-chromium-darwin.png` | 「榜单」未选中图标 `#333333` 落在 `#1F1F1F` 上（约 1.4:1），几乎看不见 | I1 |
| V2 | `packages/biz/test/browser/__screenshots__/components.test.tsx/` 下 `icon-grid-default-dark`、`icon-grid-with-indicator-dark`、`product-info-list-default-dark`、`today-frenzy-default-dark`（四周 `#F5F5F5` 框）、`search-bar-default-dark`、`search-bar-without-ai-dark`（`#E8F5E9 → #F5F5F5` 浅绿渐变衬底） | 深色组件外面一圈浅色块（取样角点 245,245,245 / 232,245,233） | I2 |
| V3 | `packages/blocks/test/browser/__screenshots__/blocks.test.tsx/profile-header-default-dark-chromium-darwin.png` | 「免配送费」子卡是一块 `#666666` 中灰（白底切图叠 60% 黑），旁边两张子卡是 `#1F1F1F` | M1 |
| V4 | `…/biz/…/today-frenzy-default-dark-…`、`…/blocks/…/home-today-frenzy-default-dark-…` | 翻牌卡切图自带白底（取样 255,253,249），夜间是一块白色方块 | M2 |
| V5 | `…/blocks/…/order-item-default-dark-…` | 「不支持开发票」灰标签底是 `#0C0C0C`，与 Tag 灰标签已改的 `#2D2D2D` 不一致 | M3 |
| V6 | `…/ui/…/home-indicator-light-dark-…`、`home-indicator-light-on-light-bg-dark-…`；`squircle-with-content-dark-…` | 示例衬底 `bg-page` 跟着变深，`mode="light"` 的黑横条看不见；Squircle 占位块与页面底同色消失 | M4 |

已知、已记录、本轮不要求动的（看到了，列出备查）：`cart-button-disabled-dark`、`quantity-control-max-reached-dark` 的 `#CCCCCC` 亮灰圆（D2 按用途保留）；`order-item-corridor-*-dark` 「共 N 件」左侧的浅灰光晕（`order-item-corridor.more-shadow` 推不出、暂留浅色）；`category-header-default-dark` 头部偏灰（60% vs 夜间稿 80%）；`ad-slot-default-dark` 白卡、`product-summary-*-dark` 真诚卡（保持原样清单）；`toast-basic-dark`、`menu-default-dark` 深底落在深页面上偏弱但可读；`button-disabled-dark` 禁用字对比低（浅色同样低，禁用态不要求）。`product-card-out-of-stock` 图上的「已售罄」字两种模式都看不清，是原有问题，与 D4 无关。

## Issues

### Critical
无。

### Important

**I1. 底部导航「榜单」未选中图标夜间仍看不见，必做 2 的 TabBar 一项没做完。**
`packages/ui/src/tab-bar/assets/layers.ts:94` 的 `rank.default` 没加 `tint`（注释 `:58` 与治理 `tools/governance/src/seeds-phase6.ts:206-210` 的理由是「没有夜间稿、骨架没用到、与选中态成套」）。但 `rank-default.svg` 是纯单色 `#333333`（三条 stroke + 一个 fill），与其余未选中切图同类；夜间稿 2102:33436 里未选中图标一律 `#F9F9F9`，规律清楚；`tint` 只在暗黑模式生效、浅色像素不变（我在副本里验证：浅色通过、暗色图标出现）。TabBar 是公开组件，`rank` 是公开的 `iconAsset`，文档站的 six-tab 示例夜间就是一个空位，暗色基准把它钉成了「看不见」。
修法：`rank.default` 加 `tint: OUTLINE`（选中态 `rank-selected.svg` 渐变与线条在同一张图里，保持原样可以接受）；`packages/ui/test/browser/dark-review.test.tsx:92` 的 `ASSET_ITEMS` 加上 `rank`（或单独一条）；从 `UNTINTED_ASSETS` 去掉 `rank-default.svg`、重新 seed 阶段 6；重生成 `tab-bar-six-tab-dark`；`dark-review.md:64` 同步。

**I2. 4 个示例、6 张暗色基准仍有浅色衬底，`dark-review.md` 却写成「一致」。**
D4 修了叮咚特色示例写死的 `#F5F5F5`，同类的 4 个没修：
- `packages/biz/src/today-frenzy/today-frenzy.demos.tsx:11`、`packages/biz/src/icon-grid/icon-grid.demos.tsx:25`、`:34`、`packages/biz/src/product-info-list/product-info-list.demos.tsx:10`：`background: '#F5F5F5'`；
- `packages/biz/src/search-bar/search-bar.demos.tsx:10`、`:19`：`linear-gradient(180deg, #E8F5E9 0%, #F5F5F5 100%)`。
这正是必做 2 要找的「白底假设」；对应 6 张暗色基准（V2）都有一圈浅色，而 `dark-review.md:85`（IconGrid「一致」）、`:92`（ProductInfoList「一致」）、`:93`（SearchBar「一致」）、`:94`（TodayFrenzy 只说了标题字）没有记录。这些示例 D5 会原样出现在文档站深色预览里。
修法：`#F5F5F5` 换 `vars.color.bg.page`（浅色同值，我在副本里验证 today-frenzy 浅色通过）；搜索栏的渐变衬底改成取设计变量的写法（例如页面底，或一个两种模式都成立的渐变），浅色若要保持逐像素，需要浅色取值与原渐变相同；重生成 6 张暗色基准；`apps/docs/src/thumbnails/sources.json` 的源码哈希按 `pnpm docs:thumbnails` 更新；照叮咚特色的样子补一条「示例衬底跟随主题」断言；`dark-review.md` 四行改正。建议顺手加一个守卫：`*.demos.tsx` 里不许出现写死的十六进制颜色（`swiper`/`image-viewer` 内容图 SVG 里的 `#ffffff` 例外或改用变量）。

### Minor

1. **「免配送费」子卡夜间是 `#666666` 中灰块（V3）。** `packages/blocks/src/profile-header/index.tsx:118-120`：`subcard-delivery.png` 白底画在图里，D3 给它叠 60% 黑，结果比两张兄弟子卡（`#1F1F1F`）亮一截。`dark-review.md:133` 与保持原样清单都没提。至少记进 `UNTINTED_ASSETS`/`tokens.darkDerived` 交设计负责人；或改成子卡底 + 透明插画。
2. **今日疯抢翻牌卡切图自带白底（V4）。** `packages/biz/src/today-frenzy/TodayFrenzy.tsx:99-103` 的 `flip-card.svg`（内嵌 PNG）夜间是一块白色方块；与广告位占位图、真诚卡同类，但不在保持原样清单里，`dark-review.md:94`、`:117` 没记。补进清单即可。
3. **订单商品的灰色标签没跟上「标签填充色换 6 号色」（V5）。** `packages/blocks/src/order-item/index.tsx:25` 的 `neutral` 自定义色调仍是 `color.bg.page`（夜间 `#0C0C0C`），而 D4 刚按规则 7256:27809 把 Tag 灰标签改成 `#2D2D2D`。同一条规则在两处结果不同。改成 `tag.bg-neutral-subtle` 或记录不改的理由。
4. **两个示例衬底让暗色基准钉住了「看不见」（V6）。** `packages/ui/src/home-indicator/home-indicator.demos.tsx:9`、`:29` 的 `light`/`light-on-light-bg` 示例写的是「浅色页面」，衬底却用 `bg-page`，夜间黑横条落在 `#0C0C0C` 上；`dark-review.md:46` 写「按设计」。示例本意是「浅色页面上的黑横条」，衬底应固定浅色（像首页头部示例固定深色那样），否则这两张暗色基准没有意义。`packages/ui/src/squircle/squircle.demos.tsx` 的 `with-content` 占位块同理（夜间与页面底同色消失），可一并处理或注明。
5. **`TintedImg` 夜间会丢掉有意义的 `alt`。** `packages/ui/src/layered-image.tsx:78-88`：夜间 `<img>` 是 `display:none`（退出无障碍树），单色图层恒为 `aria-hidden`。现在所有调用都是 `alt=""`，没有实际影响；但 API 允许传有意义的 `alt`。建议类型上把 `alt` 限成 `''`，或有 `alt` 时给 `<span>` 加 `role="img"` 与 `aria-label`。同一处：调用方若在 `style` 里写 `display`，内联样式会压过开关——JSDoc 写了「只用于块级」，建议也写上「不要传 display」。
6. **`keyboard.bg` 的说明与实际取值不符。** `packages/tokens/src/component/keyboard.json:34` 写「字母键背景见 keyboard.key-bg（…浅色仍引用 color.bg.card）」，但 `keyboard.key-bg` 浅色是 `{color.white.1000}`（同值不同引用）。改说明即可。
7. **走查标注的 ✅ 没有转述给设计负责人。** 读到的标注里有 5 条带 ✅（如订单页 5862:21682「…目前分割线太浅了，看不见✅」、5834:21113、5834:21153、5834:23108、5834:21941），说明设计走查认为这些已在稿里落实，是「分割线夜间 #515151」一方更强的证据。`tools/governance/src/seeds-phase6.ts:352-353` 的摘要只列了标注内容。建议摘要写明「带 ✅，走查认为已改」，并把「分割线 #2D2D2D 还是 #515151」列为合入 main 前要设计负责人拍板的头号问题（牵动的设计变量最多）。
8. **（小）无关的格式改动。** `packages/tokens/src/component/coupon-card.json:47-160` 把 5 个渐变的单行色标展开成多行，取值没变，只是 diff 噪声；下次改 JSON 时保持原格式。

## 疑虑逐条裁定

| # | 疑虑 | 裁定 |
|---|---|---|
| 1 | checkbox、灰色标签按配色说明改了 D2 的取值 | **读对了，接受。** 计划 Spec ⑤ 本身就写「checkbox 描边换 3 号色 #999999、填充换 6 号色 #2D2D2D … 标签填充色换 6 号色 #2D2D2D」，D2 取 `#515151` 本来就偏离了计划。D4 把同页三条说明按位置拆开读（7256:27926/28098「描边 #999999、填充反色」对应未选中，7256:28007「填充 #2D2D2D、描边 #5C5C5C」对应不可选），并用同页夜间实例 7256:27830、28062、27949 逐值印证，比计划的一句话概括更准。依据标 `rule`、写 `darkSpecOverride`，正确。缺口：同一条标签规则没覆盖订单商品的自定义灰色调（Minor 3）。 |
| 2 | 走查标注与对照表规则冲突，保持原样待定 | **接受**，与「对照表与规则优先」的裁定一致，节点与原文都进了 `tokens.darkDerived`。但标注带 ✅（Minor 7），分割线一问的证据天平在往 `#515151` 偏，合入前要请设计负责人定。 |
| 3 | 4 条推不出项先取最接近一行 | **接受。** 都标 `unresolved`、写了理由、进治理项；取的是对照表/色板已有的值或品牌绿（「彩色不变」规则），不是编造的新颜色；比留浅色块、留 1.02:1 的字好。设计负责人认可前不要当成定稿。 |
| 4 | `TintedImg` 只能用于块级、浅色多一个 `display:none` 节点 | **接受。** 严格比对证明浅色逐像素不变；现有调用（6 个楼层里的 10 处直接调用，加 TabBar、ModuleTitle 经 `LayerImg`）都是块级或 flex 子项。补 `alt` 与内联 `display` 的约束（Minor 5）。 |
| 5 | 主题根节点文字色规则也命中文档站外壳 `html[data-theme]` | **风险真实、目前无影响。** `apps/docs/src/docs.css:6` 确实 `@import '@ddmc-ds/ui/styles.css'`，`html` 会拿到 `--color-text-primary`；`apps/docs/src/styles/theme.css:6` 的 `:root[data-theme] body` 另给了 body 文字色，外壳内容都在 body 下。D5 接预览 iframe 时加一条断言：外壳 body 文字色不受影响、预览根节点取组件文字色。 |
| 6 | 商卡夜间实例改用 7256:27749 | **正确。** API 读出 7256:27710 是白天帧白底商卡，成对夜间商卡是 7256:27749，两个节点都已登记；是计划写错了节点。 |
| 7 | 首页导出余量 22.5 KB | **接受。** 在预算内；I1、I2 的修法不进导出或只多几十字节。D5 给查看器加深浅切换时必须实测。 |
| 8 | `toast-basic` 基准抖动 | **接受，非 D4 引入。** 严格比对里浅色 `toast-basic` 在 D3 前后、D4 后都差同样的像素，是原有的不确定性；默认比较器下稳定。不要把这张换成严格比较器（或先给抖动区加遮罩）。 |
| — | 浅色 286 张不变 | **核实**（git 0 个修改的 PNG；严格比对证据与 D3 对得上）。 |
| — | 新的截图完整性守卫 | **核实有效**（变异：少一张暗色基准即失败）；撞名检查逻辑正确。它不检查「多出来、没有示例对应的暗色基准」，不是本任务要求。 |

## 给主会话的交接

- 修复轮（resume 实现方即可）：I1（榜单 `tint` + 测试 + 治理清单 + 1 张暗色基准）、I2（4 个示例衬底 + 6 张暗色基准 + 缩略图哈希 + 断言 + `dark-review.md`）；顺手 Minor 1–4、6（都是清单/说明/示例级），Minor 5 可以留到 D5。修完只需重看变化的那几张暗色基准与浅色严格比对，不必整套重审。
- 待设计负责人：Minor 7——「分割线 #2D2D2D 还是 #515151」证据里有走查 ✅，建议合入 main 前定下来。
- D5：疑虑 5 的外壳断言；D3 评审 Minor 6（设备容器 `isolation`）仍在。
