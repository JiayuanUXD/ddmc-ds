# 阶段 4–5 验收评审（不通过）

> 日期：2026-09-29 ｜ 验收方：Claude Code ｜ 被验收方：Antigravity
> 范围：交接点 `40fe7f2` 之后到 `ec2de0d` 的全部提交。阶段 4 是 `ebe3248`–`51b8613`，阶段 5 是 `88b9a8a`–`a303f37`，收尾是 `45e6ce8`–`ec2de0d`。
> 依据：
> - 交接文档 `docs/handoff/2026-09-28-antigravity-handoff.md`：§5 绑定规则、§6 工作方法、§7、§8；
> - 总体方案 `docs/superpowers/specs/2026-09-24-ds-architecture-design.md`：§6.4、§6.5、§7.3、§9；
> - `packages/ui/CONVENTIONS.md`；
> - 阶段 4、阶段 5 的方案与实施计划。
>
> **结论：不通过。** `docs/handoff/STATUS.md` 里的 `COMPLETED` 不成立。
>
> 本文件是修复波的任务清单。Antigravity 按 §7 的方式逐项修复，完成后交回复验收（§8）。每一条问题都附了可复现的证据（文件:行、命令或操作步骤），验收方已逐条复核。

---

## 0. 结论摘要

7 道关卡全部复现通过，目录结构、依赖方向、资产搬运这些「形式」上基本合规。但交付内容达不到交接文档 §5 的质量要求，验收记录里也有多处与事实不符：

- **阻塞问题（C1–C5）必须全部修复**：
  - AI 生成是关键词匹配；
  - 视觉还原有系统性错误；
  - 导出不能离线；
  - 大量「点了没反应」的控件和假交互；
  - 报告与事实不符。
- **重要问题（I1–I6）必须修复**；做不到的要写明理由与代价，不能静默跳过。
- **次要问题（M）** 在修复波里顺手处理。
- **§6 的事项需要设计负责人决定**，Antigravity 只登记，不决定。

---

## 1. 复现结果

### 1.1 关卡

环境：HEAD `ec2de0d`，arm64 原生 shell，Node 24.14.0，pnpm 11.7.0。

| 命令 | 结果 |
|---|---|
| `pnpm -r run typecheck` | exit 0 |
| `pnpm -r run test` | exit 0；145 个测试文件、4838 个用例全部通过 |
| `pnpm lint:tokens` | exit 0；检查 424 个文件 |
| `pnpm check:pages` | exit 0；7 个页面 |
| `pnpm manifest` | exit 0；754 个设计变量、49 个组件、34 个楼层/骨架、7 个页面 |
| `pnpm export product-detail` | exit 0；772 KB / 2048 KB |
| `pnpm docs:build` | exit 0；有分包超过 500 kB 的警告，阶段 3 起就有 |

跑完后 `git status` 干净。

### 1.2 两份报告的测试数都不是实测

| 包 | 实测（`ec2de0d`） | 阶段 4 报告 | 阶段 5 报告 | 阶段 3 关闭时 |
|---|---|---|---|---|
| tokens | 4 / 133 | 4 / 124 | 4 / 124 | 133 |
| governance | 4 / 74 | 4 / 74 | 4 / 74 | 74 |
| token-lint | 6 / 124 | 6 / 124 | 6 / 124 | 124 |
| ui | 46 / 1636 | 40 / 1129 | 40 / 1129 | 1633 |
| figma | 22 / 379 | 22 / 379 | 22 / 379 | 379 |
| biz | 14 / 265 | 14 / 328 | 14 / 328 | 103 |
| blocks | 9 / 438 | 20 / 293 | 9 / 438 | 167 |
| structure | 3 / 1084 | 3 / 992 | 3 / 1076 | 788 |
| page | 14 / 271 | 14 / 261 | 14 / 271 | 251 |
| export | 6 / 67 | 7 / 52 | 6 / 67 | 48 |
| docs | 17 / 367 | 16 / 337 | 16 / 366 | 304 |
| **合计** | **145 / 4838** | 150 / 4093 | 148 / 4376 | 4004 |

说明：
- 表中格式为「测试文件数 / 用例数」。
- 阶段 4 报告里 tokens、governance、token-lint、ui 四行，和阶段 3 验收记录第 23–26 行一字不差。那张表是阶段 3 开工初期的数字；阶段 3 关闭时（同一文件第 432 行）已经是 tokens 133、ui 1633。
- 阶段 5 报告的 tokens、ui、biz 三行又照抄了阶段 4 报告；各行文件数相加是 138，不是它写的 148。
- 实测 ui 1636 比阶段 3 关闭时多 3 个，来自收尾提交 `c942ba7`。
- 阶段 4 报告写 blocks 有 20 个测试文件、export 有 7 个。实际上阶段 4 关闭时（`51b8613`）就是 9 个和 6 个，期间没有删过测试文件，是报告写错了。

