# Task 12 Report — Tabs、SegmentedFilter

## 1. 实现内容

新增两个 `packages/ui/src/` 组件，均为自研（不封装 antd-mobile）：

### Tabs（选项卡）— `packages/ui/src/tabs/`

- `role="tablist"` + `role="tab"`，**自动激活**（task-12-rulings.md 裁决 2）：方向键移动焦点的
  同时完成选中并调用 `onChange`；Home/End 同样触发 `onChange`（与 `TabBar` 的手动激活相反）。
- 横向：ArrowLeft/ArrowRight；竖向（`orientation="vertical"`）：ArrowUp/ArrowDown +
  `aria-orientation="vertical"`。越界回绕（`wrapIndex`，与 `TabBar`/`Menu` 同一算法，独立维护）。
- 横向 2–4 项等分列，**不设 `columns` prop**，直接由 `items.length` 派生（见决策 1）。
- 只渲染标签条，不渲染内容面板；不出现 `aria-controls`。
- Roving tabindex：由于自动激活下"焦点位置"与"选中值"永远同步，不需要 `TabBar` 那样的独立
  `activeIndex` state/effect，`tabbableIndex` 直接从当前选中值派生。
- `items: { key, label }[]`（ddds 没有 badge，不支持）；`value`/`defaultValue` + `onChange({key})`；
  `'aria-label'` 必填。

### SegmentedFilter（分段筛选器）— `packages/ui/src/segmented-filter/`

- **不是 tablist**（裁决 3）：每项是原生 `<button>`，`aria-pressed` 反映选中，无 roving
  tabindex（每个按钮在正常 Tab 顺序里），Enter/Space 是原生 `<button>` 自带行为。
- 排序循环与 ddds 完全一致：`default → ascending → descending → default`（见决策 2 的精确引用）。
- 可排序项被选中且非 `default` 时，无障碍名称追加"，升序"/"，降序"（见决策 4，修了一个实测到的
  浏览器 accname 空格 bug）。
- 方向箭头：图标库没有可独立换色的候选，从 ddds 路径几何派生 `TriangleUp`/`TriangleDown` 两个裸形
  图标族（4 档尺寸），见决策 5、6。
- `items: { key, label, sortable? }[]`；`value`/`defaultValue: { key, order }` +
  `onChange({ key, order })`。

## 2. 关键决策

### 决策 1：Tabs 不设 `columns` prop，由 `items.length` 派生等分列数

ddds 的 `列数` prop（二列/三列/四列/五列/滚动）与 tab 数量 1:1 对应（选项卡/rules.md 表格），从未
出现"tab 数与列数不匹配"的真实用法。task-12-brief.md 第 3 行把范围限定在"横向 2–4 等分列"，ddds
的"五列"/"滚动"不在本次搬运范围。因此不复刻这个冗余 prop，直接用 `items.length` 派生，
`items.length === 2` 时应用 `tabs.padding-x-two-col`（60px 左右留白，ddds 选项卡.tsx:122-123），
3/4 时不设内边距。所有 tab 按钮统一 `flex-1`（等分列），不是 ddds 的 `flexShrink:0` + `justify-
content:space-between` 写法——这是 Task 8（P3-R15）已确立的"`<button>` 会 shrink-wrap，等分列
必须用 `w-full`/`flex-1`"模式的延续，不是新决策。

### 决策 2：SegmentedFilter 排序循环——精确引用

ddds `src/components/分段筛选器/分段筛选器.tsx` 第 42-51 行：

```
42  const handleClick = (item: 分段筛选器Item) => {
43    if (item.key !== activeKey) {
44      onChange(item.key, '默认')
45      return
46    }
47    if (!item.sortable) return
48    const next: 分段排序状态 =
49      sortOrder === '默认' ? '升序' : sortOrder === '升序' ? '降序' : '默认'
50    onChange(item.key, next)
51  }
```

循环本身在第 48-49 行：`默认 → 升序 → 降序 → 默认`。翻成 `nextSortOrder('default'|'ascending'|
'descending')`，单测直接验证（`test/segmented-filter.test.tsx` 的 `describe('nextSortOrder...')`）。
第 43-46 行（切到别的项复位为 default）与第 47 行（选中但不可排序时原地不动，不触发 onChange）
在 `SegmentedFilter.tsx` 的 `commit()` 里逐条对应实现。

