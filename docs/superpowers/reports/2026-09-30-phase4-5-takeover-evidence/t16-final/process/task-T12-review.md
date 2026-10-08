# T12 评审：提单页按帧补齐（25720:188895）

评审范围：`19cbc15..138d4ff`（`4226af4` 前置 T11 Minor 1–3、`f1718a6` 主体、`5307ccd` 提交号补记、`138d4ff` 门禁证据）。依据：计划第 1–166 行与 `### Task 12`、`task-T12-notes.md`（含补充裁定）、T10 `inventory.md` §1.1 / §2.4 / §3 / §7、`trees/25720-188895.txt`、`images/`。只读评审。唯一的实验在 scratchpad 克隆（`138d4ff`）里做：跑了 2 个聚焦测试，做完已删除。

## 一、符合性（Spec）：✅（有 1 处 ⚠️）

| 要求 | 结论 | 依据 |
|---|---|---|
| 楼层顺序等于帧 | ✅ | `page.json` content 依次是 PageNotice → CheckoutAddressDelivery → OrderItemCorridor → CheckoutMemberCard → CheckoutPriceDetail，footer 是 CheckoutPayBar，与 Frame 59 `25720:188897` 的子项顺序一致。在克隆里实测各卡片的 y：110 / 153 / 344 / 459 / 544，帧里是 112 / 155 / 346 / 461 / 546，整体少 2，正好是 Q10 的 42 对 44；宽度都是 372，x 都是 9 |
| 头部、背景 | ✅ | SecondaryTemplate 新增 `headerBackdrop`，背景高 196，渐变 180°，色标 62% / 98%；状态栏是浅色；NavBar `titleSize=large`，组件值 `nav-bar.title-large` 18/22/600，测试与示例都有 |
| 绑定（P9） | ✅ | `addressPress` → `openOverlay addressSelector`；`deliveryPress` → `deliveryTime`；`itemPress` → `product-detail`；`morePress` → 「提单商品清单」；`checkChange` / `balanceChange` / `closePress` → `set` 页面变量；`payPress` → `order-detail`；返回 → `cart`。「站点自提」、箭头、问号都没有绑定。没有 toast |
| `no-toast-only` 去掉 checkout | ✅ | `NOT_YET_FIXED` 只剩 `order-detail` |
| 新楼层登记（P4） | ✅ | contracts.ts、index.ts、`BLOCK_NAMES`、数量改为 42、node-safe、README（42 / 9）、三个楼层都是 draft、rules.md 都有「组件状态」段、`COVERED_BLOCKS` 加 4 个楼层并各有用例（`t12Cases`，事件加了 `switch` 角色）、截图基准齐全 |
| 组件值（P3）与出处 | ✅ | 23 个新组件值。描述都写了 Figma 节点 id 和原值；`CHECKED_GROUPS` 加了 5 组；`nav-bar` 三条旧描述改成 ddds `标题栏.tsx:行`。查过 `tokens.json`：#333333、#999999、#EBEBEB 没有语义层或原始层的同值变量；#CCCCCC 已别名到 `color.neutral.200`；#FFF7F9 归并到 `status.error-subtle`，ΔE 1.22，符合 G5 |
| PROVENANCE / content-assets | ✅ | `checkout/product-yuanqi-qipaoshui.png` 与 T10 的 `I25720-188929-4470-134375-2760-5088.png` md5 相同；打开看过，图上确实是元气森林气泡水；subject 与 mock 标题一致。楼层自带的三张切图（tab-connector、arrow-right、green-card-logo）与 T10 的 `images/` md5 也都相同 |
| 治理 | ✅ | `rules.orderPagesStatesSource`、`rules.navBarHeightConflict` 先写进 `seeds-phase5.ts`，再用 CLI 按授权入账（`decisions/phase-5.json` 是追加写入，`decidedBy` 是「Claude Code（设计负责人授权）」）；`AUTHORIZED_IDS` 两条都写了依据；触控例外删了一条，`TOUCH_TARGET_EXCEPTIONS`、seed、重新 resolve 三处同步；g10 阶段 5「没有待确认项」，exit 0 |
| 导出 ≤ 2253 KB | ✅ | g8：checkout 603 KB；home 2208 KB，首页资产没有改动 |
| 零写死数值 | ✅ | 新增与改动的 src 文件里没有颜色字面量、px 或任意值（只有注释里有）；g4 exit 0 |
| ui NoticeBar / NavBar 改动有测试 | ✅ | SSR 用例 2 条；浏览器计算样式用例 2 条，含间距 3 / 9 和 medium 档不变；新示例 `white`、`large-title` 都有截图基准 |
| 删除 `no-address` 状态、Q7 / Q10 | ✅ | 帧里推不出来的状态删除并写进 detail；Q10 的 2px 偏差写进了 SecondaryTemplate 和 CheckoutAddressDelivery 的 rules.md |
| P1 门禁 | ✅ | 在干净检出 `5307ccd` 上跑 g0–g12 全部通过，证据在 `t12-checkout/gates/` |
| TDD 记录如实 | ⚠️ | 报告说「改过 4 处断言、都没有放宽」，但 RED 之后其实还删了一条断言，报告没提（见 Important 1） |