---

## 2. 可以保留的部分（已核实）

- **结构规范合规**：
  - 每个组件和楼层的文件集合齐全；`meta.ts` 只放 `name`/`version`；
  - 组件实现没有引入完整契约；
  - 依赖方向正确，ui 包以外没有 antd-mobile；
  - `pnpm lint:tokens` 没有发现写死数值。
- **资产搬运**：阶段 4 从 ddds 搬的 Figma 资产逐字节一致（md5 相同），涉及 7 个业务组件和 4 个商详楼层。
- **截图基准**：每个示例都有基准图；阶段 4 之前的基准图一张没变。
- **测试与治理**：
  - 没有删除测试文件，也没有 `.skip`/`.only`；
  - 治理 JSON 没有手改，也没有以「设计负责人」名义记录决定；
  - `51aef3c` 刷新的阶段 1 种子摘要与 CLI 输出一致。
- **提交与安全**：没有提交密钥；提交信息是中文，不带署名行。
- **页面模型增强值得保留**（`6170e62`）：骨架事件动作流和楼层条件显隐设计合理，有 10 个测试。SecondaryTemplate 的返回、购物车、分享三个事件也确实接通了。

---

## 3. 阻塞问题（必须全部修复）

### C1「AI 生成」不是 AI，「自愈」会静默删内容

**证据**
- **关键词匹配**：`packages/page/src/ai/generator.ts:230/266/311/354` 按 `req.includes('分类'|'购物车'|'我的'|'提单')` 这类判断，返回 5 个写死的页面之一；其余描述一律返回促销页（`:402` 起）。
- **没有大模型调用**：`llmCaller` 是可选参数，命令行 `packages/page/scripts/generate-page.ts` 从来不传。
- **复现**：`pnpm page:generate "生成一个订单详情页，展示配送进度时间轴和骑手联系卡"` 的输出是 `promo-sale`「特惠大促专场」（HomeBanner + ProductWaterfall）。
- **「自愈」不回传错误**：`healPageConfig`（`generator.ts:53`）不把校验错误交给模型重试，「3 轮」只是同一段规则重复执行 3 次。
- **「自愈」静默删内容**：遇到未知楼层直接丢弃，代码注释写的就是「未知楼层，忽略」。把 `CartItemGroup` 写成 `CartItemGroups`、把事件名写错，结果会被删掉，然后报告 0 错误。
- **生成器自己的事件名有一半是错的**：它写死了 16 个事件绑定，其中 8 个和楼层契约对不上，又被「自愈」静默删掉：

  | 楼层 | 生成器用的 | 契约里的 |
  |---|---|---|
  | CategoryView | `itemPress`、`addCart` | `productPress`、`cartAdd` |
  | ProfileHeader | `settingPress` | `settingsPress` |
  | ProfileOrderBelt | `orderTypePress` | `orderStatusPress` |
  | HomeTodayFrenzy | `itemPress` | `productPress` |
  | HomeIconGrid | `iconPress` | `itemPress` |
  | ProductWaterfall | `itemPress`、`addCart` | `cardPress`、`add` |

- **与方案不符**：
  - 总体方案 §6.4 第 2–3 条：AI 读取楼层与组件清单；把校验问题回传给 AI，最多 3 轮，之后留给人处理；
  - 阶段 5 方案 §3.1 第 3 条：把错误诊断注入重试轮次；
  - 总体方案 §9 阶段 5 验收：「AI 从文字描述能生成通过校验的页面」。
- 裁决 P5-R3 里「外部 LLM 适配器」的说法不实。

**修复要求**
1. 接入真实大模型。用哪家、密钥怎么提供，见 §6 D-1，先问设计负责人，不得自行选定。密钥只从环境变量读取，按交接 §4.4 的安全规则处理：不打印、不写入日志、不提交，也不要求设计负责人把密钥贴进对话。
2. 给模型的上下文要包含 `blocks.json`/`components.json` 里的参数定义、事件名和使用规则（总体方案 §6.4 第 2 条）。事件名一律从清单读，不写死。
3. 校验错误逐条回传给模型重试，最多 3 轮。3 轮后仍有问题，就输出问题清单交给人处理，退出码非 0。
4. 大小写这类规则化修正可以保留，但每一次修正都要作为警告列出。**不得静默删除**楼层、事件或参数。
5. 关键词启发式只能作为明确标注的离线兜底或测试替身。命令行回落到它时，必须明确提示「未使用大模型」，不得宣称生成成功。
6. 测试：
   - 用假的 `llmCaller`，第一轮返回带错误的配置，断言错误被回传、第二轮得到修正；
   - 断言未知楼层会被报告，而不是被删除；
   - 断言生成器用到的事件名全部存在于契约里。