### 决策 3：箭头配色——选中+可排序+`default` 时两个箭头都是绿色

容易看漏的细节，ddds 分段筛选器.tsx 第 67-78 行：

```
67  let upColor: string = dark.black30
68  let downColor: string = dark.black30
69  if (isActive && item.sortable) {
70    if (sortOrder === '默认') {
71      upColor = accentGreen.primary
72      downColor = accentGreen.primary
73    } else if (sortOrder === '升序') {
74      upColor = accentGreen.primary
75    } else {
76      downColor = accentGreen.primary
77    }
78  }
```

"选中但还没排序"时两个箭头先整体高亮成绿色，只有真正升序/降序后才只剩一个绿色。实现为
`bothGreen = selected && sortable && order === 'default'`，专门写了 4 条单测锁定四种组合
（未选中/不可排序全灰、选中+default 全绿、升序上绿下灰、降序上灰下绿），并用真实浏览器截图
逐档放大确认（见第 6 节）。

### 决策 4：可访问名称——修了一个浏览器 accname 拼接空格的 bug

第一版实现把可见 `{label}` 与 `sr-only` 后缀并列放在同一个父 `<span>` 里，浏览器"从内容计算无障碍
名称"算法会在文本节点/元素边界插入一个空格，实测得到 `"价格 ，升序"`（多一个空格），不是 ddds 裁决
给出的 `"价格，升序"`。用 `expect.element(...).toHaveAccessibleName(...)` 在真实 Chromium 里实测
确认（过程见第 4 节）。修复：可见 `{label}` 包一层 `aria-hidden="true"`（从无障碍名称计算里排除，
视觉不受影响），排序后缀改成唯一一个自包含的 `sr-only` 文本节点（`"{label}，{orderLabel}"` 整段
拼好，内部无元素边界），无障碍名称因此精确等于 ddds 给出的三个例子，不会被朗读两遍或带多余停顿。

### 决策 5：方向箭头图标——从 ddds 几何派生 TriangleUp/TriangleDown，不用现成的 Sorter

图标库唯一形状相近的 `Sorter` 在 12/16px 是描边空心三角、24/32px 才是实心三角（同一图标内部
尺寸间画法都不统一），且整份图标只有一个 `currentColor`，没法让上下两个三角形独立显示绿色/灰色——
不满足"可独立换色"这个核心需求（P3-R10/P3-R12 先例：不满足需求的临近图标不算"有匹配的库图标"）。
`Up`/`Down` 图标是带杆的箭头（挪动/排序场景），形状也不符。因此从 ddds 路径几何
（`M2 0L4 3H0L2 0Z` 上三角 / `M2 3L0 0H4L2 3Z` 下三角，分段筛选器.tsx 第 25/28 行）派生：

- 12px 基准：`TriangleUp` = `M6 3L10 9H2L6 3Z`，`TriangleDown` = `M6 9L2 3H10L6 9Z`（居中于
  12×12 画布，留白 3px，宽高比 4:3 与 ddds 原始 4×3 viewBox 一致）；
- 16/24/32px 按 12px 基准等比缩放（×4/3、×2、×8/3），与 `Checks`/`Pluses`/`Minuses` 的既有派生
  手法完全一致（bb01522 commit 先例）；
- 图标库 201 → 203 个，`icon/rules.md`、`icon.contract.ts` 的计数已同步更新，`pnpm --filter
  @ddmc-ds/ui gen:icons` 重新生成 `names.ts`。

### 决策 6：两个 12px 图标堆叠——不新增裁切/缩放机制，靠透明留白"借位"

ddds `SortArrows`（分段筛选器.tsx 第 10-32 行）容器固定 16×16，内部两个 4×3 的迷你三角形，中间
留 1px 间隙。我的 `TriangleUp`/`TriangleDown` 是标准 12px `<Icon>`，两个 12px 图标直接用 `gap`
堆叠会让方向箭头整体膨胀到 24px+，连带把整行内容高度从 42px 撑到 50px+（与横向 Tabs 的行高节奏
不一致）。