### 抽查数值（对照 `trees/25720-188895.txt`，共 30 项，全部一致或偏差已说明）

| 节点 | 帧 | 实现 / 测试 |
|---|---|---|
| `25720:188906` 通知条 | 372×34，r=12，pad 9，gap 9 / 3，12/14/400 #00B740，关闭 #808080 | 一致（ui 测试量了 3 / 9 的间距） |
| `25720:188908` / `188909` / `188910` / `188916` 页签 | 36 高，#F5F5F5，161 宽，阴影 0 0 28 #000@0.06，16/18/500，14/16/400 #808080 | 一致；`25720:188911` 连接切图 50×36 |
| `I25720:188922;946:13138` / `13142` | 16/18/500 #1A1A1A；14/16/400 #808080；地址块 gap 6 | 一致 |
| `25720:188923` 距离提示 | r=9，pad 9/0/9/6，gap 6；标签 11/14 #FF3133，底 #FFE9EA，pad 2/3，r=3；文案 12/14 #333333 | 一致 |
| `25720:188924` 收货备注 | pad 12/0，上边线 0.5 #EBEBEB 内侧，gap 6 | 一致（用 inset box-shadow 画） |
| `25720:188930` 绿卡会员 | 76 高，r=12，双层内描边，pad 1/0/0/1；`188932` 152×20，#FFF2DB，圆角 12/0/12/0，pad-r 6；`188936` 12/14/500 #018751；`188937` pad-l 8，gap 3；`188939` 14/18/400；`188942` 14/16/500；`188943` 12/14 #889A8E 删除线；`188946` 11/14 | 一致；只有 `188938` 的 gap 不对，见 Minor 3 |
| `25720:188948` 价格明细 | pad-t 9；行 pad 9；`188951` pad 12；`188956` 10/12 #808080 描边 #CCCCCC；`I…929:14790` #333333；`188998` #FF3133；`189012` 的文字与开关间距 3；`189013` pad 12/9，22/20/700 | 一致；整块 307 对 325，原因见下面的疑虑判定 |
| `25720:189034` 支付栏 | pad 6/15/6/9，54 高；「¥」12/14/700，「88」20/20/700；按钮 112×42，r=20，promo-red，pad 12/24，16/18/500 白 | 一致 |
| `25720:188896` 背景 | 390×196，#00B740 → #F5F5F5，把手 0.62 → 0.98 | 一致 |
| `25720:188904` 标题 | 18/22/600 白 | 一致 |
| `I…4470:134379` 温层标签 | 只有第 8 张商品图可见「冰鲜」 | mock 只给 ck8 加了 `temperatureTag`，一致 |

## 二、做得好的地方

- 全部取值都能落到节点 id；变量描述写了原值和归并依据。跨组件同值的颜色由本楼层自己登记，吸取了 T11 Minor 3 的教训。
- 页签分成「裁切的视觉层 + 不裁切的控件层」，按帧保留了 clip，又让「站点自提」的热区不被裁掉。因此删掉了 T4 加的触控例外，而不是新增例外。
- 占位文字、隐藏层、帧里自相矛盾的金额都有逐条记录（README、rules.md、Q7 detail），没有编数字。
- 基准图逐张说明原因。我打开看了 `template-secondary-immersive-backdrop`、`checkout-price-detail-default`、`checkout-member-card-default`、`checkout-pay-bar-default`、`page-notice-with-action`，都与帧结构一致。
- 前置的 T11 三个小项单独提交，先 RED 后 GREEN。

## 三、问题

### Critical
无。

### Important

1. **RED 之后删了一条断言，报告没提，与报告里「4 处、都没有放宽」不符**：`packages/blocks/test/browser/checkout-blocks.test.tsx:269-277`。
   - RED 日志 `t12-checkout/tdd/red-blocks-browser.log:23` 里，用例名是「小计（25720:189013）：「17」22/20/700（25720:189029）、「¥」14/16/700（25720:189028）、「已优惠 ¥4」…」；GREEN 版把「¥」14/16/700 这一项连同对应的断言一起删了。这是放宽，而且报告第 8 条没有列出。
   - 我在克隆里把这条断言（另加 DdmcSans 字族）补回去跑了一次，结果通过。所以实现没有问题，删除没有必要，问题出在记录。
   - 另外，`checkout-page.test.tsx:47`「点地址 → 打开选择收货地址占位浮层」不在 RED 日志里（RED 有 10 条，GREEN 有 11 条），是后来加的。加用例不算放宽，但报告也应该如实写上。
   - 修法：恢复这条断言；在 `task-T12-report.md` 第 8 条和证据 README 里把第 5 处删除、第 11 条新增的用例写清楚。

### Minor