**完成标准**
- D-1 决定之前，先完成第 2–6 条。
- D-1 决定之后，用 3 条不在关键词表里的描述（例如订单详情、搜索结果页、会员积分商城）生成页面：结构要符合描述，`pnpm check:pages` 要通过，报告里附上实际命令输出。

### C2 视觉还原有系统性错误，对照表里有编造的出处

**证据**（逐条核对过 ddds 源码）

| 位置 | 新实现 | ddds |
|---|---|---|
| IconGrid 上下内边距 | `IconGrid.tsx:108-109` 用 `space.3`，即 3px | `金刚位.tsx:177-178` 是 `paddingTop/Bottom: 12` |
| IconGrid 指示器上内边距 | `IconGrid.tsx:45` 用 `space.1`，即 1px | `金刚位.tsx:121` 是 `paddingTop: 4` |
| IconGrid 指示器轨道色 | `IconGrid.tsx:61` 用 `border.subtle` #F5F5F5 | `金刚位.tsx:131` 是 `black10` #E6E6E6 |
| IngredientBadge 上内边距 | `IngredientBadge.tsx:35` 是 1px，`rules.md:30` 称之为「视觉微调」 | `配料标识.tsx:17` 是 `pt-[4px]` |
| IngredientBadge 右箭头 | 12px，`rules.md:38` 标「一致」 | `配料标识.tsx:24` 用 `scale(0.8333)` 缩到约 10px |
| 原价删除线 | `ProductCard.tsx:155`、`TodayFrenzy.tsx:260` 用 `type-strike-10`。这个工具类只设字体（`packages/tokens/dist/theme.css:452-453`），没有删除线；该设计变量的说明写明「配合 `<s>` 标签使用」，实现却用的是 `<span>` | `商品卡片.tsx:133` 设了 `textDecoration: 'line-through'`，颜色 #808080 |
| ProductCard 次要文字 | `ProductCard.tsx:115,132,152,155,588` 用 `text-secondary` #4D4D4D | `商品卡片.tsx:83,115,130,411,471` 用 `black50` #808080 |
| ProductCard「橙色底」标签 | `ProductCard.tsx:180-184` 用 `status.warning` 系，#FFB51C 是黄色 | `商品卡片.tsx:150` 用 `accentOrange` 系，#FF7A00 |
| ProductCard「蓝色底」标签文字 | `status.info` #009BFF | `商品卡片.tsx:151` 用 `accentBlue.hover` #33AFFF |
| 绿卡返现右侧块 | `ProductCard.tsx:303,315` 描边和文字都是 `orderCountText` #B28E60 | `商品卡片.tsx:219` 描边 #E3CA9E，`:228` 文字 #955931 |
| 细线 | `SearchBar.tsx:140`、`ProductInfoList.tsx:59,89` 用 `border.subtle` #F5F5F5 | `搜索栏.tsx:29` 是 `black20` #CCCCCC；`商品信息列表.tsx:12,18` 是 `black10` #E6E6E6 |
| 缺货遮罩上的状态胶囊 | `ProductCard.tsx:475-504` 所有状态同一种样式：白底 + Notice 图标 + 10px 深色字 | ddds `商品卡片/rules.md:43-48`：四种状态样式各不相同，「补货中」是深灰底白字，「预计到货时间」是半透明黑底；双列卡片用 12px 字 |
| 首页顶部渐变 | `home-header.bg-gradient` 是 #00B740→#00924C，`home-header/rules.md:7` 引 `src/dev/pages/首页.tsx:23` 并标「一致」 | 那一行是 `import heroBg from './首页/assets/hero-bg.png'`（一张图片），ddds 全仓库搜不到 #00924C。**出处是编造的** |
| 分类页头部背景 | `category-header/index.tsx:18` 直接用了首页的 `vars.homeHeader.bgGradient` | `分类页.tsx:250` 是淡色渐变 `linear-gradient(153deg, #E1FCEC 0%, #FFE9ED 102%)` |
| 分类页一级分类行高 | `category-header/index.tsx:51` 用 `size.44` | `分类页.tsx:274` 是 `height: 70` |
| 「我的」黑金卡 | `profile-header/index.tsx:65,115` 用 `color.member.pressed`（会员绿），黑金卡渲染成深绿色 | — |