两个图标各自 12×12 画布内的可见墨迹都在 y=[3,9]（居中留白 3px）。让第二个图标的容器
`marginTop: -spaceToPx('5')`，把它的墨迹上移到 y=[10,16]（相对整体），与第一个图标墨迹 y=[3,9]
之间刚好留出 1px 间隙——精确复现 ddds 的 `gap:1`。外层固定 `h-16 w-16`（`size['16']`），与 ddds
的 `SortArrows` 外框完全一致，行高节奏（42px）不受影响。用真实浏览器截图放大验证（第 6 节），
三态（未选中灰/选中默认双绿/升序降序单绿）视觉与 ddds 描述完全吻合。

### 决策 7：token 重命名——`tab.*` → `tabs.*`（task-12-rulings.md 裁决 1，Task 8 先例的重演）

`packages/tokens/src/component/tab.json` 的 `tab.padding-x-two-col`：

1. 新增 `packages/tokens/src/component/tabs.json`，`tabs.padding-x-two-col` = `"60px"`（原样
   保留，不重新普查），并补齐 Tabs 落地时新发现的三个值：`vertical-rail-width`（124px，选项卡
   .tsx:169）、`vertical-row-height`（48px，选项卡.tsx:177）、`vertical-inactive-bg`（`#F3F3F3`，
   选项卡.tsx:6/181，与任何色阶都不精确匹配，按 Figma 字面量登记）；
2. 旧的 `tab.padding-x-two-col` 打 `deprecated: { replacedBy: "tabs.padding-x-two-col", since:
   "2026-09-27" }`，取值改为别名 `"{tabs.padding-x-two-col}"`；
3. `pnpm tokens:build` 重建 dist/；`pnpm tokens:migrate --dry-run` 确认零处历史引用需要改写
   （Tabs 组件此前不存在，没有消费方）；
4. 移除该组的 `plannedComponent`（组件已落地，不再是"计划中"）。

`SegmentedFilter` 没有新增 `segmented-filter.json`：内边距（12/14）、间距（3、箭头堆叠用的 5）、
箭头框（16）、0.5px 分隔线全部能从既有 size/space 阶梯精确取到；颜色复用既有语义色
`text-brand`/`icon-brand`（= `color.brand.default` = `#00B740`，精确等于 ddds
`accentGreen.primary`）与 `text-disabled`（= `color.neutral.300` = `#B3B3B3`，精确等于 ddds
`dark.black30`）——没有任何值缺失需要登记为新组件值。

### 决策 8：触控热区——只纵向扩展，不横向扩展

两个组件的横向内容高度都是 42px（`paddingTop 12 + 文字/箭头行高 16 + paddingBottom 14`）不足
44px。用 `touchTargetExpansion(42) = 1px`，只纵向（padding + 负 margin）扩展，不横向：横向按钮
彼此贴边等分列宽，扩横向会跟相邻按钮的热区重叠（task-12-rulings.md 裁决 4"adjacent targets must
not overlap"）。竖向 Tabs 行高 48px 已经 ≥44px，`touchTargetExpansion(48) = 0`，天然不需要扩展，
不是遗漏。

Tabs 横向选中态下划线用 `position: absolute` + `bottom: horizontalExpand`（而不是 ddds 的
`marginBottom: -1` 负 margin 重叠写法）：因为按钮本身已经用"padding + 负 margin"做热区扩展，两层
负 margin 叠加容易算错，改用绝对定位在按钮自身坐标系里精确落在"视觉内容 42px 高度"结束的那条线
上，效果与 ddds 等价（详细换算见 `Tabs.tsx` 对应注释与 `rules.md`）。

## 3. 资产搬运检查（P3-R19）

按任务指示检查了 ddds 两个组件目录是否有 `assets/` 文件夹：

```
$ ls ~/App/ddds/src/components/选项卡/        → index.ts rules.md types.ts 选项卡.tsx（无 assets/）
$ ls ~/App/ddds/src/components/分段筛选器/    → index.ts rules.md types.ts 分段筛选器.tsx（无 assets/）
```

