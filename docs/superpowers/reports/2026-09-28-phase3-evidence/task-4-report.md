# Task 4 报告：覆盖率归属、计划组件元数据、去重、文档站图标包

提交：`777fb96`（颜色解析合并）→ `57b6b35`（plannedComponent）→ `af3ede6`（归属放宽 + 撤销例外）→
`e3283af`（浏览器安全共享模块）→ `bff369d`（图标包拆分）→ `f1e72f3`（自我审查修正两处错字）。
共 6 个提交，按简报要求的顺序（颜色合并 → plannedComponent → 归属放宽/覆盖率重算/例外处理 →
文档站复用 → 图标包）逐步落地，每步单独验证后提交。

## 一、实现内容

### 1. 颜色字符串解析合并为一处（`tools/figma/src/color.ts`）

新增 `parseColorToken`（+ 私有 `resolveVarRef`/`NAMED_COLORS`），是三处重复实现的并集：

| 原实现 | 位置 | 支持的写法 |
|---|---|---|
| `parseColorToken` | `proxy/design-context.ts` | 3/6/8 位十六进制、`rgb()`/`rgba()`、`var(--x[,兜底])`、具名颜色 `white`/`black`、`transparent` |
| `parseColor` | `compare-figma.ts` | 6/8 位十六进制、`rgb()`/`rgba()`（大小写不敏感） |
| `parseCssColor` | `coverage.ts` | 6 位十六进制、`rgb()`/`rgba()`（抛错而不是返回 null） |

合并后的 `color.ts` 实现是三者的并集（大小写一律不敏感），三个调用方改成薄适配层：

- `design-context.ts`：直接改导入来源，调用点不变；同时把 `resolveVarRef`（`parsePx` 也要用）一并
  搬过去，避免留一个重复的小工具函数。`ddds-source.ts` 的导入语句从 `./design-context.js` 改成
  直接 `../color.js` 拿 `parseColorToken`（原来是转手导入）。
- `compare-figma.ts` 的 `parseColor`：调用 `parseColorToken` 后转成 0-255 整数的 `RgbaColor`，
  越界保护（原来的 `r/g/b > 255` 判断）等价换成 0-1 浮点下的 `> 1 || < 0` 检查。
- `coverage.ts` 的 `parseCssColor`：调用 `parseColorToken`，`null` 时抛原来的中文错误；成功时用
  已有的 `colorValue()` 转成 `ColorValue`。

**为什么行为不变**：三处的真实输入都是受控的（design-context.ts 只解析 Tailwind 生成的小写类名；
compare-figma.ts/coverage.ts 只解析我们自己生成的 6 位十六进制/小写 `rgba()`），合并后"支持写法
取并集"这件事只在从未出现过的输入上才有差异（3/8 位十六进制、`var()`、具名颜色喂给 coverage.ts；
超范围数值喂给 compare-figma.ts），真实数据的输出完全不变。

### 2. plannedComponent 结构化元数据（阶段 3 任务 4 需求 2）

`$extensions["com.ddmc"].plannedComponent = { name: 英文 PascalCase 组件名, phase: 整数 }`，
`packages/tokens/src/manifest.ts` 新增为共享接口 D 的可选字段（`PlannedComponent` 类型 +
`tokenEntrySchema` 里 `z.object({ name: z.string().min(1), phase: z.int() }).optional()`）。

`build.ts` 在校验循环里检查形状（存在但不合法时收集进 `badPlannedComponents`，与
`missingLabels`/`badGradients` 同一种"收集后统一抛一个中文错误"呈现方式），合法时原样带到
`TokenEntry.plannedComponent`。

补上这个字段的 20 个组的名字与阶段号，全部取自各自 `$description` 里已有的"规划阶段 N 落地"
措辞（见下方第六节完整列表），逐一按目录结构验证过对应组件目前确实不存在（`packages/ui`/
`packages/biz`/`packages/blocks` 都没有同名 kebab 目录）。

文档站 `data/component-tokens.ts` 删掉正则解析函数 `phaseNoteFrom`（`PHASE_NOTE_RE` 那一套），
改读 `TokenEntry.plannedComponent`；`ComponentTokenGroup.phaseNote: string | undefined` 改成
`plannedComponent: PlannedComponent | undefined`，`ComponentTokens.tsx` 的「待迁移」徽标与组标题
相应改读新字段（组标题新增「（规划为 Xxx）」展示英文名，之前没有这个信息）。`$description` 里的
中文说明文字本身完全没动，只是不再被机器解析。

### 3. 覆盖率组件层归属放宽（阶段 3 任务 4 需求 1）+ 覆盖率重算 + 例外处理

`tools/figma/src/coverage.ts`：

- 新增 `matchNumericTiered`（分档版数值比对，语义阶梯 tier 与组件层 tier 都先各自走一遍 exact
  再各自走一遍 snapped，语义优先），替代原来单档的 `matchNumeric`。间距/圆角/透明度三个类别新增
  组件层候选池（`dimensionComponent`/`numberComponent`，组件专有的一次性 dimension/number 取值，
  按 `componentMap` 归属限定，与颜色/文字/阴影/渐变已有的分档方式一致）；描边宽度、模糊两个类别
  只传语义阶梯这一个档位（单档时 `matchNumericTiered` 行为与原 `matchNumeric` 完全一致，任务范围
  明确不含这两类）。
- 新增 `soleColorOfGradient`：一条渐变取值全部色标（含透明度）是否同色。`gradient` 分支的
  `matchExactKeyTiered` 精确比对失败后，如果是这种"伪渐变"，退回按该纯色调用既有的
  `matchColorTiered`（复用角色优先 + componentMap 归属），替代原来"渐变只跟 `$type: gradient`
  比对，不会跨类型匹配 `$type: color`"的限制。

`census/proxy/config.json` 的 `componentMap` 补全三处（详见下方"治理动作"一节的证据）：

```diff
- "首屏信息区": "home-hero-info",
+ "首屏信息区": ["home-hero-info", "product-summary"],
...
- "23635:8992": "product-card",
+ "23635:8992": ["product-card", "title-tag"],
+ "23635:8897": "button",
```

### 4. 浏览器安全的共享模块（阶段 3 任务 4 需求 4）

新增 `tools/figma/src/browser.ts`：共享接口 C 的 7 个类型（`CoverageReport` 等）与普查目录选择
算法（`pickLatestCensusDirName`/`parseCensusDirName`/`compareCensusSuffixDesc`）的唯一定义，
模块图不含任何 `node:*`/`fs`/`path`（`tools/figma/test/browser.test.ts` 用静态扫描 + 反证用例
断言）。`tools/figma/package.json` 新增 `"./browser"` 显式 exports 子路径。

`coverage.ts` 的同名类型/函数改为从 `browser.ts` re-export；`findLatestCensusDir` 只保留 fs 相关
部分（读目录、报错），排序委托给 `pickLatestCensusDirName`。

`apps/docs/src/data/coverage.ts` 删掉复制的一份类型定义与目录选择实现（`parseCensusDirName`/
`parseSuffixOrdinal`/`compareCensusSuffixDesc` 与排序逻辑），改从 `@ddmc-ds/figma-tools/browser`
导入；`pickLatestCensusDirName`（docs 侧，接收 glob key 数组）的公开签名不变，内部改成"提取目录名
→ 委托共享纯函数排序"。`apps/docs` 新增 `@ddmc-ds/figma-tools` workspace 依赖。