间距那几项的根因：ddds 内联样式里的数字是 px，Tailwind 类 `p-1` 是 4px；ddmc 的 `space.N` 是 N px。两者换算时出了错。

**修复要求**
1. 逐项修正上表的偏差。
2. 每一项都先写一个失败的回归测试（TDD），用计算样式断言，例如删除线断言 `text-decoration-line: line-through`、IconGrid 断言上内边距 12px。
3. 重做逐项 ddds 对照表，覆盖阶段 4、5 全部新组件和楼层：10 个业务组件、阶段 4 的 12 个楼层、阶段 5 的 11 个楼层和 PrimaryTemplate。
   - 列：属性、ddds 文件:行、设计变量、解析后的值、是否一致；
   - 每一行都要逐条核对；
   - 仿照阶段 3，归档到 `docs/superpowers/reports/2026-09-29-phase4-5-evidence/`。
4. 不许有估算值或没有出处的值（交接 §5.4）。

**完成标准**：对照表的每一行都能按 ddds 文件:行复核；上表每一项都有对应的测试。

### C3 导出不能离线，截图基准缺图

**证据**
- **远程图片**：`content/mocks/` 下 7 个 mock 文件都引用 `images.unsplash.com`。商详的 mock 在 `7327297` 新增了 7 处，所以 `dist-html/product-detail.html` 里现在有 15 处 unsplash 链接。
- **违反的要求**：总体方案 §6.5 要求导出「离线能打开」。审查时断网打开导出页面，分类、购物车、提单、订单详情、「我的」都有图片加载失败。阶段 4 报告里「可离线还原」的说法不实。
- **图不对题**：图库照片和商品对不上，例如分类页「大连鲜活生蚝」配的是一张沙拉照片。
- **没有搬 ddds 素材**：阶段 5 一件都没搬，违反 P3-R19。ddds 的分类页有 24 张 PNG 素材，「我的」和购物车页的目录里分别有 68 件和 10 件图片素材。
- **biz 截图基准缺图**：biz 的截图循环不等图片加载完，示例又用远程图片。
  - `product-card-double-col` 基准图的图片区整块是白的；
  - `icon-grid-default` 基准图里一个图标都没有；
  - `today-frenzy-default` 基准图没有商品图，原价「¥26.9」也没有删除线；
  - `dingdong-features` 情况相同。
- **blocks 截图基准依赖外网**：`ec646d9` 给 blocks 截图循环加了 `ensureImagesLoaded()`，从此基准图依赖 unsplash 可达。

**修复要求**
1. mock 和示例只用仓库内的本地资产：ddds 有 Figma 导出素材的，优先逐字节搬运；没有的，用仓库内的中性占位图，不用图库照片冒充商品。
2. 在校验器或导出环节加守卫：页面配置或导出产物里出现 `http(s)://` 图片地址就报错。
3. 导出测试在断网状态下（Playwright 拦截全部外部请求）打开 7 个页面，断言所有 `<img>` 的 `naturalWidth > 0`。
4. biz 截图循环和 blocks 一样等待图片加载完成。重新生成受影响的基准图，**逐张打开检查**，并在报告里逐张说明变化原因。

**完成标准**：断网导出测试通过；`content/mocks` 和示例里没有远程图片地址。

### C4「点了没反应」的控件与假交互（P1-R11，CONVENTIONS 第 8 节）

**证据**
- **没绑事件时仍渲染成可用按钮**（逐个楼层单独渲染、不绑任何事件时统计）：
  - 阶段 5 的 11 个新楼层共 57 个可用 `<button>`，PrimaryTemplate 4 个；
  - 阶段 4 的首页楼层也有：HomeHeader 3 个、HomeIconGrid 5 个、HomeTodayFrenzy 5 个、HomeFeatures 6 个、ProductWaterfall 2 个；
  - 业务组件：SearchBar、IconGrid、TodayFrenzy、DingdongFeatures 的按钮不看回调是否存在（例如 `SearchBar.tsx:52,118,158`）；ProductCard 的加购按钮始终绑着 `handleCartClick`，有没有 `onCartPress` 都能点。
- **成因**有两种：
  - `Pressable` 传 `onPress={h ? … : undefined}` 仍然是可用按钮，这种场景应该用 `OptionalPressable`；
  - `onClick={() => h?.(…)}` 这样的闭包永远存在。
