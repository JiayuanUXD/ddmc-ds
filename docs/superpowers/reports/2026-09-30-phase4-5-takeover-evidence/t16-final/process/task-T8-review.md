# 接手 T8 评审：视觉回归与首页头部

评审范围：`958f101..f56e46b`（`68058a2` T7 遗留小项、`1e15994` T8 主体、`f56e46b` 干净检出 P1 证据）。依据：计划第 1–166 行与 `### Task 8`、`task-T8-notes.md`（含补充裁定与 T7 遗留 1–2）、主会话裁定（39 元门槛是 mock 示例值，不登记治理项）。只读评审；ddds 只读核对；基准图在 scratchpad 中取新旧两版逐像素比较并打开查看（已删除）。

## 一、符合性（Spec）：✅

| 要求 | 结论 | 核对 |
|---|---|---|
| TodayFrenzy 划线价 `vars.todayFrenzy.originalPriceText`，测试 `rgb(192, 192, 192)` | ✅ | `TodayFrenzy.tsx:264`；`today-frenzy.test.tsx:106`；变量值 #C0C0C0；ddds `今日疯抢.tsx:160` 确为 `color: '#C0C0C0'`；rules.md 对「:133」的更正属实（#808080 在 :122、:234） |
| `primary-template.json`：hero-height 290px、hero-mask 180° 三色标，按 P3 登记 | ✅ | 中文 label、`provisional: true`、描述含 ddds `src/…:行` 与原始取值；组名 `primary-template` 合 P3②；`dist/` 已提交；`seed --phase 1`（747→748 = +2 −1） |
| PrimaryTemplate 契约 `heroImage`；头图层在前 + `relative` 包住插槽，无负 z-index，只用变量 | ✅ | `primary.contract.ts:32`、`index.tsx:28-39`、`:83-89`；不传时渲染与原来相同 |
| HomeHeader 去渐变与 paddingTop，最上方 `<StatusBar theme="light" />`；示例外包深色占位 | ✅ | `home-header/index.tsx`、`home-header.demos.tsx` |
| 删除 `home-header.bg-gradient`（P3⑤） | ✅ | 全仓库 `homeHeader.bgGradient`/`home-header` CSS 变量无消费者；提交信息列出，报告提示 T16 记录 |
| rules.md 对照表第 14 行改三行、「组件状态」同步；primary rules (a)(c)(d) | ✅（见 ⚠️1） | 行号抽查：`首页.tsx:23,411-416,420-421`、`primary.contract.ts:32`、`index.tsx:28`、`home-header.test.tsx:29/:40/:71/:79/:87/:97/:112` 均对 |
| `page.json` `heroImage: { "$asset": "home/hero-bg.png" }`，`header` 保持 none | ✅ | 资产与 ddds `cmp` 相同 |
| `provenance.test.ts` 与计划一致 | ✅ | 四个正则逐字一致；读 `dist/tokens.json`（`loadTokenManifest` 缺省路径）；组非空断言；提到 ddds 必须有 `src/…:行`；导出 `CHECKED_GROUPS = ['primary-template']`；变异验证日志有效 |
| `home-header.test.tsx` 计划点名的 5 项断言 | ✅ | 另多 2 条（随内容滚动、不传不渲染）；RED 日志确认在实现前失败 |
| 导出首页 ≤ 2253 KB | ✅ | g08：home 2203 KB（T7 时 2131 KB），未改 `images.ts` |
| 基准变化逐张有原因（P5） | ✅ | 见第四节 |
| T7 遗留 1：CartHeader 整数分实时差额，真实页面测试钉住 | ✅ | `cart-page.test.tsx` 两条：1.30 → 已免配送费（无「去凑单」）、取消 c2 → 21.20 |
| T7 遗留 2：CouponList `use` → 商详 `navigate category`，真实页面测试钉住 | ✅ | 契约、载荷表、`event-payloads` 3 条 CASE（点击 + 键盘）、真实页面 2 条；第 2 条 `use.first()` 确实是刚领取的 member-1（会员券列表在前、两张都是 expand），测试有效 |
| P1 干净检出 | ✅ | `gates/summary.md`：g0–g9 exit 0、6433 条通过、g11 99.5%、g12 空、无失败截图 |
| Git/G13 | ✅ | 中文提交信息、无署名行 |

⚠️ 偏离（均可接受）：
1. `hero-height` 描述引 `首页.tsx:412` 而非计划的 `:413`——核对 ddds：`:411` 是 `<img`、`:412` 是含 `height: 290` 的 style 行、`:413` 是 `objectFit`。412 正确，照抄 413 反而违反 G10。
2. 删除对照表「状态栏沉浸安全间距」行：原行描述的是 `paddingTop: vars.statusBar.height`，该实现已删除；新「状态栏」行（高 `status-bar.height` 59px）取代它，删除合理。
3. `census/proxy/config.json` 删除「定位栏 → home-header」：`governance/census/2026-09-26-proxy-5/values.json` 里没有任何「定位栏」样本，映射本来就不影响覆盖率；g11b 显示 coverage.json/md 只有时间戳变化，覆盖率确实不变（1810/1819）。