两者都没有 Figma 导出的静态资产，P3-R19（资产按原样搬运）**不适用**本任务——所有视觉元素（下划线、
分隔线、箭头）都是纯色几何图形，用 CSS/`<Icon>` 表达，不需要搬运图片资产，也没有 `layers.ts`。

## 4. TDD 证据

1. **先写 SSR 单测（红）**：`packages/ui/test/tabs.test.tsx`、`packages/ui/test/segmented-filter.test.tsx`
   在组件模块不存在时运行，报 `Cannot find module '../src/tabs/Tabs.js'` /
   `'../src/segmented-filter/SegmentedFilter.js'`——确认红。
2. **实现后单测转绿**：两个组件的 `.tsx`/`.contract.ts`/`.demos.tsx`/`rules.md`/`index.ts` 全部写完后，
   `vitest run --project unit test/tabs.test.tsx test/segmented-filter.test.tsx test/contracts.test.ts
   test/catalog.test.ts` → **374 passed**。
3. **浏览器交互测试**：在 `packages/ui/test/browser/components.test.tsx` 追加 `Tabs 交互`
   （roving tabindex、自动激活方向键移动+onChange、双向越界回绕、Home/End 自动激活、竖向
   ArrowUp/ArrowDown+aria-orientation、纵向触控热区、相邻热区不重叠）与 `SegmentedFilter 交互`
   （点击/Enter/Space 触发、aria-pressed、排序循环三步+可访问名称逐步核对、点击不可排序已选中项
   不触发、切换项复位排序、触控热区）共 **18 个测试**，首次全绿。
4. **过程中发现的真实 bug（不是测试断言问题）**：排序循环测试最初用精确字符串 `'价格，升序'` 查询
   按钮时超时找不到元素——`toHaveAccessibleName` 断言实测得到 `'价格 ，升序'`（多一个空格），确认
   是浏览器 accname 算法在元素边界插入分隔符，不是测试写错。修复见决策 4，之后所有精确字符串
   查询恢复为不带正则的严格匹配并全部通过（3 次点击、3 次断言，全部精确命中）。
5. **箭头配色 4 态**：SSR 单测按 className 出现次数/顺序断言（灰灰/绿绿/绿灰/灰绿），浏览器截图
   放大逐态确认（第 6 节）。

## 5. 全量测试结果（component-standard.md §9）

提交前按顺序跑了一遍：

| 命令 | 结果 |
|---|---|
| `pnpm -r run typecheck` | 全部 11 个包 Done，0 错误 |
| `pnpm -r run test` | 全部 11 个包通过，**2997 tests passed**（tokens 124、governance 70、token-lint 124、ui 956、figma 373、biz 86、blocks 138、structure 562、page 236、export 48、docs 280） |
| `pnpm lint:tokens` | 检查了 264 个文件，没有发现写死的数值 |
| `pnpm check:pages` | 检查了 1 个页面，没有发现问题 |
| `pnpm manifest` | 589 个设计变量、**33 个组件**（31 + Tabs + SegmentedFilter）、10 个楼层/骨架、1 个页面 |
| `pnpm export product-detail` | 716 KB / 2048 KB，12 个图标（product-detail 页面不消费 Tabs/SegmentedFilter，图标子集不受影响） |
| `pnpm docs:build` | 构建成功，exit 0 |

**中途发现并修复的 3 个下游测试失败**（跑 `pnpm -r run test` 时发现，均在 `apps/docs`，与 tab→tabs
迁移和新增组件契约体积直接相关，非本任务代码 bug）：

1. `apps/docs/test/component-tokens.test.ts`：一条测试硬编码"tab 组是待迁移示例、plannedComponent
   读到 `{name:'Tabs',phase:3}`"——迁移后这个断言天然过期（plannedComponent 已按规则移除）。改为
   用 `tabs` 组作为"已迁移"正例，另加一条断言确认 `tab` 变成不带任何元数据的孤儿弃用组。