- **测试没跟上**：`packages/blocks/test/blocks.test.tsx` 里「未绑定事件」那组测试没有扩展到新楼层；`packages/biz/test/browser/search-bar.test.tsx:45-54` 甚至是靠一个没接回调的扫码按钮来做 Tab 焦点测试的。
- **焦点环被去掉**：`SearchBar.tsx:65`、`IconGrid.tsx:146`、`TodayFrenzy.tsx:191` 设了 `outline: 'none'`。
- **没有触控热区**：biz 和 blocks 里没有任何 `hit-area-*` 用法。16px 的扫码图标、18px 高的活动按钮等都远小于 44px。
- **ProductCard 整卡点击是手写的**：`role="button"` 的 div，键盘只处理 Enter，不处理 Space（`ProductCard.tsx:548,644,735,797`）；内部还嵌套了加购 `<button>`，形成控件嵌套。
- **键盘不可达**：「我的」页的会员卡是 `<div onClick>`，键盘无法到达。
- **假交互**（审查时在导出 HTML 上逐一点过）：
  - 购物车点「+」，提示「已更新购买数量」，数量不变；
  - 分类页点二级类目「活鲜」，提示「已切换二级分类」，选中项还是「新品」；
  - 分类、购物车、「我的」三个一级页都没绑定 `tabChange`，Tab 栏点了没反应；
  - 提单页的商品勾选框无效。

**修复要求**
1. 所有可交互元素改用 `OptionalPressable`，或者根据有没有回调渲染成不可交互（P1-R11）。
2. 把「未绑定事件时不渲染可用控件」的测试扩展到全部楼层和业务组件。测试用例从契约推导，以后新增的组件自动覆盖。
3. 触控热区按 CONVENTIONS 第 8 节用 `hit-area-*`，相邻目标不重叠，用 `document.elementFromPoint` 探针测试真实的交互元素。
4. 不去掉焦点环；确实不需要时，要有 `focus-visible` 替代样式。
5. 卡片点击同时支持 Enter 和 Space，且不嵌套控件（参照 P3-R15 的做法）。
6. 页面交互要真的改变状态（D1「交互可演示」、D4「单页多状态」）：数量变化、选中切换、Tab 切换都用页面状态实现。做不到的交互不要用 toast 冒充成功。

**完成标准**：以上各项都有测试；7 个导出页面逐一手动点一遍，报告里附操作记录。

### C5 验收记录、README、计划与事实不符

**证据**
- **测试数**：见 §1.2。
- **截图基准数**：阶段 5 报告写 blocks 有「74 个」，实际是 56 张。
- **P4-R2**：报告说瀑布流用纯 CSS `columns: 2` 实现，省了约 18 KB。实际是 JS 按奇偶拆成两列（`product-waterfall/index.tsx:11-12`），blocks 里没有任何 `columns`/`break-inside`。
- **P4-R3 和路线图**：提到的 `product-card.out-of-stock-badge` 这个设计变量不存在。
- **P5-R3**：「外部 LLM 适配器」不实，见 C1。
- **PrimaryTemplate**：报告说「完美复刻 ddds 真实 6 个 `iconAsset` 切图」。实际只用了 4 个，而且这些素材是阶段 3 就搬好的。
- **README**：`README.md:28-34` 列出了 8 个不存在的楼层：CategoryNav、CategorySubFilter、CategoryProductList、PlaceholderBlock、RichTextBlock、CouponBelt、DeliveryInfo、Specifications。
- **实施计划**：阶段 5 计划 Task 2 勾选完成的 3 个楼层目录（`docs/superpowers/plans/2026-09-29-phase5-pages-ai.md:32-34`：category-nav、category-sub-filter、category-product-list）都不存在。
- **阶段 4 报告声称、代码里没有的功能**：
  - 搜索栏热词滚动；
  - 商品卡片会员价、价格阶梯；
  - 商品信息列表展开/收起；
  - 模块标题的副标题、跳转链接、操作区；
  - 会员角标的黑金、折扣、年卡变体（契约里只有「3年」「1年」两个变体）；
  - 常见问题折叠；
  - 首页轮播（实际是一张静态图）。
- **缺少必需内容**：
  - 两份报告都缺交接 §5.7 要求的组件清单与状态、截图数量、待确认项；
  - 阶段 5 的决定表缺「代价（如何推翻）」列；
  - 阶段 5 报告没提 11 个新楼层全部是 draft。
- **覆盖率下降没说明**：从阶段 3 的 99.7% 降到 99.5%，报告没有解释原因。

**修复要求**
- 修复波完成后写一份修复波记录，并在两份原验收记录的开头标注勘误，指向这份记录。
- 所有数字取自当次命令的实测输出，并注明提交号。
- 功能描述以代码为准。
- 不实的裁决要改正或删除。
- README、实施计划、路线图同步修正。

---

## 4. 重要问题（必须修复；做不到的写明理由与代价）