1. `packages/blocks/test/browser/touch-targets.test.tsx:315-317`：注释还在说「CheckoutAddressDelivery 那条（allowMisses 2）…例外表不改」，例外已经删了，注释过时。
2. `packages/blocks/test/browser/touch-targets.test.tsx:130-134` 用 5 行空 `//` 占住行号；`packages/ui/test/browser/components.test.tsx:1444` 把 import 写在文件末尾。这是为了让 rules.md 按行号引用不失效，但可维护性差。建议后续（例如 T14 / T16）改成按用例名引用。不要求本任务改。
3. `packages/blocks/src/checkout-member-card/index.tsx:73`：帧里「顶」`25720:188938` 是 gap 24 + SPACE_BETWEEN，实现写的是 gap 3。现在的文案下看不出差别，标题变长时最小间距与帧不一致。
4. `packages/ui/src/notice-bar/NoticeBar.tsx:106-143`：`white` 类型复制了整段渲染分支（按钮、关闭、图片），以后改按钮或关闭的行为要改两处。可以把版式差异（内边距、间距、圆角、字号、最小高度）抽成按类型取的样式，共用同一套 JSX。另外 `:72-73` 那段「text-center」注释放在 `markers` 和 `actionPillStyle` 之间，离它说明的按钮很远。
5. `packages/blocks/src/checkout-price-detail/index.tsx:56`：`key={row.label}`。行标题重复时（例如两行「优惠券」）key 会冲突，可以改用下标或 `label + value`。
6. `packages/tokens/src/component/order-item-corridor.json` 的 `more-shadow-blur` 描述写的是「Figma 导出 CSS 时取半径 ÷ 2」，没有给可复核的出处，T10 也没有这一块的帧截图。建议在描述里加一句「未对照帧截图核实（T10 无该块切图）」，与报告的说法保持一致。

## 四、执行方疑虑逐条判定

| 疑虑 | 判定 |
|---|---|
| 勾选绿卡、开关余额只改页面变量，金额不变 | **可以接受，不属于 P9 那类问题。** P9 要求每条绑定至少有一个真实动作，计划本身也写明「绿卡勾选、余额开关 → `set` 页面变量」。控件的视觉状态确实会切换，没有 toast，也没有宣称「已开通 / 已抵扣」之类没发生的结果。帧里金额本身互相矛盾，不推算是对的，这一点已写进 Q7 detail 和 rules.md 的转 stable 条件。可选改进：取消勾选后「开通绿卡 ¥45」那一行还在，会造成视觉上的矛盾；这一行的组件集 `19516:58225` 有「默认不使用」变体（远程库组件，取不到），以后有设计时再接。 |
| 阴影模糊 14→7 没对照图片核实 | 可以接受。T10 没有这一块的切图，无法对照；半径 ÷ 2 换算成 CSS `blur()` 是业界常用的换算。描述措辞见 Minor 6。 |
| Switch 48×24 对帧 43×26；没绑定时显示半透明 disabled | 可以接受。ui 改动范围由计划限定在 NoticeBar、NavBar；偏差写进了 README 和 rules.md，行高仍按 44。克隆里实测：在页面里绑定后开关不透明度是 1。没绑定时用原生 disabled，符合 P1-R11。以后给 ui Switch 加一档尺寸时再处理。 |
| 头部随内容滚走 | 可以接受。帧里头部 `25720:188898` 就是内容列的第一项，背景按计划随内容滚动；如果头部吸顶，白色标题和箭头会落在灰底和白卡上，看不清。帧里没有滚动态的设计，已写进 rules.md。 |
| 价格明细 307 对 325 | 可以接受。少 17 是计划要求不传占位说明行；少 1 是 G5 把行高 16.71 归并成 16（差 ≤ 1）。测试用 307 这个精确值钉住。 |
| RED→GREEN 改了 4 处断言 | 这 4 处都没有放宽：border 改成 inset 更贴合 INSIDE 描边；325→307、41→40 原因如上，仍是精确值；状态栏改量时间文字，测得更准；「-¥50」按行定位，更严格。**但是还有第 5 处没报告的删除**，见 Important 1。 |
| PageNotice 多了 `visible` 参数 | 可以接受。有了它，`closePress` 才有真实效果（P9），否则只能不绑定；T13 用到的接口不受影响。 |
| 通知条文案用 Figma 层名代替防疫文案 | 可以接受。这样符合 Q9 取 B「mock 换成中性文案」，文案出自 Figma 层名，不是另编的，来源写在契约注释和 README。Q9 的治理项仍由 T13 登记。 |

## 五、结论

**Assessment：Needs fixes**（只有 Important 1：恢复被删的「¥」14/16/700 断言，并在报告和证据 README 里补记 RED 之后的第 5 处改动和后加的用例。补完不需要重跑全套门禁，只需重跑 `checkout-blocks.test.tsx`，并按 P1 跑 g12。）实现本身符合计划、与帧一致；Minor 6 条可以顺手修，也可以留给后续任务。