2. `apps/docs/test/browser/tokens-categories.test.tsx`：同一个"待迁移"例子硬编码检查页面文本包含
   `'阶段 3'`——`tab` 是当时唯一的阶段 3 待迁移例子，迁移后页面上不再出现"阶段 3"字样。改用仍处于
   待迁移状态的 `product-card`（阶段 4）作为例子，另加一条测试覆盖 `tabs` 组迁移后的展示。
3. `apps/docs/test/build-lazy.test.ts`：首屏 JS 体积从 724647 增长到 732418 字节（+7771），超出
   72.8 万的阈值——与任务 8-11 每次新增组件都会小幅推高这个由契约清单间接引用带来的体积是同一类
   已知、被打了 P3-PARK-1 标记的合法增长，不是清单泄漏或代码问题。按同一套"留 3500-4200 字节余量"
   的历史做法上调到 73.6 万。

## 6. 新基准截图（7 张，全部打开检查过）

`packages/ui/test/browser/__screenshots__/components.test.tsx/`：

| 文件 | 内容 | 检查结果 |
|---|---|---|
| `tabs-two-column-*.png` | 横向二列，"详情"选中（绿字+下划线）+"评价" | 60px 左右留白清晰可见，两列各占中间剩余宽度的一半，下划线与容器分隔线重叠位置正确 |
| `tabs-three-column-*.png` | 横向三列 | 三列等宽贴边，无侧边距，选中态正确 |
| `tabs-four-column-*.png` | 横向四列 | 四列等宽贴边，选中态正确 |
| `tabs-vertical-*.png` | 竖向分类，左侧窄栏 | "新鲜水果"白底绿字（选中），"时令蔬菜"/"肉禽蛋品"浅灰底黑字（未选中），rail 宽度与页面比例吻合 124px |
| `segmented-filter-default-*.png` | 综合(绿,无箭头)/价格(灰,双灰箭头)/销量(灰,双灰箭头) | 未选中项箭头正确显示为双灰 |
| `segmented-filter-ascending-*.png` | 价格选中(绿)，箭头上绿下灰 | 放大逐像素确认颜色分配正确 |
| `segmented-filter-descending-*.png` | 价格选中(绿)，箭头上灰下绿 | 放大逐像素确认颜色分配正确，与升序互为镜像 |

另外用一次性、非提交的调试截图（跑完立即删除，不在最终 diff 里）验证了"选中+可排序+`default`
排序（两个箭头都绿）"这一容易漏掉的第四种配色组合，视觉确认与 ddds 描述一致（决策 3）。

**已有基准图**：跑完整 `pnpm -r run test`（含 packages/ui 的全部截图对比循环）全部通过，没有任何
已有基准图发生变化。

## 7. ddds 对照表

### Tabs（横向）

| 属性 | ddds 值（file:line） | 新 token/类 | 解析值 | 匹配 |
|---|---|---|---|---|
| 字号/行高/字重（选中） | 14px/16px/500，选项卡.tsx:50-52 | `type-header-14` | 14px/16px/weight 500 | ✓ |
| 字号/行高/字重（未选中） | 14px/16px/400，选项卡.tsx:81-83 | `type-standard-14` | 14px/16px/weight 400 | ✓ |
| 文字色（选中） | `accentGreen.primary` #00B740，选项卡.tsx:52 | `text-brand`（`color.brand.default`） | #00B740 | ✓ |
| 文字色（未选中） | `dark.black90` #1A1A1A，选项卡.tsx:84 | `text-primary`（`color.neutral.900`） | #1A1A1A | ✓ |
| padding-top | 12px，选项卡.tsx:32/72 | `space['12']` + 热区扩展 1px | 13px（含热区，视觉仍 12px） | ✓（视觉等效，见决策 8） |
| padding-bottom | 14px，选项卡.tsx:43/73 | `space['14']` | 14px | ✓ |
| 下划线高度 | 1px，选项卡.tsx:60 | `size['1']` | 1px | ✓ |
| 下划线色 | `accentGreen.primary`，选项卡.tsx:60 | `bg-brand`（`color.brand.default`） | #00B740 | ✓ |
| 容器分隔线 | 0.5px `dark.black10`，选项卡.tsx:125 | `size['0-5']` + `color.border.default` | 0.5px #E6E6E6 | ✓ |
| 二列左右内边距 | 60px，选项卡.tsx:122-123 | `tabs.padding-x-two-col`（弃用改名自 `tab.*`） | 60px | ✓ |
| 三/四列内边距 | 0，选项卡.tsx:122-123（三元表达式否分支） | 不设 padding | 0 | ✓ |
| 等分列 | 隐含（列数与 tab 数 1:1） | `flex-1`（不是 ddds 的 shrink-wrap+space-between） | 等分 | 有意不同，见决策 1 |