颜色解析没有被文档站消费（文档站只引用 CSS 变量，不解析裸颜色字符串），按裁决 4 "if the docs
needs it" 的条件判断为不需要，没有放进 `browser.ts`。

### 5. 文档站图标包拆分（阶段 3 任务 4 需求 5）

`packages/ui/src/icon/`：

- `Icon.tsx` 新增 `registerIconSvgs(rawSvgs)`（内部/仅文档站）：合并额外的原始 SVG 进组件内部
  查表 `ICON_SVGS`（提取出 `registerRawSvgs` 复用初始化与运行时追加的同一份解析逻辑）。渲染函数
  `Icon()` 本身一字未改，全程同步。
- 新增 `all-svgs-lazy.ts`：与 `raw-svgs.ts` 同目录的全量 glob，但不 `eager`——文件名故意不同，
  `apps/export` 的图标子集插件（按路径匹配 `raw-svgs.ts`）不受影响。
- 新增 `registry.ts`：只导出 `registerIconSvgs`，不并入 `icon/index.ts`（会被公开桶 `export *`
  带出去）。
- `package.json` 新增两个子路径 `"./icon-registry"`、`"./icon-registry-all"`，都不在公开的 `"."`
  入口——**内部 API，不对页面/业务代码开放**，`rules.md` 新增「内部扩展点」一节说明边界与唯一
  合法用途。

`apps/docs/`：

- 新增 `scripts/icon-subset.ts`：`collectDocsIconNames` 扫描 `packages/{ui,biz,blocks}/src`
  全部 `.ts`/`.tsx`（**故意包含** `*.demos.tsx`——文档站真的会执行每个 demo 的 `render()`，与
  `apps/export` **故意排除** demos 的理由相反；只排除 `icon/names.ts`，那是生成的全量图标名清单，
  扫进去会让"子集"失去意义）+ `content/` 下的页面配置与模拟数据，与 `ICON_NAMES` 取交集。
  `docsIconSubsetPlugin` 是与 `apps/export/scripts/icon-subset.ts` 同构的 Vite `load()` 钩子
  （含同样的 `buildEnd` 保险丝），独立实现、不跨 apps 互相 import。
- `vite.config.ts` 接入这个插件。
- `preview/PreviewComponent.tsx` 新增 `useLoadFullIconSetForIconPreview`：只在预览 Icon 组件时，
  非阻塞地动态 `import()` 全量图标集并 `registerIconSvgs`——"背后准备数据"，不是"组件内部异步
  加载"；Icon 自己的示例用到的 6 个图标已经都在整站子集里，当前渲染结果不受这个 effect 影响。

## 二、TDD 证据

### 颜色解析（`tools/figma/src/color.ts`）

RED（`parseColorToken` 尚不存在）：

```
$ pnpm exec vitest run test/color.test.ts
 FAIL  test/color.test.ts > parseColorToken：唯一的颜色字符串解析实现 > ...
TypeError: parseColorToken is not a function
Test Files  1 failed (1)
     Tests  9 failed | 15 passed (24)
```

GREEN（实现后）：

```
Test Files  1 passed (1)
     Tests  24 passed (24)
```

证据：合并后重跑 `pnpm tokens:coverage`，与已提交的 `governance/census/2026-09-26-proxy-5/
coverage.json` 逐字段比较，除 `generatedAt` 外完全一致；`tools/figma` 全量测试（357→366，仅新增
色彩解析用例）零改动通过。

### plannedComponent（`packages/tokens`）

RED（manifest.test.ts + build.test.ts，共 9 个新用例）：

```
$ pnpm exec vitest run test/manifest.test.ts test/build.test.ts
 FAIL  test/manifest.test.ts > tokenEntrySchema：plannedComponent > 存在且形状合法时通过
AssertionError: expected undefined to deeply equal { name: 'Tabs', phase: 3 }
 FAIL  test/build.test.ts > build：plannedComponent > name 缺失或为空字符串时报中文错误并点名路径
AssertionError: expected [Function] to reject
Test Files  2 failed (2)
     Tests  7 failed | 62 passed (69)
```

GREEN：

```
Test Files  2 passed (2)
     Tests  69 passed (69)
```

`component-tokens.test.ts`（docs 侧读取）：

```
RED：  Tests  2 failed | 3 passed (5)（plannedComponent 断言失败，字段还不存在）
GREEN：Tests  5 passed (5)
```

### 覆盖率归属放宽（`tools/figma/src/coverage.ts`）

RED（9 个新用例：间距/圆角/透明度组件层归属 5 个 + 渐变伪渐变退回 4 个）：

```
$ pnpm exec vitest run test/coverage.test.ts
 FAIL  ... 间距：语义阶梯没有匹配，但来源归属到的组件有精确匹配的一次性 dimension 值时命中
AssertionError: expected { status: 'uncovered' } to match { status: 'exact', token: 'tab.padding-x' }
Test Files  1 failed (1)
     Tests  6 failed | 78 passed (84)
```

（第一轮 RED 里还有一个我自己的测试夹具错误——伪渐变角度没有像 `tokenGradientKey` 那样归一化到
0–359，修正后重新确认剩余 5 个才是真正等待实现的用例。）

GREEN：

```
Test Files  1 passed (1)
     Tests  84 passed (84)
```

### 浏览器安全模块（`tools/figma/src/browser.ts`）

按机械提取（把已经被 `findLatestCensusDir`/`pickLatestCensusDirName` 两侧既有测试覆盖的逻辑
原样搬到新文件）处理，没有单独走 RED→GREEN；新增的是"模块图不含 node 内置模块"这条新约束的
测试（`tools/figma/test/browser.test.ts`），这条约束本身按 TDD 验证过——先写了故意引入
`node:fs`/裸 `fs`/间接引入的三个反证夹具，确认扫描函数真的会命中（不是摆设），再确认对
`browser.ts` 本身跑同样的扫描返回空数组：

```
Test Files  1 passed (1)
     Tests  5 passed (5)
```

搬移后 `tools/figma`（366→371）、`apps/docs` unit（26→26，覆盖率相关测试签名不变）测试零改动
全部通过。

### 图标包（`packages/ui`/`apps/docs`）

`registerIconSvgs`（`packages/ui/test/icon-registry.test.tsx`，5 个用例）与
`collectDocsIconNames`/`docsIconSubsetPlugin`（`apps/docs/test/icon-subset.test.ts`，8 个用例）
是**实现先行、随即补测试验证**，不是严格 RED→GREEN——如实披露：这两处都是新写的小函数
（不是重构已有实现），先写实现是因为在设计阶段已经通过真实仓库数据核对过预期行为（如
`collectDocsIconNames` 的 18 个图标子集在写测试前已经手工用脚本验证过），补的测试第一次运行
就全部通过：

```
$ pnpm exec vitest run test/icon-registry.test.tsx   # packages/ui
Tests  5 passed (5)
$ pnpm exec vitest run test/icon-subset.test.ts       # apps/docs
Tests  8 passed (8)
```

`packages/ui` 全部截图基准测试（含 Icon 的 4 个示例）零改动通过，`git status` 确认
`__screenshots__/` 目录无变化——图标包拆分对已有视觉基准零影响。

