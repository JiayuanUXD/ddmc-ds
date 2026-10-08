# T11 评审：三个订单楼层按节点重做

- 范围：`5182756..29607f3`（`aab4c8c` 主体、`38a275b` rules.md 补提交号、`29607f3` P1 证据）
- 依据：计划第 1–166 行与 `### Task 11`、`task-T11-notes.md`（补充裁定 1–6）、T10 `inventory.md` 与 `trees/`
- 方法：读实现、契约、示例、测试、设计变量源与产物、三份 rules.md、页面与 mock、治理种子；按节点树逐项对值；在 scratchpad 克隆里做了两项实验（见下），做完已删除。没有跑全套测试，没有调用 Figma API。

## 一、符合性（Spec）：✅（有 4 处 ⚠️ 已核实为合理偏离）

| 计划要求 | 结论 |
|---|---|
| 三个楼层不写死宽度，外包 div 左右 `space.page.gutter`（9），卡片自适应；390 与 375 两种容器测试 | ✅ `order-blocks.test.tsx:54–71`；三个 `index.tsx` 都是 `margin: gutter gutter 0` |
| OrderActionBar：状态只保留有出处的两个（补充裁定 1）、英文键、按钮级事件、删 `buttonPress` 与中文枚举、按钮按帧实例描边（补充裁定 2）、只有「去支付」实心 `gradient.brand` | ✅ 对照 `10204:23480` 与 `25708:176003` 逐个按钮核对一致 |
| ⚠️ 没有 `totalAmount`/`cancelPress`，新增 `payCountdown`/`modifyPress` | 合理。母版待支付（`10204:23480`）里没有金额、没有「取消订单」，按钮是「分享」`10204:23451`、「修改订单信息」`10204:23453`、「去支付02:03」`10204:23454`；计划的 `totalAmount` 本来就写了「仅在组件集有待支付变体时」 |
| OrderItem 接口 | ✅；⚠️ `hints` 改成 `{tag,text}[]` 合理：提示条 `10204:24274` 由描边标签 `10204:24275` + 文案 `10204:24277` 两部分组成，`string[]` 表达不了。新增的 `tip`、`showRefund`、`feeRows[].highlight` 都对应母版或帧里的层 |
| OrderItemCorridor：删 `titlePress`、新 props、事件 | ✅ 标题 `I25720:188929;4470:134368` 是纯文字 |
| 清理旧变量（P3⑤） | ✅ 14 个旧变量都是 `f330ac0`（阶段 4–5）新增、`provisional`、没有 deprecated 标记；逐个 grep 驼峰路径、CSS 变量名与 figmaPath，`packages apps content tools` 里都没有消费者 |
| 新组件值描述写 Figma 节点 id 与原值；`CHECKED_GROUPS` 加三个组 | ✅ `provenance.test.ts:8` |
| ⚠️ 商品图进 `content/assets/order/` | 没做，理由成立：inventory §3 实测 Figma 两组商品图各是同一张占位图（md5 相同），T10 已写明 mock 继续用 T9 的资产。搬进去只会多一份占位图 |
| 切图进楼层 `assets/` 与 `layers.ts` | ✅ 追单商品图 `25929:24274`、角标 `25929:24295`、小贴士字图 `10204:24285`；inset 换算复核无误（角标 48/99、−10/30 等） |
| 三份 rules.md 整篇改写、草稿标注、视觉源写节点 id、组件状态 (a)–(d)、事件表、P9 绑定建议、触控热区 | ✅ 是重写，不是修补（diff 161+/232−）；文中引用的行号逐个核对过：`order-blocks.test.tsx:54/73/130/160`、`event-payloads.test.tsx:127–134/136–139/142–144/221/231`、`touch-targets.test.tsx:337/343`，都对 |
| 载荷表：三个楼层都在 `COVERED_BLOCKS`，每个事件至少一条 | ✅ 一共 15 个事件（8+4+3），每个一条 |
| 契约改名后调用方全部同步 | ✅ page.json、mock、示例、测试里都找不到 `buttonPress`/`titlePress`/`addToCart`/`deliveryNotice`/`in-transit`/`pending-sort`/`actionBarCompleted`；文档站源码与测试没有引用旧示例名（只有 `apps/docs/dist` 这个构建产物里还有旧行号） |
| Q6：P7 登记 `rules.orderBlocksRulesDraft`，不 resolve | ✅ summary 有现状、选项、建议、决定前的做法四部分，列出 5 处要确认的取舍；pending 里待确认 |
| Q3 订单部分：重新评估触控例外，同步种子、seed、授权 resolve | ✅ 两条例外都删了（见第四节第 2 条） |
| ⚠️ 删除 order-detail 的 `completed` 状态与 `timelineCompleted` | 合理：原 `completed` 用的是 `in-transit` + 「已送达」，正是 §5-3 指出的问题；新契约里没有能表达它的状态。按 Q7 取 C 推不出来就删。`timelineCompleted` 只服务于这个状态，留下就是没人用的数据；OrderTimeline 本身仍归 T13 处理。全仓库没有其它引用 |
| P1 门禁、P5 截图基准、P6、G13 | ✅ 门禁在干净检出 `38a275b` 上跑（g0–g9 exit 0；g3 一共 6625 个用例，没有失败；g10 阶段 5 只剩 Q6；g11 99.5%；g12 为空）；`baselines.md` 逐张写了原因；没有署名行，没有密钥 |