### Tabs（竖向）

| 属性 | ddds 值（file:line） | 新 token | 解析值 | 匹配 |
|---|---|---|---|---|
| 左栏宽度 | 124px，选项卡.tsx:169 | `tabs.vertical-rail-width` | 124px | ✓ |
| 每项行高 | 48px，选项卡.tsx:177 | `tabs.vertical-row-height` | 48px | ✓ |
| 选中背景 | `light.white`，选项卡.tsx:181 | `color.bg.card` | 与 white 同值 | ✓ |
| 未选中背景 | `#F3F3F3`，选项卡.tsx:6/181 | `tabs.vertical-inactive-bg` | #F3F3F3 | ✓（新增组件值，色板无匹配） |
| 文字色/字重 | 同横向选中/未选中，选项卡.tsx:189/191 | 同上 `type-header-14`/`type-standard-14` + `text-brand`/`text-primary` | 同上 | ✓ |

### SegmentedFilter

| 属性 | ddds 值（file:line） | 新 token/类 | 解析值 | 匹配 |
|---|---|---|---|---|
| 字号/行高/字重（选中/未选中） | 同 Tabs 横向，分段筛选器.tsx:97-101 | 同上 | 同上 | ✓ |
| padding-top/bottom | 12px/14px，分段筛选器.tsx:90-91 | `space['12']`/`space['14']` + 热区扩展 | 同上（视觉等效） | ✓ |
| 项间 gap（文字-箭头） | 3px，分段筛选器.tsx:89 | `gap-3`（`space['3']`） | 3px | ✓ |
| 容器分隔线 | 0.5px `dark.black10`，分段筛选器.tsx:60 | `size['0-5']` + `color.border.default` | 0.5px #E6E6E6 | ✓ |
| 箭头框尺寸 | 16×16，分段筛选器.tsx:13-14 | `size['16']` | 16×16 | ✓ |
| 箭头间隙 | 1px，分段筛选器.tsx:19 | 派生自 `space['5']` 的负 margin 借位（决策 6） | ≈1px | ✓（等效构造，非同一 CSS 属性） |
| 箭头色·灰 | `dark.black30` #B3B3B3，分段筛选器.tsx:67-68 | `text-disabled`（`color.neutral.300`） | #B3B3B3 | ✓ |
| 箭头色·绿 | `accentGreen.primary` #00B740，分段筛选器.tsx:71-77 | `icon-brand`（`color.brand.default`） | #00B740 | ✓ |
| 排序循环 | `默认→升序→降序→默认`，分段筛选器.tsx:48-49 | `nextSortOrder` | 同上 | ✓ |
| 切项复位 | `onChange(item.key,'默认')`，分段筛选器.tsx:44 | `commit()` 分支 1 | 同上 | ✓ |
| 已选不可排序不触发 | `if(!item.sortable) return`，分段筛选器.tsx:47 | `commit()` 分支 2 | 同上 | ✓ |

## 8. 文件改动清单

**新增：**
- `packages/ui/src/tabs/`（`Tabs.tsx`、`tabs.contract.ts`、`tabs.demos.tsx`、`rules.md`、`index.ts`）
- `packages/ui/src/segmented-filter/`（`SegmentedFilter.tsx`、`segmented-filter.contract.ts`、
  `segmented-filter.demos.tsx`、`rules.md`、`index.ts`）