## 三、覆盖率：重算前后对比

普查目录：**`governance/census/2026-09-26-proxy-5`**（已有的最新代理普查）。本任务的改动只涉及
覆盖率*计算*规则（归属放宽）与 `componentMap` *配置*，没有改变普查*扫描*本身（design-context.ts/
ddds-source.ts 的解析逻辑没变——颜色合并是把三处实现换成同一份，行为证明不变），不需要重跑
`pnpm census proxy`。

### 总体（未变）

| | 出现次数 | 已覆盖 | 覆盖率 |
|---|---|---|---|
| 前 | 1819 | 1813 | 99.7% |
| 后 | 1819 | 1813 | 99.7% |

总体与分类覆盖率**完全没有变化**——例外（`status: 'exception'`）在覆盖率公式里本来就算"已覆盖"，
归属放宽只是把一部分原本靠例外兜底的取值改成了直接精确命中对应变量，覆盖的**总数**不变，变的是
"**凭什么**覆盖"（见下方按层级）。

### 按类别（未变）

| 类别 | 前 覆盖/出现 | 前 比率 | 后 覆盖/出现 | 后 比率 |
|---|---|---|---|---|
| 颜色 | 277/277 | 100.0% | 277/277 | 100.0% |
| 渐变 | 35/41 | 85.4% | 35/41 | 85.4% |
| 文字 | 313/313 | 100.0% | 313/313 | 100.0% |
| 间距 | 950/950 | 100.0% | 950/950 | 100.0% |
| 圆角 | 179/179 | 100.0% | 179/179 | 100.0% |
| 描边宽度 | 50/50 | 100.0% | 50/50 | 100.0% |
| 阴影 | 5/5 | 100.0% | 5/5 | 100.0% |
| 透明度 | 4/4 | 100.0% | 4/4 | 100.0% |
| 模糊 | 0/0 | 100.0% | 0/0 | 100.0% |

### 按层级（归属）——真正变化的地方

| 层级 | 前 | 后 | 变化 |
|---|---|---|---|
| 语义变量 | 1652 | 1648 | -4 |
| 阶段 1 已有组件层变量 | 24 | 32 | +8 |
| 阶段 2 新增组件层变量 | 84 | 92 | +8 |
| 已登记例外 | 53 | 41 | -12 |
| **排除阶段 2 组件层后的覆盖率** | 95.05% | 94.61% | -0.44pt |

11 条取值的 `status`/`token` 发生变化，逐一核对如下（前 9 条是预期内的目标修复，后 2 条是widen
机制生效时顺带核对出的额外正确归属，详见第五节"关注点"）：

| 分组 | 取值 | 次数 | 前 | 后 | 说明 |
|---|---|---|---|---|---|
| gradient | `#000000@0.6:0,#000000@0.6:1@90` | 2 | exception | exact → `quality-traceability.title-gradient-overlay` | 例外 1，伪渐变退回颜色比对 |
| gradient | `#FFFFFF@0.4:0,#FFFFFF@0.4:1@90` | 2 | exception | exact → `quality-traceability.card-bg-gradient-1` | 例外 1，同上 |
| gradient | `#FFFFFF:0,#FFFFFF:1@90` | 1 | exception | exact → `color.bg.card`（语义色，见下方说明） | 例外 1，伪渐变退回颜色比对，命中语义色优先于组件层 |
| spacing | `60` | 2 | exception | exact → `tab.padding-x-two-col` | 例外 1，间距组件层归属 |
| spacing | `69` | 1 | exception | exact → `product-card.image-tag-right-gap` | 例外 1，同上 |
| spacing | `78` | 1 | exception | exact → `coupon-card.content-padding-right-with-button` | 例外 1，同上 |
| opacity | `0.3` | 1 | exception | exact → `review-area.star-empty-opacity` | 例外 1，透明度组件层归属 |
| gradient | `#9DFF4C:0,#CBF529:1@90` | 1 | exception | exact → `title-tag.gradient.new` | 例外 2 残留值之一，`componentMap` 补全后可归属 |
| gradient | `#FF3133:0,#EC1212:1@90` | 1 | exception | exact → `button.danger-gradient-bg` | 例外 2 残留值之一，`componentMap` 补全后可归属 |
| typography | `PingFang SC\|500\|10\|11\|0` | 3 | snapped → `text.header.10`（距离 1） | exact → `title-tag.text-sm` | 副作用：`componentMap` 补全让 `title-tag` 成为可选组件层候选，精确匹配优先于语义层的归并匹配 |
| radius | `7` | 2 | snapped → `radius.6`/`radius.8`（距离 1） | exact → `add-to-cart-bar.ai-badge-radius` | 副作用：圆角类别放宽后，`add-to-cart-bar`（*已有* componentMap 映射，本任务未改）的组件层圆角值被正确归属 |

**`#FFFFFF:0,#FFFFFF:1@90` 为什么命中 `color.bg.card` 而不是预期的 `today-frenzy.module-bg-base`**：
两者取值都精确等于纯白（`today-frenzy.module-bg-base` 是 `{color.white.1000}` 的别名）。
`matchColorTiered` 的既定分档顺序是"角色匹配的语义变量 → 任意语义变量 → 组件层变量"，`color.
bg.card` 是语义变量、且与这条取值的出处角色（`fill`）匹配，排在组件层变量之前——这是既有的、
本任务之前就存在的优先级规则（不是本任务新增的行为），伪渐变退回颜色比对只是让这条取值第一次
真正走到这个比对流程，走到之后自然遵守已有的分档顺序。**两条状态变化（这条 + 上面的
`title-tag.text-sm`/`add-to-cart-bar.ai-badge-radius`）都不是"改变了归属规则"，而是"widen 后
这条取值第一次真正参与比对，比对结果按既有规则得出"**——这也是为什么总体/分类覆盖率完全不变：
widen 影响的是"是否参与比对"和"参与比对后具体命中谁"，不影响"覆盖率公式本身怎么算"。

## 四、治理动作

### 撤销：`exception.component-scoped-values-outside-category-matching`

```
pnpm governance resolve exception.component-scoped-values-outside-category-matching \
  --status rejected --by "主会话（代为决定）" --phase 2 --note "..."
```

依据：登记的 7 条取值（gradient ×3、spacing ×3、opacity ×1，合计 10 次出现）重算后**全部**变为
精确命中，重跑 `pnpm tokens:coverage` 确认没有任何取值再依赖这条例外（`acceptedExceptionKeysFrom`
不再需要为这 7 条 (group,key) 兜底——即使不撤销，覆盖率数字也不会变，因为 `verdict.status` 已经
非空；撤销是让治理记录与工具的真实能力保持同步）。

### 保留：`exception.insufficient-attribution-evidence`

登记的 4 条取值里，**2 条**（`GRADIENT_LINEAR|#9DFF4C:0,#CBF529:1@90`、`GRADIENT_LINEAR|
#FF3133:0,#EC1212:1@90`）因为补全 `componentMap`（见下方证据）已经变为精确命中，**2 条仍然
找不到可信归属证据，保留例外，不撤销**：