## 二、优点

- 每个取值都能追到节点 id，代码注释、设计变量描述、rules.md 三处的说法一致。渐变角度按 Figma 把手换算也算对了（温层标签 `(0.41,0.36)→(0.88,0.65)` 在 23×13 框里是 109.22°，小贴士在 60.37×28 框里是 152.64°）；`#FFE9C9→#F8D1B6` 叠 50% 白，预合成为 `#FFF4E4→#FCE8DB`，复算也对得上。
- 触控落空的根因查得准，修法也对（第四节第 2 条有实验佐证），结果是两条例外都去掉了，而不是改写例外的原因。
- `order-blocks.test.tsx` 的期望值都写死，用例名写了节点 id；「按钮文案」那条用例遍历契约里的全部变体，以后新增变体也会自动被检查。
- 治理 JSON 和纯 CLI 的输出逐字节相同（第四节第 8 条）。

## 三、问题

### Critical
无。

### Important
无。

### Minor（5 条）

1. **OrderItem 附加区的顺序和母版相反**：`packages/blocks/src/order-item/index.tsx:107–140` 先渲染小贴士、再渲染提示条。母版 `10204:24266` 的顺序是提示条（`10204:24267` y=0、`10204:24274` y=38）在前，小贴士（`10204:24280` y=76）在后。帧里没有哪张卡片两者同时出现，所以现有截图看不出问题。建议把两段对调。
2. **「查看更多」阴影的模糊值可能多了一倍**：`order-item-corridor.more-shadow-blur` 是 14px，`order-item-corridor/index.tsx:101` 直接写成 `filter: blur(14px)`。Figma 的 LAYER_BLUR 是半径，CSS `blur()` 的参数是标准差，Figma 自己导出 CSS 时通常会减半（14 → 7px）。建议对照帧截图核实，核实后在描述里写明换算方式。现有截图看着可以接受，所以记为 Minor。
3. **Notice 图标借用 `faq.answer-tag-bg`**（`order-action-bar/index.tsx:57`）：按 G5 合规（ΔE 0.32，T10 的 value-map 也是这样映射的），但这是跨组件依赖暂定组件值——FAQ 那个值以后改了，订单提示条的图标会跟着变，而且看不出来。建议照 `order-action-bar.button-border` 的做法，登记 `order-action-bar.tip-icon`，`$value` 写别名 `{faq.answer-tag-bg}`，描述写 `I10204:23441;1017:47507;1041:23903` 的原值 `#2FB157` 与 ΔE，把依赖写明。可以留到 T14 对照表时一起做。
4. **order-detail 改名后的 `addToCartPress` 仍然只弹「已加入购物车」**（`content/pages/order-detail/page.json:69–74`）：宣称了没有发生的结果，违反 P9。这是旧绑定改名留下来的，页面仍在 `NOT_YET_FIXED` 里（T13），守卫的状态是一致的。请主会话在 T13 派发时点名这条和「更多」（`morePress` toast）。
5. **两条要交给后续任务的事项**：① 删除的 order-detail `completed` 页面状态，需要 T13 登记 `rules.orderPagesStatesSource` 时逐条列入（Q7「推不出来的状态从 page.json 删除并在本项逐条列出」）；② 执行方提出的疑虑——ui `Button` 的 secondary 等「0.5px border + `hit-area-*`」组合可能有同样的左右各缺 1px——建议另起任务核查。卡片下边线、标签描边仍然用 0.5px border，1 倍屏上画成 1px，和按钮的 0.5px 内阴影粗细不一样，这一点只影响视觉，可以一起看。