- `packages/ui/src/icon/svg/TriangleUp/{12,16,24,32}.svg`、`TriangleDown/{12,16,24,32}.svg`
- `packages/tokens/src/component/tabs.json`
- `packages/ui/test/tabs.test.tsx`、`packages/ui/test/segmented-filter.test.tsx`
- 7 张新基准 PNG（`packages/ui/test/browser/__screenshots__/components.test.tsx/`）

**修改：**
- `packages/tokens/src/component/tab.json`（弃用改名）+ `packages/tokens/dist/*`（重建产物）
- `packages/ui/src/icon/names.ts`（重新生成，201→203）、`icon.contract.ts`、`rules.md`（计数更新）
- `packages/ui/src/contracts.ts`、`packages/ui/src/index.ts`（注册新组件）
- `packages/ui/test/contracts.test.ts`（补充契约名单）
- `packages/ui/test/browser/components.test.tsx`（新增交互测试 + demoSets 注册）
- `apps/docs/test/component-tokens.test.ts`、`apps/docs/test/browser/tokens-categories.test.tsx`、
  `apps/docs/test/build-lazy.test.ts`（适配迁移与体积增长，见第 5 节）

**提交：**
- `73c092a` `feat(tokens): 新增 Tabs 组件值组，tab.* 按弃用流程改名为 tabs.*`
- `ae65ea2` `feat(ui): 新增选项卡 Tabs、分段筛选器 SegmentedFilter 两个组件`
- `4bb8028` `test(docs): 适配 tab→tabs 迁移与新增组件契约体积增长`

## 9. 自我审查

- 重新通读了两个组件的完整源码、两份 rules.md、两份 contract、两份 demos、两份新单测文件——
  逻辑、注释引用的行号与实际 ddds 源码逐一核对一致。
- 复查 `git diff` 确认：`contracts.ts`/`index.ts` 的改动只新增两行 import + 两处注册，没有动到
  任何现有条目的顺序或内容；`tab.json` 的改动只有 `$value`/`$description`/`$extensions` 三处，
  弃用格式与 Task 8 的 `product-image-tag-single` 先例逐字段比对一致。
- 检查了 `git status`：提交前后都是干净的，没有遗留临时目录或调试文件。
- 主动用真实浏览器断言核验了两个容易凭直觉写错的细节（accname 空格、箭头四态配色），而不是只
  依赖"看起来应该对"的推断——这两处都在初次实现里出过错，修复后补了针对性的单测防回归。
- 确认 `~/App/ddds` 全程只读（只用 Read/Bash cat 查看，没有任何写操作）。
- 确认没有遗留任何失败截图（`git status` 里没有 `zzz-*`、临时命名的 PNG）。

## 10. Concerns（超出本任务范围/供后续参考）

1. **Tabs 横向 5 项及以上未实现**：task-12-brief.md 明确把范围限定在"2–4 等分列"，ddds 的
   "五列"/"滚动"变体未搬运。当前实现对 5+ 项不会崩溃（会渲染出 5 个很窄的等分列，不设列表滚动），
   但视觉/触控热区未经验证，不建议使用；如需要应作为独立任务补齐（含滚动容器、`overflow-x: auto`
   等 ddds 已有但本任务未涉及的行为）。
2. **文档站首屏体积预算持续增长（P3-PARK-1，非本任务引入的新问题）**：本任务把
   `ENTRY_BUDGET_BYTES` 从 72.8 万上调到 73.6 万，延续了任务 8-11 每次新增组件都会推高这个由
   "契约清单被文档站首屏间接引用"造成的合法体积增长。这个模式已经被记录为 parked 问题
   （demo/contract 内容应该按组件懒加载而不是全部塞进入口 chunk），建议在阶段 3 收尾或阶段 4
   之前专门排一个任务解决，而不是继续逐任务微调阈值。
3. **`Sorter` 图标仍然存在但未被本任务使用**：图标库里原有的 `Sorter`（12/16px 描边空心三角、
   24/32px 实心三角，前后画法不一致）没有被本任务修改或废弃，因为它不属于本任务范围（不是从
   ddds 选项卡/分段筛选器搬运出来的，也没有任何组件在消费它）。它自身的画法不一致本身可能是一个
   值得独立核实的小问题，但不在本任务的 ddds 对照范围内，未做改动。