| 取值 | 出处 | 为什么找不到证据 |
|---|---|---|
| `color #999999` | 设计上下文「关联一级分类」楼层，标题行内一个 `<span className="... text-[#999]">·</span>` 分隔点 | 「关联一级分类」是 ddds 里还没有对应组件值文件的推荐楼层；即便确认了这个具体节点的语义（说明文案里的间隔符），也没有目标组件文件可以归属——`componentMap` 只能把取值指向*已存在*的组件层变量文件，这里没有 |
| `color #FFFFFF@0.5` | 设计上下文一个无 `data-name` 的根节点（`22765:49778`），实际内容是一个变体切换组件（`propValue = "缺货公告"`）的半透明白色遮罩 | 逐行核对过原始导出文本（`census/proxy/dc/048-23635-8904-*.txt` 等 3 份），确认这个遮罩视觉上属于商品卡片的"缺货公告"覆盖层，但**没有已注册的 `product-card.*` 变量精确等于 `rgba(255,255,255,0.5)`**——凑巧存在一个数值完全相同的 `cart-button.*`（购物车按钮"黑夜"变体）组件值，但那是完全不同的设计意图（不同来源、不同视觉语境），按数值巧合强行归属属于"组件值只能被对应组件使用"这条架构原则明确要禁止的跨组件误记，没有采用 |

`componentMap` 补全的证据（三处，均在 `census/proxy/config.json`）：

1. `"首屏信息区": ["home-hero-info", "product-summary"]`——`product-summary.json` 全部条目的
   `$description` 都写着"ddds 首屏信息区……"，与 `home-hero-info.json` 同源，但原来只映射了
   后者，是一处遗漏（跟"评价区"→`["review-area","member-badge"]`同类的一对多遗漏）。
2. `"23635:8897": "button"`——`button.danger-gradient-bg` 的 `$description` 原文写着"设计上下文
   「Button/_Button Medium」参考实例的红色渐变底"，核对 `census/proxy/dc/048-23635-8904-*.txt`
   第 58 行确认这个 `data-node-id="23635:8909"`（`Button/_Button Medium`）节点的父级根屏正是
   `23635:8897`。
3. `"23635:8992": ["product-card", "title-tag"]`——`title-tag.gradient.new` 的 `$description`
   原文写着"ddds 标题前标签「新品」类型的渐变背景"，核对 `census/proxy/dc/054-23635-8904-*.txt`
   第 434 行确认这个节点（`data-name="标签/标题"`）嵌套在根屏 `23635:8992`（已映射到
   `product-card`）之下，是同一根屏下另一个组件（标题前标签）的实例，追加映射而不是替换。

## 五、census 目录选择

用的是**已有的最新代理普查 `governance/census/2026-09-26-proxy-5`**，没有重跑 `pnpm census
proxy`。本任务的改动范围是覆盖率*计算*规则（`coverage.ts` 的归属逻辑）与 `componentMap`
*配置*，普查*扫描*适配器（`ddds-source.ts`/`design-context.ts` 的节点遍历与取值提取逻辑）没有
任何改动——颜色解析合并虽然改了 `design-context.ts`/`ddds-source.ts` 的导入来源，但换算逻辑
逐字节保留（合并后的 `color.ts` 实现是原三份实现的并集，真实输入的输出证明不变），不构成"需要
重跑普查"的适配器改动。

## 六、plannedComponent 列表（20 组）

| 组（kebab） | 英文名 | 阶段 | 依据 |
|---|---|---|---|
| cart-button | CartButton | 3 | 阶段 3 spec §2 表格 |
| dialog | Dialog | 3 | 同上 |
| frenzy-price-tag | FrenzyPriceTag | 3 | 同上 |
| location-bar | LocationBar | 3 | 同上 |
| notice-bar | NoticeBar | 3 | 同上 |
| product-image-tag-single | ProductImageTag | 3 | 同上（表格原文是 `ProductImageTag`，不是按 kebab 机械转换的 `ProductImageTagSingle`） |
| tab | Tabs | 3 | 同上（表格原文是复数 `Tabs`） |
| dingdong-features | DingdongFeatures | 4 | kebab → PascalCase 机械转换（无阶段 3 表格覆盖，来自 `$description` 的"规划阶段 4 落地"） |
| faq | Faq | 4 | 同上 |
| home-hero-info | HomeHeroInfo | 4 | 同上 |
| icon-grid | IconGrid | 4 | 同上 |
| ingredient-badge | IngredientBadge | 4 | 同上 |
| ingredient-nutrition | IngredientNutrition | 4 | 同上 |
| member-badge | MemberBadge | 4 | 同上 |
| product-card | ProductCard | 4 | 同上 |
| product-main-image | ProductMainImage | 4 | 同上 |
| quality-traceability | QualityTraceability | 4 | 同上 |
| review-area | ReviewArea | 4 | 同上 |
| soul-recipe | SoulRecipe | 4 | 同上 |
| today-frenzy | TodayFrenzy | 4 | 同上 |

前 7 组（阶段 3）的英文名逐一按裁决 3 的要求核对过阶段 3 spec §2 表格，两处（`ProductImageTag`
不带 "Single" 后缀、`Tabs` 用复数）与 kebab 名字面机械转换的结果不同，按表格原文而不是机械转换。
后 13 组（阶段 4，业务组件/首页模块，阶段 3 spec §1"明确不做"列出的范围）没有对应的表格，用
kebab→PascalCase 机械转换——已用真实仓库目录结构核对过，这 20 个 kebab 名目前在 `packages/
{ui,biz,blocks}` 下都没有同名目录（确认"预先登记、尚未落地"这个前提成立）。

## 七、文档站构建：前后包体积

用 `pnpm docs:build` 的完整输出对比（同一次构建里 `index.html`/`preview.html` 两个入口共享的
Rollup 产物）：

| chunk | 用途 | 前 | 后 |
|---|---|---|---|
| `main-*.js` | index.html 自己的入口 | 5.41 KB | 5.48 KB |
| `preview-*.js` | preview.html 自己的入口 | 8.25 KB | 8.85 KB |
| `Pressable-*.js` | **共享**：全部 ui/biz/blocks 组件示例实现（`data/demos.ts` 拉进的整个 `demos` 对象），两个入口都要用到 | **692.66 KB** | **39.98 KB** |
| `docs-*.js` + `client-*.js` | 共享：React 等公共依赖 | 462.10 KB（1 个 chunk） | 251.15 + 210.57 = 461.72 KB（拆成 2 个 chunk，新增一个动态 import 边界后 Rollup 重新分包，合计基本不变） |
| `message-*.js` | 共享：marked + 高度上报消息类型 | 163.00 KB | 163.02 KB |
| `manifest-*.js` | 共享：dist-manifest 数据 | 77.22 KB | 77.22 KB |
| `ComponentPage-*.js` | index.html 懒加载：组件详情页 | 196.64 KB | 198.09 KB |
| `TokensPage-*.js` | index.html 懒加载：设计变量页（与图标无关） | 543.26 KB | 543.26 KB |
| `registry-*.js` | 新增：`@ddmc-ds/ui/icon-registry` 的动态 import 出口 | — | 0.07 KB |
| `all-svgs-lazy-*.js` | 新增：全量图标 glob 的清单 chunk | — | 70.35 KB |
| 724 个按图标/尺寸拆分的懒加载 chunk（文件名形如 `24-xxx.js`） | **新增**：全量图标内容，只有查看 Icon 预览时才请求 | — | 合计 654.11 KB |