## 四、逐条核实执行方的说法

1. **OrderActionBar 去掉 `totalAmount`/`cancelPress`、加 `payCountdown`/`modifyPress`**：成立，节点见第一节。帧实例 `25708:176003` 的第三个按钮被换成 Secondary `13750:16738`「催单」，`BUTTONS.delivering` 与之一致。
2. **描边改用 inset box-shadow；根因是 0.5px border 被取整成 1px；两条订单例外都去掉**：成立，做过实验。在 scratch 克隆里把 `order-button.tsx` 改回 `border: 0.5px solid`，跑 OrderActionBar 的触控探针，3 个变体全部失败，报的是「分享 自身 54×30，hit-area-min-y（::before 52×44），2/5 个探针没落在自己身上（那里是 <div>…）」：border 盒比 `::before` 宽 2px，正好是左右各 1px 的 border 没被 `::before` 盖住。改回提交里的写法后，`touch-targets` 与 `order-blocks` 里的订单用例 30 条全部通过。T4 原来写的落空原因（「落在状态标题行或相邻按钮上」）确实不对。OrderItemCorridor 把标题区上内边距 12 放进配送时效按钮：44 高热区向上伸出卡片 8px，小于 9px 的页面间距，不会碰到上一个楼层；向下也到不了泳道的定位容器。删除两条例外是站得住的。
3. **`hints` 用 `{tag,text}[]`**：成立（节点 `10204:24274/24275/24277`）。
4. **商品图不放 `content/assets/order/`**：成立（inventory §3，两组 md5 相同的占位图）。
5. **删除 `completed` 与 `timelineCompleted`**：成立，后续登记见 Minor 5。
6. **订单详情的操作按钮不绑定、「更多」仍只弹 toast；`no-toast-only` 的 `NOT_YET_FIXED` 是否仍一致**：一致。`order-detail` 仍有只弹 toast 的绑定（`morePress`、`addToCartPress` 等），名单测试要求「仍有违规」，条件成立。去掉 `buttonPress`（原来是通用的「操作按钮已按下」）反而少了一条违规；按钮按 P9 不绑定后渲染成不可交互，和 rules.md 的绑定建议一致。T13 要补真实去向。
7. **Notice 颜色借 `faq.answer-tag-bg`（ΔE 0.32）**：G5 下可以接受，建议登记组件别名（Minor 3），不阻塞。
8. **执行方先用 `git restore` 撤回 resolve 写错的治理 JSON，再用 CLI 重跑**：已核实。在 scratch 克隆里检出 `aab4c8c`，把 `governance/` 还原到 `5182756`，然后只用 CLI 依次跑 `seed --phase 1`、`seed --phase 5`、`resolve rules.touchTargetExceptions --phase 5 --status accepted --note <提交里的 note 原文> --by "Claude Code（设计负责人授权）"`。得到的 `decisions/phase-5.json`、`pending/phase-1.json`、`pending/phase-5.json` 三个文件和提交里的完全相同（`git diff aab4c8c` 为空）。提交里的 note 写的是 12 个楼层、19 条，与种子一致。
9. **图标替换**：小贴士和营销标签里的「Right 4 12」用 Right 2 12 代替，「还有N种商品」的「Right 4 16」用 Down 2 16 代替。打开 T10 切图 `25708-176030.png` 看过，确实是朝下的 V，形状一致；这条已写进 Q6 summary ④，等设计负责人确认。温层标签字体用 PingFang 9/10 还原（行高差 0.37，≤1px 可以归并），也已写进 ⑤。

## 五、抽查的取值（与节点树逐项比对，22 项全部一致）

