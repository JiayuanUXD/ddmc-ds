# 阶段 4–5 接手——整体评审（全分支 fc29499..f0d0432，含 T16 完整评审）

评审对象：分支 `fix/phase45-takeover`，HEAD `f0d0432`（被终验的代码提交 `593ad0d`）。只读；没有碰 main 检出，没有读 `.env.local`，没有调用外部接口，没有派子代理。临时文件只在会话 scratchpad，已删。

## 一、本次实际核对过的东西

- 全局约束（在工作树 HEAD 上实跑）：`pnpm lint:tokens` 检查 522 个文件、0 个写死数值；`pnpm governance check --phase 0..5`：0–3 exit 1（历史待确认项），4、5 exit 0，6 个阶段都没有「内容已经漂移」「尚未写入阶段」；`pnpm check:pages` 7 页无问题；治理测试 99/99；`device-viewport`、`screenshots`、`status-pass` 三个守卫 104/104；`verify-table.mjs` 422 行 PASS 404 / MANUAL 18 / FAIL 0；`check-record.mjs` 51 行全部一致 exit 0；跑完 `git status` 为空。
- 密钥：全仓 `git grep` 与全分支新增行扫描 `sk-…`、`figd_…`、`Bearer …`，只命中计划里的假值 `figd_fake_for_test`；没有被跟踪的 `.env*`（只有 `.env.example`）；被跟踪的失败截图 0；75 个 first-parent 提交没有署名行。
- 验收记录抽查（≥20 处，全部能追到日志、git 或台账，除下文 Minor-1、2 外都对）：g3 各包与合计 215/7080（逐包相加复算）；7074→7080 的 +6 分布；g4 522；g8 七页体积与首页余量 41 KB；g11 99.5%（1810/1819）；g2b 的 896/49/46/7；g10 各阶段待确认与追认条数（0:1/2，1:3/0，2:5/19，3:6/0）；`tokens.provisional` 821；截图基准 fc29499 175/34/63 → 593ad0d 179/34/73；设计变量 814→896、删除 18、新增 100，删除名单与 §6.4 逐个一致；ui 21 stable / 14 draft、biz 14 draft、blocks 46 draft；`decidedBy=设计负责人` 恰好 7 条且 id 与 §6.1 一致；Q4、Q7 各 2 条决定记录；§9 点击表每列按页相加等于汇总（380+56=436、状态变化 124、跳转 234、已选中 15、遮住 24、焦点 311）；§3 引用的 30 多个提交号都存在；§3 引用的 15 个测试用例名都能在对应文件里找到；记录里所有反引号路径都存在；`593ad0d..f0d0432` 只改证据、验收记录、check-record 脚本、README、路线图（与记录 §1 的说法一致）；T16 没有改任何截图基准；ddds `分类页.tsx:382` 确实是那层阴影。

## 二、优点

1. **终验证据链做得扎实**：干净检出 + 原始日志 + `commit.txt` + `check-record.mjs`（带 7 处反证）把记录 §2 与日志钉死，本次复跑仍一致。修复波「数字对不上」这类问题在这一轮没有复发。
2. **治理只经 CLI、无漂移**：6 个阶段都没有漂移；`seeds-phase5.ts` 的触控例外与 `touch-targets.test.tsx` 有语法树镜像测试；授权决定名单被钉住；`CHECKED_GROUPS` 覆盖了本分支所有新增或改过取值/描述的组件值组（逐变量比对 fc29499 与 HEAD，没有遗漏；`home-header` 已整组删除）。
3. **逐页点击脚本比计划更严**：另加「cursor:pointer 看起来可点」的元素、浮层内元素、真实点击被挡要 force 才点到也判失败、DOM 级比较。第一轮 50 条失败里真问题都回到楼层修了，修法有 RED/GREEN。两条「不算失败」的归类（单选组已选中项再点、状态自带模态浮层时点到遮罩）规则写死在脚本里、记录里写明，判定合理。
4. **跨任务改名与删除收得干净**：OrderTimeline、黑金卡/会员态、`cartBadge`→`badge`、AddToCartBar 回调、CouponList `use`、订单状态（只剩 `pendingPayment`）在契约、page.json、mock、文档站、AI 上下文之间没有残留（除了历史 spec 和有意写的「原名」说明）；没有未被引用的 mock 键；跨组件借用组件值只剩合理的 `status-bar`。
5. **断言没有放宽**：T16 改写 `order-detail-page.test.tsx` 那条是随绑定改变而改，新断言比旧断言更直接地描述现行为，报告逐条列了删了什么、加了什么；其余 T16 新增 5 条都有 RED 日志。
6. **验收记录对授权决定写得诚实**：D-1…D-7 / 授权决定 Q1、Q3–Q10 / 台账裁定三层分开；T16 自己改的两处交互放进 §8 待认可清单，没有当成既成事实。

## 三、问题

### Critical
无。

### Important（三条都要在合并前修）