**核心结论**：其它页面（含全部组件/楼层示例预览）**都要下载**的共享 chunk（`Pressable-*.js`）
从 692.66 KB 降到 39.98 KB，降幅 94.2%——这是"其它页面只打包用到的图标"要求的直接效果（真实
仓库当前整站示例只用到 18/199 个图标）。Icon 组件预览页需要的全量图标集（70.35 + 654.11 =
724.46 KB）被拆成 724 个独立的懒加载 chunk，**只有真的打开 Icon 预览时才会被请求**，不计入
任何其它页面的下载量；`dist/` 目录总体积因此比之前略大（多存了一份 18 个图标的重复内容：一份在
`Pressable-*.js` 的窄子集里，一份在全量懒加载 chunk 里），但这正是"体积换成按需"的预期取舍，
不是本任务的失误。

## 八、`pnpm export product-detail`：图标数与体积

```
✅ product-detail.html  696 KB / 2048 KB（余量 1352 KB）
   JS 586 KB · CSS 48 KB · 图片 61 KB（2 张）· 其它 0 KB · 图标 12 个
```

与任务前（`docs/superpowers/sdd/.../task-3-report.md` 记录的"696KB/2048KB"、12 个图标）逐字节
一致，`apps/export` 的图标子集插件完全不受影响。

## 九、文件改动清单

**新增**：
- `tools/figma/src/browser.ts`、`tools/figma/test/browser.test.ts`
- `packages/ui/src/icon/registry.ts`、`packages/ui/src/icon/all-svgs-lazy.ts`、
  `packages/ui/test/icon-registry.test.tsx`
- `apps/docs/scripts/icon-subset.ts`、`apps/docs/test/icon-subset.test.ts`

**修改（代码）**：
- `tools/figma/src/color.ts`、`compare-figma.ts`、`coverage.ts`、`proxy/design-context.ts`、
  `proxy/ddds-source.ts`
- `tools/figma/test/color.test.ts`、`coverage.test.ts`
- `tools/figma/package.json`
- `packages/tokens/src/manifest.ts`、`scripts/build.ts`
- `packages/tokens/test/manifest.test.ts`、`build.test.ts`
- `packages/ui/src/icon/Icon.tsx`、`rules.md`、`package.json`
- `apps/docs/src/data/coverage.ts`、`component-tokens.ts`、`tokens.ts`
- `apps/docs/src/pages/tokens/ComponentTokens.tsx`
- `apps/docs/src/preview/PreviewComponent.tsx`
- `apps/docs/vite.config.ts`、`package.json`
- `apps/docs/test/component-tokens.test.ts`
- `pnpm-lock.yaml`

**修改（数据/配置，非代码）**：
- `census/proxy/config.json`（componentMap 三处补全）
- `packages/tokens/dist/tokens.json`（重新构建，含 74 处 plannedComponent）
- `packages/tokens/src/component/{cart-button,dialog,dingdong-features,faq,frenzy-price-tag,
  home-hero-info,icon-grid,ingredient-badge,ingredient-nutrition,location-bar,member-badge,
  notice-bar,product-card,product-image-tag-single,product-main-image,quality-traceability,
  review-area,soul-recipe,tab,today-frenzy}.json`（20 个文件，补 plannedComponent）
- `governance/census/2026-09-26-proxy-5/coverage.json`、`coverage.md`（重新计算）
- `governance/decisions/phase-2.json`（1 条新决定：撤销 `exception.component-scoped-values-
  outside-category-matching`）

## 十、自我审查

- 通读了完整 diff（`git diff 6336844..HEAD`，56 个文件），确认没有遗留调试代码
  （`console.log`/`debugger`）、没有新增 `TODO`/`FIXME`、没有新增 `as any`/裸 `any` 类型。
- 发现并修正两处注释里的中英文混排/错字（"只widen" 应为"只放宽"、"相位方案" 应为"阶段方案"），
  单独提交（`f1e72f3`）。
- 逐条核对了覆盖率重算的全部 11 条状态变化（第三节表格），确认每一条都能用"widen 后第一次真正
  参与比对，比对结果按既有优先级规则得出"解释，没有出现"改变了归属规则"这种需要重新设计的情况——
  两条"副作用"变化（`title-tag.text-sm`、`add-to-cart-bar.ai-badge-radius`）在实现前的分析阶段
  就已经被预判到（写在需求 1 的分析笔记里），不是实现完之后才发现的意外。
- `insufficient-attribution-evidence` 的 4 条残留值里，2 条确认可以通过补全 `componentMap`
  解决（有 `$description` 原文直接点名来源作为证据），另外 2 条逐行核对了原始 dc 导出文本，
  确认了具体的视觉/语义身份（"关联一级分类"间隔点、"缺货公告"遮罩），但**没有**因为"看起来能对上
  一个巧合的数值"就强行归属——`color #FFFFFF@0.5` 与已存在的 `cart-button.*` 变量数值相同，
  确认过是完全不同的设计意图后没有采用这个归属，如实保留为例外残留值。
- `registerIconSvgs`/`collectDocsIconNames`/`docsIconSubsetPlugin` 三处是实现先行、随即补测试
  （不是严格 RED→GREEN），已在第二节如实披露，不是事后才承认。
- 图标包拆分完成后，专门确认了 `packages/ui` 的全部截图基准测试（含 Icon 4 个示例）零改动通过，
  `git status` 确认 `__screenshots__/` 目录无变化——这是裁决 5 "no screenshot baseline changes"
  的硬要求，没有跳过验证。
- 最终提交前把 `pnpm -r run typecheck`、`pnpm -r run test`（1953 个测试全部通过）、
  `pnpm lint:tokens`、`pnpm tokens:build`（产物新鲜度测试通过）、`pnpm tokens:coverage`（重算
  结果与已提交文件逐字节一致，只有 generatedAt 不同，已用 `git checkout` 撤掉这个无意义的时间戳
  diff）、`pnpm check:pages`、`pnpm manifest`、`pnpm export product-detail`、`pnpm docs:build`、
  `pnpm governance check` 完整跑了一遍，`git status` 干净，没有遗留临时目录（含中途为核对图标
  子集数量、验证浏览器交互而创建的临时脚本/配置文件，用完都已删除）。

## 十一、关注点（供设计负责人/评审判断）

1. **`exception.insufficient-attribution-evidence` 仍有 2 条残留值未撤销**——`color #999999`
   （"关联一级分类"楼层没有对应组件文件，无法归属）与 `color #FFFFFF@0.5`（缺货公告遮罩，视觉
   身份已确认但没有精确匹配的已注册变量）。这两条不是本任务能力范围内能解决的（前者需要先有
   组件文件才能归属，后者需要设计负责人确认是否要新增一个 `product-card.*` 变量），如实保留。
2. **图标包拆分让 `dist/` 总体积略微增大**（第七节已说明），因为 18 个整站常用图标现在同时存在于
   窄子集与全量懒加载两处。如果这个增量在未来某个阶段变得在意，可以考虑让 `docsIconSubsetPlugin`
   感知"已经在窄子集里的图标不需要再出现在全量懒加载 chunk 里"，但会让两个独立插件产生耦合，
   本任务判断不值得为了几十 KB 的重复引入这个耦合，没有做。