## 二、代码质量

### 优点
- 头图层实现简洁：绘制顺序代替负 z-index，`pointer-events-none` + `aria-hidden`，`scrollContent: false` 分支也补了 flex 填充；`elementFromPoint` 与滚动同步测试真正检验了「在楼层之下、随内容滚动」，不是只查结构。
- CartHeader 复用 CartSettleBar 的 `toCents`/`formatCents`，门槛用 `Math.round(yuan*100)` 规避浮点；旧变体 default/free 渲染与载荷不变。
- CouponList 拆事件按 rules.md 原有「需要时拆回两个事件」的约定执行，决策段写清了来由。
- 提示词压缩严格按 T6 定义的第 ③ 步：只动「可用组件」一节（`- **Name**（中文名）`）；楼层的参数 JSON Schema、事件名、使用规则摘要都保留（`prompt.ts:42-54` 未改）；`SYSTEM_PROMPT_MAX_CHARS` 仍为 80 000；「真实清单」上限用例与各楼层「什么时候用」第一句检查完整保留；哨兵用例改为同时断言中文名进、组件 summary/规则不进，方向正确。实测 68 032 字（34 个楼层均有参数定义与规则摘要）。
- 证据齐全：RED/GREEN、变异验证、逐像素基准比较、干净检出全门禁。

### 问题

**Critical**：无。

**Important**：无。

**Minor**（4）：
1. `packages/biz/src/today-frenzy/rules.md:9` 引测试 `today-frenzy.test.tsx:96`，实际用例在 `:97`（断言在 `:106`）。G10 行号差一行，顺手改即可。
2. `content/pages/home/page.json:14` 仍写 `"statusBarTheme": "dark"`：`header: "none"` 时骨架不渲染状态栏，该参数不起作用，而首页实际状态栏是 HomeHeader 的浅色——留着容易误读（也会进 AI 示例/文档）。建议删掉或改 `light`（既有字段，非本任务引入，可留给 T14/T16）。
3. 首页 `heroImage` 的接线（`$asset` → 解析后的 URL → 骨架 `<img>`）没有任何真实页面测试；blocks 测试用的是 data URI。建议在 `packages/page/test/browser/` 加一条 `renderRealPage('home')` 结构断言（头图 img 存在、`src` 指向 hero-bg、`naturalWidth > 0`、高 290px），成本低、比截图稳定；不需要页面级截图基准。
4. 首页导出余量只剩 50 KB（2203/2253，T8 头图 +72 KB）。后续若再给首页加图会触发计划里的「最长边覆盖表」，建议在 T16 记录或下个碰首页的任务里提前留意（不是本任务缺陷）。

## 三、疑虑逐条裁定

| # | 疑虑 | 裁定 |
|---|---|---|
| 1 | `hero-height` 写 `:412` 不照抄 `:413` | 接受。ddds 核对 `:412` 才是 `height: 290` |
| 2 | 删除「状态栏沉浸安全间距」行 | 接受。被新「状态栏」行取代，原行所述实现已不存在 |
| 3 | `heroImage` 无截图基准，只有结构断言 + 人工核对 | 基本足够：`home-header.test.tsx` 已覆盖高度、cover、遮罩、层叠、滚动，比截图更能防回归。缺口在页面接线，按 Minor 3 补一条真实页面结构断言即可，不必加页面级/导出截图基准（导出页截图跨字体/图片解码易抖，且预算日志已覆盖资产被打包） |
| 4 | CartHeader `currentAmount`/`notice` 改可选、3 处断言改动 | 未放宽。`blocks.test.tsx:376` 改为断言新的 `use` 事件（更严格：确切事件名与载荷）；`manifest.test.ts` 只是跟随 claim 中文名/说明变化；`docs.test.tsx` 改锚点并新增断言 `use` 行，属 G15 允许范围。旧变体 default/free 的载荷用例 `neededAmount: 10.5` 未动且仍通过；可选化有实际语义（传 `items` 时这两个字段不起作用） |
| 5 | 39 元门槛无出处、未登记治理项 | 按主会话裁定，不需登记；rules.md 与证据 README 已写明是示例值 |
| 6 | 压缩第 ③ 步后组件规则摘要不进提示词 | 符合 T6 定义（③ 本来就是「组件清单只留名字与中文名」）；楼层参数、事件、规则摘要都在，上限测试完整 |
| 7 | 删除 census 映射 | 接受。无「定位栏」样本，覆盖率 1810/1819 不变 |
| — | 基准图 | 5 张全部是有意变化：today-frenzy-default 155 像素、home-today-frenzy-default 436 像素，变化像素最暗值由 128（#808080）变为 192（#C0C0C0），正是恢复 ddds 色；home-header-default 绿色渐变 → 深色占位 + 白色状态栏，定位/搜索位置不变；template-primary-home 只是示例说明文字折成两行；cart-header-computed 新增，显示「还差 21.20 元免配送费」+「去凑单」，与算式一致 |

## 四、结论

- 符合性：✅（3 处偏离均有依据，可接受）
- 代码质量：✅
- **Assessment：Approved**（4 条 Minor 可在后续任务顺手处理，不阻塞 T9）