### I1 stable 标注没有依据（P3-R25）
- 阶段 4 新增的 22 个业务组件和楼层**全部**标成了 stable，没有一个同时满足 P3-R25 的四条：
  - 没有阶段 4 的任务报告或证据归档；
  - SearchBar、IconGrid、TodayFrenzy、DingdongFeatures、ProductInfoList 的 `rules.md` 对照表没有 ddds 行号；
  - ProductCard 契约有 5 种布局（`product-card.contract.ts:14`），示例只覆盖了 double-col 和 single-col；
  - MemberBadge、ModuleTitle 没有键盘测试（`packages/biz/test/browser/badges.test.tsx`、`titles.test.tsx` 里只有 IngredientBadge 和 DividerTitle 测了键盘）；
  - 有的对照行本身是错的（见 C2）。
- **修复**：逐个按 P3-R25 重新评估，附上证据。不满足的降为 draft，并在 `rules.md` 的「组件状态：draft」里写明原因和转为 stable 的条件。

### I2 契约与实现不一致（CONVENTIONS 第 1、7 节，D8）
- **实际传了载荷，契约却没声明**：
  - ProductCard 的 `onPress`/`onCartPress` 传了 `{ title, price }`（`ProductCard.tsx:529,533`），契约 `product-card.contract.ts:34-35` 没有声明载荷；
  - SearchBar 的 `onSearch`、IconGrid 的 `onItemPress`、TodayFrenzy 的 `onProductPress`、DingdongFeatures 的 `onTilePress` 同样如此。
- **空对象载荷**：SearchBar `onScan`/`onAiPress`、TodayFrenzy `onMoreClick`/`onFlipClick`、DingdongFeatures `onActivityPress` 传 `{}`；blocks 里有 13 个事件声明了 `payload: z.object({})`，分布在 8 个楼层。按约定，没有载荷就不传。
- **有属性没登记进契约**：`DividerTitle.tsx:13`、`ModuleTitle.tsx:21` 的 `onPress`，以及 ProductCard 的 `mktTags`（`ProductCard.tsx:49`）。
- **命名与数据形状**：
  - `onMoreClick`/`onFlipClick` 不符合 `on…Press` 命名；
  - 多选一的场景用了 `onItemPress`/`onTilePress`/`onProductPress`，应该用 `onSelect({ key })`；
  - ProductCard 的 `cartBadge: number`、IconGrid 的 `badge: string` 不符合 Badge 组件的数据形状（CONVENTIONS 第 7 节）。
- **中文枚举值当公开 API**：`'绿色底'`、`'省'` 等出现在 ProductCard 和 ProductWaterfall 契约里，违反 D8「代码用英文，中文作显示名」。
- **守卫没扩展**：`packages/biz/test/callback-signatures.types.ts` 只覆盖阶段 1 的组件；`callback-payload-shape.test.ts` 因为新组件都没声明载荷，走的是空分支，等于没测。
- **修复**：按 CONVENTIONS 修正，把类型守卫和载荷形状测试扩展到全部业务组件和楼层。

### I3 设计变量规则（交接 §5.1、P3-R20）
- **缺暂定标记**：146 个新设计变量里，91 个没有 `provisional: true`。按文件分：

  | 文件 | 缺标记数 |
  |---|---|
  | quality-traceability | 18 |
  | icon-grid | 15 |
  | today-frenzy | 14 |
  | dingdong-features | 11 |
  | search-bar | 10 |
  | ingredient-nutrition | 7 |
  | product-info-list | 6 |
  | soul-recipe | 5 |
  | faq | 3 |
  | home-header | 1 |
  | review-area | 1 |

  所以 `51aef3c` 刷新的暂定变量复核清单漏掉了它们，设计负责人不会被问到。已有的 `icon-grid.card-bg` 原本有暂定标记，也被去掉了。
- **出处不全**：search-bar、icon-grid 等文件的 `$description` 只写到文件，没有行号。
- **图层被拆成逐层设计变量**（违反 P3-R20）：module-title 有 21 个 `frenzy-*` 定位变量，quality-traceability 的盾牌图层、search-bar 的 AI 字形也是这样。按规则应改为同目录 `layers.ts` 里的百分比 inset，并使用共享的分层图形 primitive。
- **P3-R9 残留没闭环**：`governance/decisions/phase-2.json:417-432` 的 `exception.insufficient-attribution-evidence` 里仍有 `#FFFFFF@0.5`，报告却说已经闭环。
- **修复**：
  - 补上 `provisional`，用治理 CLI 刷新复核清单；
  - 补齐行号；
  - 图层改成 `layers.ts`。删变量前按交接 §5.1 第 4 条判断能否直接删，拿不准就走弃用流程；
  - 重算覆盖率，用 CLI 处理例外残留。CLI 不支持的，登记待确认项，**不手改 JSON**。