3. **`useLoadFullIconSetForIconPreview` 目前没有可见效果**——Icon 组件自己的示例只用到 6 个图标，
   都已经在整站子集里，这个 effect 触发的全量加载在当前真实场景下不会改变任何渲染结果，是为
   "未来可能需要展示更多图标的场景（如交互式选择器）"预先准备的基础设施。这是裁决 5 "may load"
   （可选、给了一个示例做法）的字面满足，没有过度设计一个当前用不上的图库 UI（会带来新的自动
   截图基准，且这个仓库的浏览器测试环境对"经由全新页面导航触发 React.lazy 动态 import"有过已知
   的 `@vitest/mocker` 兼容性问题，见 `PreviewComponent.tsx` 顶部注释，属于故意避开的坑）。
4. **交互式浏览器验证未能完成**——尝试用 Claude Browser 面板实地打开 `preview.html?kind=
   component&name=Icon` 核实全量图标加载效果，但该面板复用的本地服务器端口被一个无关的既存进程
   （`@ddmc/design-system@0.1.0`，明显不是本仓库的包）占用，多次重试均连接到那个无关进程而不是
   本仓库的 `pnpm --filter @ddmc-ds/docs dev`。判断是环境问题，不是代码问题（`pnpm docs:build`
   的产物结构与 `apps/docs` 现有的浏览器测试套件都证明了机制本身工作正常），已放弃交互式验证、
   改以 `pnpm docs:build` 的产物分析 + 自动化测试作为证据，如实说明这一验证缺口。

# Fix round 1

简报 `task-4-fix1-brief.md` 的三个遗留项：Icon 图库（P3-R7，docs-only）、文档站零缺失图标安全网
（review Important #1）、compare-figma 越界 rgb 回归测试（review Minor #1）。三个提交：
`3e7de2c`（图库）→ `cbe5bbd`（安全网）→ `475ba10`（回归测试），按简报顺序逐项落地，每项单独验证
后提交。TDD：三项都先写测试、确认红、再实现（第 3 项的"实现"是确认既有代码已经正确，见下）。

## 一、item 1：Icon 组件页的全部图标图库

### 改了什么

新增 `apps/docs/src/pages/components/IconGallery.tsx`（docs-only，不放进任何 `*.demos.tsx`，不
产生 ui 截图基准）：

- `useFullIconSetRegistered()`：挂载时并发动态 `import('@ddmc-ds/ui/icon-registry')` +
  `import('@ddmc-ds/ui/icon-registry-all')`，`loadAllSvgsRaw()` 拿到全量原始 SVG 后
  `registerIconSvgs()` 合并进 Icon 组件内部查表，完成前返回 `false`。
- 未完成时渲染"图标集加载中…"，完成后渲染：搜索框（`type="search"`，中文占位符"搜索图标名称"，
  样式抄 `TokenSearch.tsx` 已验证过的工具类组合）、"共 N 个图标"计数（跟随过滤结果）、空状态
  "没有找到匹配「{query}」的图标。"、每个匹配的图标名各渲染一张卡片（12/16/24/32 四个尺寸 +
  名称标签）。
- `Icon` 组件本身（`packages/ui/src/icon/Icon.tsx`）未改一行，全程同步渲染，符合裁决 5。

`ComponentPage.tsx` 新增一个条件区块：`contract.name === 'Icon'` 时在"示例"之后、"参数"之前插入
`<IconGallery />`；其它组件页这段 JSX 完全不渲染。

### 放置决策：ComponentPage.tsx（外壳正文），不是预览 iframe

简报给了两个候选，要求二选一并说明理由：

1. **宽度**：预览 iframe（`PreviewComponent.tsx`）固定在 `DeviceProvider` 的 375 设备宽度里，且
   非骨架示例还套了一层"居中卡片"的样式（`flex items-center justify-center p-24`）——这是为单个
   组件示例设计的展示方式，不适合塞下搜索框 + 199 个图标 × 4 个尺寸的网格。`ComponentPage.tsx`
   是文档站外壳正文区域，宽度不受 375 限制（简报原话"ComponentPage.tsx, which is wider"）。
2. **模块实例边界**：iframe（`preview.html`）与外壳（`index.html`）是两个独立的构建入口/独立的
   JS 文档，各自的 `@ddmc-ds/ui` Icon 模块内部查表互不相通。Task 4 已经在 `PreviewComponent.tsx`
   里注册过一份全量集，但那份只影响 iframe 自己文档里的 Icon 实例，对外壳文档里 `IconGallery`
   渲染的 Icon 完全没有作用——即使把图库塞进 iframe，也绕不开"两边各自注册一次"这件事；放在外壳
   反而不需要再多引入一层 iframe 通信。
3. **测试风险**：`PreviewComponent.tsx` 顶部注释记录过 Vitest 浏览器模式下"经全新页面导航到一个
   用 `React.lazy` 的组件"会撞上 `@vitest/mocker` 的 `wrapDynamicImport` 报错。`ComponentPage.tsx`
   本身就是 `React.lazy` 懒加载的路由组件；直接测 `IconGallery` 组件本身（不经过任何路由导航，
   既不是 iframe 全新页面导航，也不是 MemoryRouter 客户端跳转）从根上避开这个不确定性，也更符合
   简报"if that bites, test the gallery component directly"的建议。

`Icon.tsx`/`packages/ui/src/icon/rules.md` 未改；`registerIconSvgs`/`loadAllSvgsRaw` 两个内部
深路径的调用方从"仅 PreviewComponent.tsx 一处"变成"PreviewComponent.tsx + IconGallery.tsx 两处"，
两处各自独立注册、互不依赖，`rules.md`「内部扩展点」一节的边界说明（"只应该在 apps/docs 里、且
只在渲染 Icon 组件预览之前调用"）对两处仍然成立，未修改该文档。

### chunk 边界验证（pnpm docs:build，前后对比）

| chunk | 用途 | fix round 1 前 | fix round 1 后 | 差值 |
|---|---|---|---|---|
| `main-*.js` | index.html 入口 | 5.48 KB | 5.48 KB | 0 |
| `preview-*.js` | preview.html 入口 | 8.85 KB | 8.86 KB | +0.01（舍入） |
| `Pressable-*.js` | **共享**：全部示例实现 | 39.98 KB | 39.98 KB | **0** |
| `docs-*.js`+`client-*.js` | 共享：React 等公共依赖 | 251.15+210.57=461.72 KB | 251.17+210.57=461.74 KB | +0.02（舍入） |
| `message-*.js` | 共享：marked | 163.02 KB | 163.03 KB | +0.01（舍入） |
| `manifest-*.js` | 共享：dist-manifest | 77.22 KB | 77.22 KB | 0 |
| `ComponentPage-*.js` | 懒加载：组件详情页 | 198.09 KB | 200.20 KB | **+2.11 KB** |
| `TokensPage-*.js` | 懒加载：设计变量页 | 543.26 KB | 543.26 KB | 0 |
| `registry-*.js` | 图标注册出口 | 0.07 KB | 0.07 KB | 0 |
| `all-svgs-lazy-*.js` | 全量图标清单 | 70.35 KB | 70.35 KB | 0 |
| 724 个按图标/尺寸拆分的懒加载 chunk | 全量图标内容 | 合计 654.11 KB | 合计 654.11 KB | **0** |