| # | 取值 | 节点 | 实现 |
|---|---|---|---|
| 1 | 卡片白底 r=12、pad 15、gap 15 | `10204:23480` | `radius.card`=12、`space.15` |
| 2 | 上半纵向 gap 6 | `10204:23439` | `space.6` |
| 3 | 标题 16/18/500 #1A1A1A | `10204:23440` | `type-header-16 text-primary`（测试 :92） |
| 4 | 提示条底 #F5F5F5 r=9、pad 9/0/9/6、gap 6 | `10204:23441` | `bg-page`、`radius.9`、上下 9 左 6（右 0） |
| 5 | 超时补偿 14/16/400、gap 3 | `10204:23442/23443` | `type-standard-14`、`space.3` |
| 6 | 说明 14/16/400 #808080 | `10204:23446` | `text-tertiary`（测试 :96） |
| 7 | 按钮组 gap 6，两端对齐 | `10204:23449`、`10218:113045` | `space.6`、`justify-between` |
| 8 | 按钮 r=100、pad 6/12、描边 #CCCCCC 0.5 INSIDE、14/16/400 #1A1A1A、高 30 | `I25708:176003;10204:23451;3036:23571` | `radius.full`、`space.12`、内阴影 `size.0-5` + `color.neutral.200`、`size.30` |
| 9 | 「去支付」渐变 #24D64E→#2DBA59、白字 | `I10204:23454;3036:23571/23574` | `gradient.brand`、`text-inverse` |
| 10 | 追单胶囊 99×30 r=20、pad 10/9/10/3、gap 1 | `25929:24273` | `radius.20`、右 9 左 3、`space.1`、高 30 |
| 11 | 商品卡片 pad 12/15、gap 9、右对齐、下边线 0.5 #E6E6E6 | `10204:25180` | 一致 |
| 12 | 商品图 75×75 r=9、叠加 #000@0.03 | `25929:18724/18726` | `order-item.image-size`、`radius.9`、`image-overlay` |
| 13 | 信息区 gap 12；左列 gap 6；标题 14/16/400 最多 2 行 | `10204:24217/24218/24219` | 一致（`line-clamp-2`） |
| 14 | 规格、单价、数量 11/14/400 #808080 | `10204:24221/25983/24260` | `type-standard-11 text-tertiary` |
| 15 | 标签 r=3、pad 1/3、10/12、行间 gap 3；折扣描边 #F9C4C5 | `10204:24249/24250` | `Tag size=14`、`status.error-border`（ΔE 1.98） |
| 16 | 提示条 r=9、pad 9/6、gap 6、文案 12/14 #4D4D4D | `10204:24274/24277` | 一致 |
| 17 | 小贴士 327×28，从 x=15 起，文案在 66.41 处 | `10204:24280/24283` | 左外边距 15，左块 60.37 + 6 |
| 18 | 「还有N种商品」pad 12/15、gap 3、14/16/400 #4D4D4D | `25708:176028` | 一致 |
| 19 | 费用行 pad 7.5/15；「实付金额」14/16/500 红 | `25708:176035` | `fee-row-padding-y`、`type-header-14 text-price` |
| 20 | 泳道卡片标题区 pad 12/0/0/9；标题 14/16/500；配送时效 14/16/500 #00B740、右 pad 9 | `I25720:188929;4470:134366/134368/134370` | 一致 |
| 21 | 泳道 pad 12/0/0/9、gap 9；图 54 r=9；叠加 #F8F8F8 正片叠底；温层标签 23×13 在 29,2 | `I25720:188929;4470:134374/134375/2861:6348` | `item-size`、`stepper.box-bg`（ΔE 0.20）+ `multiply`、右上各 2 |
| 22 | 「共10件」12/14/400 #808080；文字从 x=15 起、右 pad 9；整块 77.11×54 | `I25720:188929;10232:95915/95919` | 15 + 37 + 16 + 9 = 77（测试 :168） |

零写死：`lint:tokens` 检查 506 个文件全部通过；新代码里的百分比 inset 只出现在 `layers.ts`（P3-R20 允许）。

## 六、结论

**Assessment: Approved**（没有 Critical / Important；5 条 Minor 可以在 T12–T14 顺手处理或单独起任务，不阻塞 Q6 入账）。