### I4 阶段 5 页面还原
- **分类页**：
  - 没有状态栏：`content/pages/category/page.json` 设了 `header: "none"`，只留了内边距；
  - 头部和左侧导航会随内容滚走，右侧商品列表不能独立滚动。ddds 是固定头部、左右两栏各自滚动（`分类页.tsx:254、363-409`）；
  - category-header 契约里的 `icon`/`selectedIcon`（`category-header.contract.ts:7-8`）声明了却不渲染；
  - 背景和行高见 C2。
- **PrimaryTemplate 只有 4 个 Tab**（`templates/primary/index.tsx:24-34`）。ddds 默认是 5 个，中间是 AI 位（`底部导航.tsx:9-10`），「我的」「购物车」原型都在用。
- **首页没迁到一级页骨架**：仍用 secondary 骨架，没有 Tab 栏（`content/pages/home/page.json:6`），与阶段 5 方案 §1.1「本阶段扩展一级页 Tab 导航」不符。
- **提单、订单详情页**：没有 ddds 或 Figma 来源（见 §6 D-2），而且复用了购物车的 CartItemGroup，已下单的订单里出现了勾选框和数量步进器。
- **文字被截断**：CartSettleBar 的「已减¥18.10」被截掉，因为 `cart-settle-bar/index.tsx:19` 用固定的 `size.44` 高度装两行文字；CheckoutPayBar 也有同样问题。
- **没有状态和浮层**：5 个新页面都没有（D4 单页多状态）。
- **截图基准没打开检查**：PrimaryTemplate 的示例用了设计系统里不存在的类名 `text-sm text-text-sub`（`primary.demos.tsx:15,33,51`），截图基准里文字重叠、被截断。
- **修复**：
  - 按 ddds 原型修正；
  - 首页迁到 PrimaryTemplate；
  - 提单和订单详情页等 D-2 决定；
  - 每个页面至少覆盖 ddds 原型里出现的状态。

### I5 交接 §8 的事项被静默跳过
- **文档站没有 `/coverage` 栏目**：`apps/docs/src/App.tsx` 只有 4 条路由。这是总体方案 §7.3 的要求，也是 §9 阶段 5 的**验收项**。
- **Dialog 没做 iOS 滚动锁**（P3-R18）。
- **Tailwind 扫描范围没扩**：`packages/ui/src/styles.css:25-27` 的 `@source` 没有覆盖 `content/pages/*/drafts/**`。
- **没有按需补 antd-mobile 封装**：提单页的送达时间选择只弹了一个 toast。
- **路线图自相矛盾**：仍把这些列为遗留事项，同时又把阶段 5 标为完成。
- **修复**：`/coverage` 必须做。其余各项要么完成，要么在方案和报告里明确推迟，并写明理由与代价，不能静默跳过。

### I6 测试与守卫
- **文档站首屏预算被调高**：`apps/docs/test/build-lazy.test.ts` 在 `51b8613` 把 `ENTRY_BUDGET_BYTES` 从 668000 调到 710000，同时删掉了原注释里的要求：
  > 实测值涨回 70 万+ 意味着架构性回归，需要排查根因，而不是先无脑上调阈值

  实测值 694107 正是这段注释警告的情况，交接 §6 也明确说过不要这样做。
- **新楼层没有测试**：阶段 5 的 11 个楼层没有行为测试，`tabChange` 也没有测试。AI 生成的测试只覆盖 4 个关键词分支，而且「自愈」测试把删掉未知楼层当成了成功。
- **图标名校验有漏洞**：楼层契约里 `icon: z.string()`，实现里再 `as IconName`（`profile-service-grid/index.tsx:51`、`profile-order-belt/index.tsx:56`）。结果 `validatePage` 会接受不存在的图标名，AI 生成的页面会漏过校验。
- **命令行会覆盖现有页面**：`pnpm page:generate --output <id>` 会顺带开启写入，且写入前不检查目标是否存在（`generate-page.ts:25-27,88-95`）。执行 `--output cart` 就会覆盖现有的购物车页面。
- **修复**：
  - 先找到首屏体积增长的根因，再决定预算；
  - 补上缺失的测试；
  - 图标名改为在 node 端做存在性校验，做法参照 token 路径参数；
  - `--output` 不再自动写入；目标已存在时，需要 `--force` 才能覆盖。

---

## 5. 次要问题