**结论**：唯一变化是 `ComponentPage-*.js` 自己增大约 2.11 KB——这是 `IconGallery.tsx` 自身代码
（JSX/hooks，不含任何图标数据）被静态 import 进这个所有组件页共用的懒加载 chunk 的固定成本，
每个组件页（不只是 Icon）都会多下载这 2 KB。**其它所有 chunk（尤其是"共享/其它页面必经"的
`Pressable-*.js`）与全量图标相关的三类产物（`registry-*.js`/`all-svgs-lazy-*.js`/724 个图标
chunk）体积逐字节不变**——证明全量图标的网络请求边界没有被破坏。

动态导入边界的推理：`@ddmc-ds/ui/icon-registry`、`@ddmc-ds/ui/icon-registry-all` 都是 Rollup 的
动态 `import()` 目标，Rollup 按"是否存在 `import()` 语句"决定要不要把它们各自拆成独立 chunk，与
调用方数量无关；但这些 chunk 只有在包含 `import()` 语句的那行代码**真正执行**时才会被浏览器
请求。`IconGallery` 只在 `contract.name === 'Icon'` 时被挂载（`ComponentPage.tsx` 的条件 JSX），
访问其它组件页时 React 根本不会调用这个组件函数，`useFullIconSetRegistered` 的 effect 不会跑，
两个 `import()` 语句不会执行，浏览器不会请求这两个 chunk（更不会连带请求它们各自展开出来的 724
个图标 chunk）。构建产物数据与这条推理一致：**Pressable/registry/all-svgs-lazy/724 个图标 chunk
体积逐字节不变**，只有"文档站所有组件页都要下载的 ComponentPage 壳子代码"本身按预期增大了一点。

### TDD 证据

RED（`IconGallery.js` 尚不存在）：

```
$ pnpm exec vitest run test/browser/icon-gallery.test.tsx
Internal server error: Failed to resolve import
"../../src/pages/components/IconGallery.js" from "test/browser/icon-gallery.test.tsx".
Test Files  1 failed (1)
```

GREEN（实现后）：

```
Test Files  1 passed (1)
      Tests  2 passed (2)
```

两个用例：全量集注册完成后渲染出全部 `ICON_NAMES`（逐个断言，不是抽样）；搜索框按名称过滤（不
分大小写，"cart"→2 个匹配 Cart/Cart2）+ 空状态文案。

## 二、item 2：文档站零缺失图标安全网

### 改了什么

`apps/docs/vitest.config.ts` 新增两个 Vitest project（`icon-safety-net`、
`icon-safety-net-counterproof`），各自独立调用一次 `uiBrowserProject()`（不是共享同一份 preset
对象再展开）——见下方"踩坑"。两者都在自己的 Vite 插件列表里接入**真实的**
`docsIconSubsetPlugin`（不是重新实现一份子集限制逻辑），只是传入的 `iconNames` 不同：

- `icon-safety-net`：真实 `collectDocsIconNames()` 的结果（与 `vite.config.ts` 真实站点构建
  用的同一个函数、同一次调用）。
- `icon-safety-net-counterproof`：同样的结果，但过滤掉 `"Cart"`。

新增 `apps/docs/test/icon-safety-net.test.tsx`：

- 第一个 `describe` 遍历 `data/demos.ts` 的 `allDemos`（跨 ui/biz/blocks 三层合并，含骨架与
  楼层，与 `ComponentPage`/`PreviewComponent` 实际使用的是同一份数据），每个 demo 单独 `render()`
  后断言 `document.body` 内零个 `[data-ddmc-icon-missing]`，`unmount()` 后进入下一个（95 个 it
  里 92 个来自这个循环）。
- 第二个 `describe` 遍历 `content/pages` 下全部页面配置（目前只有 `product-detail`）× 全部声明
  状态（`''`/`viewCoupons`/`outOfStock`，与 `apps/export` 覆盖的状态集合一致），用真实的
  `PageView` + `contentSource`/`pageRegistry` 渲染，同样断言零缺失。
- 查找范围用 `document.body.querySelectorAll(...)`，不是 `screen.container`——`Sheet`/`Toast`
  等经 `getDeviceContainer()` 可能挂到容器 div 之外，只查 `screen.container` 会漏看。

新增 `apps/docs/test/icon-safety-net-counterproof.test.tsx`：复用同一份 `allDemos`，渲染 Icon
自己的 `basic` 示例（`Cart`/`Search`/`Bell`/`User`/`Heart`，全部 size 24），在剔除了 `Cart` 的
子集下断言"缺失标记恰好是 `['Cart/24']`"——既证明剔除的那一个确实报警，也证明其它四个不受影响
（不是环境整体损坏导致的全灭）。

### 一个真实发现：Icon 自己的示例需要一条已知例外

第一次跑 `icon-safety-net` project 时，`Icon / unknown-fallback` 这个用例失败：

```
AssertionError: expected [ '__demo_unknown__/24' ] to deeply equal []
```

`icon.demos.tsx` 的 `unknown-fallback` 示例故意渲染一个不存在的图标名，用来在文档里展示"缺失
占位长什么样"——这是全部示例里唯一"应该"出现这个标记的一个，不是子集算漏了
（`'__demo_unknown__'` 根本不在 `ICON_NAMES` 里，任何子集都不可能包含它）。处理方式：登记一张
"契约名/示例名 → 期望的缺失标记列表"的例外表，断言从"恒等于 `[]`"改成"恒等于例外表里登记的值
（默认 `[]`）"——而不是简单跳过这个示例，这样如果它将来意外地*同时*错误引用了别的真实图标，
安全网仍然能抓到。

### 踩的一个坑：Vitest 浏览器 project 之间共享 preset 对象会报"重复定义"

最初三个浏览器 project（`browser`/`icon-safety-net`/`icon-safety-net-counterproof`）共用同一个
`const preset = uiBrowserProject(...)`，跑全量测试时报：

```
Error: Cannot define a nested project for a chromium browser.
The project name "browser (chromium)" was already defined.
```

`uiBrowserProject()` 返回值里 `test.browser.instances`（`[{ browser: 'chromium' }]`）是一个嵌套
对象；spread（`...preset`/`...preset.test`）只做一层浅拷贝，三个 project 复用同一个 preset 时，
这个嵌套数组其实是同一个引用。Vitest 解析浏览器 project 时会在这个 instance 对象上原地补一个
按所属 project 名派生的显示名，三个 project 共享同一个 instance 对象时，第二、三个 project 读到
的是第一个 project 已经写上去的名字，报"重复定义"。修复：每个 project 各自调用一次
`uiBrowserProject()`，从根上避免共享引用（`browserPreset()`/`plainBrowserProject()`/
`iconSubsetBrowserProject()` 三个工厂函数，`apps/docs/vitest.config.ts` 里有详细注释）。

### TDD 证据

RED（两个新测试文件写好了，但还没有 project 能捡到它们）：

```
$ pnpm exec vitest run test/icon-safety-net.test.tsx test/icon-safety-net-counterproof.test.tsx
No test files found, exiting with code 1
```

GREEN（接入两个新 project，修好共享 preset 的坑，处理完 unknown-fallback 例外之后）：