**I-1 一级页 TabBar 是 P9 同类的假交互** —— `content/pages/home/page.json:25`、`category/page.json:24`、`cart/page.json:23`、`profile/page.json:22`（`tabChange → set activeTab`）
- 为什么：在首页点「分类」，Tab 高亮切到分类，内容还是首页。界面告诉用户「你已经在分类页了」，这件事并没有发生。这和「toast 不许宣称没发生的结果」（P9、Review Focus 3「控件点了没反应」）是同一种谎。本仓库对跨页的诚实写法是 `navigate` → 「将跳转到 <页>」（D4），而 home/category/cart/profile 四个目标页都存在。逐页点击里有 32 条 TabBar 记录被判为「状态变化」通过，所以 §1「点击失败 0」和 §3.1 C4「已解决」都靠这一归类撑着。
- 怎么修（任选一种）：① 引擎让 `navigate.to` 接受 `{ "$event": "key" }`，四个一级页的 `tabChange` 改成 `navigate`，Tab key 与页面 id 对齐（`mine`→`profile`、`eat`/AI 位用中文页名），校验器对 `$event` 来源放行，并补 `W_NAVIGATE_UNKNOWN` 一类的检查；② PrimaryTemplate 按 Tab 拆成固定事件（如 `homeTabPress`…），每个绑定固定的 `navigate`。另外：`tab-change.test.tsx` 改成断言跳转提示；点击脚本对 role=tab 的「只改 aria-selected、各楼层文字不变」判失败，避免同类问题再漏过。§8 第 14 条随之删除或改写。

**I-2 治理记录与 T16 之后的实现矛盾** —— `tools/governance/src/seeds-phase5.ts:155`、`governance/decisions/phase-5.json:256`（`rules.orderPagesStatesSource` detail）
- 为什么：detail 还写着「『加购物车』→ increment 页面变量 cartCount + toast」，T16 已改成 `navigate cart`、删掉了 `cartCount`。种子和存储一起是旧文本，漂移守卫抓不到；治理 JSON 是决定的事实来源（C5、G6），已决定项里现在有一句假话。红包错放那一条是主会话裁定「不改已入账项」，但这一条是 T16 新造成的不一致，不在那条裁定范围内。
- 怎么修：改 `seeds-phase5.ts:155` 的这句话 → `pnpm governance seed --phase 5` → 按授权用 `resolve` 重新入账（`note` 写 T16 把绑定改了、原因是什么、在 §8 第 11 条待认可）→ check 0–5 无漂移。如果主会话决定不动已入账项，至少要在验收记录 §8 第 11 条写明「治理项 detail 仍是旧绑定」，和第 4 条红包同样处理。

**I-3 商详「收藏」只换图标颜色，读屏读不出状态** —— `packages/biz/src/add-to-cart-bar/AddToCartBar.tsx:72-73`
- 为什么：`favorited` 只改 `Star` 的颜色类，按钮上没有 `aria-pressed`（WCAG 4.1.2）。逐页点击三个状态里都是唯一一个「只有 DOM 变化」的记录。同一轮 T16 已经给分类页三级标签和排序项加了 `aria-pressed`，这里不加就不一致。AddToCartBar 是 draft，修起来只要一行。
- 怎么修：有 `onFavoritePress` 时传 `aria-pressed={favorited}`（inert 的 span 不要带）；在 biz 加一条测试（初值 false、点击后 true），商详页测试断言 `toggle favorited` 后 `aria-pressed` 变了；验收记录 §10 第 2 条删除。

### Minor（不阻塞合并，建议在同一修复波顺手做）