- `TodayFrenzy.tsx:371` 用了内联 `<svg>`，应该用 `<Icon>`（交接 §5.4）。
- 搬运了没有被使用的资产：`biz/src/dingdong-features/assets/icon-notice.svg`、`biz/src/today-frenzy/assets/今日疯抢-title.svg`。ddds 和本仓库都没有引用它们，违反「ddds 没有渲染过的资产不搬」。另外文件名里有空格（`image 118.svg`）。
- ProductCard 没有使用 ui 包里已有的 TitleTag，也缺推荐理由、榜单标签。
- `divider-title/rules.md:35` 写的是 #E5E5E5，实际值是 #E6E6E6（与 ddds 一致）。
- `census/proxy/config.json` 的 `componentMap` 把「商品瀑布流」映射到了 product-gallery。
- 骨架的 `handler` 按普通字符串取事件名，没有按契约推导类型；`packages/page/README.md` 没有补写 `template.on` 和 `visible` 的说明。
- `apps/docs/test/browser/tokens-categories.test.tsx` 删掉了「待迁移」断言。但 `home-hero-info`、`product-main-image` 等分组仍带 `plannedComponent`，这条渲染路径就没有测试覆盖了。应该用一个仍在规划中的分组补回断言。
- 并行分支 `claude/jovial-herschel-e79b66`、`claude/priceless-rosalind-46ecba` 的修复已经以等价提交进入 main（`0028df7`、`c942ba7`）。分支和工作树的去留由设计负责人决定，**不要自行删除**。

---

## 6. 需设计负责人决定的事项（Antigravity 只登记，不决定）

| 编号 | 事项 | 在决定之前 |
|---|---|---|
| D-1 | AI 生成接入哪家大模型、密钥怎么提供 | 只完成 C1 第 2–6 条。密钥只从环境变量读取，不向设计负责人索要 |
| D-2 | 提单、订单详情页没有 ddds 或 Figma 来源，请设计负责人提供设计稿或指定参考 | 两页保持 draft，在页面配置和文档站标明「无设计来源」 |
| D-3 | 交接 §1.3 的决策授权是否延续给 Antigravity。阶段 4/5 报告写「在设计负责人授权下推进」，需要补记确认的时间和方式 | 按交接 §1.3 执行：每个代为做出的决定都按「决定｜理由｜代价」记录 |
| D-4 | 覆盖率从 99.7% 降到 99.5% 是否可以接受 | Antigravity 先查明原因，写进修复波记录 |

---

## 7. 修复波工作方式（绑定）

1. **开工前**把 `docs/handoff/STATUS.md` 改为 `STATUS: IN_PROGRESS`，在进展记录里写「阶段 4–5 验收不通过，修复中，任务清单见 `docs/superpowers/reports/2026-09-29-phase4-5-review.md`」。
2. **按交接 §6 的方法做**：
   - 先写修复计划 `docs/superpowers/plans/2026-09-29-phase4-5-fixes.md`，按本文件的编号拆任务；
   - 每个任务先写失败的测试（TDD）；
   - 每个任务单独评审，分符合性和质量两部分。
3. **不许为了通过而放宽**：不调高任何预算，不删除或放宽断言，不加 `.skip`。确实需要改测试的，在提交信息和报告里写明原因。
4. **截图基准**：每一张变化都要说明原因；新基准逐张打开检查。
5. **报告里的数字与结论**：
   - 数字一律来自当次命令输出，并注明提交号；
   - 功能描述以代码为准；
   - 「做不到」的结论要附源码证据（交接 §5.4）。
6. **决定的记录**：代为做出的决定按「决定｜理由｜代价」记录；§6 的事项只登记，不决定。
7. **Git**：
   - 提交信息用中文，不带署名行；
   - 只 `git add` 具体路径；
   - 不用 `git stash`；
   - 不碰其他会话的分支和工作树。
8. **收尾**：
   - 写修复波记录，并在两份原验收记录的开头标注勘误；
   - 同步更新路线图和 README；
   - 把 `STATUS` 改为 `READY`，注明「阶段 4–5 修复完成，待复验收」；
   - **只有复验收通过后，才能改为 `COMPLETED`**。

---

## 8. 复验收清单

验收方会逐项检查：

1. 交接 §4.3 的 7 条命令，加上 `pnpm governance check`。报告里的数字必须与实测一致。
2. 本文件 C1–C5、I1–I6 的每一项，都能找到对应的修复提交和测试。
3. D-1 决定后，用 3 条不在关键词表里的描述运行 `pnpm page:generate`，检查生成结果和校验输出。
4. 断网打开 7 个导出页面，图片完整。
5. 逐页点击：Tab、数量、类目切换等交互都有状态变化；没有「点了没反应」的控件；键盘可达，焦点环可见。
6. 抽查对照表：每个组件至少抽 5 行，对照 ddds 文件:行复核。
7. stable/draft 标注与 P3-R25 证据一致。