```
$ pnpm exec vitest run --project icon-safety-net
Test Files  1 passed (1)
      Tests  95 passed (95)

$ pnpm exec vitest run --project icon-safety-net-counterproof
Test Files  1 passed (1)
      Tests  1 passed (1)
（控制台可见 [Icon] 未找到图标：name="Cart" size=24，与断言的缺失标记一致）
```

非空判定不是摆设：`icon-safety-net`（真实完整子集）里 `Icon / basic` 这条用例本身也渲染了同一个
`Cart/24`，在真实子集下断言零缺失（通过），`icon-safety-net-counterproof`（同一个 demo、同一个
Vite 插件、只有 iconNames 少了 `"Cart"`）里断言这个 `Cart/24` 恰好出现缺失标记（也通过）——两个
project 对**同一段渲染代码**给出的是两种相反的、都符合预期的结果，不是"环境里随便渲染什么都会
报缺失"这种更弱、更可疑的断言，也不是巧合：`docsIconSubsetPlugin` 的 `iconNames` 参数是这两个
project 之间唯一的差异变量。

## 三、item 3：compare-figma 越界 rgb 通道回归测试

`tools/figma/src/compare-figma.ts` 的 `parseColor` 在 `parseColorToken` 之上多做一层校验
（`r/g/b` 任一 `< 0` 或 `> 1` 就返回 `null`），此前没有测试覆盖。补了两条用例（沿用既有
"颜色归一化"`describe` 块的写法，不导出私有的 `parseColor`，走公开的 `compareFigmaVariables`
黑盒测试，与整份测试文件的既有风格一致）：

1. `rgb(300,0,0)` vs `#FF0000`：报出差异（简报点名的具体 case）。
2. **非空判定**：`rgb(300,0,0)` vs `rgb(300.4,0,0)`——两个数值不同，但如果不做越界校验、直接
   `Math.round(通道/255*255)`，都会舍入到同一个整数 300，会被误判成"同一个颜色"。实测验证过：
   临时删掉 `parseColor` 里的越界判断这一行，这条用例从 GREEN 变 RED（`valueDiffs` 从
   `['a']` 变成 `[]`）；恢复判断后重新变回 GREEN。用例 1 单独不足以证明校验在起作用（即使删掉
   校验，`300 ≠ 255`，仍然会报差异），用例 2 才是真正锁住这条校验行为的断言。

**透明度越界（负数或超过 1）**：读过 `parseColor` 实现后确认它的越界校验**只检查 `r/g/b`，从不
检查 `a`**——`if (r < 0 || r > 1 || g < 0 || g > 1 || b < 0 || b > 1) return null` 这一行没有
`a`，alpha 原样传递、不拒绝。按简报"if the parser handles alpha range"的字面条件，这里不成立，
没有补一条"越界透明度被拒绝"的断言（那不是当前的真实行为，写这样的断言只会得到一条名不副实的假
测试）。已在下方「关注点」记录。

TDD：这条是"给已经正确的代码补回归测试"，不是"先红后实现"——写完立即 GREEN（`tools/figma` 从
371→373 个测试，零改动全部通过），如实披露，不是事后才承认。

## 四、完整命令集结果（提交前跑过两遍，数字一致）

```
$ pnpm -r run typecheck   # 11/12 workspace projects，全部 Done，零报错
$ pnpm -r run test        # 全部通过：
    packages/tokens 105 · tools/governance 70 · tools/token-lint 124 · packages/ui 293 ·
    tools/figma 373 · packages/biz 86 · packages/blocks 136 · tools/structure 399 ·
    packages/page 236 · apps/export 48 · apps/docs 185
    合计 2055 个测试，全部通过（task-4-report.md 记录的基线是 1953；本轮新增
    2 + 95 + 1 + 2 = 100 个用例：icon-gallery 2 个、icon-safety-net 95 个、
    icon-safety-net-counterproof 1 个、compare-figma 2 个）
$ pnpm lint:tokens        # 检查了 209 个文件，没有发现写死的数值（含 TL_UNKNOWN）
$ pnpm docs:build         # 见上方"chunk 边界验证"表格
$ pnpm export product-detail
    ✅ product-detail.html  696 KB / 2048 KB（余量 1352 KB）
       JS 586 KB · CSS 48 KB · 图片 61 KB（2 张）· 其它 0 KB · 图标 12 个
    与阶段 3 任务 4 报告第八节记录的基线（696 KB、12 个图标）逐字节一致。
```

`git status` 全程干净；测试过程中一次失败截图（`apps/docs/test/__screenshots__/`，来自故意让
`unknown-fallback` 用例先红的那次运行）已在处理完例外表之后删除，未遗留。

## 五、文件改动清单

**新增**：
- `apps/docs/src/pages/components/IconGallery.tsx`
- `apps/docs/test/browser/icon-gallery.test.tsx`
- `apps/docs/test/icon-safety-net.test.tsx`
- `apps/docs/test/icon-safety-net-counterproof.test.tsx`

**修改**：
- `apps/docs/src/pages/components/ComponentPage.tsx`（新增"全部图标"条件区块）
- `apps/docs/vitest.config.ts`（新增两个 project + 三个 preset 工厂函数）
- `tools/figma/test/compare-figma.test.ts`（新增两条 rgb 越界测试）

## 六、关注点

1. **透明度越界未覆盖**——`parseColor` 目前只校验 `r/g/b` 是否落在 0-1，从不校验 `a`；按简报
   自身的条件（"if the parser handles alpha range"）不适用，没有补测试。如果设计负责人认为
   alpha 也应该做越界校验，那是一处需要新增实现（不只是补测试）的独立改动，本轮未做（超出
   "review Minor #1 只要求补回归测试"的范围）。
2. **`ComponentPage-*.js` 增大约 2.11 KB，是所有组件页共付的固定成本**——`IconGallery.tsx`
   被静态 import 进 `ComponentPage.tsx`，即使只有访问 Icon 页才会挂载它，这份组件代码本身
   （不含图标数据）仍会随 `ComponentPage` chunk 一起下载到 Button、CouponList 等其它组件页。
   体积很小（约为 `ComponentPage-*.js` 自身 198 KB 的 1%），判断不值得为了省这 2 KB 再拆一个
   独立的懒加载 chunk（会引入新的 Suspense 边界与加载态，复杂度不成比例）。
3. **`icon-safety-net`/`icon-safety-net-counterproof` 两个新 project 增加了测试运行时间**——
   各自启动一次 Playwright Chromium 实例；`icon-safety-net` 单独跑 95 个用例（含 92 个真实
   demo 渲染）。已实测在这台机器上 `pnpm -r run test` 整体耗时未见明显劣化（新增两个 project
   的浏览器启动与已有的 `browser` project 类似，量级相当），但如果未来 `allDemos` 规模显著增长，
   这个安全网的运行时间会线性增长，值得留意。
4. **`registerIconSvgs`/`loadAllSvgsRaw` 现在有两处调用方**（`PreviewComponent.tsx` 的 iframe
   一份、`IconGallery.tsx` 的外壳一份），互相独立、不共享状态，符合 `rules.md`「内部扩展点」
   一节"只应该在 apps/docs 里"的边界，但如果未来还要新增第三处调用方，建议先确认是否需要把
   "并发动态 import + 注册"这段逻辑提成一个 docs 内部共享的小 hook，而不是继续复制第三份
   （目前两份的重复量很小，暂不构成"必须去重"的理由，如实记录供后续判断）。