1. **记录数字错一处**：§6.2 Q3 写「共 7 条决定记录」，`phase-5.json` 里 `rules.touchTargetExceptions` 实际是 **6 条**（T3、T4、T9、T11、T12、整修 A）。见 `2026-10-08-phase4-5-takeover-acceptance.md:226`。
2. **记录引用了不存在的小节**：`:237` 与 `:255` 都写「见 §6.5」，记录里没有 §6.5（应指 §8 第 11、12 条）。
3. **依据文件在合并后不可得**：§6.3 写「台账原文逐条可查」（`:237`），§10 引 `task-T15bB-review.md`，但 `.superpowers/` 被 `.gitignore:10` 忽略，合并进 main 后读者拿不到。要么把台账（或裁定摘录）归档到 `EVI/`，要么在记录里注明「本地台账，未入库」。
4. **页面 navigate 写了中文页名，可目标页其实存在**：`product-detail/page.json:17,124` 写 `"购物车"`（有 `cart`）；`home/page.json:157,172` 写 `"商品详情"`（有 `product-detail`）。P9 要求优先写页面 id，整修 B 也是按这条要求 AI 的，手写页面自己没做到；另外 `AI助手` 和 `AI 助手` 两种写法并存。
5. **COVERED_BLOCKS 漏了改过的楼层**：HomeHeader（T8 重做）、SoulRecipe 与 QualityTraceability（整修 A）、Faq（T2）都有事件，但不在 `event-payloads.test.tsx` 的 COVERED_BLOCKS 里。计划 Task 4 写的是「改动或新建楼层的任务必须加」；T4 评审 I-1 有先例。
6. **G7 与 stable 组件**：ui `Stepper`（stable）在整修 A 里把 small 的描边改成 inset 阴影，1 倍屏变淡、4 张基准变了，没有降级也没有裁定；ui `NoticeBar`（stable）在 T12/T13 新增 `white`/`white-button` 两个枚举值，按 T12/T13 补充说明里的「新增可选项不降级」处理，但验收记录 §6.3 的裁定表只列了 T4 M-2 那条，没有列这两件事。建议补进 §6.3，或者把这两个组件降为 draft。
7. **待认可清单少了一项**：T14 发现阶段 1–4 契约里 `figma.file = An7YbG0EWIpL2ha3r1Wd0B` 的 25 个节点「属于哪个文件未核实」（对照表表头第 15 行），验收记录 §8 和 §10 都没有写。
8. **分类页三级标签与 TabBar 是同一类问题，只是轻一些**：点「崇明好菜」等标签只有 `aria-pressed` 变，商品列表不变（`click-through.txt` 中 category/default#25–28）。如果 I-1 按「选中态必须带来对应结果」处理，这里至少要写进 §8（mock 没有按标签分的数据）。
9. **`apps/export` 引用 `apps/docs/scripts/third-party-notices.ts`**（`apps/export/scripts/export.ts:22`）：只依赖 node 与 vite 类型，眼下能用，但应用依赖另一个应用的 `scripts/` 方向不对。建议挪到 `tools/` 共用，docs 原路径 re-export。
10. **离线兜底测试是空真断言**（`packages/page/test/ai-toast-only.test.ts:173` 起）：兜底页没有任何 `on`，「没有 E_TOAST_ONLY」必然成立。补两条：`validatePage` 的 error 为空；兜底页不含 `on`。
11. **首页导出只余 41 KB**：`export.test.ts` 的预算断言守着，不会悄悄超。但下一次往首页加图会直接失败，应在路线图「等待设计负责人」或后续事项里点名。
12. **点击脚本的遮罩分支不会判失败**（`scripts/click-through.mjs:251-252`）：「mask」路径的任何结果都归为不算失败。这次 24 条都是商详「看优惠」背后的元素，在其它状态里都点过，结论不受影响。脚本头注释应写明这一条会关掉失败判定，免得以后复用时误判。
13. **陈旧注释与说明**：`order-item-corridor/rules.md:48` 仍写泳道「裁切」（已改为可滑动）；`touch-targets.test.tsx:244` 的注释提到已删除的 `pending-sort/in-transit` 变体；`no-toast-only.test.ts:2` 的 `NOT_YET_FIXED` 历史注释导致计划 Step 1 的 grep 不为空（已如实记录）。
14. **`.env.example` 只有 `FIGMA_TOKEN`**：D-1 之后 `DEEPSEEK_API_KEY`/`DEEPSEEK_MODEL` 只在 `packages/page/README.md` 里有说明。建议补到 `.env.example`（值留空）。
15. **台账笔误（不入库）**：`progress.md:155` 那一条 T16 记录粘贴重复（「覆盖率 99.5- T16: implementer …」），主会话自己改即可。

## 四、对停放事项的判断

| 事项 | 判断 | 合并前修？ |
|---|---|---|
| 一级页 TabBar 只切选中不跳页 | 属于 P9 一类的假交互（I-1） | **是** |
| 商详「收藏」没有 `aria-pressed` | 无障碍缺陷，一行能修（I-3） | **是** |
| T16 把订单详情「加购物车」改成 `navigate cart` | 方向对：原绑定写了一个没有读者的变量，再弹「已加入购物车」，这是谎。改法与「再来一单」一致，也已列入 §8 第 11 条待认可。但它偏离了计划 Task 13 的写法，治理 detail 也没跟着改（I-2） | 交互保留；**治理记录要修（I-2）** |
| T16 让提单页商品条可横向滑动 | 合理：修好了「能 Tab 到却点不到」的真缺陷，初始画面不变，有 elementFromPoint 用例，已列入 §8 第 12 条待认可 | 否 |
| 点击记录把「已选中项再点」「被模态浮层遮住」归为不算失败 | 规则成立，并且限定得窄：多选与单个切换按钮不享受第一条；第二条里的元素在没有浮层的状态里都逐个点过。只建议补注释（Minor-12） | 否 |
| `apps/export` 引用 `apps/docs` 的脚本 | 依赖方向不对，但风险低（Minor-9） | 否 |
| 离线兜底测试是空真断言 | 补两条断言（Minor-10） | 否 |
| 首页导出余量 41 KB | 预算测试守着（Minor-11） | 否 |

## 五、合并结论

**Needs fixes。** 门禁、治理、密钥、截图、数字这些硬约束在最终树上都成立，记录的可信度也高。挡住合并的是三件事：I-1 TabBar 假跳页（它也让「C4 已解决、点击失败 0」这个结论打了折扣），I-2 治理记录里有一句话与 T16 之后的实现相反，I-3 收藏缺 `aria-pressed`。三条修完后，按 P1 在干净检出上重跑门禁和点击脚本，并同步更新验收记录（§1、§2、§3.1 C4、§8 第 11/14 条、§9、§10，顺带改 Minor-1、2、3），就可以合并。Minor 1–15 建议同一修复波处理，不阻塞。
